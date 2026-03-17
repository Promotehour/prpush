import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { callClaudeJSON } from '@/lib/anthropic';
import { buildPrompt1, PROMPT_1_SYSTEM } from '@/lib/prompts';
import { logEvent } from '@/lib/pipeline';
import type { ParsedRelease } from '@/types';

export async function POST(req: NextRequest) {
  const { lead_id } = await req.json() as { lead_id: string };

  if (!lead_id) {
    return NextResponse.json({ error: 'lead_id required' }, { status: 400 });
  }

  const supabase = createServerClient();

  // Fetch the lead
  const { data: lead, error } = await supabase
    .from('leads')
    .select('id, raw_content, source_url, wire_source')
    .eq('id', lead_id)
    .single();

  if (error || !lead) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }

  if (!lead.raw_content) {
    await supabase.from('leads').delete().eq('id', lead_id);
    return NextResponse.json({ deleted: true, reason: 'no_content' });
  }

  try {
    const parsed = await callClaudeJSON<ParsedRelease>(
      buildPrompt1(lead.raw_content),
      PROMPT_1_SYSTEM
    );

    // Delete if score below 60 or news_type = other
    if (parsed.opportunity_score < 60 || parsed.news_type === 'other') {
      await supabase.from('leads').delete().eq('id', lead_id);
      return NextResponse.json({
        deleted: true,
        reason: 'score_too_low',
        score: parsed.opportunity_score,
        news_type: parsed.news_type,
      });
    }

    // Update lead with parsed data
    await supabase
      .from('leads')
      .update({
        company_name: parsed.company_name,
        contact_name: parsed.contact_name,
        contact_email: parsed.contact_email,
        contact_title: parsed.contact_title,
        product_or_news_summary: parsed.product_or_news_summary,
        news_type: parsed.news_type,
        industry_keywords: parsed.industry_keywords,
        target_audience: parsed.target_audience,
        opportunity_score: parsed.opportunity_score,
        pitch_angle: parsed.pitch_angle,
        status: 'enriched',
      })
      .eq('id', lead_id);

    await logEvent(
      lead_id,
      'scored',
      `Scored ${parsed.opportunity_score} — ${parsed.news_type} — ${(parsed.industry_keywords || []).join(', ')}`,
      { score: parsed.opportunity_score, news_type: parsed.news_type }
    );

    // Fire contact enrichment if email missing
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    if (!parsed.contact_email && parsed.contact_name) {
      fetch(`${appUrl}/api/enrich/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead_id }),
      }).catch(console.error);
    } else {
      // Skip contact enrichment, go straight to discovery
      fetch(`${appUrl}/api/discover/journalists`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead_id }),
      }).catch(console.error);
    }

    return NextResponse.json({
      scored: true,
      score: parsed.opportunity_score,
      news_type: parsed.news_type,
      company: parsed.company_name,
    });
  } catch (err) {
    console.error('Scoring error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
