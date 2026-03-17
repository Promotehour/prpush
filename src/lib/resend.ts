import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY!);

const FROM_EMAIL = 'PromoteHour <campaigns@promotehour.com>';

export async function sendPitch(params: {
  to: string;
  toName: string;
  subject: string;
  body: string;
  leadId: string;
  tags?: Record<string, string>;
}): Promise<{ id: string }> {
  const { data, error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    subject: params.subject,
    text: params.body,
    tags: [
      { name: 'lead_id', value: params.leadId },
      { name: 'type', value: 'journalist_pitch' },
      ...(params.tags
        ? Object.entries(params.tags).map(([name, value]) => ({ name, value }))
        : []),
    ],
  });

  if (error) {
    throw new Error(`Resend error: ${error.message}`);
  }

  return { id: data!.id };
}

export async function sendReport(params: {
  to: string;
  toName: string;
  subject: string;
  body: string;
  leadId: string;
}): Promise<{ id: string }> {
  const { data, error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    subject: params.subject,
    text: params.body,
    tags: [
      { name: 'lead_id', value: params.leadId },
      { name: 'type', value: 'results_report' },
    ],
  });

  if (error) {
    throw new Error(`Resend error: ${error.message}`);
  }

  return { id: data!.id };
}

export default resend;
