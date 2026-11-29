'use client';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useWalletSession } from '../auth/use-wallet-session';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import styled from '@emotion/styled';
import Link from 'next/link';
import { agentBudgetStateSchema } from '@tcg/contracts';
import { useAgentBudget } from '../auth/agent-budget-client';
import { AgentWalletStatus } from '../auth/agent-wallet-status';
import { getAgentWallet } from '../auth/wallet-client';
import { WalletLogin } from '../auth/wallet-login';
import { useAgentPanelStore } from '../../stores/agent-panel';
import { createTradingClient } from '../../lib/trading-client';
import { formatUsdc } from '../../lib/formatters';
import { parseUsdcInput, usdcDecimal } from './demo-model';
import { Button } from '../../components/ui';
import { Field, FormGrid, QuietButton, ErrorText } from './trading-ui';

type BudgetState = ReturnType<typeof agentBudgetStateSchema.parse>;
export function AgentBudgetSettings({ advanced }: { advanced: ReactNode }) {
  const session = useWalletSession();
  const current = useAgentBudget();
  const wallet = useQuery({ queryKey: ['agent-wallet', session.data?.user?.userId], queryFn: getAgentWallet, enabled: !!session.data?.user, staleTime: 15_000, retry: false });
  const [expanded, setExpanded] = useState(false), [notice, setNotice] = useState('');
  const query = useQueryClient();
  const openChat = useAgentPanelStore(state => state.setChatOpen);
  const balanceKnown = wallet.data?.balance != null;
  const funded = wallet.data?.balance != null && BigInt(wallet.data.balance) > 0n;
  const hasAddress = Boolean(wallet.data?.address ?? session.data?.user?.agentWalletAddress);
  const budgetReady = !!current.data && current.data.policy.enabled && BigInt(current.data.budget.availableAmount) > 0n && BigInt(current.data.policy.maxPerTrade) > 0n && Date.parse(current.data.policy.validUntil) > Date.now();
  function showFunding() {
    const details = document.querySelector<HTMLDetailsElement>('#agent-wallet-funding details');
    if (details) details.open = true;
  }
  return <Root><Intro><h1>구매 준비</h1><p>마음에 드는 매물을 찾았다면 지갑과 구매 한도를 확인해요. 매물 제안은 준비 없이 먼저 받을 수 있어요.</p><Link href="/recommendations">조건을 입력하고 매물 제안 받기</Link></Intro>
    {session.isPending ? <p role="status">로그인 상태를 확인하고 있어요.</p> : session.isError ? <LoginCard><h2>로그인 상태를 확인하지 못했어요</h2><p role="alert">연결 상태를 확인한 뒤 다시 조회해 주세요.</p><QuietButton onClick={() => void session.refetch()}>로그인 상태 다시 확인</QuietButton></LoginCard> : !session.data?.user ? <LoginCard><h2>구매할 때 지갑으로 로그인해요</h2><p>로그인하면 계정의 에이전트 지갑과 구매 예산을 확인할 수 있어요. 지갑 로그인은 구매나 송금을 실행하지 않아요.</p><WalletLogin /></LoginCard> : <>
      <Readiness aria-label="구매 준비 상태"><div><strong>{wallet.isError ? '지갑 상태를 다시 확인해 주세요' : wallet.isPending ? '지갑 상태 확인 중' : !hasAddress ? '에이전트 지갑 확인이 필요해요' : !balanceKnown ? '지갑 잔액을 다시 확인해 주세요' : !funded ? '다음 단계는 지갑 충전이에요' : current.isError ? '구매 예산을 다시 확인해 주세요' : current.isPending ? '구매 예산 확인 중' : !budgetReady ? '구매 한도와 허용 조건을 확인해 주세요' : '매물을 골라 구매를 요청할 수 있어요'}</strong><p>{wallet.data?.balance != null ? `지갑 잔액 ${formatUsdc(wallet.data.balance, wallet.data.currency)} · 예산과 별도로 관리해요.` : '지갑 잔액을 확인한 뒤 다음 단계를 안내해요.'}</p></div>
        {wallet.isError || (!wallet.isPending && (!hasAddress || !balanceKnown)) ? <QuietButton onClick={() => void wallet.refetch()}>지갑 다시 확인</QuietButton> : wallet.isPending ? null : !funded ? <a href="#agent-wallet-address" onClick={showFunding}>충전 주소 확인</a> : current.isError ? <QuietButton onClick={() => void current.refetch()}>예산 다시 조회</QuietButton> : current.isPending ? null : !budgetReady ? <a href={current.data?.policy.enabled && Date.parse(current.data.policy.validUntil) > Date.now() ? '#purchase-budget' : '#advanced-conditions'} onClick={() => { if (!current.data?.policy.enabled || Date.parse(current.data.policy.validUntil) <= Date.now()) setExpanded(true); }}>구매 조건 확인</a> : <Button onClick={() => { openChat(true); requestAnimationFrame(() => document.getElementById('agent-message')?.focus({ preventScroll: true })); }}>에이전트에게 구매 요청</Button>}
      </Readiness>
      <AgentWalletStatus compact />
      {notice && <p role="status">{notice}</p>}
      {current.isPending ? <p role="status">현재 구매 예산을 확인하고 있어요.</p> : current.isError ? <LoginCard><ErrorText role="alert">{current.error.message}</ErrorText><QuietButton onClick={() => void current.refetch()}>예산 다시 조회</QuietButton></LoginCard> : current.data && <>
        <BudgetOverview state={current.data} />
        <BudgetEditor key={`${current.data.policy.id}:${current.data.policy.version}`} state={current.data} owner={session.data.user} onSaved={async () => { setNotice('예산을 저장했어요. 다음 구매부터 적용됩니다.'); await query.invalidateQueries(); }} />
        <StartRow><p>에이전트 상담에서 매물과 금액을 확인한 뒤 구매를 진행해요. 지갑 잔액·남은 예산·건당 한도와 거래 가능 여부는 구매 시 다시 확인합니다.</p></StartRow>
      </>}
      <Advanced id="advanced-conditions" open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}><summary>상세 구매 조건과 실행 내역</summary><p>허용 카드, 할인 조건, 유효기간과 별도 정책을 관리할 수 있어요.</p>{expanded && advanced}</Advanced>
    </>}
  </Root>;
}

export function BudgetOverview({ state }: { state: BudgetState }) {
  const { budget, policy, currency } = state;
  return <Summary aria-label="현재 구매 예산"><SummaryHeading><h2>현재 적용 중인 예산</h2><span>{policy.enabled ? '구매 허용' : '구매 일시중지'}</span></SummaryHeading><Numbers><div><dt>남은 예산</dt><dd>{formatUsdc(budget.availableAmount, currency)}</dd></div><div><dt>건당 한도</dt><dd>{formatUsdc(policy.maxPerTrade, currency)}</dd></div><div><dt>총예산</dt><dd>{formatUsdc(policy.totalBudget, currency)}</dd></div></Numbers><Footnote>사용 완료 {formatUsdc(budget.spentAmount, currency)} · 결제 예약 {formatUsdc(budget.reservedAmount, currency)}. 지갑 잔액과 별도로 관리돼요.</Footnote></Summary>;
}
function BudgetEditor({ state, owner, onSaved }: { state: BudgetState; owner: { userId: string; agentId?: string }; onSaved(): Promise<void> }) {
  const [total, setTotal] = useState(usdcDecimal(state.policy.totalBudget, state.currency)), [per, setPer] = useState(usdcDecimal(state.policy.maxPerTrade, state.currency));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const client = useRef<ReturnType<typeof createTradingClient> | null>(null);
  async function save(event: FormEvent) {
    event.preventDefault(); setError('');
    const totalBudget = parseUsdcInput(total, state.currency), maxPerTrade = parseUsdcInput(per, state.currency);
    if (!totalBudget || !maxPerTrade || BigInt(maxPerTrade) > BigInt(totalBudget) || BigInt(maxPerTrade) > BigInt(state.signerMaxPerTrade)) { setError(`건당 한도는 총예산 이하, 최대 ${formatUsdc(state.signerMaxPerTrade, state.currency)}로 설정해 주세요.`); return; }
    if (BigInt(totalBudget) < BigInt(state.budget.spentAmount) + BigInt(state.budget.reservedAmount)) { setError('총예산은 사용 완료액과 결제 예약액의 합계 이상이어야 해요.'); return; }
    setBusy(true);
    try {
      client.current ??= createTradingClient(sessionStorage, `${owner.userId}.${owner.agentId}`);
      if (client.current.pending()) throw new Error('저장 결과를 먼저 확인해 주세요.');
      const { id, version, agentId: _, ...fields } = state.policy;
      await client.current.mutate('PUT', `policies/${id}`, { ...fields, totalBudget, maxPerTrade, expectedVersion: version });
      await onSaved();
    } catch (failure) { setError(failure instanceof Error ? failure.message : '예산을 저장하지 못했어요.'); }
    finally { setBusy(false); }
  }
  return <Editor id="purchase-budget" onSubmit={save}><h2>예산 변경</h2><fieldset disabled={busy}><FormGrid><Field id="purchase-total" label={`총예산 (${state.currency})`}><input id="purchase-total" aria-invalid={!!error} aria-describedby={error ? "purchase-budget-error" : undefined} required inputMode="decimal" value={total} onChange={e => setTotal(e.target.value)} /></Field><Field id="purchase-per" label={`건당 한도 (${state.currency})`} hint={`결제 시스템의 건당 최대 금액은 ${formatUsdc(state.signerMaxPerTrade, state.currency)}예요.`}><input id="purchase-per" aria-invalid={!!error} aria-describedby={error ? "purchase-budget-error purchase-per-hint" : "purchase-per-hint"} required inputMode="decimal" value={per} onChange={e => setPer(e.target.value)} /></Field></FormGrid>{error && <ErrorText id="purchase-budget-error" role="alert">{error}</ErrorText>}<Button type="submit">{busy ? '저장 중…' : '예산 저장'}</Button></fieldset>{client.current?.pending() && <QuietButton type="button" disabled={busy} onClick={() => { setBusy(true); void client.current!.retry().then(onSaved).catch(() => setError('저장 결과를 확인하지 못했어요. 다시 확인해 주세요.')).finally(() => setBusy(false)); }}>이전 저장 결과 확인</QuietButton>}</Editor>;
}
const Root = styled.div({ maxWidth: 1000, '& p': { lineHeight: 1.8 }, '& button': { maxWidth: '100%' } });
const Readiness = styled.div(({ theme }) => ({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px 20px', marginBottom: 32, paddingBlock: 24, borderBlock: `1px solid ${theme.color.line}`, '& strong': { fontSize: 20, fontWeight: 600 }, '& p': { fontSize: 13, color: theme.color.muted, marginTop: 4 }, '& a': { display: 'inline-flex', alignItems: 'center', minHeight: 44, color: theme.color.link, fontSize: 14 } }));
const Intro = styled.div(({ theme }) => ({ marginBottom: 28, '& h1': { fontSize: 34, fontWeight: 600, letterSpacing: '-.03em' }, '& > a': { display: 'inline-flex', alignItems: 'center', minHeight: 44, marginTop: 12, fontSize: 14 }, '& p': { marginTop: 10, color: theme.color.muted, fontSize: 15 } }));
const LoginCard = styled.section(({ theme }) => ({ padding: '28px 0', '& h2': { fontSize: 20 }, '& p': { margin: '12px 0 20px', color: theme.color.muted } }));
const Summary = styled.section(({ theme }) => ({ padding: '24px 0', borderBlock: `1px solid ${theme.color.line}` }));
const SummaryHeading = styled.div(({ theme }) => ({ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between', '& h2': { fontSize: 19 }, '& span': { color: theme.color.muted, fontSize: 13 } }));
const Numbers = styled.dl({ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 20, marginTop: 24, '& dt': { fontSize: 13 }, '& dd': { margin: '8px 0 0', fontSize: 'clamp(18px,2vw,26px)', fontWeight: 600, overflowWrap: 'anywhere' }, '@media(max-width:479px)': { gridTemplateColumns: 'minmax(0,1fr)', gap: 16, '& > div': { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }, '& dd': { margin: 0, textAlign: 'right', fontSize: 20 } } });
const Footnote = styled.p(({ theme }) => ({ marginTop: 18, fontSize: 13, color: theme.color.muted }));
const Editor = styled.form({ scrollMarginTop: 24, padding: '24px 0', '& h2': { fontSize: 19, marginBottom: 20 }, '& fieldset': { border: 0, padding: 0, margin: 0, minWidth: 0 }, '& button': { marginTop: 20 }, '@media(max-width:639px)': { '& button[type=submit]': { width: '100%' } } });
const StartRow = styled.div(({ theme }) => ({ paddingBottom: 12, '& p': { fontSize: 13, color: theme.color.muted, marginTop: 12 } }));
const Advanced = styled.details(({ theme }) => ({ marginTop: 24, borderTop: `1px solid ${theme.color.line}`, '& > summary': { minHeight: 56, paddingBlock: 16, cursor: 'pointer', fontWeight: 600 }, '& > p': { color: theme.color.muted, fontSize: 14, marginBottom: 20 } }));
