'use client';

import { useEffect, useState, useCallback } from 'react';
import JournalistDB from '@/components/JournalistDB';
import type { Journalist } from '@/types';

interface JournalistRow extends Journalist {
  campaign_count?: number;
}

interface JournalistsResponse {
  journalists: JournalistRow[];
  total: number;
  page: number;
  pages: number;
}

export default function JournalistsPage() {
  const [data, setData] = useState<JournalistsResponse>({
    journalists: [],
    total: 0,
    page: 1,
    pages: 1,
  });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [discoverySource, setDiscoverySource] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    outlet: '',
    email: '',
    beat: '',
    recent_article_headline: '',
    recent_article_url: '',
  });

  const loadJournalists = useCallback(async (p: number, q: string, source: string) => {
    const params = new URLSearchParams({
      page: String(p),
      limit: '50',
      ...(q && { search: q }),
      ...(source && { discovery_source: source }),
    });
    const res = await fetch(`/api/journalists?${params}`);
    const json = await res.json();
    setData(json);
  }, []);

  useEffect(() => {
    loadJournalists(page, search, discoverySource);
  }, [page, search, discoverySource, loadJournalists]);

  const handleSearch = (q: string) => {
    setSearch(q);
    setPage(1);
  };

  const handleFilterSource = (source: string) => {
    setDiscoverySource(source);
    setPage(1);
  };

  const handleAddJournalist = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      const res = await fetch('/api/journalists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm),
      });
      if (res.ok || res.status === 201) {
        setShowAddForm(false);
        setAddForm({
          name: '',
          outlet: '',
          email: '',
          beat: '',
          recent_article_headline: '',
          recent_article_url: '',
        });
        loadJournalists(page, search, discoverySource);
      }
    } finally {
      setAdding(false);
    }
  };

  // Count by discovery source
  const counts = data.journalists.reduce(
    (acc, j) => {
      acc[j.discovery_source] = (acc[j.discovery_source] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1
            className="text-2xl font-bold"
            style={{ fontFamily: 'Syne, sans-serif', color: '#f5f5f0' }}
          >
            Journalist Database
          </h1>
          <p className="text-sm mt-1" style={{ color: '#888888' }}>
            {data.total} total · {counts.manual || 0} manual · {counts.knowledge_base || 0} knowledge base · {counts.web_search || 0} web search
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 rounded text-sm font-medium hover:opacity-80 transition-opacity"
          style={{ backgroundColor: '#00d4aa', color: '#0a0a0a' }}
        >
          + Add Journalist
        </button>
      </div>

      {showAddForm && (
        <div
          className="rounded-lg border p-4 mb-6"
          style={{ backgroundColor: '#161616', borderColor: '#262626' }}
        >
          <h3
            className="text-sm font-semibold mb-3"
            style={{ color: '#888888', fontFamily: 'Syne, sans-serif' }}
          >
            Add Journalist Manually
          </h3>
          <form onSubmit={handleAddJournalist} className="grid grid-cols-2 gap-3">
            {[
              { key: 'name', label: 'Full Name *', required: true },
              { key: 'outlet', label: 'Publication / Outlet *', required: true },
              { key: 'email', label: 'Email', required: false },
              { key: 'beat', label: 'Beat / Coverage Area', required: false },
              { key: 'recent_article_headline', label: 'Recent Article Headline', required: false },
              { key: 'recent_article_url', label: 'Recent Article URL', required: false },
            ].map(({ key, label, required }) => (
              <div key={key}>
                <label className="text-xs mb-1 block" style={{ color: '#888888' }}>
                  {label}
                </label>
                <input
                  type="text"
                  value={addForm[key as keyof typeof addForm]}
                  onChange={(e) =>
                    setAddForm((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  required={required}
                  className="w-full px-3 py-2 rounded text-sm"
                  style={{
                    backgroundColor: '#0a0a0a',
                    border: '1px solid #262626',
                    color: '#f5f5f0',
                  }}
                />
              </div>
            ))}
            <div className="col-span-2 flex gap-2 mt-2">
              <button
                type="submit"
                disabled={adding}
                className="px-4 py-2 rounded text-sm font-medium disabled:opacity-50"
                style={{ backgroundColor: '#00d4aa', color: '#0a0a0a' }}
              >
                {adding ? 'Adding...' : 'Add Journalist'}
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded text-sm"
                style={{ backgroundColor: '#262626', color: '#888888' }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div
        className="rounded-lg border p-4"
        style={{ backgroundColor: '#161616', borderColor: '#262626' }}
      >
        <JournalistDB
          journalists={data.journalists}
          total={data.total}
          page={page}
          pages={data.pages}
          onPageChange={setPage}
          onSearch={handleSearch}
          onFilterSource={handleFilterSource}
        />
      </div>
    </div>
  );
}
