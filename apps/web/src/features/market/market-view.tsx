'use client';

import Link from 'next/link';
import styled from '@emotion/styled';
import { ConditionForm } from './condition-form';
import { OfferGallery } from './offer-gallery';
import type { MarketSnapshot, OfferConditions, PublicOffer } from '../../lib/public-market';

export function MarketView({ market, offers, conditions, recommendations = false, page = 1 }: { market: MarketSnapshot; offers: PublicOffer[]; conditions: OfferConditions; recommendations?: boolean; page?: number }) {
  const pages = Math.max(1, Math.ceil(offers.length / 12));
  const currentPage = Math.min(page, pages);
  const visible = offers.slice((currentPage - 1) * 12, currentPage * 12);
  const pageHref = (value: number) => `?${new URLSearchParams({ q: conditions.query, budget: conditions.budget, language: conditions.language, ...(conditions.cardId ? { card: conditions.cardId } : {}), currency: market.currency, page: String(value) })}`;
  const time = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(market.fetchedAt));
  return <div>
    <Heading><div><h1>{recommendations ? '조건에 맞는 매물 제안' : '판매 중인 카드'}</h1><p>{recommendations ? '등록된 매물 중 입력한 조건에 맞는 카드를 판매가가 낮은 순서로 모았어요.' : '실제 등록된 매물을 둘러보세요. 로그인 없이 가격과 카드 정보를 비교할 수 있어요.'}</p></div><Link href={recommendations ? '/marketplace' : '/collection#owned-cards'}>{recommendations ? '전체 매물 둘러보기' : '보유 카드 판매하기'}</Link></Heading>
    <SearchArea><details><summary><strong>조건 수정하기</strong><span>{conditions.query || '전체 카드'} · {conditions.budget ? `${conditions.budget} ${market.currency} 이하` : '예산 제한 없음'}<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><path d="m5 7 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></span></summary><ConditionForm currency={market.currency} initial={conditions} compact /></details>{conditions.cardId && <ExactNote>선택한 카드의 정확한 판본만 조회하고 있어요. <Link href={`/recommendations?${new URLSearchParams({ q: conditions.query, budget: conditions.budget, currency: market.currency })}`}>카드 선택 해제</Link></ExactNote>}</SearchArea>
    <Results aria-labelledby="offer-results"><ResultHeading><h2 id="offer-results">{offers.length ? `${offers.length}개의 매물을 ${recommendations ? '찾았어요' : '확인했어요'}` : '조건에 맞는 매물이 없어요'}</h2><span>판매가 낮은 순 · {time} KST 조회</span></ResultHeading>
      {!!offers.length && <><Reason>{recommendations ? [conditions.query ? `‘${conditions.query}’ 일치` : '전체 카드', conditions.budget ? `${conditions.budget} ${market.currency} 이하` : '예산 제한 없음', conditions.language ? `${conditions.language === 'KO' ? '한국어판' : conditions.language === 'EN' ? '영어판' : '일본어판'}` : '전체 언어'].join(' · ') : '판매 중인 매물만 표시해요.'}</Reason><OfferGallery offers={visible} currency={market.currency} conditions={conditions} /></>}
      {!offers.length && <Empty><p>이름을 짧게 입력하거나 예산·언어 조건을 넓혀 보세요. 카탈로그에 있는 카드도 판매 매물이 없을 수 있어요.</p><Link href="/recommendations">조건을 초기화하고 다시 보기</Link><Link href={`/cards?${new URLSearchParams({ q: conditions.query })}`}>카드 도감에서 이름 확인</Link></Empty>}
      {pages > 1 && <Pagination aria-label="매물 페이지">{currentPage > 1 ? <Link href={pageHref(currentPage - 1)}>이전 매물</Link> : <span /> }<span>{currentPage} / {pages}</span>{currentPage < pages ? <Link href={pageHref(currentPage + 1)}>다음 매물</Link> : <span />}</Pagination>}
      {market.unavailableCards > 0 && <Footnote role="status">일부 카드 정보를 확인하지 못해 해당 매물은 제외했어요. 확인된 매물은 계속 비교할 수 있어요.</Footnote>}
      <Footnote>표시 금액은 참고 시세가 아닌 등록된 판매가예요. 조회 이후 가격과 판매 상태가 바뀔 수 있어 구매 전 다시 확인해요. 제안 조회는 예약·결제를 실행하지 않아요.</Footnote>
    </Results>
    <NextStep><div><h2>마음에 드는 매물을 찾았다면</h2><p>매물의 ‘에이전트와 확인’을 눌러 카드와 가격을 상담해 보세요. 실제 구매는 로그인과 지갑·예산 준비 후 진행해요.</p></div><Link href="/agent">구매 준비 안내</Link></NextStep>
  </div>;
}

const Heading = styled.div(({ theme }) => ({ display: 'flex', justifyContent: 'space-between', alignItems: 'end', flexWrap: 'wrap', gap: 20, paddingBottom: 32, '& h1': { fontSize: 'clamp(28px,3vw,40px)', fontWeight: 600, letterSpacing: '-.03em' }, '& p': { marginTop: 12, color: theme.color.muted, maxWidth: 650, fontSize: 15, lineHeight: 1.8 }, '& > a': { minHeight: 44, display: 'inline-flex', alignItems: 'center', fontSize: 14 } }));
const SearchArea = styled.div(({ theme }) => ({ padding: '8px 0', borderBlock: `1px solid ${theme.color.line}`, '& summary': { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, minHeight: 52, padding: '8px 0', cursor: 'pointer', listStyle: 'none', '&::-webkit-details-marker': { display: 'none' }, '& strong': { fontSize: 14, fontWeight: 600 }, '& > span': { display: 'flex', alignItems: 'center', gap: 12, fontSize: 13, color: theme.color.muted } }, '& details[open]': { paddingBottom: 16, '& summary': { marginBottom: 16 }, '& summary svg': { transform: 'rotate(180deg)' } } }));
const ExactNote = styled.p(({ theme }) => ({ marginTop: 12, fontSize: 13, color: theme.color.muted, '& a': { display: 'inline-block', paddingBlock: 6, marginLeft: 8 } }));
const Results = styled.section({ paddingTop: 36 });
const ResultHeading = styled.div(({ theme }) => ({ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, '& h2': { fontSize: 23, fontWeight: 600, letterSpacing: '-.02em' }, '& span': { fontSize: 12, color: theme.color.muted } }));
const Reason = styled.p(({ theme }) => ({ fontSize: 13, color: theme.color.muted, margin: '12px 0 24px' }));
const Empty = styled.div(({ theme }) => ({ padding: '40px 0', maxWidth: 600, '& p': { color: theme.color.muted, fontSize: 15, lineHeight: 1.9 }, '& a': { display: 'inline-flex', alignItems: 'center', minHeight: 44, marginRight: 20, marginTop: 12, fontSize: 14 } }));
const Footnote = styled.p(({ theme }) => ({ color: theme.color.muted, fontSize: 12, lineHeight: 1.8, marginTop: 24, maxWidth: 800 }));
const Pagination = styled.nav(({ theme }) => ({ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 20, marginTop: 36, paddingBlock: 16, borderTop: `1px solid ${theme.color.line}`, '& a': { display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 14 }, '& > :last-child': { justifySelf: 'end' }, '& > span': { fontSize: 13, color: theme.color.muted } }));
const NextStep = styled.section(({ theme }) => ({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20, borderTop: `1px solid ${theme.color.line}`, marginTop: 48, paddingTop: 32, '& h2': { fontSize: 21, fontWeight: 600 }, '& p': { maxWidth: 680, color: theme.color.muted, fontSize: 14, lineHeight: 1.8, marginTop: 10 }, '& > a': { display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 14 } }));
