// src/app/admin/analytics/page.tsx
'use client';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
export default function AdminAnalyticsPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-display font-bold text-2xl">Analytics</h1>
      <AdminDashboard />
    </div>
  );
}
