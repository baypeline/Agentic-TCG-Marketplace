import { expect, it, vi } from 'vitest';
import { renderUI } from './render';
import { AppShell } from '../src/components/app-shell';

const route = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname, useRouter: () => ({ refresh: vi.fn() }) }));

it('첫 화면에서도 매물 제안과 실제 판매 매물을 구분하고 상담은 닫혀 있다', () => {
  route.pathname = '/';
  const html = renderUI(<AppShell>랜딩 콘텐츠</AppShell>);
  expect(html).toContain('aria-label="서비스 메뉴"');
  expect(html).toContain('href="/marketplace"');
  expect(html).toContain('매물 제안');
  expect(html).toContain('카드 도감');
  expect(html).toContain('href="/cards"');
  expect(html).toContain('data-chat-open="false"');
  expect(html).toContain('aria-expanded="false"');
  expect(html).toContain('inert="" aria-hidden="true"');
  expect(html).toContain('랜딩 콘텐츠');
});

it('서비스 화면에는 현재 위치를 구분하는 탐색 메뉴를 제공한다', () => {
  route.pathname = '/collection';
  const html = renderUI(<AppShell>보유 카드</AppShell>);
  expect(html).toContain('aria-label="서비스 메뉴"');
  expect(html).toMatch(/href="\/collection"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/collection"/);
  expect(html).toContain('href="/marketplace"');
});
