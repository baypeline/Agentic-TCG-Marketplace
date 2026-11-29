import { expect, it, vi } from 'vitest';
import { demoCards } from '@tcg/contracts/fixtures';
import { DetailView } from '../src/features/card-detail/detail-view';
import { getCardDisplayName } from '../src/lib/formatters';
import { renderUI } from './render';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

it('동일 이름의 다른 판본도 정확한 카드 ID로 매물 제안을 이어가며 검색 복귀를 유지한다', () => {
  for (const card of [demoCards[0]!, { ...demoCards[0]!, id: '00000000-0000-4000-8000-000000000099', cardNumber: '099', language: 'KO' }]) {
    const html = renderUI(<DetailView card={card} query="피카츄" valuation={null} prices={null} />);
    const href = `/recommendations?${new URLSearchParams({ card: card.id, q: getCardDisplayName(card) })}`;
    expect(html).toContain(`href="${href.replaceAll('&', '&amp;')}"`);
    expect(html).toContain('이 카드 매물 제안 받기');
    expect(html).toContain('href="/cards?q=%ED%94%BC%EC%B9%B4%EC%B8%84"');
    expect(html).toContain('로그인 없이 확인하며 주문이나 결제를 실행하지 않아요');
    expect(html).toContain('에이전트와 이 카드 상담');
  }
});


it('매물 제안에서 상세로 이동해도 예산·언어·통화와 원래 검색어를 잃지 않는다', () => {
  const card = demoCards[0]!;
  const offerContext = { budget: '12.5', language: 'KO', currency: 'tOKRW', fromOffers: true };
  const html = renderUI(<DetailView card={card} query="피카" valuation={null} prices={null} offerContext={offerContext} />);
  const filters = { budget: offerContext.budget, language: offerContext.language, currency: offerContext.currency };
  const back = `/recommendations?${new URLSearchParams({ q: '피카', ...filters })}`;
  const next = `/recommendations?${new URLSearchParams({ card: card.id, q: getCardDisplayName(card), ...filters })}`;
  expect(html).toContain(`href="${back.replaceAll('&', '&amp;')}"`);
  expect(html).toContain(`href="${next.replaceAll('&', '&amp;')}"`);
  expect(html).toContain('매물 제안으로 돌아가기');
});
