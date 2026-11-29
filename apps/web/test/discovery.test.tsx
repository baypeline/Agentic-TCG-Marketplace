import { afterEach, expect, it, vi } from 'vitest';
import { demoCards } from '@tcg/contracts/fixtures';
import { sameNameCards } from '../src/lib/discovery';
vi.mock('server-only', () => ({}));
import { getDiscovery } from '../src/server/discovery';

afterEach(() => vi.unstubAllGlobals());
const pikachu = demoCards[0]!;

it('연관 카드는 부분 일치 이름과 현재 카드 및 중복 UUID를 제외한다', () => {
  const other = { ...pikachu, id: '00000000-0000-4000-8000-000000000099', setCode: 'base2' };
  const rows = sameNameCards([pikachu, { ...other, name: 'Flying Pikachu' }, other, other], 'Pikachu', pikachu.id);
  expect(rows.map(card => card.id)).toEqual([other.id]);
});

it('추천 카탈로그 순서를 유지하고 참고 시세가 실패해도 카드와 탐색 링크를 유지한다', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: URL) => {
    if (url.pathname.endsWith('/prices')) return new Response('', { status: 503 });
    expect(url.searchParams.get('q')).toBe('');
    return Response.json({ items: demoCards, nextCursor: null });
  }));
  const data = await getDiscovery();
  expect(data.spotlight[0]).toMatchObject({ card: { id: pikachu.id }, prices: null, pricesFailed: true });
  expect(data.family).toHaveLength(1);
  expect(data.familyFailed).toBe(false);
});

it('주제 검색 실패를 카드가 없는 성공 응답과 구분한다', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
  const data = await getDiscovery();
  expect(data).toMatchObject({ spotlight: [], family: [], spotlightFailed: true, familyFailed: true });
});

it('랜딩의 같은 이름 카드에서도 실제 한국어판을 먼저 보여준다',()=>{
  const ko={...pikachu,id:'00000000-0000-4000-8000-000000000098',name:'피카츄',language:'KO',setCode:'SV5K'};
  expect(sameNameCards([pikachu,ko],'Pikachu').map(card=>card.id)).toEqual([ko.id,pikachu.id]);
});

it('카탈로그 발견 자료는 조회된 한국어판 순서를 유지한다', async () => {
  const cute = { ...pikachu, name: '치라미', language: 'KO', localizedNames: undefined };
  vi.stubGlobal('fetch', vi.fn(async (url: URL) => url.pathname === '/api/cards' ? Response.json({ items: [cute, demoCards[2]], nextCursor: null }) : new Response('', { status: 503 })));
  const data = await getDiscovery();
  expect(data.spotlight.map(item => item.card.id)).toEqual([cute.id, demoCards[2]!.id]);
});
