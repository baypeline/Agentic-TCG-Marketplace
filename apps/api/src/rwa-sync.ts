import { AppError } from '@tcg/contracts';

// 과거 체인 이벤트 재생은 서버 수신과 분리하되 미검증 상태에서 새 RWA 작업은 막는다.
export function createRwaSync(sync: () => Promise<void>) {
  let state: 'pending' | 'syncing' | 'ready' | 'error' = 'pending';
  let lastSyncedAt: string | null = null;
  let running: Promise<void> | undefined;
  return {
    status: () => ({ state, lastSyncedAt }),
    assertReady() {
      if (state !== 'ready') throw new AppError('PAYMENT_UNAVAILABLE', 'NFT 체인 동기화 중이거나 RPC 응답을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.', 503);
    },
    run() {
      if (!running) {
        state = 'syncing';
        running = Promise.resolve().then(sync).then(() => {
          state = 'ready';
          lastSyncedAt = new Date().toISOString();
        }, error => {
          state = 'error';
          throw error;
        }).finally(() => { running = undefined; });
      }
      return running;
    },
  };
}
