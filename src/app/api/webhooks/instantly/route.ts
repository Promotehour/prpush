import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import crypto from 'crypto';

function verifySignature(payload: string, signature: string, secret: string): boolean {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('x-instantly-signature') || '';
  const secret = process.env.INSTANTLY_WEBHOOK_SECRET || '';

  if (secret && !verifySignature(body, signature, secret)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const event = JSON.parse(body) as {
    event_type: string;
    lead_email?: string;
    timestamp?: string;
  };

  const supabase = createServerClient();

  // Find the outreach log entry by recipient email
  const { data: log } = await supabase
    .from('outreach_log')
    .select('id, lead_id')
    .eq('recipient_email', event.lead_email || '')
    .eq('recipient_type', 'company')
    .order('sent_at', { ascending: false })
    .limit(1)
    .single();

  if (!log) {
    return NextResponse.json({ received: true });
  }

  const now = new Date().toISOString();

  if (event.event_type === 'email_opened') {
    await supabase
      .from('outreach_log')
      .update({ opened_at: now })
      .eq('id', log.id);
  } else if (event.event_type === 'email_replied') {
    await supabase
      .from('outreach_log')
      .update({ replied_at: now })
      .eq('id', log.id);

    // Notify team via email (using Resend)
    try {
      const { default: resend } = await import('@/lib/resend');
      const teamEmail = process.env.TEAM_EMAIL || 'team@promotehour.com';

      await resend.emails.send({
        from: 'PromoteHour System <system@promotehour.com>',
        to: teamEmail,
        subject: `Company Reply: ${event.lead_email}`,
        text: `A company has replied to your outreach email.\n\nEmail: ${event.lead_email}\nLead ID: ${log.lead_id}\n\nCheck the dashboard: ${process.env.NEXT_PUBLIC_APP_URL}/leads/${log.lead_id}`,
      });
    } catch (err) {
      console.error('Failed to notify team:', err);
    }
  }

  return NextResponse.json({ received: true });
}
