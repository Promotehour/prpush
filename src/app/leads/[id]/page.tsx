'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import CampaignActions from '@/components/CampaignActions';
import type { Lead, MatchedJournalist, OutreachLog, PipelineEvent } from '@/types';

interface LeadDetail {
  lead: Lead;
  matched_journalists: MatchedJournalist[];
  outreach_log: OutreachLog[];
  pipeline_events: PipelineEvent[];
}

const LAYER_BADGES: Record<string, { label: string; color: string }> = {
  database: { label: 'DB', color: '#888888' },
  knowledge_base: { label: 'Knowledge', color: '#3b82f6' },
  web_search: { label: 'Web Search', color: '#00d4aa' },
};

const STATUS_COLORS: Record<string, string> = {
  matched: '#888888',
  pitch_sent: '#3b82f6',
  opened: '#a855f7',
  replied: '#f97316',
  interested: '#22c55e',
  declined: '#ef4444',
  published: '#00d4aa',
};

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

export default function LeadDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<LeadDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    const res = await fetch(`/api/leads/${id}`);
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
    setLoading(false);
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadData(); }, [id]);

  if (loading) {
    return (
      <div className="text-center py-12" style={{ color: '#888888' }}>
        Loading...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12" style={{ color: '#ef4444' }}>
        Lead not found
      </div>
    );
  }

  const { lead, matched_journalists, outreach_log, pipeline_events } = data;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/" style={{ color: '#888888' }} className="hover:opacity-80 text-sm">
          ← Dashboard
        </Link>
        <span style={{ color: '#333333' }}>/</span>
        <span style={{ color: '#f5f5f0', fontFamily: 'Syne, sans-serif' }}>
          {lead.company_name || 'Lead Detail'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lead Details */}
        <div className="lg:col-span-2 space-y-4">
          <div
            className="rounded-lg border p-4"
            style={{ backgroundColor: '#161616', borderColor: '#262626' }}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1
                  className="text-xl font-bold"
                  style={{ fontFamily: 'Syne, sans-serif', color: '#f5f5f0' }}
                >
                  {lead.company_name || 'Unknown Company'}
                </h1>
                <p className="text-sm mt-1" style={{ color: '#888888' }}>
                  {lead.wire_source} · {lead.news_type?.replace('_', ' ')} ·{' '}
                  {new Date(lead.created_at).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {lead.opportunity_score != null && (
                  <span
                    className="text-2xl font-bold"
                    style={{
                      color: lead.opportunity_score >= 75 ? '#00d4aa' : '#f0a500',
                      fontFamily: 'Syne, sans-serif',
                    }}
                  >
                    {lead.opportunity_score}
                  </span>
                )}
                <span
                  className="px-2 py-0.5 rounded-full text-xs"
                  style={{
                    backgroundColor: '#262626',
                    color: '#888888',
                  }}
                >
                  {lead.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                { label: 'Contact', value: lead.contact_name },
                { label: 'Email', value: lead.contact_email },
                { label: 'Title', value: lead.contact_title },
                { label: 'Tier', value: lead.campaign_tier },
                { label: 'Target Audience', value: lead.target_audience },
                {
                  label: 'Keywords',
                  value: lead.industry_keywords?.join(', '),
                },
              ].map(
                ({ label, value }) =>
                  value && (
                    <div key={label}>
                      <p className="text-xs uppercase tracking-wider" style={{ color: '#888888' }}>
                        {label}
                      </p>
                      <p className="text-sm mt-0.5" style={{ color: '#f5f5f0' }}>
                        {value}
                      </p>
                    </div>
                  )
              )}
            </div>

            {lead.product_or_news_summary && (
              <div className="mb-3">
                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#888888' }}>
                  Summary
                </p>
                <p className="text-sm" style={{ color: '#f5f5f0' }}>
                  {lead.product_or_news_summary}
                </p>
              </div>
            )}

            {lead.pitch_angle && (
              <div className="border-t pt-3" style={{ borderColor: '#262626' }}>
                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#888888' }}>
                  Pitch Angle
                </p>
                <p className="text-sm italic" style={{ color: '#00d4aa' }}>
                  {lead.pitch_angle}
                </p>
              </div>
            )}
          </div>

          <CampaignActions
            leadId={lead.id}
            currentStatus={lead.status}
            currentTier={lead.campaign_tier}
            onConfirmed={loadData}
            onLaunched={loadData}
          />

          {/* Matched Journalists */}
          <div
            className="rounded-lg border p-4"
            style={{ backgroundColor: '#161616', borderColor: '#262626' }}
          >
            <h2
              className="text-sm font-semibold mb-3 uppercase tracking-wider"
              style={{ color: '#888888', fontFamily: 'Syne, sans-serif' }}
            >
              Matched Journalists ({matched_journalists.length})
            </h2>
            <div className="space-y-2">
              {matched_journalists.map((mj) => {
                const j = mj.journalist;
                const badge = LAYER_BADGES[mj.discovery_layer || 'database'];
                return (
                  <div
                    key={mj.id}
                    className="p-3 rounded border"
                    style={{ borderColor: '#262626', backgroundColor: '#0a0a0a' }}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-medium text-sm" style={{ color: '#f5f5f0' }}>
                          {j?.name || 'Unknown'}
                        </span>
                        <span className="text-sm ml-2" style={{ color: '#888888' }}>
                          at {j?.outlet || 'Unknown'}
                        </span>
                      </div>
                      <div className="flex gap-2 items-center">
                        <span
                          className="px-2 py-0.5 rounded text-xs"
                          style={{
                            backgroundColor: `${badge?.color}22`,
                            color: badge?.color,
                          }}
                        >
                          {badge?.label}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded text-xs"
                          style={{
                            backgroundColor: `${STATUS_COLORS[mj.status]}22`,
                            color: STATUS_COLORS[mj.status],
                          }}
                        >
                          {mj.status}
                        </span>
                        <span
                          className="text-xs font-bold"
                          style={{ color: '#00d4aa' }}
                        >
                          {mj.match_score}
                        </span>
                      </div>
                    </div>
                    {j?.beat && (
                      <p className="text-xs mt-1" style={{ color: '#888888' }}>
                        {j.beat}
                      </p>
                    )}
                    {mj.match_reason && (
                      <p className="text-xs mt-1 italic" style={{ color: '#555555' }}>
                        {mj.match_reason}
                      </p>
                    )}
                    {j?.recent_article_headline && (
                      <p className="text-xs mt-1" style={{ color: '#3b82f6' }}>
                        Recent: {j.recent_article_headline}
                      </p>
                    )}
                  </div>
                );
              })}
              {matched_journalists.length === 0 && (
                <p className="text-sm" style={{ color: '#888888' }}>
                  No journalists discovered yet.
                </p>
              )}
            </div>
          </div>

          {/* Outreach Log */}
          <div
            className="rounded-lg border p-4"
            style={{ backgroundColor: '#161616', borderColor: '#262626' }}
          >
            <h2
              className="text-sm font-semibold mb-3 uppercase tracking-wider"
              style={{ color: '#888888', fontFamily: 'Syne, sans-serif' }}
            >
              Outreach Log ({outreach_log.length})
            </h2>
            <div className="space-y-3">
              {outreach_log.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded border"
                  style={{ borderColor: '#262626', backgroundColor: '#0a0a0a' }}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium" style={{ color: '#f5f5f0' }}>
                      {log.recipient_name || log.recipient_email}
                    </span>
                    <span className="text-xs" style={{ color: '#888888' }}>
                      {new Date(log.sent_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs mt-1" style={{ color: '#888888' }}>
                    {log.subject}
                  </p>
                  <div className="flex gap-2 mt-1">
                    <span
                      className="text-xs px-1.5 py-0.5 rounded"
                      style={{ backgroundColor: '#262626', color: '#888888' }}
                    >
                      {log.sent_via}
                    </span>
                    {log.is_followup && (
                      <span
                        className="text-xs px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: '#f9731622', color: '#f97316' }}
                      >
                        Follow-up #{log.followup_number}
                      </span>
                    )}
                    {log.opened_at && (
                      <span
                        className="text-xs px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: '#22c55e22', color: '#22c55e' }}
                      >
                        Opened
                      </span>
                    )}
                    {log.replied_at && (
                      <span
                        className="text-xs px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: '#00d4aa22', color: '#00d4aa' }}
                      >
                        Replied
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {outreach_log.length === 0 && (
                <p className="text-sm" style={{ color: '#888888' }}>
                  No outreach sent yet.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Pipeline Timeline */}
        <div>
          <div
            className="rounded-lg border p-4"
            style={{ backgroundColor: '#161616', borderColor: '#262626' }}
          >
            <h2
              className="text-sm font-semibold mb-3 uppercase tracking-wider"
              style={{ color: '#888888', fontFamily: 'Syne, sans-serif' }}
            >
              Pipeline Timeline
            </h2>
            <div className="space-y-3">
              {pipeline_events.map((event, i) => (
                <div key={event.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className="text-base">{EVENT_ICONS[event.event_type] || '·'}</span>
                    {i < pipeline_events.length - 1 && (
                      <div
                        className="w-px flex-1 mt-1"
                        style={{ backgroundColor: '#262626', minHeight: '12px' }}
                      />
                    )}
                  </div>
                  <div className="pb-3 min-w-0">
                    <p className="text-xs" style={{ color: '#f5f5f0' }}>
                      {event.description}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: '#888888' }}>
                      {new Date(event.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
              {pipeline_events.length === 0 && (
                <p className="text-sm" style={{ color: '#888888' }}>
                  No events yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
