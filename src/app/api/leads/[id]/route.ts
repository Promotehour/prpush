import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServerClient();

  const { data: lead, error } = await supabase
    .from('leads')
    .select('*')
    .eq('id', params.id)
    .single();

  if (error || !lead) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }

  const [matchedResult, outreachResult, eventsResult] = await Promise.all([
    supabase
      .from('matched_journalists')
      .select(`
        id, match_score, match_reason, discovery_layer, pitch_subject, pitch_body,
        status, sent_at, opened_at, replied_at, article_url, published_at, followup_number,
        journalists (
          id, name, outlet, email, beat,
          recent_article_headline, recent_article_url,
          discovery_source, verified, audience_size, response_rate
        )
      `)
      .eq('lead_id', params.id)
      .order('match_score', { ascending: false }),

    supabase
      .from('outreach_log')
      .select('*')
      .eq('lead_id', params.id)
      .order('sent_at', { ascending: false }),

    supabase
      .from('pipeline_events')
      .select('*')
      .eq('lead_id', params.id)
      .order('created_at', { ascending: true }),
  ]);

  return NextResponse.json({
    lead,
    matched_journalists: matchedResult.data || [],
    outreach_log: outreachResult.data || [],
    pipeline_events: eventsResult.data || [],
  });
}
