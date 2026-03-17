'use client';

import { useState } from 'react';

interface CampaignActionsProps {
  leadId: string;
  currentStatus: string;
  currentTier?: string;
  onConfirmed?: () => void;
  onLaunched?: () => void;
}

export default function CampaignActions({
  leadId,
  currentStatus,
  currentTier,
  onConfirmed,
  onLaunched,
}: CampaignActionsProps) {
  const [tier, setTier] = useState<'starter' | 'growth'>(
    (currentTier as 'starter' | 'growth') || 'starter'
  );
  const [loading, setLoading] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(false);
  const [launchDialog, setLaunchDialog] = useState(false);

  const handleConfirmPayment = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/manual/confirm-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead_id: leadId, campaign_tier: tier }),
      });
      if (res.ok) {
        setConfirmDialog(false);
        onConfirmed?.();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLaunch = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/campaign/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead_id: leadId }),
      });
      if (res.ok) {
        setLaunchDialog(false);
        onLaunched?.();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex gap-3 flex-wrap">
      {(currentStatus === 'contacted' || currentStatus === 'discovery_done') && (
        <>
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as 'starter' | 'growth')}
            className="px-3 py-2 rounded text-sm"
            style={{
              backgroundColor: '#262626',
              color: '#f5f5f0',
              border: '1px solid #3a3a3a',
              fontFamily: 'DM Sans, sans-serif',
            }}
          >
            <option value="starter">$99 — Starter (100 pitches)</option>
            <option value="growth">$199 — Growth (300 pitches)</option>
          </select>

          {!confirmDialog ? (
            <button
              onClick={() => setConfirmDialog(true)}
              className="px-4 py-2 rounded text-sm font-medium hover:opacity-80 transition-opacity"
              style={{
                backgroundColor: '#eab30822',
                color: '#eab308',
                border: '1px solid #eab30844',
              }}
            >
              Mark as Paid
            </button>
          ) : (
            <div className="flex gap-2 items-center">
              <span className="text-sm" style={{ color: '#f5f5f0' }}>
                Confirm {tier === 'starter' ? '$99 Starter' : '$199 Growth'}?
              </span>
              <button
                onClick={handleConfirmPayment}
                disabled={loading}
                className="px-3 py-1 rounded text-sm font-medium disabled:opacity-50"
                style={{ backgroundColor: '#22c55e22', color: '#22c55e' }}
              >
                {loading ? 'Saving...' : 'Yes, confirm'}
              </button>
              <button
                onClick={() => setConfirmDialog(false)}
                className="px-3 py-1 rounded text-sm"
                style={{ backgroundColor: '#262626', color: '#888888' }}
              >
                Cancel
              </button>
            </div>
          )}
        </>
      )}

      {currentStatus === 'confirmed' && (
        <>
          {!launchDialog ? (
            <button
              onClick={() => setLaunchDialog(true)}
              className="px-4 py-2 rounded text-sm font-bold hover:opacity-80 transition-opacity"
              style={{
                backgroundColor: '#00d4aa22',
                color: '#00d4aa',
                border: '1px solid #00d4aa44',
              }}
            >
              🚀 Launch Campaign
            </button>
          ) : (
            <div className="flex gap-2 items-center">
              <span className="text-sm" style={{ color: '#f5f5f0' }}>
                Launch {currentTier === 'starter' ? '100' : '300'} pitches now?
              </span>
              <button
                onClick={handleLaunch}
                disabled={loading}
                className="px-3 py-1 rounded text-sm font-bold disabled:opacity-50"
                style={{ backgroundColor: '#00d4aa22', color: '#00d4aa' }}
              >
                {loading ? 'Launching...' : 'Launch Now'}
              </button>
              <button
                onClick={() => setLaunchDialog(false)}
                className="px-3 py-1 rounded text-sm"
                style={{ backgroundColor: '#262626', color: '#888888' }}
              >
                Cancel
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
