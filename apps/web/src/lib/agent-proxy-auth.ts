import { getLocalAgentSecret, isLoopbackHost } from '@tcg/config/local-agent-auth';

function hostedDemoOrigin(env: NodeJS.ProcessEnv) {
  const origin = URL.parse(env.AUTH_WEB_ORIGIN ?? '');
  return env.HOSTED_DEMO_ENABLED === 'true' && env.PAYMENT_CHAIN === 'maroo'
    && origin?.protocol === 'https:' && origin.origin === env.AUTH_WEB_ORIGIN ? origin : null;
}

export function getAgentProxySecret(env = process.env) {
  // 운영 빌드에서도 명시적으로 활성화한 마루 데모의 서버 간 인증을 유지한다.
  return getLocalAgentSecret(hostedDemoOrigin(env) ? 'development' : env.NODE_ENV, env.AGENT_LOCAL_SECRET);
}

export function isAgentProxyRequestAllowed(request: Request, env = process.env) {
  const host = request.headers.get('host');
  const origin = request.headers.get('origin');
  if (!host || ['cross-site', 'same-site'].includes(request.headers.get('sec-fetch-site') ?? '')) return false;
  const hosted = hostedDemoOrigin(env);
  if (hosted) return origin === hosted.origin && host.toLowerCase() === hosted.host;
  const localOrigin = URL.parse(origin ?? '');
  return !!localOrigin && isLoopbackHost(localOrigin.hostname) && isLoopbackHost(new URL(request.url).hostname)
    && (origin === `http://${host}` || origin === `https://${host}`);
}
