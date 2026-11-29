import type { Metadata } from 'next';
import { GuideView } from '../../features/market/guide-view';
export const metadata: Metadata = { title: '이용 안내' };
export default function GuidePage() { return <GuideView />; }
