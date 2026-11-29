import Fastify from 'fastify';
import { expect, it, vi } from 'vitest';
import { parseApiEnv } from '@tcg/config';
import { createAggregatorService, createMockCardAdapter } from '@tcg/aggregator';
import { createValuationService, createMockPriceAdapter } from '@tcg/valuation';

const rwa = vi.hoisted(() => ({ sync: vi.fn(), create: vi.fn() }));
vi.mock('@tcg/rwa', async actual => ({
  ...await actual<typeof import('@tcg/rwa')>(),
  createRwaService: rwa.create,
}));
import { createIntegrationPlugins } from '../src/integrations.js';

it('실제 통합 플러그인은 RWA 초기 RPC가 대기하거나 실패해도 서버 수신을 유지한다', async () => {
  let fail!: (error: Error) => void;
  rwa.sync.mockImplementation(() => new Promise<void>((_resolve, reject) => { fail = reject; }));
  rwa.create.mockReturnValue({ sync: rwa.sync });
  const env = Object.assign(parseApiEnv({ NODE_ENV: 'test' }), {
    RWA_ENABLED: true, PAYMENT_CHAIN: 'maroo' as const, RWA_DEPLOY_BLOCK: 1n,
    RWA_MARKET_ADDRESS: `0x${'1'.repeat(40)}`, RWA_NFT_ADDRESS: `0x${'2'.repeat(40)}`,
    RWA_QUOTE_SIGNER: `0x${'3'.repeat(40)}`,
    RWA_MARKET_CODE_HASH: `0x${'4'.repeat(64)}`, RWA_NFT_CODE_HASH: `0x${'5'.repeat(64)}`,
  });
  const aggregatorService = createAggregatorService({ adapter: createMockCardAdapter() });
  const valuationService = createValuationService({ aggregatorService, adapter: createMockPriceAdapter() });
  const plugins = await createIntegrationPlugins({ env, prisma: null, aggregatorService, valuationService }, {
    rwaVariables: { AGENT_SERVER_PRIVATE_KEY: `0x${'1'.repeat(64)}`, RWA_OPERATOR_PRIVATE_KEY: `0x${'2'.repeat(64)}` },
  });
  const app = Fastify({ pluginTimeout: 100 });
  app.get('/health', async () => ({ status: 'ok' }));
  try {
    for (const plugin of plugins) await app.register(plugin);
    await app.listen({ host: '127.0.0.1', port: 0 });
    expect((await app.inject('/health')).statusCode).toBe(200);
    expect((await app.inject('/health/rwa')).json()).toMatchObject({ state: 'syncing' });
    const assertSynced = rwa.create.mock.calls[0]![0].assertSynced;
    expect(() => assertSynced()).toThrow();
    fail(new Error('RPC historical receipt unavailable'));
    await vi.waitFor(async () => expect((await app.inject('/health/rwa')).json()).toMatchObject({ state: 'error' }));
    expect((await app.inject('/health')).statusCode).toBe(200);
    expect(() => assertSynced()).toThrow();
  } finally { fail?.(new Error('test complete')); await app.close(); }
});
