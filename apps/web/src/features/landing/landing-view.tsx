'use client';

import Link from 'next/link';
import styled from '@emotion/styled';
import { CardImage } from '../../components/card-image';
import { ConditionForm } from '../market/condition-form';
import { OfferGallery } from '../market/offer-gallery';
import { uniqueCardOffers, type MarketSnapshot } from '../../lib/public-market';
import { formatUsdc, formatSet, getCardDisplayName } from '../../lib/formatters';

export function LandingView({ market }: { market: MarketSnapshot | null }) {
  const offers = market ? uniqueCardOffers(market.offers, 4) : [];
  const featured = offers.find(offer => offer.card.imageUrl) ?? offers[0];
  return <>
    <Hero aria-labelledby="discovery-heading"><Introduction><h1 id="discovery-heading">찾고 싶은 카드,<br />조건에 맞는 매물부터.</h1><Lead>카드 이름과 예산을 알려주세요.<br />판매 중인 매물에서 비교할 카드를 찾아드려요.</Lead><ConditionForm currency={market?.currency} /><Secondary><Link href="/marketplace">전체 판매 매물 둘러보기</Link><Link href="/cards">카드 도감에서 찾아보기</Link></Secondary></Introduction>
      <Feature aria-label="실제 판매 매물">{featured && market ? <><FeatureArtwork href={`/cards/${featured.card.id}`} aria-label={`${getCardDisplayName(featured.card)} 카드 상세`}><CardImage card={featured.card} priority variant="landing" /></FeatureArtwork><FeatureInfo><div><span>판매 중인 카드</span><h2>{getCardDisplayName(featured.card)}</h2><p>{formatSet(featured.card.setCode)} · #{featured.card.cardNumber} · {featured.card.language === 'KO' ? '한국어판' : '영어판'}</p></div><strong>{formatUsdc(featured.listing.price, market.currency)}</strong></FeatureInfo><FeatureNote>실제 등록된 판매가예요. 이 카드도 조건에 맞는지 비교해 보세요.</FeatureNote></> : <FeatureEmpty><h2>{market ? '새 매물을 기다리고 있어요' : '매물 정보를 확인하고 있어요'}</h2><p>{market ? '원하는 카드를 도감에서 먼저 살펴보세요. 판매 매물이 등록되면 조건으로 찾을 수 있어요.' : '조건을 입력해 다시 확인하거나 카드 도감을 살펴볼 수 있어요.'}</p><Link href="/cards">카드 도감 보기</Link></FeatureEmpty>}</Feature>
    </Hero>
    <Journey aria-label="매물 제안과 구매 과정"><JourneyTitle>제안부터 가볍게,<br />구매는 결정한 다음에.</JourneyTitle><JourneySteps><div><span>1</span><div><h2>원하는 조건 입력</h2><p>카드 이름·예산·언어를 정해요.</p></div></div><div><span>2</span><div><h2>실제 매물 비교</h2><p>판매가와 정확한 판본을 확인해요.</p></div></div><div><span>3</span><div><h2>선택한 카드 상담</h2><p>구매하고 싶을 때 지갑과 예산을 준비해요.</p></div></div></JourneySteps></Journey>
    <MarketSection aria-labelledby="available-heading"><SectionHeading><div><h2 id="available-heading">지금 비교할 수 있는 카드</h2><p>등록된 매물에서 카드별 가장 낮은 판매가를 보여드려요.</p></div><Link href="/marketplace">판매 매물 모두 보기</Link></SectionHeading>{market && offers.length ? <OfferGallery offers={offers} currency={market.currency} compact /> : <Empty role="status">{market ? '아직 판매 중인 매물이 없어요. 카드 도감에서 먼저 둘러보세요.' : '매물 정보를 불러오지 못했어요. 조건을 입력해 다시 확인해 주세요.'}</Empty>}{!!market?.unavailableCards && <Empty role="status">일부 카드 정보는 조회하지 못해 확인된 매물만 보여드려요.</Empty>}</MarketSection>
    <Scope><div><h2>Maroo Testnet에서 경험하는 카드 거래</h2><p>tOKRW와 시연용 카드로 제안·구매·소유권 반영을 체험하는 서비스예요. 매물 제안은 조회만 진행해요. 구매 시에는 테스트넷 자산이 이동하며, 실물 보관·감정·배송은 제공하지 않아요.</p></div><Link href="/guide">처음 이용하는 분을 위한 안내</Link></Scope>
  </>;
}

const Hero = styled.section({ display: 'grid', gridTemplateColumns: 'minmax(0,1.25fr) minmax(0,.85fr)', alignItems: 'center', gap: 76, padding: '28px 0 56px', '@container browse (max-width:1000px)': { gap: 40 }, '@container browse (max-width:800px)': { gridTemplateColumns: 'minmax(0,1fr)', gap: 36 }, '@media(max-width:639px)': { paddingTop: 8, paddingBottom: 36 } });
const Introduction = styled.div({ minWidth: 0, '& h1': { fontSize: 'clamp(34px,3.8vw,54px)', fontWeight: 600, letterSpacing: '-.03em', lineHeight: 1.22 } });
const Lead = styled.p(({ theme }) => ({ color: theme.color.muted, fontSize: 17, lineHeight: 1.8, marginTop: 22 }));
const Secondary = styled.div(({ theme }) => ({ display: 'flex', flexWrap: 'wrap', gap: '0 24px', marginTop: 12, '& a': { display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 13, color: theme.color.ink } }));
const Feature = styled.div({ minWidth: 0, width: '100%', maxWidth: 400, justifySelf: 'center', '@container browse (max-width:800px)': { maxWidth: 500, display: 'grid', gridTemplateColumns: 'minmax(0,.8fr) minmax(0,1fr)', columnGap: 24, alignItems: 'center' } });
const FeatureArtwork = styled(Link)({ display: 'block', width: '70%', maxWidth: 265, margin: '0 auto 24px', '@container browse (max-width:800px)': { width: '100%', maxWidth: 170, margin: 0, gridRow: '1 / 3' } });
const FeatureInfo = styled.div(({ theme }) => ({ display: 'flex', justifyContent: 'space-between', alignItems: 'end', flexWrap: 'wrap', gap: 14, borderTop: `1px solid ${theme.color.line}`, paddingTop: 20, '& span': { fontSize: 12, color: theme.color.muted }, '& h2': { fontSize: 26, fontWeight: 600, marginTop: 4 }, '& p': { fontSize: 12, color: theme.color.muted, marginTop: 5 }, '& > strong': { fontSize: 23, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }, '@container browse (max-width:800px)': { borderTop: 0, paddingTop: 0, alignSelf: 'end' } }));
const FeatureNote = styled.p(({ theme }) => ({ marginTop: 12, fontSize: 12, lineHeight: 1.8, color: theme.color.muted, '@container browse (max-width:800px)': { alignSelf: 'start' } }));
const FeatureEmpty = styled.div(({ theme }) => ({ padding: '40px 0', borderBlock: `1px solid ${theme.color.line}`, '& h2': { fontSize: 24 }, '& p': { marginTop: 14, fontSize: 15, color: theme.color.muted }, '& a': { display: 'inline-flex', minHeight: 44, alignItems: 'center', marginTop: 16 } }));
const Journey = styled.section(({ theme }) => ({ display: 'grid', gridTemplateColumns: '.8fr 2.2fr', gap: 40, padding: '32px 0', borderBlock: `1px solid ${theme.color.line}`, '@container browse (max-width:800px)': { gridTemplateColumns: 'minmax(0,1fr)', gap: 24 } }));
const JourneyTitle = styled.h2({ fontSize: 20, fontWeight: 600, lineHeight: 1.5, letterSpacing: '-.02em' });
const JourneySteps = styled.div(({ theme }) => ({ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 24, alignItems: 'center', '& > div': { display: 'flex', alignItems: 'start', gap: 12 }, '& > div > span': { color: theme.color.primary, fontSize: 14, fontWeight: 600, lineHeight: 1.8 }, '& h2': { fontSize: 15, fontWeight: 600 }, '& p': { fontSize: 13, color: theme.color.muted, marginTop: 6, lineHeight: 1.8 }, '@container browse (max-width:600px)': { gridTemplateColumns: 'minmax(0,1fr)', gap: 20 } }));
const MarketSection = styled.section({ paddingBlock: 48 });
const SectionHeading = styled.div(({ theme }) => ({ display: 'flex', justifyContent: 'space-between', alignItems: 'end', flexWrap: 'wrap', gap: 20, marginBottom: 24, '& h2': { fontSize: 27, fontWeight: 600, letterSpacing: '-.02em' }, '& p': { color: theme.color.muted, fontSize: 14, marginTop: 10 }, '& > a': { display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 14 } }));
const Empty = styled.p(({ theme }) => ({ color: theme.color.muted, fontSize: 14, paddingBlock: 28 }));
const Scope = styled.section(({ theme }) => ({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap', borderTop: `1px solid ${theme.color.line}`, padding: '32px 0 8px', '& h2': { fontSize: 20, fontWeight: 600 }, '& p': { fontSize: 13, color: theme.color.muted, lineHeight: 1.9, marginTop: 10, maxWidth: 750 }, '& > a': { display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 13 } }));
