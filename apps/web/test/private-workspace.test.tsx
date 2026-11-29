import { afterEach, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@emotion/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { theme } from '../src/styles/theme';
import { AgentBudgetSettings } from '../src/features/trading/agent-budget-settings';
import { demoCards } from '@tcg/contracts/fixtures';
import { renderUI } from './render';
import { LiveTradingWorkspace, loadPrivateTradingData } from '../src/features/trading/live-workspace';

const session = vi.hoisted(() => ({ value: { isPending: false, isError: true, data: undefined as { user: null | { userId: string; agentId: string; agentWalletAddress: string } } | undefined, refetch: vi.fn() } }));
vi.mock('../src/features/auth/use-wallet-session', () => ({ useWalletSession: () => session.value }));
vi.mock('../src/features/auth/wallet-login', () => ({ WalletLogin: () => <button>지갑 로그인</button> }));
afterEach(() => { vi.unstubAllGlobals(); session.value = { isPending: false, isError: true, data: undefined, refetch: vi.fn() }; });

it.each(['marketplace', 'collection', 'activity'] as const)('%s 세션 조회 실패는 로그아웃과 구분하고 재시도를 제공한다', mode => {
  const failed = renderUI(<LiveTradingWorkspace mode={mode} />);
  expect(failed).toContain('로그인 상태를 확인하지 못했어요');
  expect(failed).toContain('로그인 상태 다시 확인');
  expect(failed).toContain('href="/recommendations"');
  expect(failed).not.toContain('지갑 로그인');
  session.value = { isPending: false, isError: false, data: { user: null }, refetch: vi.fn() };
  const signedOut = renderUI(<LiveTradingWorkspace mode={mode} />);
  expect(signedOut).toContain('지갑 로그인');
  expect(signedOut).not.toContain('로그인 상태를 확인하지 못했어요');
});

it('NFT API가 503이어도 일반 보유 카드·매물 필수 조회는 NFT 응답을 기다리거나 요청하지 않는다', async () => {
  const userId = '00000000-0000-4000-8000-000000000010';
  const item = { id: '00000000-0000-4000-8000-000000000020', cardVariantId: demoCards[0]!.id, ownerId: userId, status: 'AVAILABLE' };
  const listing = { id: '00000000-0000-4000-8000-000000000030', inventoryItemId: item.id, cardVariantId: item.cardVariantId, sellerId: userId, price: '5000000', status: 'ACTIVE', createdAt: '2026-11-29T00:00:00Z' };
  const requests: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: string) => {
    requests.push(input);
    if (input === '/api/trading/rwa') return Response.json({ error: 'NFT unavailable' }, { status: 503 });
    if (input === '/api/trading/me') return Response.json({ userId, rwaAvailable: true });
    if (input === '/api/demo') return Response.json({ enabled: true, rwaEnabled: true, paymentEnabled: true, currency: 'USDC', suggestions: [], payer: null, recipient: null });
    if (input === '/api/trading/inventory') return Response.json([item]);
    if (input === '/api/trading/listings') return Response.json([listing]);
    if (input === `/api/trading/cards/${item.cardVariantId}`) return Response.json(demoCards[0]);
    if (input === '/api/trading/trades') return Response.json([]);
    throw new Error(`Unexpected request ${input}`);
  }));
  for (const mode of ['collection', 'marketplace', 'activity'] as const) {
    const result = await loadPrivateTradingData(mode);
    expect(result.items[0]?.id).toBe(item.id);
    expect(result.listings[0]?.id).toBe(listing.id);
    expect(result.cards[0]?.name).toBe(demoCards[0]!.name);
    expect(result.me.rwaAvailable).toBe(true);
  }
  expect(requests).not.toContain('/api/trading/rwa');
});

// 실제 조회된 잔액에 따라 다음 행동이 달라지며, 조회 실패를 0으로 취급하지 않는다.
it.each([['0', '충전 주소 확인'], [null, '지갑 다시 확인'], ['50000000', '에이전트에게 구매 요청']] as const)('잔액 %s의 구매 준비에서 다음 행동을 안내한다', (balance, action) => {
  const id = '00000000-0000-4000-8000-000000000010';
  const address = `0x${'1'.repeat(40)}`;
  session.value = { isPending: false, isError: false, data: { user: { userId: id, agentId: id, agentWalletAddress: address } }, refetch: vi.fn() };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(['agent-wallet', id], { address, balance, currency: 'USDC', network: 'Base Sepolia' });
  client.setQueryData(['agent-budget', id], { policy: { id, agentId: id, version: 1, enabled: true, totalBudget: '10000000', maxPerTrade: '5000000', validUntil: '2099-01-01T00:00:00Z' }, budget: { availableAmount: '10000000', spentAmount: '0', reservedAmount: '0' }, currency: 'USDC', signerMaxPerTrade: '25000000' });
  const html = renderToStaticMarkup(<QueryClientProvider client={client}><ThemeProvider theme={theme}><AgentBudgetSettings advanced={<p>상세 조건</p>} /></ThemeProvider></QueryClientProvider>);
  expect(html).toContain('구매 준비');
  expect(html).toContain(action);
  if (balance !== '50000000') expect(html).not.toContain('에이전트에게 구매 요청');
  if (balance === null) expect(html).not.toContain('다음 단계는 지갑 충전이에요');
  client.clear();
});
