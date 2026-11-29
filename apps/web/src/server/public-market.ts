import 'server-only';
import { listingSchema } from '@tcg/contracts';
import { getCardVariant, getDemoStatus } from './api';
import { selectOffers, type MarketSnapshot, type PublicOffer } from '../lib/public-market';

/** 공개 읽기 경로만 사용한다. 계정·예약·정책·지급 API를 호출하지 않는다. */
export async function getPublicMarket(): Promise<MarketSnapshot> {
  const base = process.env.CORE_API_URL ?? 'http://127.0.0.1:4000';
  const [response, demo] = await Promise.all([
    fetch(new URL('/api/listings', base), { cache: 'no-store', signal: AbortSignal.timeout(5000), redirect: 'error' }),
    getDemoStatus(),
  ]);
  if (!response.ok) throw new Error('판매 중인 매물을 조회하지 못했습니다.');
  const listings = listingSchema.array().parse(await response.json()).filter(row => row.status === 'ACTIVE');
  const ids = [...new Set(listings.map(row => row.cardVariantId))];
  const cards = new Map<string, Awaited<ReturnType<typeof getCardVariant>>>();
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(4, ids.length) }, async () => {
    while (next < ids.length) {
      const id = ids[next++]!;
      try { const card = await getCardVariant(id); if (card.id === id) cards.set(id, card); }
      catch { /* 카드 정보만 실패한 매물을 제안하지 않고 나머지 매물은 유지한다. */ }
    }
  }));
  const offers: PublicOffer[] = listings.flatMap(listing => {
    const card = cards.get(listing.cardVariantId); return card ? [{ listing, card }] : [];
  });
  return {
    offers: selectOffers(offers, { query: '', budget: '', language: '', cardId: '' }, demo.currency),
    currency: demo.currency, fetchedAt: new Date().toISOString(), unavailableCards: ids.length - cards.size,
  };
}
