import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const wireSource = searchParams.get('wire_source');
  const scoreMin = parseInt(searchParams.get('score_min') || '0', 10);
  const dateFrom = searchParams.get('date_from');
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '50', 10);
  const offset = (page - 1) * limit;

  const supabase = createServerClient();

  let query = supabase
    .from('leads')
    .select(
      `
      id, company_name, wire_source, news_type, opportunity_score,
      status, campaign_tier, contact_name, contact_email,
      created_at, contacted_at, confirmed_at, launched_at,
      product_or_news_summary, pitch_angle
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) query = query.eq('status', status);
  if (wireSource) query = query.eq('wire_source', wireSource);
  if (scoreMin > 0) query = query.gte('opportunity_score', scoreMin);
  if (dateFrom) query = query.gte('created_at', dateFrom);

  const { data, count, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Get journalist counts for each lead
  const leadIds = (data || []).map((l) => l.id);
  const journalistCounts: Record<string, number> = {};

  if (leadIds.length > 0) {
    const { data: counts } = await supabase
      .from('matched_journalists')
      .select('lead_id')
      .in('lead_id', leadIds);

    for (const row of counts || []) {
      journalistCounts[row.lead_id] = (journalistCounts[row.lead_id] || 0) + 1;
    }
  }

  const leads = (data || []).map((lead) => ({
    ...lead,
    journalist_count: journalistCounts[lead.id] || 0,
  }));

  return NextResponse.json({
    leads,
    total: count || 0,
    page,
    limit,
    pages: Math.ceil((count || 0) / limit),
  });
}
