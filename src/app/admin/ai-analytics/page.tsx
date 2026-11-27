import { Metadata } from 'next';
import AdminAiAnalyticsClient from './ai-analytics-client';

export const metadata: Metadata = {
  title: 'AI Usage, Token Consumption & Cost Analytics | Radar Admin',
  description: 'Enterprise AI cost tracking, model consumption breakdown, and cache efficiency analytics',
};

export default function AdminAiAnalyticsPage() {
  return <AdminAiAnalyticsClient />;
}
