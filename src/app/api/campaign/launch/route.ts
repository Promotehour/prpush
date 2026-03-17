import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { callClaudeJSON } from '@/lib/anthropic';
import { buildPrompt4, PROMPT_4_SYSTEM } from '@/lib/prompts';
import { sendPitch } from '@/lib/resend';
import { logEvent } from '@/lib/pipeline';
import type { GeneratedEmail } from '@/types';

export async function POST(req: NextRequest) {
  const { lead_id } = await req.json() as { lead_id: string };

  if (!lead_id) {
    return NextResponse.json({ error: 'lead_id required' }, { status: 400 });
  }

  const supabase = createServerClient();

  const { data: lead } = await supabase
    .from('leads')
    .select('*')
    .eq('id', lead_id)
    .single();

  if (!lead) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }

  if (lead.status !== 'confirmed') {
    return NextResponse.json({ error: 'Lead must be confirmed before launch' }, { status: 400 });
  }

  const quota = lead.campaign_tier === 'growth' ? 300 : 100;

  // Get top N matched journalists with their journalist data
  const { data: matches } = await supabase
    .from('matched_journalists')
    .select(`
      id,
      match_score,
      match_reason,
      discovery_layer,
      journalist_id,
      journalists (
        id, name, outlet, beat, email,
        recent_article_headline, recent_article_url
      )
    `)
    .eq('lead_id', lead_id)
    .order('match_score', { ascending: false })
    .limit(quota);

  if (!matches || matches.length === 0) {
    return NextResponse.json({ error: 'No matched journalists found' }, { status: 400 });
  }

  // Update lead to pitching status
  await supabase
    .from('leads')
    .update({ status: 'pitching', launched_at: new Date().toISOString() })
    .eq('id', lead_id);

  let sent = 0;
  let failed = 0;

  // Write and send pitch to each journalist
  for (const match of matches) {
    const journalist = (Array.isArray(match.journalists) ? match.journalists[0] : match.journalists) as unknown as {
      id: string;
      name: string;
      outlet: string;
      beat: string;
      email: string | null;
      recent_article_headline: string | null;
      recent_article_url: string | null;
    } | null;

    if (!journalist || !journalist.email) {
      failed++;
      continue;
    }

    // Check 30-day rate limit
    const { data: jData } = await supabase
      .from('journalists')
      .select('last_pitched_at')
      .eq('id', journalist.id)
      .single();

    if (jData?.last_pitched_at) {
      const daysSince = (Date.now() - new Date(jData.last_pitched_at).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince < 30) {
        failed++;
        continue;
      }
    }

    try {
      const pitch = await callClaudeJSON<GeneratedEmail>(
        buildPrompt4({
          journalistName: journalist.name,
          outlet: journalist.outlet,
          beat: journalist.beat || '',
          recentArticleHeadline: journalist.recent_article_headline || undefined,
          companyName: lead.company_name || 'the company',
          summary: lead.product_or_news_summary || '',
          pitchAngle: lead.pitch_angle || '',
        }),
        PROMPT_4_SYSTEM
      );

      await sendPitch({
        to: journalist.email,
        toName: journalist.name,
        subject: pitch.subject,
        body: pitch.body,
        leadId: lead_id,
        tags: { journalist_id: journalist.id, match_id: match.id },
      });

      // Update matched_journalist
      await supabase
        .from('matched_journalists')
        .update({
          pitch_subject: pitch.subject,
          pitch_body: pitch.body,
          status: 'pitch_sent',
          sent_at: new Date().toISOString(),
        })
        .eq('id', match.id);

      // Update journalist last_pitched_at
      await supabase
        .from('journalists')
        .update({ last_pitched_at: new Date().toISOString() })
        .eq('id', journalist.id);

      // Log to outreach_log
      await supabase.from('outreach_log').insert({
        lead_id,
        recipient_type: 'journalist',
        recipient_email: journalist.email,
        recipient_name: journalist.name,
        subject: pitch.subject,
        body: pitch.body,
        sent_via: 'resend',
        is_followup: false,
      });

      sent++;
    } catch (err) {
      console.error(`Pitch failed for ${journalist.name}:`, err);
      failed++;
    }
  }

  await logEvent(
    lead_id,
    'pitching_started',
    `${sent} pitches sent for ${lead.company_name}`,
    { sent, failed, quota, tier: lead.campaign_tier }
  );

  return NextResponse.json({ launched: true, lead_id, sent, failed, quota });
}
