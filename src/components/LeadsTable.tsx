'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Lead } from '@/types';

interface LeadRow extends Lead {
  journalist_count?: number;
}

interface LeadsTableProps {
  leads: LeadRow[];
  total: number;
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
  onConfirmPayment: (leadId: string, tier: 'starter' | 'growth') => void;
  onLaunch: (leadId: string) => void;
}

const STATUS_COLORS: Record<string, string> = {
  new: '#888888',
  enriched: '#3b82f6',
  discovery_done: '#a855f7',
  contacted: '#f97316',
  confirmed: '#eab308',
  pitching: '#00d4aa',
  complete: '#22c55e',
  refunded: '#ef4444',
};

const WIRE_LABELS: Record<string, string> = {
  prnewswire: 'PR Newswire',
  businesswire: 'BusinessWire',
  globenewswire: 'GlobeNewswire',
  prweb: 'PRWeb',
  ein: 'EIN',
  accesswire: 'AccessWire',
};

const NEWS_TYPE_COLORS: Record<string, string> = {
  product_launch: '#22c55e',
  funding: '#3b82f6',
  partnership: '#a855f7',
  award: '#eab308',
  other: '#888888',
};

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function LeadsTable({
  leads,
  total,
  page,
  pages,
  onPageChange,
  onConfirmPayment,
  onLaunch,
}: LeadsTableProps) {
  const [tierSelections, setTierSelections] = useState<Record<string, 'starter' | 'growth'>>({});

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm" style={{ fontFamily: 'DM Sans, sans-serif' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #262626', color: '#888888' }}>
              <th className="text-left py-2 px-3">Company</th>
              <th className="text-left py-2 px-3">Source</th>
              <th className="text-left py-2 px-3">Type</th>
              <th className="text-left py-2 px-3">Score</th>
              <th className="text-left py-2 px-3">Journalists</th>
              <th className="text-left py-2 px-3">Status</th>
              <th className="text-left py-2 px-3">Detected</th>
              <th className="text-left py-2 px-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr
                key={lead.id}
                style={{ borderBottom: '1px solid #1a1a1a' }}
                className="hover:bg-white/5 transition-colors"
              >
                <td className="py-2 px-3">
                  <Link
                    href={`/leads/${lead.id}`}
                    className="hover:underline"
                    style={{ color: '#00d4aa' }}
                  >
                    {lead.company_name || '—'}
                  </Link>
                </td>
                <td className="py-2 px-3">
                  <span
                    className="px-2 py-0.5 rounded text-xs"
                    style={{ backgroundColor: '#262626', color: '#f5f5f0' }}
                  >
                    {WIRE_LABELS[lead.wire_source] || lead.wire_source}
                  </span>
                </td>
                <td className="py-2 px-3">
                  {lead.news_type && (
                    <span
                      className="px-2 py-0.5 rounded text-xs"
                      style={{
                        backgroundColor: `${NEWS_TYPE_COLORS[lead.news_type]}22`,
                        color: NEWS_TYPE_COLORS[lead.news_type],
                      }}
                    >
                      {lead.news_type.replace('_', ' ')}
                    </span>
                  )}
                </td>
                <td className="py-2 px-3">
                  {lead.opportunity_score != null && (
                    <span
                      className="px-2 py-0.5 rounded text-xs font-bold"
                      style={{
                        backgroundColor: lead.opportunity_score >= 75
                          ? '#00d4aa22'
                          : '#f0a50022',
                        color: lead.opportunity_score >= 75 ? '#00d4aa' : '#f0a500',
                      }}
                    >
                      {lead.opportunity_score}
                    </span>
                  )}
                </td>
                <td className="py-2 px-3 text-center" style={{ color: '#888888' }}>
                  {lead.journalist_count || 0}
                </td>
                <td className="py-2 px-3">
                  <span
                    className="px-2 py-0.5 rounded-full text-xs"
                    style={{
                      backgroundColor: `${STATUS_COLORS[lead.status]}22`,
                      color: STATUS_COLORS[lead.status],
                    }}
                  >
                    {lead.status}
                  </span>
                </td>
                <td className="py-2 px-3" style={{ color: '#888888' }}>
                  {timeAgo(lead.created_at)}
                </td>
                <td className="py-2 px-3">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/leads/${lead.id}`}
                      className="text-xs px-2 py-1 rounded hover:opacity-80"
                      style={{ backgroundColor: '#262626', color: '#f5f5f0' }}
                    >
                      View
                    </Link>
                    {(lead.status === 'contacted' || lead.status === 'discovery_done') && (
                      <>
                        <select
                          value={tierSelections[lead.id] || 'starter'}
                          onChange={(e) =>
                            setTierSelections((prev) => ({
                              ...prev,
                              [lead.id]: e.target.value as 'starter' | 'growth',
                            }))
                          }
                          className="text-xs px-1 py-1 rounded"
                          style={{ backgroundColor: '#262626', color: '#f5f5f0', border: '1px solid #3a3a3a' }}
                        >
                          <option value="starter">$99 Starter</option>
                          <option value="growth">$199 Growth</option>
                        </select>
                        <button
                          onClick={() => onConfirmPayment(lead.id, tierSelections[lead.id] || 'starter')}
                          className="text-xs px-2 py-1 rounded hover:opacity-80"
                          style={{ backgroundColor: '#eab30822', color: '#eab308' }}
                        >
                          Mark Paid
                        </button>
                      </>
                    )}
                    {lead.status === 'confirmed' && (
                      <button
                        onClick={() => onLaunch(lead.id)}
                        className="text-xs px-2 py-1 rounded hover:opacity-80 font-bold"
                        style={{ backgroundColor: '#00d4aa22', color: '#00d4aa' }}
                      >
                        Launch
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex justify-between items-center mt-4 px-3">
          <span style={{ color: '#888888', fontSize: '0.8rem' }}>
            {total} total leads
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className="px-3 py-1 rounded text-sm disabled:opacity-30"
              style={{ backgroundColor: '#262626', color: '#f5f5f0' }}
            >
              Prev
            </button>
            <span className="px-3 py-1 text-sm" style={{ color: '#888888' }}>
              {page} / {pages}
            </span>
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page === pages}
              className="px-3 py-1 rounded text-sm disabled:opacity-30"
              style={{ backgroundColor: '#262626', color: '#f5f5f0' }}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
