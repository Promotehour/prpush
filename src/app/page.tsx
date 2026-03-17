'use client';

import { useEffect, useState, useCallback } from 'react';
import StatsRow from '@/components/StatsRow';
import LeadsTable from '@/components/LeadsTable';
import ActivityFeed from '@/components/ActivityFeed';
import type { Stats, Lead, PipelineEvent } from '@/types';

interface LeadRow extends Lead {
  journalist_count?: number;
}

interface LeadsResponse {
  leads: LeadRow[];
  total: number;
  page: number;
  pages: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    leads_today: 0,
    high_value_today: 0,
    outreach_sent_today: 0,
    awaiting_confirmation: 0,
    active_campaigns: 0,
    published_all_time: 0,
  });
  const [leadsData, setLeadsData] = useState<LeadsResponse>({
    leads: [],
    total: 0,
    page: 1,
    pages: 1,
  });
  const [events, setEvents] = useState<PipelineEvent[]>([]);
  const [page, setPage] = useState(1);
  const [ingesting, setIngesting] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const loadStats = useCallback(async () => {
    const res = await fetch('/api/stats');
    const data = await res.json();
    setStats(data);
  }, []);

  const loadLeads = useCallback(async (p: number) => {
    const res = await fetch(`/api/leads?page=${p}&limit=50`);
    const data = await res.json();
    setLeadsData(data);
  }, []);

  const loadEvents = useCallback(async () => {
    const supabase = await import('@/lib/supabase').then((m) => m.createBrowserClient());
    const { data } = await supabase
      .from('pipeline_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    setEvents(data || []);
  }, []);

  useEffect(() => {
    loadStats();
    loadLeads(1);
    loadEvents();

    // Auto-refresh stats every 60s
    const interval = setInterval(() => {
      loadStats();
      setLastRefresh(new Date());
    }, 60000);

    return () => clearInterval(interval);
  }, [loadStats, loadLeads, loadEvents]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    loadLeads(newPage);
  };

  const handleConfirmPayment = async (leadId: string, tier: 'starter' | 'growth') => {
    await fetch('/api/manual/confirm-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lead_id: leadId, campaign_tier: tier }),
    });
    loadLeads(page);
    loadStats();
  };

  const handleLaunch = async (leadId: string) => {
    await fetch('/api/campaign/launch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lead_id: leadId }),
    });
    loadLeads(page);
    loadStats();
  };

  const handleRunNow = async () => {
    setIngesting(true);
    try {
      await fetch('/api/manual/trigger-ingest', { method: 'POST' });
      setTimeout(() => {
        loadLeads(page);
        loadStats();
        loadEvents();
      }, 2000);
    } finally {
      setIngesting(false);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1
            className="text-2xl font-bold"
            style={{ fontFamily: 'Syne, sans-serif', color: '#f5f5f0' }}
          >
            Pipeline Dashboard
          </h1>
          <p className="text-xs mt-1" style={{ color: '#888888' }}>
            Last refreshed: {lastRefresh.toLocaleTimeString()}
          </p>
        </div>
        <button
          onClick={handleRunNow}
          disabled={ingesting}
          className="px-4 py-2 rounded text-sm font-medium disabled:opacity-50 hover:opacity-80 transition-opacity"
          style={{
            backgroundColor: '#00d4aa',
            color: '#0a0a0a',
            fontFamily: 'DM Sans, sans-serif',
          }}
        >
          {ingesting ? 'Running...' : '▶ Run Now'}
        </button>
      </div>

      <StatsRow stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3">
          <div
            className="rounded-lg border p-4"
            style={{ backgroundColor: '#161616', borderColor: '#262626' }}
          >
            <h2
              className="text-sm font-semibold mb-4 uppercase tracking-wider"
              style={{ color: '#888888', fontFamily: 'Syne, sans-serif' }}
            >
              Leads — {leadsData.total} total
            </h2>
            <LeadsTable
              leads={leadsData.leads}
              total={leadsData.total}
              page={page}
              pages={leadsData.pages}
              onPageChange={handlePageChange}
              onConfirmPayment={handleConfirmPayment}
              onLaunch={handleLaunch}
            />
          </div>
        </div>
        <div className="lg:col-span-1">
          <ActivityFeed initialEvents={events} />
        </div>
      </div>
    </div>
  );
}
