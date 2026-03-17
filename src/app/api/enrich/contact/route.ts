import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { findEmail } from '@/lib/apollo';
import { logEvent } from '@/lib/pipeline';

export async function POST(req: NextRequest) {
  const { lead_id } = await req.json() as { lead_id: string };

  if (!lead_id) {
    return NextResponse.json({ error: 'lead_id required' }, { status: 400 });
  }

  const supabase = createServerClient();

  const { data: lead } = await supabase
    .from('leads')
    .select('id, contact_name, contact_email, company_name')
    .eq('id', lead_id)
    .single();

  if (!lead) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }

  let enriched = false;

  // Only enrich if email is missing and we have a contact name
  if (!lead.contact_email && lead.contact_name && lead.company_name) {
    const nameParts = lead.contact_name.trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    try {
      const email = await findEmail({
        firstName,
        lastName,
        company: lead.company_name,
      });

      if (email) {
        await supabase
          .from('leads')
          .update({ contact_email: email })
          .eq('id', lead_id);

        await logEvent(lead_id, 'contact_enriched', `${email} found via Apollo`, {
          email,
          method: 'apollo',
        });

        enriched = true;
      }
    } catch (err) {
      console.error('Apollo enrichment error:', err);
    }
  }

  // Always fire journalist discovery regardless of enrichment result
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  fetch(`${appUrl}/api/discover/journalists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lead_id }),
  }).catch(console.error);

  return NextResponse.json({ enriched, lead_id });
}
