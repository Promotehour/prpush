'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import type { PipelineEvent } from '@/types';

const EVENT_ICONS: Record<string, string> = {
  signal_detected: '✦',
  scored: '◎',
  contact_enriched: '✉',
  journalists_discovered: '🔍',
  company_emailed: '→',
  manually_confirmed: '💳',
  pitching_started: '🚀',
  journalist_replied: '💬',
  article_published: '✅',
};

const EVENT_COLORS: Record<string, string> = {
  signal_detected: '#888888',
  scored: '#3b82f6',
  contact_enriched: '#00d4aa',
  journalists_discovered: '#a855f7',
  company_emailed: '#f97316',
  manually_confirmed: '#eab308',
  pitching_started: '#00d4aa',
  journalist_replied: '#22c55e',
  article_published: '#22c55e',
};

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function ActivityFeed({ initialEvents }: { initialEvents: PipelineEvent[] }) {
  const [events, setEvents] = useState<PipelineEvent[]>(initialEvents);

  useEffect(() => {
    const supabase = createBrowserClient();

    const channel = supabase
      .channel('pipeline_events')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'pipeline_events' },
        (payload) => {
          setEvents((prev) => [payload.new as PipelineEvent, ...prev].slice(0, 50));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div
      className="rounded-lg border p-4 h-full overflow-y-auto"
      style={{ backgroundColor: '#161616', borderColor: '#262626', maxHeight: '600px' }}
    >
      <h3
        className="text-sm font-semibold mb-3 uppercase tracking-wider"
        style={{ color: '#888888', fontFamily: 'Syne, sans-serif' }}
      >
        Live Activity
      </h3>
      <div className="space-y-3">
        {events.length === 0 && (
          <p className="text-sm" style={{ color: '#888888' }}>
            No activity yet. Run ingestion to start.
          </p>
        )}
        {events.map((event) => (
          <div key={event.id} className="flex gap-2 items-start">
            <span
              className="text-sm mt-0.5 flex-shrink-0"
              style={{ color: EVENT_COLORS[event.event_type] || '#888888' }}
            >
              {EVENT_ICONS[event.event_type] || '·'}
            </span>
            <div className="min-w-0 flex-1">
              <p
                className="text-xs leading-relaxed truncate"
                style={{ color: '#f5f5f0', fontFamily: 'DM Sans, sans-serif' }}
              >
                {event.description}
              </p>
              <p className="text-xs mt-0.5" style={{ color: '#888888' }}>
                {timeAgo(event.created_at)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
