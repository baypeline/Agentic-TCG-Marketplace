import type { CardVariant, Listing } from '@tcg/contracts';
import type { Currency } from '@tcg/contracts/payment-profile';
import { getCardDisplayName } from './formatters';

export interface PublicOffer { listing: Listing; card: CardVariant }
export interface MarketSnapshot {
  offers: PublicOffer[];
  currency: Currency;
  fetchedAt: string;
  unavailableCards: number;
}
export interface OfferConditions { query: string; budget: string; language: string; cardId: string }

export function parseOfferBudget(value: string, currency: Currency): string | null {
  const decimals = currency === 'tOKRW' ? 18 : 6;
  if (!new RegExp(`^\\d{1,9}(\\.\\d{1,${decimals}})?$`).test(value.trim())) return null;
  const [whole, fraction = ''] = value.trim().split('.');
  const amount = BigInt(whole!) * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, '0'));
  return amount > 0n ? amount.toString() : null;
}

export function selectOffers(offers: PublicOffer[], conditions: OfferConditions, currency: Currency) {
  const maximum = conditions.budget ? parseOfferBudget(conditions.budget, currency) : undefined;
  if (maximum === null) return [];
  const query = conditions.query.trim().normalize('NFKC').toLocaleLowerCase('ko-KR');
  return offers.filter(({ listing, card }) => listing.status === 'ACTIVE'
    && (!conditions.cardId || card.id === conditions.cardId)
    && (!conditions.language || card.language === conditions.language)
    && (maximum === undefined || BigInt(listing.price) <= BigInt(maximum))
    && (!query || `${getCardDisplayName(card)} ${card.name} ${card.setCode} ${card.cardNumber}`.normalize('NFKC').toLocaleLowerCase('ko-KR').includes(query)))
    .sort((a, b) => BigInt(a.listing.price) < BigInt(b.listing.price) ? -1 : BigInt(a.listing.price) > BigInt(b.listing.price) ? 1 : a.listing.id.localeCompare(b.listing.id));
}

export function uniqueCardOffers(offers: PublicOffer[], limit: number) {
  const seen = new Set<string>();
  return offers.filter(offer => { if (seen.has(offer.card.id)) return false; seen.add(offer.card.id); return true; }).slice(0, limit);
}

export function offerConversation(offer: PublicOffer, currency: Currency) {
  return `이 실제 매물을 살펴보고 구매 조건을 함께 확인해 주세요. 아직 예약이나 결제를 실행하지 마세요. ${JSON.stringify({ listingId: offer.listing.id, cardId: offer.card.id, name: getCardDisplayName(offer.card), setCode: offer.card.setCode, cardNumber: offer.card.cardNumber, language: offer.card.language, price: offer.listing.price, currency })}`;
}
