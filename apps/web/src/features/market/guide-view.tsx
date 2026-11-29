'use client';

import Link from 'next/link';
import styled from '@emotion/styled';

export function GuideView() {
  return <Guide><Intro><h1>첫 매물 제안부터 차근차근</h1><p>카드를 찾는 데에는 로그인이 필요하지 않아요.<br />마음에 드는 매물을 찾은 다음 구매를 준비해도 괜찮아요.</p><Link href="/">조건 입력하고 매물 제안받기</Link></Intro>
    <GuideSection><h2>이름과 예산으로 실제 매물을 찾아요</h2><p>찾는 카드 이름, 최대 예산, 카드 언어를 입력해 보세요. 모두 입력하지 않아도 괜찮아요. 현재 판매 중인 매물만 조건과 비교하고 판매가가 낮은 순으로 보여드려요.</p><p>제안은 조회 결과예요. 주문·예약·결제가 만들어지지 않아요. 카드 도감은 참고 자료이므로 도감에 보이는 모든 카드가 판매 중인 것은 아니에요.</p><Link href="/marketplace">판매 매물 둘러보기</Link></GuideSection>
    <GuideSection><h2>선택한 매물은 에이전트와 확인해요</h2><p>‘이 매물 에이전트와 확인’을 누르면 선택한 카드의 판본과 판매가가 대화 입력에 들어가요. 내용을 확인하고 직접 전송해 주세요. 자연어 상담에서 매물과 구매 조건을 더 살펴볼 수 있어요.</p><p>제안 화면은 입력 조건과 판매가로 매물을 정렬해요. LLM의 가치 평가나 가격 상승 예측을 의미하지 않아요.</p></GuideSection>
    <GuideSection id="purchase-preparation"><h2>구매를 결정했다면 지갑과 예산을 준비해요</h2><ol><li><strong>지갑 로그인</strong><p>브라우저 지갑으로 로그인 서명을 해요. 로그인 서명은 송금 승인이 아니에요. 모바일에서는 브라우저 지갑이 지원되는 환경이 필요해요.</p></li><li><strong>전용 지갑의 주소·잔액 확인</strong><p>로그인하면 계정의 에이전트 지갑을 준비해요. 구매 금액과 가스비에 사용할 테스트 자금이 필요해요. 현재 자동 충전은 제공하지 않으므로 테스트 자금 준비 방법은 데모 운영자의 안내를 따라 주세요.</p></li><li><strong>구매 예산 설정</strong><p>총예산과 건당 한도를 정해요. 예산 설정은 지갑 충전과 별개예요. 구매 버튼을 누르기 전에 결제 금액과 지갑 잔액을 확인해요.</p></li></ol><Link href="/agent">내 구매 준비 상태 확인</Link></GuideSection>
    <GuideSection id="demo-scope"><h2>이 서비스에서 체험할 수 있는 범위</h2><p>Maroo Testnet의 tOKRW와 시연용 데이터로 매물 제안·구매·소유 기록 반영을 체험해요. 테스트넷 토큰을 원화 실거래가로 해석하지 않아요. 구매를 진행하면 테스트넷 자산이 실제로 이동할 수 있어요.</p><p>일반 매물은 서비스 안의 보유 카드 기록으로 반영돼요. NFT 매물은 해당 NFT의 온체인 소유권 이전도 포함해요. 실물 카드의 감정·보관·배송은 제공하지 않으며, 인출은 절차를 체험하는 기능이에요.</p><p>일반 매물의 판매 수익은 거래 기록을 집계한 모의 기록이며 판매자 지갑에 자동 지급하거나 출금하지 않아요. NFT 마켓의 대금 출금은 별도 NFT 관리 화면에서 구분해요.</p></GuideSection>
    <GuideSection><h2>자료가 없거나 처리 중일 때</h2><p>조건에 맞는 매물이 없으면 예산·언어 조건을 넓히거나 카드 도감에서 이름과 판본을 확인해 보세요. 가격 자료 부족과 조회 실패는 서로 다른 상태로 표시해요.</p><p>결제 결과를 확인하지 못했다면 새 구매를 반복하지 말고 기존 거래 상태를 확인해 주세요. NFT 동기화가 지연되면 일반 매물 탐색은 유지하며 NFT 기능의 안내를 따로 표시해요.</p><Links><Link href="/activity">내 거래 기록</Link><Link href="/rwa">NFT 관리</Link><Link href="/agent/logs">화면 예시 로그 보기</Link></Links></GuideSection>
  </Guide>;
}
const Guide = styled.div({ maxWidth: 880, margin: '0 auto' });
const Intro = styled.div(({ theme }) => ({ paddingBottom: 36, '& h1': { fontSize: 'clamp(30px,3vw,42px)', fontWeight: 600, letterSpacing: '-.03em' }, '& p': { marginTop: 18, fontSize: 16, lineHeight: 1.9, color: theme.color.muted }, '& > a': { display: 'inline-flex', alignItems: 'center', minHeight: 48, padding: '10px 18px', marginTop: 24, background: theme.color.primary, color: theme.color.surface, borderRadius: 6, textDecoration: 'none', fontSize: 14, fontWeight: 600 } }));
const GuideSection = styled.section(({ theme }) => ({ borderTop: `1px solid ${theme.color.line}`, padding: '32px 0', scrollMarginTop: 160, '& h2': { fontSize: 22, fontWeight: 600, letterSpacing: '-.02em', marginBottom: 18 }, '& p': { maxWidth: 760, color: theme.color.muted, fontSize: 15, lineHeight: 1.9, marginTop: 12 }, '& a': { display: 'inline-flex', alignItems: 'center', minHeight: 44, marginTop: 16, fontSize: 14 }, '& ol': { paddingLeft: 22 }, '& li': { marginTop: 24, paddingLeft: 8 }, '& li strong': { fontSize: 16 }, '& li p': { marginTop: 6 } }));
const Links = styled.div({ display: 'flex', flexWrap: 'wrap', gap: '0 24px' });
