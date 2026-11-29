'use client';

import { useId } from 'react';
import Form from 'next/form';
import { useFormStatus } from 'react-dom';
import styled from '@emotion/styled';
import type { Currency } from '@tcg/contracts/payment-profile';
import type { OfferConditions } from '../../lib/public-market';

export function ConditionForm({ currency, initial, compact = false }: { currency?: Currency; initial?: Partial<OfferConditions>; compact?: boolean }) {
  const id = useId();
  return <Search action="/recommendations" aria-label="매물 제안 조건" data-compact={compact || undefined}>
    {currency && <input type="hidden" name="currency" value={currency} />}
    {initial?.cardId && <input type="hidden" name="card" value={initial.cardId} />}
    <Fields><Field><label htmlFor={`${id}-query`}>찾는 카드</label><input id={`${id}-query`} name="q" defaultValue={initial?.query ?? ''} placeholder="예: 치라미, 피카츄" maxLength={200} autoComplete="off" /></Field>
    <Field><label htmlFor={`${id}-budget`}>최대 예산{currency ? ` (${currency})` : ''}</label><input id={`${id}-budget`} name="budget" defaultValue={initial?.budget ?? ''} placeholder="제한 없음" inputMode="decimal" maxLength={29} aria-describedby={`${id}-note`} /></Field>
    <Field><label htmlFor={`${id}-language`}>카드 언어</label><select id={`${id}-language`} name="language" defaultValue={initial?.language ?? ''}><option value="">전체 언어</option><option value="KO">한국어판</option><option value="EN">영어판</option><option value="JA">일본어판</option></select></Field></Fields>
    <Submit /><Note id={`${id}-note`}>이름과 예산은 비워도 괜찮아요. 조건 조회만 진행하며 로그인·예약·결제가 필요하지 않아요.</Note>
  </Search>;
}
function Submit() { const { pending } = useFormStatus(); return <SubmitButton type="submit" disabled={pending}>{pending ? '매물을 찾고 있어요…' : '조건에 맞는 매물 제안받기'}<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></SubmitButton>; }

const Search = styled(Form)(({ theme }) => ({ marginTop: 30, borderTop: `1px solid ${theme.color.line}`, paddingTop: 24, '&[data-compact]': { marginTop: 0, borderTop: 0, paddingTop: 0 } }));
const Fields = styled.div({ display: 'grid', gridTemplateColumns: '1.2fr 1fr .85fr', gap: 14, '@container browse (max-width:600px)': { gridTemplateColumns: '1fr 1fr', '& > div:first-of-type': { gridColumn: '1 / -1' } } });
const Field = styled.div(({ theme }) => ({ minWidth: 0, '& label': { display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8 }, '& input,& select': { width: '100%', minWidth: 0, height: 50, padding: '10px 12px', border: `1px solid ${theme.color.input}`, borderRadius: 6, background: theme.color.surface, color: theme.color.ink, fontSize: 15 }, '& input::placeholder': { color: theme.color.muted } }));
const SubmitButton = styled.button(({ theme }) => ({ marginTop: 18, minHeight: 52, width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 18px', border: 0, borderRadius: 6, background: theme.color.primary, color: theme.color.surface, fontSize: 15, fontWeight: 600, '&:hover:not(:disabled)': { background: theme.color.primaryHover }, '&:disabled': { opacity: .65 } }));
const Note = styled.p(({ theme }) => ({ marginTop: 12, color: theme.color.muted, fontSize: 12, lineHeight: 1.8 }));
