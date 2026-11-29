import { LiveTradingWorkspace } from '../../features/trading/live-workspace';
import type { Metadata } from 'next';
import { MarketplaceView } from '../../features/trading/marketplace-view';
import { getPublicMarket } from '../../server/public-market';
import { MarketView } from '../../features/market/market-view';
import { RequestState } from '../../components/request-state';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '판매 중인 카드' };
export default async function MarketplacePage({ searchParams }: { searchParams: Promise<{ owner?: string | string[]; preview?: string; page?: string }> }) {
  const { owner, preview, page } = await searchParams;
  const initialOwner = owner === 'me' ? 'MINE' : 'ALL';
  if (preview !== '1') {
    if (owner === 'me') return <LiveTradingWorkspace mode="marketplace" mine />;
    try { const market = await getPublicMarket(); return <MarketView market={market} offers={market.offers} conditions={{ query: '', budget: '', language: '', cardId: '' }} page={typeof page === 'string' && /^\d{1,6}$/.test(page) ? Math.max(1, Number(page)) : 1} />; }
    catch { return <RequestState title="판매 매물을 불러오지 못했어요" message="연결 상태를 확인한 뒤 다시 시도해 주세요. 로그인 없이 매물을 둘러볼 수 있어요." backHref="/" />; }
  }
  return <MarketplaceView key={initialOwner} initialOwner={initialOwner} />;
}
