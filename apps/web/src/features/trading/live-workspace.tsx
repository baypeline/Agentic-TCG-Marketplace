'use client';
import type { Currency } from '@tcg/contracts/payment-profile';
import { useWalletSession } from '../auth/use-wallet-session';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import styled from '@emotion/styled';
import { rwaViewSchema, demoStatusSchema, agentBudgetStateSchema, agentRunSchema, buyOrderSchema, cardVariantSchema, inventoryItemSchema, listingSchema, spendingPolicySchema, tradeSchema, type AgentRun, type BuyOrder, type CardVariant, type InventoryItem, type Listing, type SpendingPolicy, type Trade } from '@tcg/contracts';
import { Button } from '../../components/ui';
import { CardImage } from '../../components/card-image';
import { formatUsdc, getCardDisplayName } from '../../lib/formatters';
import { createTradingClient } from '../../lib/trading-client';
import { parseUsdcInput, usdcDecimal } from './demo-model';
import { LiveTradingStatus } from './live-status';
import { LiveCollection } from './live-collection';
import { AgentBudgetSettings } from './agent-budget-settings';
import { WalletLogin } from '../auth/wallet-login';
import { Actions, EmptyRows, ErrorText, Field, FormGrid, QuietButton, RecordTable, ResultNote, Section, StateBadge } from './trading-ui';

type Mode = 'agent' | 'marketplace' | 'collection' | 'activity';
type Identity = { userId: string; agentId?: string; currency?: Currency; rwaAvailable?: boolean };
type Data = { chatPolicyId?: string; me: Identity; policies: SpendingPolicy[]; runs: AgentRun[]; orders: BuyOrder[]; items: InventoryItem[]; listings: Listing[]; trades: Trade[]; cards: CardVariant[]; matches: { id: string; status: string }[] };
type Mutate = (method: string, path: string, input?: unknown) => Promise<void>;
const titles: Record<Mode, string> = { agent: '상세 구매 조건', marketplace: '내 판매 매물', collection: '내 카드', activity: '거래 기록' };
const descriptions: Record<Mode, string> = { agent: '허용할 카드와 구매 조건을 조정하고 실행 내역을 확인해요.', marketplace: '등록한 매물의 판매 상태를 확인하고 관리해요.', collection: '구매한 카드를 확인하고, 판매할 카드의 가격을 정해요.', activity: '주문과 결제, 완료된 구매·판매 기록을 확인해요.' };
async function read(path: string): Promise<unknown> {
  const response = await fetch(`/api/trading/${path}`, { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : data.error?.message ?? '상태를 조회하지 못했습니다.');
  return data;
}
// NFT 보조 조회는 이 필수 데이터 경로에서 분리해 일반 거래를 가리지 않는다.
export async function loadPrivateTradingData(mode: Mode): Promise<Data> {
  const me = await read('me') as Identity;
  const demoResponse = await fetch('/api/demo', { cache: 'no-store' });
  if (!demoResponse.ok) throw new Error('현재 결제 통화를 확인하지 못했어요.');
  const demo = demoStatusSchema.parse(await demoResponse.json());
  me.currency = demo.currency;
  me.rwaAvailable = demo.rwaEnabled && me.rwaAvailable !== false;
  const [items, listings, policies, runs, orders, trades, matches] = await Promise.all([
    read('inventory'), read('listings'), me.agentId ? read('policies') : [], me.agentId ? read('sessions') : [], me.agentId ? read('buy-orders') : [], read('trades'), me.agentId ? read('matches') : [],
  ]);
  const budgetResponse = mode === 'agent' ? await fetch('/api/agent-budget', { cache: 'no-store' }) : null;
  if (budgetResponse && !budgetResponse.ok) throw new Error('현재 구매 정책을 확인하지 못했어요.');
  const chatPolicyId = budgetResponse ? agentBudgetStateSchema.parse(await budgetResponse.json()).policy.id : undefined;
  const inventory = inventoryItemSchema.array().parse(items), offers = listingSchema.array().parse(listings);
  const cardIds = [...new Set([...inventory, ...offers].map(item => item.cardVariantId))];
  const cards = await Promise.all(cardIds.map(async id => cardVariantSchema.parse(await read(`cards/${id}`))));
  return { chatPolicyId, me, items: inventory, listings: offers, policies: spendingPolicySchema.array().parse(policies), runs: agentRunSchema.array().parse(runs), orders: buyOrderSchema.array().parse(orders), trades: tradeSchema.array().parse(trades), cards, matches: matches as Data['matches'] };
}
export function LiveTradingWorkspace({ mode, mine = false }: { mode: Mode; mine?: boolean }) {
  const session = useWalletSession();
  if (mode === 'agent') return <AgentBudgetSettings advanced={<AdvancedTradingWorkspace mode="agent" />} />;
  if (session.isPending) return <div><WorkspaceHeading><div><h1>{titles[mode]}</h1><p>{descriptions[mode]}</p></div></WorkspaceHeading><ResultNote role="status">로그인 상태를 확인하고 있어요.</ResultNote></div>;
  if (session.isError) return <div><WorkspaceHeading><div><h1>{titles[mode]}</h1><p>{descriptions[mode]}</p></div></WorkspaceHeading><Section><h2>로그인 상태를 확인하지 못했어요</h2><ErrorText role="alert">연결 상태를 확인한 뒤 다시 조회해 주세요. 기존 거래 기록은 변경되지 않아요.</ErrorText><Actions><QuietButton onClick={() => void session.refetch()}>로그인 상태 다시 확인</QuietButton><Link href="/recommendations">로그인 없이 매물 제안 받기</Link></Actions></Section></div>;
  if (!session.data?.user) return <div><WorkspaceHeading><div><h1>{titles[mode]}</h1><p>{descriptions[mode]}</p></div></WorkspaceHeading><Section><h2>내 기록을 보려면 로그인해 주세요</h2><ResultNote>개인 보유 카드와 거래 기록은 지갑 로그인 후 확인할 수 있어요. 매물 제안은 로그인 없이 먼저 받아볼 수 있어요.</ResultNote><Actions><WalletLogin /><Link href="/recommendations">매물 제안 먼저 받기</Link></Actions></Section></div>;
  return <AdvancedTradingWorkspace mode={mode} mine={mine} />;
}
function AdvancedTradingWorkspace({ mode, mine = false }: { mode: Mode; mine?: boolean }) {
  const [data, setData] = useState<Data | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const client = useRef<ReturnType<typeof createTradingClient> | null>(null);
  const inflight = useRef(false), mounted = useRef(true);
  const rwa = useQuery({ queryKey: ['private-workspace-rwa', data?.me.userId], enabled: !!data?.me.rwaAvailable && mode === 'collection', queryFn: async () => rwaViewSchema.parse(await read('rwa')), retry: false, staleTime: 15_000 });
  const rwaIds = new Set([...(rwa.data?.assets.map(asset => asset.inventoryItemId) ?? []), ...(data?.listings.filter(listing => listing.rwa).map(listing => listing.inventoryItemId) ?? [])]);
  const load = useCallback(async () => {
    const next = await loadPrivateTradingData(mode);
    if (!client.current) client.current = createTradingClient(sessionStorage, `${next.me.userId}.${next.me.agentId ?? 'seller'}`);
    if (mounted.current) setData(next);
  }, [mode]);
  useEffect(() => {
    mounted.current = true;
    const refresh = () => { void load().catch(failure => { if (mounted.current) setError(failure.message); }); };
    refresh();
    window.addEventListener('tcg:purchase-completed', refresh);
    return () => { mounted.current = false; window.removeEventListener('tcg:purchase-completed', refresh); };
  }, [load]);
  async function run(work: () => Promise<unknown>, refreshed = false) {
    if (inflight.current) return;
    inflight.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const result = await work();
      setNotice(refreshed ? '최신 거래 상태를 확인했어요.' : result === null ? '조건에 맞는 매물이 없습니다. 새 탐색은 새 요청으로 진행할 수 있어요.' : '요청한 변경을 완료했어요. 아래에서 결과를 확인해 주세요.');
      await load();
    } catch (failure) { setError(failure instanceof Error ? failure.message : '변경 결과를 확인하지 못했어요. 다시 확인해 주세요.'); }
    finally { inflight.current = false; if (mounted.current) setBusy(false); }
  }
  const mutate: Mutate = async (method, path, input) => { await run(() => client.current!.mutate(method, path, input)); };
  const unresolved = Boolean(client.current?.pending());
  const currency = data?.me.currency ?? 'USDC';
  const cardName = (id: string) => { const card = data?.cards.find(card => card.id === id); return card ? getCardDisplayName(card) : '카드 상세에서 확인'; };
  return <div>
    <WorkspaceHeading><div><h1>{titles[mode]}</h1><p>{descriptions[mode]}</p></div><QuietButton disabled={busy} onClick={() => void run(load, true)}>새로고침</QuietButton></WorkspaceHeading>
    
    {error && <ErrorText role="alert">{error}</ErrorText>}{notice && <ResultNote role="status">{notice}</ResultNote>}
    {busy && <ResultNote role="status">변경 결과를 확인하고 있어요.</ResultNote>}
    {unresolved && <Section><h2>이전 요청 확인 필요</h2><ResultNote>처리 결과를 아직 확인하지 못한 변경이 있어요. 다른 작업을 시작하기 전에 이전 결과를 확인해 주세요. 이 확인으로 새 결제나 서명을 만들지 않아요.</ResultNote><QuietButton disabled={busy} onClick={() => void run(() => client.current!.retry())}>이전 처리 결과 확인</QuietButton></Section>}
    {!data && !error && <ResultNote role="status">거래 정보를 불러오고 있어요.</ResultNote>}
    {data && mode === 'collection' && rwa.isError && <ResultNote role="status">NFT 정보를 불러오지 못했어요. 일반 카드와 거래 기록은 계속 확인할 수 있어요. NFT 판매·인출은 NFT 관리에서 다시 확인해 주세요. <QuietButton onClick={() => void rwa.refetch()}>NFT 정보 다시 조회</QuietButton></ResultNote>}
    {data && <fieldset disabled={busy || unresolved} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      {mode === 'agent' && (data.me.agentId ? <PolicyAndRuns currency={currency} data={data} mutate={mutate} /> : <ResultNote>구매자 계정에서 거래 정책을 관리할 수 있어요.</ResultNote>)}
      {mode === 'collection' && <LiveCollection items={data.items} cards={data.cards} renderSale={item => rwaIds.has(item.id) ? <Link href="/rwa">NFT 관리에서 판매·인출하기</Link> : <AmountForm currency={currency} id={item.id} label={`판매 가격 (${currency})`} button="고정가 매물 등록" submit={amount => mutate('POST', 'listings', { inventoryItemId: item.id, price: amount })} />} />}
      {mode === 'marketplace' && <Section><h2>{mine ? '내 판매 매물' : '판매 중인 매물'}</h2>{!data.listings.filter(row => !mine || row.sellerId === data.me.userId).length && <><EmptyRows text="등록한 판매 매물이 없어요. 내 카드에서 판매할 카드를 선택해 주세요." /><Actions><Link href="/collection">판매할 카드 선택</Link><Link href="/marketplace">판매 매물 둘러보기</Link></Actions></>}{data.listings.filter(row => !mine || row.sellerId === data.me.userId).map(listing => <ListingRow key={listing.id}><ListingArtwork href={`/cards/${listing.cardVariantId}`} aria-label={`${cardName(listing.cardVariantId)} 상세 보기`}>{data.cards.find(card => card.id === listing.cardVariantId) && <CardImage card={data.cards.find(card => card.id === listing.cardVariantId)!} variant="thumbnail" />}</ListingArtwork><div><h3><Link href={`/cards/${listing.cardVariantId}`}>{cardName(listing.cardVariantId)}</Link> · {formatUsdc(listing.price, currency)}</h3>{listing.sellerId === data.me.userId ? <QuietButton onClick={() => void mutate('DELETE',`listings/${listing.id}`)}>매물 등록 취소</QuietButton> : data.me.agentId ? <><AmountForm currency={currency} id={listing.id} label={`최대 구매 가격 (${currency})`} initial={usdcDecimal(listing.price, currency)} button="이 매물 예약" submit={maxPrice => mutate('POST','purchases/fixed/quote',{ listingId: listing.id, maxPrice })} /><AmountForm currency={currency} id={`order-${listing.id}`} label={`지정가 주문 상한 (${currency})`} button="지정가 주문 등록" expires submit={(maxPrice, expiresAt) => mutate('POST','buy-orders',{ cardVariantId: listing.cardVariantId, maxPrice, expiresAt })} /></> : <ResultNote>구매자 계정에서 주문·예약할 수 있어요.</ResultNote>}</div></ListingRow>)}{data.me.agentId && <MarketQuote currency={currency} key={data.cards.map(card => card.id).join(',')} cards={data.cards} mutate={mutate} />}</Section>}
      {mode === 'activity' && <>
        {data.me.agentId && <Section><h2>구매 주문</h2>{!data.orders.length && <><EmptyRows text="등록한 구매 주문이 없어요. 원하는 카드와 예산으로 매물을 먼저 찾아보세요." /><Link href="/recommendations">매물 제안 받기</Link></>}{data.orders.map(order => <Section key={order.id}><h3><Link href={`/cards/${order.cardVariantId}`}>{cardName(order.cardVariantId)}</Link> · {formatUsdc(order.maxPrice, currency)} · <StateBadge status={order.status} /></h3><Actions>{order.status === 'ACTIVE' && <><QuietButton onClick={() => void mutate('POST',`buy-orders/${order.id}/match`)}>새 매칭 탐색</QuietButton><QuietButton onClick={() => void mutate('POST',`buy-orders/${order.id}/pause`)}>주문 일시중지</QuietButton></>}{order.status === 'MATCH_PENDING' && <QuietButton onClick={() => void mutate('POST',`buy-orders/${order.id}/pause`)}>결제 보류</QuietButton>}{order.status === 'PAUSED' && <QuietButton onClick={() => void mutate('POST',`buy-orders/${order.id}/resume`)}>주문 재개</QuietButton>}{['ACTIVE','PAUSED','MATCH_PENDING'].includes(order.status) && <QuietButton onClick={() => void mutate('POST',`buy-orders/${order.id}/cancel`)}>주문 취소</QuietButton>}</Actions></Section>)}</Section>}
        <Section><h2>결제 전 예약</h2>{!data.matches.some(match => match.status === 'RESERVED') && <ResultNote>결제를 기다리는 예약이 없어요.</ResultNote>}{data.matches.filter(match => match.status === 'RESERVED').map(match => <Actions key={match.id}><span>예약 #{match.id.slice(-6)}</span><QuietButton onClick={() => void mutate('DELETE',`quotes/${match.id}`)}>예약 취소</QuietButton></Actions>)}<ResultNote>제출했거나 확인 중인 결제는 기존 처리 결과를 기다려요. 이 화면에서 다시 결제하지 않아요.</ResultNote></Section>
        {!data.trades.length && <ResultNote>완료된 구매·판매 기록이 아직 없어요. <Link href="/marketplace">판매 매물 둘러보기</Link></ResultNote>}<RecordTable label="완료 거래" headings={['거래','구분','금액','완료 시각']}>{data.trades.map(trade => <tr key={trade.id}><td data-label="거래">#{trade.id.slice(-6)}</td><td data-label="구분">{trade.buyerId === data.me.userId ? '구매' : '판매'}</td><td data-label="금액">{formatUsdc(trade.price, currency)}</td><td data-label="완료 시각">{new Date(trade.completedAt).toLocaleString('ko-KR')}</td></tr>)}</RecordTable>
      </>}
    </fieldset>}
    {(mode === 'agent' || mode === 'activity') && <LiveTradingStatus key={`${notice}-${data?.runs.length}`} />}
  </div>;
}
function AmountForm({ currency, id, label, button, initial = '', expires = false, submit }: { currency: Currency; id: string; label: string; button: string; initial?: string; expires?: boolean; submit(amount: string, expiresAt?: string): Promise<void> }) {
  const [value, setValue] = useState(initial), [until, setUntil] = useState(''), [error, setError] = useState('');
  function save(event: FormEvent) {
    event.preventDefault(); const amount = parseUsdcInput(value, currency);
    if (!amount) { setError(`0보다 큰 금액을 ${currency === 'tOKRW' ? 18 : 6}자리 이내로 입력해 주세요.`); return; }
    if (expires && !/^\d{4}-\d{2}-\d{2}$/.test(until)) { setError('주문 유효 날짜를 선택해 주세요.'); return; }
    setError(''); void submit(amount, expires ? `${until}T23:59:59.000Z` : undefined);
  }
  return <AmountFormRoot onSubmit={save}><AmountFields data-expires={expires}><Field id={`amount-${id}`} label={label} error={error}><input id={`amount-${id}`} required inputMode="decimal" value={value} onChange={e => setValue(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `amount-${id}-error` : undefined} /></Field>{expires && <Field id={`until-${id}`} label="주문 유효 날짜 (UTC 마지막 시각)"><input id={`until-${id}`} type="date" required value={until} onChange={e => setUntil(e.target.value)} /></Field>}</AmountFields><Button type="submit">{button}</Button></AmountFormRoot>;
}

function MarketQuote({ currency, cards, mutate }: { currency: Currency; cards: CardVariant[]; mutate: Mutate }) {
  const [id, setId] = useState(cards[0]?.id ?? '');
  return <Section><h2>시장가 예약</h2><Field id="market-card" label="카드"><select id="market-card" value={id} onChange={e => setId(e.target.value)}>{cards.map(card => <option key={card.id} value={card.id}>{getCardDisplayName(card)}</option>)}</select></Field>{id && <AmountForm currency={currency} id="market" label={`최대 구매 가격 (${currency})`} button="최적 매물 탐색·예약" submit={maxPrice => mutate('POST','purchases/market/quote',{ cardVariantId: id, maxPrice })} />}</Section>;
}
function PolicyAndRuns({ currency, data, mutate }: { currency: Currency; data: Data; mutate: Mutate }) {
  const [selected, setSelected] = useState(data.chatPolicyId ?? data.policies[0]?.id ?? '');
  const policy = data.policies.find(policy => policy.id === selected);
  return <>
    <Section><h2>구매 승인 정책</h2><Field id="select-policy" label="편집할 정책"><select id="select-policy" value={selected} onChange={e => setSelected(e.target.value)}><option value="">새 정책 만들기</option>{data.policies.map(policy => <option key={policy.id} value={policy.id}>정책 #{policy.id.slice(-6)} · v{policy.version}</option>)}</select></Field><PolicyEditor currency={currency} key={`${policy?.id}:${policy?.version}`} policy={policy} cards={data.cards} mutate={mutate} /></Section>
    <details><summary>수동 주문 실행 관리</summary><Section><h2>수동 거래 허용</h2><ResultNote>선택한 정책으로 주문 재개·카드 예약을 허용합니다. LLM은 실행하지 않으며 자동 구매·서명·지급은 발생하지 않습니다. 중단해도 기존 미제출 예약은 원래 만료 시간까지 유지됩니다.</ResultNote>{data.policies.filter(policy => policy.enabled).map(policy => <QuietButton key={policy.id} disabled={data.runs.some(run => run.status === 'RUNNING')} onClick={() => void mutate('POST','sessions',{ policyId: policy.id, instruction: '사용자 수동 거래 검증' })}>정책 #{policy.id.slice(-6)}로 거래 허용</QuietButton>)}{data.runs.filter(run => run.status === 'RUNNING').map(run => <Actions key={run.id}><span>실행 #{run.id.slice(-6)}</span><QuietButton onClick={() => void mutate('POST',`sessions/${run.id}/stop`)}>거래 실행 중단</QuietButton></Actions>)}</Section></details>
  </>;
}
function PolicyEditor({ currency, policy, cards, mutate }: { currency: Currency; policy?: SpendingPolicy; cards: CardVariant[]; mutate: Mutate }) {
  const [total, setTotal] = useState(policy ? usdcDecimal(policy.totalBudget, currency) : ''), [per, setPer] = useState(policy ? usdcDecimal(policy.maxPerTrade, currency) : ''), [discount, setDiscount] = useState(policy?.minDiscountPercent === undefined ? '' : String(policy.minDiscountPercent)), [until, setUntil] = useState(policy?.validUntil.slice(0,10) ?? ''), [enabled, setEnabled] = useState(policy?.enabled ?? false), [allowed, setAllowed] = useState(policy?.allowedCardVariantIds ?? []), [error, setError] = useState('');
  function save(event: FormEvent) {
    event.preventDefault(); const totalBudget = parseUsdcInput(total, currency), maxPerTrade = parseUsdcInput(per, currency);
    if (!totalBudget || !maxPerTrade || BigInt(maxPerTrade) > BigInt(totalBudget)) { setError(`총예산과 건당 한도를 확인해 주세요. 금액은 ${currency === 'tOKRW' ? 18 : 6}자리까지 입력하고 건당 한도는 총예산 이하여야 합니다.`); return; }
    if (discount !== '' && (!Number.isFinite(Number(discount)) || Number(discount) < 0 || Number(discount) > 100)) { setError('할인율은 0~100 사이로 입력해 주세요.'); return; }
    setError(''); const input = { enabled, totalBudget, maxPerTrade, validUntil: policy && policy.validUntil.slice(0,10) === until ? policy.validUntil : `${until}T23:59:59.000Z`, ...(discount === '' ? {} : { minDiscountPercent: Number(discount) }), ...(allowed.length ? { allowedCardVariantIds: allowed } : {}) };
    void mutate(policy ? 'PUT' : 'POST', policy ? `policies/${policy.id}` : 'policies', { ...input, ...(policy ? { expectedVersion: policy.version } : {}) });
  }
  return <form onSubmit={save}><FormGrid><Field id="live-budget" label={`총예산 (${currency})`}><input id="live-budget" required inputMode="decimal" value={total} onChange={e => setTotal(e.target.value)} /></Field><Field id="live-per" label={`건당 한도 (${currency})`}><input id="live-per" required inputMode="decimal" value={per} onChange={e => setPer(e.target.value)} /></Field></FormGrid><details><summary style={{ minHeight: 48, paddingBlock: 14, cursor: 'pointer' }}>할인 조건·유효기간·허용 카드</summary><FormGrid><Field id="live-discount" label="최소 할인율 (%)" hint="비워두면 가격 상한만 검사합니다. 입력하면 유효한 실제 적정가가 필요합니다."><input id="live-discount" inputMode="decimal" value={discount} onChange={e => setDiscount(e.target.value)} /></Field><Field id="live-until" label="정책 유효 날짜 (UTC)"><input id="live-until" required type="date" value={until} onChange={e => setUntil(e.target.value)} /></Field></FormGrid>
    <Section><h3>허용 카드</h3><ResultNote>선택하지 않으면 카드 제한을 두지 않습니다. 기존에 허용한 카드는 현재 매물에 없어도 유지됩니다.</ResultNote>{cards.map(card => <label key={card.id} style={{ display: 'block', minHeight: 44 }}><input type="checkbox" checked={allowed.includes(card.id)} onChange={e => setAllowed(e.target.checked ? [...allowed,card.id] : allowed.filter(id => id !== card.id))} /> {getCardDisplayName(card)}</label>)}<label style={{ display: 'block', minHeight: 44 }}><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} /> 이 정책으로 거래 허용</label></Section></details>{error && <ErrorText role="alert">{error}</ErrorText>}<Button type="submit">{policy ? '정책 수정 저장' : '새 정책 저장'}</Button>
  </form>;
}

const WorkspaceHeading = styled.div(({ theme }) => ({ display: 'flex', alignItems: 'flex-start', flexWrap: 'wrap', justifyContent: 'space-between', gap: 20, paddingBottom: 28, borderBottom: `1px solid ${theme.color.line}`, '& h1': { fontSize: 30, fontWeight: 600, letterSpacing: '-.03em' }, '& p': { margin: '10px 0 0', fontSize: 14, lineHeight: 1.8, color: theme.color.muted }, '& > button': { flexShrink: 0 }, '@container browse (max-width:500px)': { gap: 12, '& h1': { fontSize: 26 } } }));
const AmountFormRoot = styled.form({ display: 'grid', gap: 16, justifyItems: 'start', '& > div': { width: '100%' } });
const AmountFields = styled.div({ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 20, '&[data-expires=true]': { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }, '@container browse (max-width:650px)': { '&[data-expires=true]': { gridTemplateColumns: 'minmax(0,1fr)' } } });

const ListingRow = styled.article(({ theme }) => ({ display: 'grid', gridTemplateColumns: '100px minmax(0,1fr)', gap: 24, paddingBlock: 24, borderBottom: `1px solid ${theme.color.line}`, alignItems: 'start', '& h3': { fontSize: 18, marginBottom: 16, fontWeight: 600 }, '& h3 a': { color: theme.color.ink, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }, '@media(max-width:479px)': { gridTemplateColumns: '72px minmax(0,1fr)', gap: 16 } }));
const ListingArtwork = styled(Link)({ display: 'block', width: '100%' });
