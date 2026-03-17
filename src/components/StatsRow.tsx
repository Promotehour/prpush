'use client';

import type { Stats } from '@/types';

interface StatCardProps {
  label: string;
  value: number;
  color: string;
  bgColor: string;
}

function StatCard({ label, value, color, bgColor }: StatCardProps) {
  return (
    <div
      className="rounded-lg p-4 border"
      style={{ backgroundColor: '#161616', borderColor: '#262626' }}
    >
      <div
        className="text-3xl font-bold mb-1"
        style={{ color, fontFamily: 'Syne, sans-serif' }}
      >
        {value.toLocaleString()}
      </div>
      <div
        className="text-sm uppercase tracking-wider"
        style={{ color: '#888888', fontFamily: 'DM Sans, sans-serif' }}
      >
        {label}
      </div>
      <div
        className="mt-2 h-1 rounded-full"
        style={{ backgroundColor: bgColor, opacity: 0.3 }}
      />
    </div>
  );
}

export default function StatsRow({ stats }: { stats: Stats }) {
  const cards: Array<{ label: string; key: keyof Stats; color: string; bgColor: string }> = [
    { label: 'Leads Today', key: 'leads_today', color: '#00d4aa', bgColor: '#00d4aa' },
    { label: 'High Value Today', key: 'high_value_today', color: '#22c55e', bgColor: '#22c55e' },
    { label: 'Outreach Sent Today', key: 'outreach_sent_today', color: '#3b82f6', bgColor: '#3b82f6' },
    { label: 'Awaiting Confirmation', key: 'awaiting_confirmation', color: '#f97316', bgColor: '#f97316' },
    { label: 'Active Campaigns', key: 'active_campaigns', color: '#a855f7', bgColor: '#a855f7' },
    { label: 'Published All Time', key: 'published_all_time', color: '#eab308', bgColor: '#eab308' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
      {cards.map((card) => (
        <StatCard
          key={card.key}
          label={card.label}
          value={stats[card.key]}
          color={card.color}
          bgColor={card.bgColor}
        />
      ))}
    </div>
  );
}
