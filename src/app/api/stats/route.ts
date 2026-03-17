import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

export async function GET() {
  const supabase = createServerClient();
  const today = new Date().toISOString().split('T')[0];

  const [
    leadsToday,
    highValueToday,
    outreachToday,
    awaitingConfirmation,
    activeCampaigns,
    publishedAllTime,
  ] = await Promise.all([
    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', `${today}T00:00:00Z`),

    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', `${today}T00:00:00Z`)
      .gte('opportunity_score', 75),

    supabase
      .from('outreach_log')
      .select('*', { count: 'exact', head: true })
      .eq('recipient_type', 'company')
      .gte('sent_at', `${today}T00:00:00Z`),

    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'contacted'),

    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .in('status', ['confirmed', 'pitching']),

    supabase
      .from('matched_journalists')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'published'),
  ]);

  return NextResponse.json({
    leads_today: leadsToday.count || 0,
    high_value_today: highValueToday.count || 0,
    outreach_sent_today: outreachToday.count || 0,
    awaiting_confirmation: awaitingConfirmation.count || 0,
    active_campaigns: activeCampaigns.count || 0,
    published_all_time: publishedAllTime.count || 0,
  });
}
