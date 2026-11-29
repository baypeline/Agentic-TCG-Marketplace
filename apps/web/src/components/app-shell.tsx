'use client';

import { useEffect, useRef, type ReactNode, type MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styled from '@emotion/styled';
import { useQuery } from '@tanstack/react-query';
import { demoStatusSchema } from '@tcg/contracts';
import { useWalletSession } from '../features/auth/use-wallet-session';
import { WalletLogin } from '../features/auth/wallet-login';
import { AgentChat } from '../features/chat/agent-chat';
import { useAgentPanelStore } from '../stores/agent-panel';

const links = [['/', '매물 제안'], ['/marketplace', '판매 매물'], ['/cards', '카드 도감'], ['/collection', '내 카드'], ['/activity', '거래 기록']] as const;
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const wallet = useWalletSession();
  const demo = useQuery({ queryKey: ['demo-status'], queryFn: async () => { const response = await fetch('/api/demo'); if (!response.ok) throw new Error('Unavailable'); return demoStatusSchema.parse(await response.json()); }, staleTime: Infinity, retry: false });
  const chatOpen = useAgentPanelStore(state => state.chatOpen);
  const setChatOpen = useAgentPanelStore(state => state.setChatOpen);
  const chatToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => { void useAgentPanelStore.persist?.rehydrate(); }, []);
  function closeChat() { setChatOpen(false); chatToggle.current?.focus({ preventScroll: true }); }
  function followLink(event: MouseEvent<HTMLElement>) {
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (chatOpen && link?.getAttribute('href')?.startsWith('/') && window.matchMedia('(max-width:899px)').matches) setChatOpen(false);
  }
  function toggleChat() {
    if (chatOpen) return closeChat();
    setChatOpen(true); requestAnimationFrame(() => document.getElementById('agent-message')?.focus({ preventScroll: true }));
  }
  return <>
    <SkipLink href={chatOpen ? '#agent-message' : '#main-content'}>{chatOpen ? '대화 입력으로 바로가기' : '본문으로 바로가기'}</SkipLink>
    <Header onClick={followLink}><DemoBar><div><span>{demo.data?.paymentChain === 'maroo' ? 'Maroo Testnet · tOKRW' : demo.data?.paymentChain === 'base-sepolia' ? 'Base Sepolia · 테스트 USDC' : '테스트넷 거래 체험'}</span><Link href="/guide">제안은 로그인 없이 · 이용 안내</Link></div></DemoBar><HeaderInner>
      <Brand href="/" aria-label="Agentic TCG 홈"><svg width="26" height="32" viewBox="0 0 30 36" fill="none" aria-hidden="true"><rect x="1" y="6" width="21" height="28" rx="2" stroke="currentColor" /><rect x="8" y="1" width="21" height="28" rx="2" fill="#B6404B" /><path d="m18.5 9 5 6-5 6-5-6 5-6Z" stroke="#FFFFFF" strokeWidth="1.5" /></svg>Agentic TCG</Brand>
      <Navigation aria-label="서비스 메뉴">{links.map(([href, label]) => <Link key={href} href={href} aria-current={(href === '/' ? pathname === '/' || pathname === '/recommendations' : pathname === href || href === '/cards' && pathname.startsWith('/cards/')) ? 'page' : undefined}>{label}</Link>)}</Navigation>
      <WalletLogin /><ChatToggle ref={chatToggle} type="button" aria-controls="agent-panel" aria-expanded={chatOpen} onClick={toggleChat}>{chatOpen ? '상담 닫기' : '에이전트 상담'}</ChatToggle>
    </HeaderInner></Header>
    <Workspace data-chat-open={chatOpen}><BrowsePane id="browse-pane" onClick={followLink}><PageFrame key={wallet.data?.user?.userId ?? 'anonymous'} id="main-content" tabIndex={-1}>{children}</PageFrame>
      <Footer><FooterIntro><strong>Agentic TCG</strong><p>원하는 카드와 조건을 잇는 거래 경험.</p></FooterIntro><FooterLinks aria-label="도움말과 관리"><Link href="/guide">이용 안내</Link><Link href="/agent">구매 준비</Link><Link href="/rwa">NFT 관리</Link></FooterLinks><Scope>테스트넷 시연 데이터가 포함돼요. 실물 카드의 보관·감정·배송은 제공하지 않아요. 일반 카드의 소유 기록과 NFT 이전은 구분됩니다. <Link href="/guide#demo-scope">체험 범위 확인</Link></Scope></Footer>
    </BrowsePane><ChatPane onClick={followLink} inert={!chatOpen} aria-hidden={!chatOpen}><AgentChat key={wallet.data?.user?.userId ?? 'anonymous'} onClose={closeChat} /></ChatPane></Workspace>
  </>;
}

const SkipLink = styled.a(({ theme }) => ({ position: 'fixed', top: -80, left: 16, zIndex: 100, padding: 12, color: theme.color.surface, background: theme.color.ink, '&:focus': { top: 8 } }));
const Header = styled.header(({ theme }) => ({ position: 'sticky', top: 0, zIndex: 20, background: theme.color.surface, borderBottom: `1px solid ${theme.color.line}` }));
const DemoBar = styled.div(({ theme }) => ({ background: theme.color.soft, '& > div': { maxWidth: 1280, margin: '0 auto', padding: '5px 32px', minHeight: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, fontSize: 11, color: theme.color.link }, '& a': { color: 'inherit', textDecoration: 'none', paddingBlock: 3 }, '@media(max-width:639px)': { '& > div': { paddingInline: 20, fontSize: 10, gap: 8 } } }));
const HeaderInner = styled.div({ maxWidth: 1280, margin: '0 auto', padding: '0 32px', minHeight: 76, display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr) auto auto', alignItems: 'center', gap: 20, '@media(max-width:1099px)': { gap: 12 }, '@media(max-width:899px)': { padding: '10px 20px 0', gridTemplateColumns: 'minmax(0,1fr) auto auto', gap: '4px 10px' } });
const Brand = styled(Link)(({ theme }) => ({ display: 'inline-flex', alignItems: 'center', gap: 9, color: theme.color.ink, fontSize: 18, fontWeight: 650, letterSpacing: '-.02em', textDecoration: 'none', whiteSpace: 'nowrap', '@media(max-width:1099px)': { fontSize: 16 }, '@media(max-width:479px)': { fontSize: 14, gap: 6, '& svg': { width: 22 } } }));
const Navigation = styled.nav(({ theme }) => ({ display: 'flex', justifyContent: 'center', alignItems: 'stretch', gap: 20, minWidth: 0, '& a': { display: 'inline-flex', alignItems: 'center', minHeight: 76, color: theme.color.muted, fontSize: 13, textDecoration: 'none', whiteSpace: 'nowrap', borderBottom: '2px solid transparent', '&[aria-current=page]': { color: theme.color.ink, borderBottomColor: theme.color.primary, fontWeight: 600 }, '&:hover': { color: theme.color.link } }, '@media(max-width:1099px)': { gap: 14, '& a': { fontSize: 12 } }, '@media(max-width:899px)': { gridRow: 2, gridColumn: '1 / -1', justifyContent: 'space-between', gap: 20, overflowX: 'auto', '& a': { minHeight: 44, fontSize: 12 } } }));
const ChatToggle = styled.button(({ theme }) => ({ minHeight: 44, padding: '8px 12px', border: `1px solid ${theme.color.input}`, borderRadius: 6, background: theme.color.surface, color: theme.color.ink, fontSize: 12, whiteSpace: 'nowrap', '&[aria-expanded=true]': { color: theme.color.link, borderColor: theme.color.primary }, '@media(max-width:479px)': { paddingInline: 8, fontSize: 11 } }));
const Workspace = styled.div(({ theme }) => ({ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 0px', alignItems: 'start', minHeight: 'calc(100dvh - 110px)', '&[data-chat-open=true]': { gridTemplateColumns: 'minmax(0,1fr) 380px' }, transition: `grid-template-columns ${theme.motion.panel} ${theme.motion.ease}`, '@media(max-width:899px)': { display: 'block', '&[data-chat-open=true] > #browse-pane': { display: 'none' } }, '@media(prefers-reduced-motion:reduce)': { transition: 'none' } }));
const BrowsePane = styled.div({ minWidth: 0, containerType: 'inline-size', containerName: 'browse' });
const ChatPane = styled.div({ minWidth: 0, width: '100%', overflow: 'hidden', visibility: 'hidden', position: 'sticky', top: 110, height: 'calc(100dvh - 110px)', '& > aside': { width: 380, height: '100%' }, '[data-chat-open=true] > &': { visibility: 'visible' }, '@media(max-width:899px)': { display: 'none', top: 142, height: 'calc(100dvh - 142px)', '[data-chat-open=true] > &': { display: 'block' }, '& > aside': { width: '100%', borderLeft: 0 } } });
const PageFrame = styled.main({ maxWidth: 1280, margin: '0 auto', padding: '40px 32px 56px', minHeight: 'calc(100svh - 320px)', '&:focus': { outline: 'none' }, '@media(max-width:639px)': { padding: '28px 20px 40px' } });
const Footer = styled.footer(({ theme }) => ({ maxWidth: 1216, margin: '0 auto', padding: '28px 0 32px', borderTop: `1px solid ${theme.color.line}`, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, width: 'calc(100% - 64px)', '@media(max-width:639px)': { width: 'calc(100% - 40px)', gridTemplateColumns: 'minmax(0,1fr)' } }));
const FooterIntro = styled.div(({ theme }) => ({ '& strong': { fontSize: 17, fontWeight: 600 }, '& p': { marginTop: 6, color: theme.color.muted, fontSize: 12 } }));
const FooterLinks = styled.nav(({ theme }) => ({ display: 'flex', justifyContent: 'end', flexWrap: 'wrap', gap: 24, '& a': { display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 13, color: theme.color.ink }, '@media(max-width:639px)': { justifyContent: 'start', gap: 20 } }));
const Scope = styled.p(({ theme }) => ({ gridColumn: '1 / -1', color: theme.color.muted, fontSize: 12, lineHeight: 1.8, maxWidth: 850, '& a': { color: theme.color.link } }));
