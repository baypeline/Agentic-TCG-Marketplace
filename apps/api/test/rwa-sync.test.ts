import Fastify from 'fastify';
import { expect, it, vi } from 'vitest';
import { createRwaSync } from '../src/rwa-sync.js';

it('체인 동기화가 대기 중이어도 서버가 수신하며 완료 전 RWA 작업은 거부한다', async () => {
  let finish!: () => void;
  const sync = createRwaSync(() => new Promise<void>(resolve => { finish = resolve; }));
  expect(() => sync.assertReady()).toThrow();
  const app = Fastify({ pluginTimeout: 100 });
  app.get('/health', async () => ({ status: 'ok' }));
  app.addHook('onListen', async () => { void sync.run(); });
  try {
    await app.listen({ host: '127.0.0.1', port: 0 });
    expect((await app.inject('/health')).statusCode).toBe(200);
    expect(sync.status()).toEqual({ state: 'syncing', lastSyncedAt: null });
    expect(() => sync.assertReady()).toThrow();
    finish(); await sync.run();
    expect(sync.status()).toEqual({ state: 'ready', lastSyncedAt: expect.any(String) });
    expect(() => sync.assertReady()).not.toThrow();
  } finally { finish?.(); await app.close(); }
});

it('RPC 오류는 동기화 실패로 남기고 중복 실행 없이 재시도하여 복구한다', async () => {
  const work = vi.fn().mockRejectedValueOnce(new Error('RPC receipt unavailable')).mockResolvedValue(undefined);
  const sync = createRwaSync(work);
  const first = sync.run();
  expect(sync.run()).toBe(first);
  await expect(first).rejects.toThrow('RPC receipt unavailable');
  expect(sync.status()).toEqual({ state: 'error', lastSyncedAt: null });
  expect(() => sync.assertReady()).toThrow();
  await sync.run();
  expect(work).toHaveBeenCalledTimes(2);
  expect(() => sync.assertReady()).not.toThrow();
});
