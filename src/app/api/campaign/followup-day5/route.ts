import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { callClaudeJSON } from '@/lib/anthropic';
import { buildFollowupDay5, FOLLOWUP_DAY5_SYSTEM } from '@/lib/prompts';
import { sendPitch } from '@/lib/resend';
import type { GeneratedEmail } from '@/types';

export async function POST() {
  const supabase = createServerClient();

  const now = new Date();
  const day5Start = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  const day5End = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

  // Find journalists eligible for Day 5 follow-up (had Day 3, no reply yet)
  const { data: eligible } = await supabase
    .from('matched_journalists')
    .select(`
      id, lead_id, pitch_subject,
      journalists (id, name, outlet, email),
      leads (company_name, product_or_news_summary, pitch_angle)
    `)
    .eq('status', 'pitch_sent')
    .eq('followup_number', 1)
    .gte('sent_at', day5Start.toISOString())
    .lt('sent_at', day5End.toISOString());

  if (!eligible || eligible.length === 0) {
    return NextResponse.json({ processed: 0, message: 'No eligible journalists for Day 5 follow-up' });
  }

  let sent = 0;
  let failed = 0;

  for (const match of eligible) {
    const journalist = (Array.isArray(match.journalists) ? match.journalists[0] : match.journalists) as { id: string; name: string; outlet: string; email: string | null } | null;
    const lead = (Array.isArray(match.leads) ? match.leads[0] : match.leads) as { company_name: string; product_or_news_summary: string; pitch_angle: string } | null;

    if (!journalist?.email || !lead) {
      failed++;
      continue;
    }

    try {
      const followup = await callClaudeJSON<GeneratedEmail>(
        buildFollowupDay5({
          originalSubject: match.pitch_subject || 'Your press release',
          journalistName: journalist.name,
          companyName: lead.company_name,
          summary: lead.product_or_news_summary,
          pitchAngle: lead.pitch_angle,
        }),
        FOLLOWUP_DAY5_SYSTEM
      );

      await sendPitch({
        to: journalist.email,
        toName: journalist.name,
        subject: followup.subject,
        body: followup.body,
        leadId: match.lead_id,
        tags: { journalist_id: journalist.id, followup: '2' },
      });

      await supabase
        .from('matched_journalists')
        .update({ followup_number: 2 })
        .eq('id', match.id);

      await supabase.from('outreach_log').insert({
        lead_id: match.lead_id,
        recipient_type: 'journalist',
        recipient_email: journalist.email,
        recipient_name: journalist.name,
        subject: followup.subject,
        body: followup.body,
        sent_via: 'resend',
        is_followup: true,
        followup_number: 2,
      });

      sent++;
    } catch (err) {
      console.error(`Day 5 follow-up failed for ${journalist.name}:`, err);
      failed++;
    }
  }

  return NextResponse.json({ processed: eligible.length, sent, failed });
}
