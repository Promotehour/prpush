'use client';

import { useState } from 'react';
import type { Journalist } from '@/types';

interface JournalistRow extends Journalist {
  campaign_count?: number;
}

interface JournalistDBProps {
  journalists: JournalistRow[];
  total: number;
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
  onSearch: (q: string) => void;
  onFilterSource: (source: string) => void;
}

const SOURCE_BADGES: Record<string, { label: string; color: string }> = {
  manual: { label: 'Manual', color: '#888888' },
  knowledge_base: { label: 'Knowledge Base', color: '#3b82f6' },
  web_search: { label: 'Web Search', color: '#00d4aa' },
};

export default function JournalistDB({
  journalists,
  total,
  page,
  pages,
  onPageChange,
  onSearch,
  onFilterSource,
}: JournalistDBProps) {
  const [searchValue, setSearchValue] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');

  const handleSearch = (value: string) => {
    setSearchValue(value);
    onSearch(value);
  };

  const handleFilterSource = (value: string) => {
    setSourceFilter(value);
    onFilterSource(value);
  };

  return (
    <div>
      <div className="flex gap-3 mb-4 flex-wrap">
        <input
          type="text"
          value={searchValue}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search journalists, outlets, beats..."
          className="px-3 py-2 rounded text-sm flex-1 min-w-48"
          style={{
            backgroundColor: '#161616',
            border: '1px solid #262626',
            color: '#f5f5f0',
            fontFamily: 'DM Sans, sans-serif',
          }}
        />
        <select
          value={sourceFilter}
          onChange={(e) => handleFilterSource(e.target.value)}
          className="px-3 py-2 rounded text-sm"
          style={{
            backgroundColor: '#161616',
            border: '1px solid #262626',
            color: '#f5f5f0',
          }}
        >
          <option value="">All Sources</option>
          <option value="manual">Manual</option>
          <option value="knowledge_base">Knowledge Base</option>
          <option value="web_search">Web Search</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm" style={{ fontFamily: 'DM Sans, sans-serif' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #262626', color: '#888888' }}>
              <th className="text-left py-2 px-3">Name</th>
              <th className="text-left py-2 px-3">Outlet</th>
              <th className="text-left py-2 px-3">Beat</th>
              <th className="text-left py-2 px-3">Source</th>
              <th className="text-left py-2 px-3">Email</th>
              <th className="text-left py-2 px-3">Verified</th>
              <th className="text-left py-2 px-3">Last Pitched</th>
              <th className="text-right py-2 px-3">Campaigns</th>
            </tr>
          </thead>
          <tbody>
            {journalists.map((journalist) => {
              const badge = SOURCE_BADGES[journalist.discovery_source] || SOURCE_BADGES.manual;
              return (
                <tr
                  key={journalist.id}
                  style={{ borderBottom: '1px solid #1a1a1a' }}
                  className="hover:bg-white/5 transition-colors"
                >
                  <td className="py-2 px-3" style={{ color: '#f5f5f0' }}>
                    {journalist.name}
                  </td>
                  <td className="py-2 px-3" style={{ color: '#888888' }}>
                    {journalist.outlet}
                  </td>
                  <td
                    className="py-2 px-3 max-w-xs truncate"
                    style={{ color: '#888888' }}
                    title={journalist.beat || ''}
                  >
                    {journalist.beat || '—'}
                  </td>
                  <td className="py-2 px-3">
                    <span
                      className="px-2 py-0.5 rounded text-xs"
                      style={{
                        backgroundColor: `${badge.color}22`,
                        color: badge.color,
                      }}
                    >
                      {badge.label}
                    </span>
                  </td>
                  <td className="py-2 px-3" style={{ color: '#888888' }}>
                    {journalist.email ? (
                      <span style={{ color: '#00d4aa' }}>{journalist.email}</span>
                    ) : (
                      <span style={{ opacity: 0.5 }}>Not found</span>
                    )}
                  </td>
                  <td className="py-2 px-3 text-center">
                    {journalist.verified ? (
                      <span style={{ color: '#22c55e' }}>✓</span>
                    ) : (
                      <span style={{ color: '#333333' }}>—</span>
                    )}
                  </td>
                  <td className="py-2 px-3" style={{ color: '#888888' }}>
                    {journalist.last_pitched_at
                      ? new Date(journalist.last_pitched_at).toLocaleDateString()
                      : 'Never'}
                  </td>
                  <td className="py-2 px-3 text-right" style={{ color: '#888888' }}>
                    {journalist.campaign_count || 0}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex justify-between items-center mt-4 px-3">
          <span style={{ color: '#888888', fontSize: '0.8rem' }}>
            {total} journalists in database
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
