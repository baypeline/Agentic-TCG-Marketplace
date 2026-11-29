import { afterEach, expect,it,vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RwaWorkspace } from '../src/features/rwa/rwa-workspace';
import { renderUI } from './render';
import { coreTradingPath } from '../src/lib/trading-proxy';
import type { RwaView } from '@tcg/contracts';
const account=vi.hoisted(()=>({ userId:'00000000-0000-4000-8000-000000000001', session:{isPending:false,isError:false,data:{user:{userId:'00000000-0000-4000-8000-000000000001'}} as {user:{userId:string}|null}|undefined,refetch:vi.fn()} }));
vi.mock('../src/features/auth/use-wallet-session',()=>({useWalletSession:()=>account.session}));
vi.mock('../src/features/auth/wallet-login',()=>({WalletLogin:()=> <button>지갑 로그인</button>}));
afterEach(()=>{account.session={isPending:false,isError:false,data:{user:{userId:account.userId}},refetch:vi.fn()};});
it('NFT 화면은 거래·인출 정보에 집중하고 반복 데이터 안내를 표시하지 않는다',()=>{
 const query=new QueryClient();
 const wallet=`0x${'1'.repeat(40)}`,id='00000000-0000-4000-8000-000000000001';
 const data:RwaView={custodyMode:'DEMO',wallet,role:'buyer',currency:'tOKRW',proceeds:'5000000000000000000',deployment:{market:`0x${'2'.repeat(40)}`,nft:`0x${'3'.repeat(40)}`},cards:[{id,name:'Eevee',imageUrl:'https://example.test/eevee.png'}],assets:[{id,inventoryItemId:id,cardVariantId:id,tokenId:'3',nftAddress:`0x${'3'.repeat(40)}`,ownerWallet:wallet,state:'ACTIVE',physicalHash:`0x${'a'.repeat(64)}`,metadataDigest:`0x${'b'.repeat(64)}`,mintTxHash:`0x${'c'.repeat(64)}`,custodyMode:'DEMO',listings:[],redemptions:[]}]};
 query.setQueryData(['rwa',account.userId],data);
 const html=renderUI(<QueryClientProvider client={query}><RwaWorkspace/></QueryClientProvider>);
 expect(html).not.toContain('합성 데이터');expect(html).not.toContain('데모 보관');expect(html).not.toContain('실물은 보관하고');expect(html).toContain('내 NFT의 보유·판매·인출 상태를 확인해요');expect(html).toContain('5 tOKRW');expect(html).toContain('eevee.png');expect(html).toContain('alt="Eevee"');
 expect(html).toContain('1. 이 NFT 판매 승인');expect(html).toContain('2. 판매 등록');expect(html).toContain('NFT 잠금을 확인했어요');expect(html).toContain('판매 가격 (tOKRW)');expect(html).not.toContain('USDC');
 query.clear();
});
it('RWA 중계는 정해진 업무 경로와 요청 ID만 허용한다',()=>{
 const id='00000000-0000-4000-8000-000000000001';
 expect(coreTradingPath('GET',['rwa'])).toBe('/api/rwa');expect(coreTradingPath('POST',['rwa','actions'])).toBe('/api/rwa/actions');
 expect(coreTradingPath('GET',['rwa','actions',id])).toBe(`/api/rwa/actions/${id}`);
 expect(coreTradingPath('POST',['rwa','mint'])).toBeNull();expect(coreTradingPath('GET',['rwa','actions','..'])).toBeNull();expect(coreTradingPath('DELETE',['rwa','actions',id])).toBeNull();
});

it('비로그인·세션 실패는 별도 안내를 제공하고 NFT 조회를 실행하지 않는다',()=>{
 const query=new QueryClient();
 account.session={isPending:false,isError:false,data:{user:null},refetch:vi.fn()};
 const signedOut=renderUI(<QueryClientProvider client={query}><RwaWorkspace/></QueryClientProvider>);
 expect(signedOut).toContain('내 NFT를 관리하려면 로그인해 주세요');
 expect(signedOut).toContain('지갑 로그인');
 expect(signedOut).toContain('href="/marketplace"');
 expect(signedOut).toContain('href="/guide"');
 expect((query.getQueryCache().getAll()[0]?.options as {enabled?:boolean})?.enabled).toBe(false);
 account.session={isPending:false,isError:true,data:undefined,refetch:vi.fn()};
 const failed=renderUI(<QueryClientProvider client={query}><RwaWorkspace/></QueryClientProvider>);
 expect(failed).toContain('로그인 상태를 확인하지 못했어요');
 expect(failed).toContain('로그인 상태 다시 확인');
 expect(failed).not.toContain('지갑 로그인');
 query.clear();
});

it('NFT 503은 일반 매물 탐색을 유지하고 NFT 조회 재시도를 안내한다',()=>{
 const query=new QueryClient({defaultOptions:{queries:{retry:false,retryOnMount:false}}});
 query.getQueryCache().build(query,{queryKey:['rwa',account.userId]}).setState({status:'error',error:new Error('NFT 동기화를 잠시 이용할 수 없어요. 잠시 후 다시 확인해 주세요.'),fetchStatus:'idle'});
 const html=renderUI(<QueryClientProvider client={query}><RwaWorkspace/></QueryClientProvider>);
 expect(html).toContain('NFT 동기화를 잠시 이용할 수 없어요');
 expect(html).toContain('NFT 정보 다시 조회');
 expect(html).toContain('일반 판매 매물은 계속 확인');
 expect(html).toContain('href="/marketplace"');
 expect(html).toContain('href="/guide"');
 query.clear();
});
