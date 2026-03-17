import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { buildDedupKey } from '@/lib/dedup';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const discoverySource = searchParams.get('discovery_source');
  const verified = searchParams.get('verified');
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '50', 10);
  const offset = (page - 1) * limit;

  const supabase = createServerClient();

  let query = supabase
    .from('journalists')
    .select('*', { count: 'exact' })
    .eq('active', true)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (search) {
    query = query.or(`name.ilike.%${search}%,outlet.ilike.%${search}%,beat.ilike.%${search}%`);
  }
  if (discoverySource) query = query.eq('discovery_source', discoverySource);
  if (verified === 'true') query = query.eq('verified', true);
  if (verified === 'false') query = query.eq('verified', false);

  const { data, count, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Get campaign counts for each journalist
  const journalistIds = (data || []).map((j) => j.id);
  const campaignCounts: Record<string, number> = {};

  if (journalistIds.length > 0) {
    const { data: counts } = await supabase
      .from('matched_journalists')
      .select('journalist_id')
      .in('journalist_id', journalistIds);

    for (const row of counts || []) {
      campaignCounts[row.journalist_id] = (campaignCounts[row.journalist_id] || 0) + 1;
    }
  }

  const journalists = (data || []).map((j) => ({
    ...j,
    campaign_count: campaignCounts[j.id] || 0,
  }));

  return NextResponse.json({
    journalists,
    total: count || 0,
    page,
    limit,
    pages: Math.ceil((count || 0) / limit),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json() as {
    name: string;
    outlet: string;
    email?: string;
    beat?: string;
    recent_article_headline?: string;
    recent_article_url?: string;
  };

  if (!body.name || !body.outlet) {
    return NextResponse.json({ error: 'name and outlet required' }, { status: 400 });
  }

  const supabase = createServerClient();
  const dedupKey = buildDedupKey(body.name, body.outlet);

  const { data: existing } = await supabase
    .from('journalists')
    .select('id')
    .eq('dedup_key', dedupKey)
    .single();

  if (existing) {
    return NextResponse.json({ error: 'Journalist already exists', id: existing.id }, { status: 409 });
  }

  const { data, error } = await supabase
    .from('journalists')
    .insert({
      name: body.name,
      outlet: body.outlet,
      email: body.email || null,
      beat: body.beat || null,
      recent_article_headline: body.recent_article_headline || null,
      recent_article_url: body.recent_article_url || null,
      discovery_source: 'manual',
      dedup_key: dedupKey,
      verified: false,
      active: true,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ journalist: data }, { status: 201 });
}
