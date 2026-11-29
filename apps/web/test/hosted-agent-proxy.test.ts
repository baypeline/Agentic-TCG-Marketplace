import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { getAgentProxySecret, isAgentProxyRequestAllowed } from '../src/lib/agent-proxy-auth';
import { POST as chat } from '../src/app/api/agent/chat/route';
import { POST as budget } from '../src/app/api/agent/chat/budget/route';
import { POST as purchase } from '../src/app/api/agent/chat/purchases/route';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const env = {
  NODE_ENV: 'production', HOSTED_DEMO_ENABLED: 'true', PAYMENT_CHAIN: 'maroo',
  AUTH_WEB_ORIGIN: 'https://atm.noonmaru.com', AGENT_LOCAL_SECRET: 's'.repeat(48),
};
function request(origin = env.AUTH_WEB_ORIGIN, host = 'atm.noonmaru.com', site = 'same-origin') {
  return new NextRequest('http://127.0.0.1:57475/api/agent/chat', {
    method: 'POST', headers: { host, origin, 'sec-fetch-site': site, 'content-type': 'application/json', cookie: 'tcg_session=wallet_test' },
    body: '{}',
  });
}

it('운영 빌드의 Agent 프록시는 명시한 마루 HTTPS 데모에서만 활성화한다', () => {
  expect(getAgentProxySecret(env)).toBe(env.AGENT_LOCAL_SECRET);
  for (const override of [
    { HOSTED_DEMO_ENABLED: 'false' }, { PAYMENT_CHAIN: 'base-sepolia' },
    { AUTH_WEB_ORIGIN: 'http://atm.noonmaru.com' }, { AUTH_WEB_ORIGIN: 'https://atm.noonmaru.com/path' },
    { AUTH_WEB_ORIGIN: '' }, { AGENT_LOCAL_SECRET: 'short' },
  ]) expect(getAgentProxySecret({ ...env, ...override })).toBeUndefined();
});

it('등록된 Origin과 Host가 일치해야 하며 교차 사이트 요청을 거부한다', () => {
  expect(isAgentProxyRequestAllowed(request(), env)).toBe(true);
  expect(isAgentProxyRequestAllowed(request('https://foreign.test'), env)).toBe(false);
  expect(isAgentProxyRequestAllowed(request(undefined, 'foreign.test'), env)).toBe(false);
  expect(isAgentProxyRequestAllowed(request(undefined, undefined, 'cross-site'), env)).toBe(false);
  expect(isAgentProxyRequestAllowed(request(undefined, undefined, 'same-site'), env)).toBe(false);
  expect(isAgentProxyRequestAllowed(request(), { NODE_ENV: 'development' })).toBe(false);
});

it.each([['채팅', chat], ['예산', budget], ['구매', purchase]] as const)(
  '%s 경로는 등록된 도메인의 입력을 검증하고 다른 Origin을 중계하지 않는다', async (_name, handle) => {
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
    vi.stubEnv('CORE_API_URL', 'http://127.0.0.1:57476');
    const upstream = vi.fn(); vi.stubGlobal('fetch', upstream);
    expect((await handle(request('https://foreign.test'))).status).toBe(403);
    expect((await handle(request())).status).toBe(400);
    vi.stubEnv('CORE_API_URL', 'https://foreign.test');
    expect((await handle(request())).status).toBe(503);
    expect(upstream).not.toHaveBeenCalled();
  },
);
