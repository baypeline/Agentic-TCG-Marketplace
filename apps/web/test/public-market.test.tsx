import { afterEach, expect, it, vi } from 'vitest';
import { demoCards } from '@tcg/contracts/fixtures';
import type { Listing } from '@tcg/contracts';
import { parseOfferBudget, selectOffers, type PublicOffer } from '../src/lib/public-market';
import { LandingView } from '../src/features/landing/landing-view';
import { renderUI } from './render';
vi.mock('server-only', () => ({}));
import { getPublicMarket } from '../src/server/public-market';

afterEach(() => vi.unstubAllGlobals());
const conditions = { query: '', budget: '', language: '', cardId: '' };
const card = demoCards[0]!;
function offer(id: number, price: string, extra: Partial<Listing> = {}): PublicOffer {
  return { card, listing: { id: `00000000-0000-4000-8000-${String(id).padStart(12, '0')}`, inventoryItemId: card.id, cardVariantId: card.id, sellerId: card.id, price, status: 'ACTIVE', createdAt: '2026-11-29T00:00:00Z', ...extra } };
}

it('18자리 테스트넷 금액을 정수로 비교하고 예약·예산 초과 매물을 제안하지 않는다', () => {
  expect(parseOfferBudget('0.000000000000000001', 'tOKRW')).toBe('1');
  for (const value of ['1e3', '-1', '0', '0.0000001']) expect(parseOfferBudget(value, 'USDC')).toBeNull();
  const rows = [offer(1, '1000000000000000001'), offer(2, '1000000000000000000'), offer(3, '1', { status: 'RESERVED' })];
  expect(selectOffers(rows, { ...conditions, budget: '1' }, 'tOKRW').map(row => row.listing.id)).toEqual([rows[1]!.listing.id]);
  expect(selectOffers(rows, { ...conditions, budget: '1e3' }, 'tOKRW')).toEqual([]);
});

it('같은 이름의 다른 판본과 언어를 섞지 않고 원본 가격으로 정렬한다', () => {
  const english = offer(1, '9007199254740993');
  const korean = { ...offer(2, '9007199254740992'), card: { ...card, id: demoCards[1]!.id, language: 'KO' } };
  expect(selectOffers([english, korean], conditions, 'tOKRW').map(row => row.listing.id)).toEqual([korean.listing.id, english.listing.id]);
  expect(selectOffers([english, korean], { ...conditions, cardId: card.id }, 'tOKRW')).toEqual([english]);
  expect(selectOffers([english, korean], { ...conditions, language: 'KO' }, 'tOKRW')).toEqual([korean]);
  expect(selectOffers([english], { ...conditions, query: card.name.toLowerCase() }, 'tOKRW')).toEqual([english]);
});

function mockMarket(failCards = false) {
  const rows = [offer(1, '1000000000000000000'), offer(2, '2000000000000000000'), { ...offer(3, '3000000000000000000'), listing: { ...offer(3, '3000000000000000000').listing, cardVariantId: demoCards[1]!.id } }];
  const fetcher = vi.fn(async (url: URL, options?: RequestInit) => {
    expect(options?.method ?? 'GET').toBe('GET');
    expect(options?.headers).toBeUndefined();
    if (url.pathname === '/api/demo') return Response.json({ enabled: true, paymentEnabled: true, signingMode: 'server', paymentChain: 'maroo', currency: 'tOKRW', decimals: 18, suggestions: [], payer: null, recipient: null });
    if (url.pathname === '/api/listings') return Response.json(rows.map(row => row.listing));
    if (url.pathname === `/api/cards/${card.id}`) return Response.json(card);
    if (url.pathname === `/api/cards/${demoCards[1]!.id}`) return failCards ? new Response('', { status: 503 }) : Response.json(demoCards[1]);
    throw new Error('제안 조회가 개인·변경 API를 호출했습니다.');
  });
  vi.stubGlobal('fetch', fetcher); return fetcher;
}

it('익명 공개 조회만으로 매물을 만들고 같은 카드 조회를 중복하지 않는다', async () => {
  const fetcher = mockMarket();
  const snapshot = await getPublicMarket();
  expect(snapshot.offers).toHaveLength(3);
  expect(snapshot.currency).toBe('tOKRW');
  expect(fetcher.mock.calls.filter(([url]) => url.pathname === `/api/cards/${card.id}`)).toHaveLength(1);
  const html = renderUI(<LandingView market={snapshot} />);
  expect(html).toContain('매물 제안받기');
  expect(html).toContain('action="/recommendations"');
  expect(html).toContain('name="budget"');
  expect(html).toContain('실제 등록된 판매가');
  expect(html).not.toContain('설명용 예시');
});

it('일부 카드 조회 실패는 확인된 매물을 지우지 않고 실패 개수로 구분한다', async () => {
  mockMarket(true);
  expect(await getPublicMarket()).toMatchObject({ unavailableCards: 1, offers: [expect.any(Object), expect.any(Object)] });
});

it('통화·매물 조회 실패를 빈 매물 성공으로 위장하지 않는다', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
  await expect(getPublicMarket()).rejects.toThrow();
  const html = renderUI(<LandingView market={null} />);
  expect(html).toContain('매물 정보를 불러오지 못했어요');
  expect(html).toContain('조건에 맞는 매물 제안받기');
});
