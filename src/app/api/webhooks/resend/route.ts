import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import crypto from 'crypto';
import { logEvent } from '@/lib/pipeline';

function verifySignature(payload: string, signature: string, secret: string): boolean {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('svix-signature') || req.headers.get('x-resend-signature') || '';
  const secret = process.env.RESEND_WEBHOOK_SECRET || '';

  if (secret && signature && !verifySignature(body, signature, secret)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const event = JSON.parse(body) as {
    type: string;
    data?: {
      email_id?: string;
      to?: string[];
      tags?: Array<{ name: string; value: string }>;
    };
  };

  if (!event.data) {
    return NextResponse.json({ received: true });
  }

  const supabase = createServerClient();
  const now = new Date().toISOString();

  // Extract lead_id and journalist_id from tags
  const tags = event.data.tags || [];
  const leadId = tags.find((t) => t.name === 'lead_id')?.value;
  const journalistId = tags.find((t) => t.name === 'journalist_id')?.value;
  const matchId = tags.find((t) => t.name === 'match_id')?.value;
  const toEmail = event.data.to?.[0];

  if (event.type === 'email.opened') {
    if (matchId) {
      await supabase
        .from('matched_journalists')
        .update({ opened_at: now, status: 'opened' })
        .eq('id', matchId)
        .eq('status', 'pitch_sent');
    }

    if (toEmail) {
      await supabase
        .from('outreach_log')
        .update({ opened_at: now })
        .eq('recipient_email', toEmail)
        .is('opened_at', null);
    }
  } else if (event.type === 'email.clicked') {
    // Track clicks same as opens for now
    if (matchId) {
      await supabase
        .from('matched_journalists')
        .update({ opened_at: now })
        .eq('id', matchId)
        .is('opened_at', null);
    }
  } else if (event.type === 'email.bounced' || event.type === 'email.complained') {
    // Mark journalist as inactive
    if (journalistId) {
      await supabase
        .from('journalists')
        .update({ active: false })
        .eq('id', journalistId);
    }
  }

  // Handle replies (if Resend sends reply events)
  if (event.type === 'email.replied') {
    if (matchId && leadId) {
      await supabase
        .from('matched_journalists')
        .update({ replied_at: now, status: 'replied' })
        .eq('id', matchId);

      if (toEmail && leadId) {
        // Get journalist name for event log
        const { data: match } = await supabase
          .from('matched_journalists')
          .select('journalists(name, outlet)')
          .eq('id', matchId)
          .single();

        const rawJ = match?.journalists;
        const journalist = ((Array.isArray(rawJ) ? rawJ[0] : rawJ) as unknown as { name: string; outlet: string } | null);
        if (journalist) {
          await logEvent(
            leadId,
            'journalist_replied',
            `Reply: ${journalist.name} at ${journalist.outlet}`,
            { journalist_id: journalistId, match_id: matchId }
          );
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
