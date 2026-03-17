import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { logEvent } from '@/lib/pipeline';

export async function POST(req: NextRequest) {
  const { lead_id, campaign_tier } = await req.json() as {
    lead_id: string;
    campaign_tier: 'starter' | 'growth';
  };

  if (!lead_id || !campaign_tier) {
    return NextResponse.json({ error: 'lead_id and campaign_tier required' }, { status: 400 });
  }

  if (!['starter', 'growth'].includes(campaign_tier)) {
    return NextResponse.json({ error: 'campaign_tier must be starter or growth' }, { status: 400 });
  }

  const supabase = createServerClient();

  const { data: lead } = await supabase
    .from('leads')
    .select('id, company_name, status')
    .eq('id', lead_id)
    .single();

  if (!lead) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }

  await supabase
    .from('leads')
    .update({
      status: 'confirmed',
      campaign_tier,
      confirmed_at: new Date().toISOString(),
    })
    .eq('id', lead_id);

  const price = campaign_tier === 'starter' ? '$99' : '$199';
  const tier = campaign_tier.charAt(0).toUpperCase() + campaign_tier.slice(1);

  await logEvent(
    lead_id,
    'manually_confirmed',
    `Confirmed: ${price} ${tier} — team marked as paid`,
    { tier: campaign_tier, price }
  );

  return NextResponse.json({ confirmed: true, lead_id, campaign_tier });
}
