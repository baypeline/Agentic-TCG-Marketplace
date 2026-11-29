'use client';

import Link from 'next/link';
import styled from '@emotion/styled';
import type { Currency } from '@tcg/contracts/payment-profile';
import { CardImage } from '../../components/card-image';
import { AgentRequestButton } from '../../components/agent-request-button';
import { formatUsdc, formatSet, formatAttribute, getCardDisplayName } from '../../lib/formatters';
import { offerConversation, type OfferConditions, type PublicOffer } from '../../lib/public-market';

export function OfferGallery({ offers, currency, compact = false, conditions }: { offers: PublicOffer[]; currency: Currency; compact?: boolean; conditions?: OfferConditions }) {
  const detailHref = (id: string) => `/cards/${id}${conditions ? `?${new URLSearchParams({ q: conditions.query, budget: conditions.budget, language: conditions.language, currency, from: 'offers' })}` : ''}`;
  return <Grid data-compact={compact || undefined}>{offers.map(({ listing, card }, index) => <Offer key={listing.id}>
    <Artwork href={detailHref(card.id)} aria-label={`${getCardDisplayName(card)} · ${formatSet(card.setCode)} ${card.cardNumber} 상세 보기`}><CardImage card={card} priority={index < 4} /></Artwork>
    <Content><Meta>{card.language === 'KO' ? '한국어판' : card.language === 'EN' ? '영어판' : card.language === 'JA' ? '일본어판' : card.language} · {listing.rwa ? 'NFT 매물' : '일반 매물'}</Meta><h3><Link href={detailHref(card.id)}>{getCardDisplayName(card)}</Link></h3><SetName>{formatSet(card.setCode)} · #{card.cardNumber}</SetName>
    <Price><span>판매가</span><strong>{formatUsdc(listing.price, currency)}</strong></Price>
    {!compact && <Attributes><div><dt>판본</dt><dd>{formatAttribute(card.edition)}</dd></div><div><dt>보존 상태</dt><dd>{formatAttribute(card.condition)}</dd></div></Attributes>}
    <OfferActions>{compact ? <Link href={`/recommendations?${new URLSearchParams({ card: card.id, q: getCardDisplayName(card) })}`}>이 카드 매물 비교</Link> : <><AgentRequestButton prompt={offerConversation({ listing, card }, currency)}>이 매물 에이전트와 확인</AgentRequestButton><Link href={detailHref(card.id)}>카드 상세 보기</Link></>}</OfferActions>
    </Content>
  </Offer>)}</Grid>;
}

const Grid = styled.div({ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: '40px 28px', '@container browse (max-width:1000px)': { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }, '@container browse (max-width:500px)': { gridTemplateColumns: 'minmax(0,1fr)', gap: 32 }, '&[data-compact]': { gridTemplateColumns: 'repeat(4,minmax(0,1fr))', '@container browse (max-width:1000px)': { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' } } });
const Offer = styled.article({ minWidth: 0, display: 'flex', flexDirection: 'column' });
const Artwork = styled(Link)({ display: 'flex', justifyContent: 'center', padding: '24px 30px', '& > div': { maxWidth: 180 }, '@container browse (max-width:500px)': { padding: '16px 40px', '& > div': { maxWidth: 210 } }, '[data-compact] &': { '@container browse (max-width:500px)': { padding: '12px 8px', '& > div': { maxWidth: 160 } } } });
const Content = styled.div(({ theme }) => ({ borderTop: `1px solid ${theme.color.line}`, paddingTop: 16, '& h3': { fontSize: 21, fontWeight: 600, marginTop: 4, '& a': { color: theme.color.ink, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } } } }));
const Meta = styled.p(({ theme }) => ({ fontSize: 12, color: theme.color.muted }));
const SetName = styled.p(({ theme }) => ({ fontSize: 13, color: theme.color.muted, marginTop: 4 }));
const Price = styled.div(({ theme }) => ({ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginTop: 18, '& > span': { color: theme.color.muted, fontSize: 12 }, '& strong': { fontSize: 22, fontWeight: 650, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' } }));
const Attributes = styled.dl(({ theme }) => ({ display: 'flex', gap: 24, padding: '12px 0', margin: '12px 0 0', fontSize: 12, '& dt': { color: theme.color.muted }, '& dd': { margin: '2px 0 0' } }));
const OfferActions = styled.div(({ theme }) => ({ display: 'grid', gap: 8, marginTop: 18, '& > a': { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, fontSize: 13, color: theme.color.link } }));
