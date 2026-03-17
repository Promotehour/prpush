import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { callClaudeJSON } from '@/lib/anthropic';
import { buildPrompt2, PROMPT_2_SYSTEM } from '@/lib/prompts';
import { sendEmail } from '@/lib/instantly';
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

  if (!lead.contact_email) {
    return NextResponse.json({ error: 'No contact email', skipped: true });
  }

  // Get top 3 matched journalists
  const { data: topJournalists } = await supabase
    .from('matched_journalists')
    .select('match_score, match_reason, journalist_id, journalists(name, outlet, beat)')
    .eq('lead_id', lead_id)
    .order('match_score', { ascending: false })
    .limit(3);

  if (!topJournalists || topJournalists.length < 1) {
    return NextResponse.json({ error: 'No journalists found', skipped: true });
  }

  const { count: totalCount } = await supabase
    .from('matched_journalists')
    .select('*', { count: 'exact', head: true })
    .eq('lead_id', lead_id);

  const placeholderJournalist = { name: 'Industry Writer', outlet: 'Trade Publication', beat: 'Industry coverage' };

  const getJ = (item: typeof topJournalists[0] | undefined) => {
    const raw = item?.journalists;
    return ((Array.isArray(raw) ? raw[0] : raw) as unknown as { name: string; outlet: string; beat: string } | null) || placeholderJournalist;
  };
  const j1 = getJ(topJournalists[0]);
  const j2 = getJ(topJournalists[1]);
  const j3 = getJ(topJournalists[2]);

  const firstName = (lead.contact_name || 'there').split(' ')[0];

  const email = await callClaudeJSON<GeneratedEmail>(
    buildPrompt2({
      newsType: lead.news_type || 'product_launch',
      companyName: lead.company_name || 'your company',
      firstName,
      summary: lead.product_or_news_summary || '',
      pitchAngle: lead.pitch_angle || '',
      journalist1: j1,
      journalist2: j2,
      journalist3: j3,
      totalCount: totalCount || topJournalists.length,
    }),
    PROMPT_2_SYSTEM
  );

  // Send via Instantly.ai
  await sendEmail({
    to: lead.contact_email,
    toName: lead.contact_name || firstName,
    subject: email.subject,
    body: email.body,
  });

  // Log to outreach_log
  await supabase.from('outreach_log').insert({
    lead_id,
    recipient_type: 'company',
    recipient_email: lead.contact_email,
    recipient_name: lead.contact_name,
    subject: email.subject,
    body: email.body,
    sent_via: 'instantly',
    is_followup: false,
  });

  // Update lead status
  await supabase
    .from('leads')
    .update({ status: 'contacted', contacted_at: new Date().toISOString() })
    .eq('id', lead_id);

  await logEvent(
    lead_id,
    'company_emailed',
    `Outreach sent to ${lead.contact_name || lead.contact_email} at ${lead.company_name}`,
    { email: lead.contact_email, subject: email.subject }
  );

  return NextResponse.json({ sent: true, lead_id, subject: email.subject });
}
