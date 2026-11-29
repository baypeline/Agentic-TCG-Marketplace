import type { Metadata } from 'next';
import { idSchema } from '@tcg/contracts';
import { getPublicMarket } from '../../server/public-market';
import { parseOfferBudget, selectOffers } from '../../lib/public-market';
import { MarketView } from '../../features/market/market-view';
import { RequestState } from '../../components/request-state';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '조건에 맞는 매물 제안' };
export default async function Recommendations({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const value = (name: string) => typeof params[name] === 'string' ? params[name] as string : '';
  const conditions = { query: value('q').trim().slice(0, 200), budget: value('budget').trim(), language: value('language'), cardId: value('card') };
  let market;
  try { market = await getPublicMarket(); }
  catch { return <RequestState title="판매 중인 매물을 확인하지 못했어요" message="연결이 복구되면 같은 조건으로 다시 확인할 수 있어요. 주문이나 결제는 실행되지 않았어요." backHref="/" />; }
  if ((conditions.budget && !parseOfferBudget(conditions.budget, market.currency)) || !['', 'KO', 'EN', 'JA'].includes(conditions.language) || (conditions.cardId && !idSchema.safeParse(conditions.cardId).success) || (value('currency') && value('currency') !== market.currency)) {
    return <RequestState title="제안 조건을 다시 확인해 주세요" message={`예산은 0보다 큰 ${market.currency} 금액으로 입력해 주세요. 카드·언어·결제 통화도 현재 설정과 일치해야 해요.`} backHref="/" />;
  }
  const page = /^\d{1,6}$/.test(value('page')) ? Math.max(1, Number(value('page'))) : 1;
  return <MarketView market={market} offers={selectOffers(market.offers, conditions, market.currency)} conditions={conditions} recommendations page={page} />;
}
