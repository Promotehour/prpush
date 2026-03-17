import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { callClaudeJSON } from '@/lib/anthropic';
import { buildReportPrompt, REPORT_SYSTEM } from '@/lib/prompts';
import { sendReport } from '@/lib/resend';
import type { GeneratedEmail } from '@/types';

export async function POST() {
  const supabase = createServerClient();

  const now = new Date();
  const day5Start = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  const day5End = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

  // Find campaigns due for results report (launched 5-6 days ago, report not yet sent)
  const { data: campaigns } = await supabase
    .from('leads')
    .select('id, company_name, contact_name, contact_email, campaign_tier')
    .eq('status', 'pitching')
    .gte('launched_at', day5Start.toISOString())
    .lt('launched_at', day5End.toISOString());

  if (!campaigns || campaigns.length === 0) {
    return NextResponse.json({ processed: 0, message: 'No campaigns due for report' });
  }

  let sent = 0;

  for (const campaign of campaigns) {
    if (!campaign.contact_email) continue;

    // Gather stats
    const { data: stats } = await supabase
      .from('matched_journalists')
      .select('status, journalists(name, outlet)')
      .eq('lead_id', campaign.id)
      .in('status', ['pitch_sent', 'opened', 'replied', 'interested', 'published']);

    const pitchesSent = stats?.length || 0;
    const openCount = stats?.filter((s) => ['opened', 'replied', 'interested', 'published'].includes(s.status)).length || 0;
    const replyCount = stats?.filter((s) => ['replied', 'interested', 'published'].includes(s.status)).length || 0;
    const interestedCount = stats?.filter((s) => ['interested', 'published'].includes(s.status)).length || 0;

    const interestedJournalists = (stats || [])
      .filter((s) => ['interested', 'published'].includes(s.status))
      .map((s) => {
        const j = (Array.isArray(s.journalists) ? s.journalists[0] : s.journalists) as unknown as { name: string; outlet: string } | null;
        return { name: j?.name || 'Unknown', outlet: j?.outlet || 'Unknown' };
      });

    const firstName = (campaign.contact_name || 'there').split(' ')[0];

    try {
      const report = await callClaudeJSON<GeneratedEmail>(
        buildReportPrompt({
          companyName: campaign.company_name || 'your company',
          contactFirstName: firstName,
          pitchesSent,
          openCount,
          replyCount,
          interestedCount,
          interestedJournalists,
        }),
        REPORT_SYSTEM
      );

      await sendReport({
        to: campaign.contact_email,
        toName: campaign.contact_name || firstName,
        subject: report.subject,
        body: report.body,
        leadId: campaign.id,
      });

      // Mark campaign as complete
      await supabase
        .from('leads')
        .update({ status: 'complete' })
        .eq('id', campaign.id);

      sent++;
    } catch (err) {
      console.error(`Report failed for campaign ${campaign.id}:`, err);
    }
  }

  return NextResponse.json({ processed: campaigns.length, sent });
}
