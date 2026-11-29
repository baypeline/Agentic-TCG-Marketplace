'use client';

import { useState, type ReactNode } from 'react';
import styled from '@emotion/styled';
import { useAgentPanelStore } from '../stores/agent-panel';

export function AgentRequestButton({ prompt, children = '이 매물 상담하기', quiet = false }: { prompt: string; children?: ReactNode; quiet?: boolean }) {
  const open = useAgentPanelStore(state => state.setChatOpen);
  const [prepared, setPrepared] = useState(false);
  function prepare() {
    open(true);
    requestAnimationFrame(() => { window.dispatchEvent(new CustomEvent('tcg:agent-prompt', { detail: prompt })); setPrepared(true); });
  }
  return <><Action type="button" data-quiet={quiet || undefined} onClick={prepare}>{children}</Action><Status role="status">{prepared ? '선택한 카드 정보를 대화 입력에 넣었어요. 내용을 확인하고 전송해 주세요.' : ''}</Status></>;
}

const Action = styled.button(({ theme }) => ({ minHeight: 44, display: 'inline-flex', justifyContent: 'center', alignItems: 'center', padding: '10px 18px', fontSize: 14, fontWeight: 600, border: `1px solid ${theme.color.primary}`, borderRadius: 6, background: theme.color.primary, color: theme.color.surface, '&:hover': { background: theme.color.primaryHover }, '&[data-quiet]': { background: theme.color.surface, color: theme.color.link, borderColor: theme.color.input, '&:hover': { background: theme.color.soft } } }));
const Status = styled.span({ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' });
