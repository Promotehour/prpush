// Instantly.ai API wrapper for company outreach emails

const INSTANTLY_API_KEY = process.env.INSTANTLY_API_KEY!;
const INSTANTLY_CAMPAIGN_ID = process.env.INSTANTLY_CAMPAIGN_ID!;
const INSTANTLY_BASE_URL = 'https://api.instantly.ai/api/v1';

export async function sendEmail(params: {
  to: string;
  toName: string;
  subject: string;
  body: string;
}): Promise<{ id: string }> {
  const response = await fetch(`${INSTANTLY_BASE_URL}/lead/add`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${INSTANTLY_API_KEY}`,
    },
    body: JSON.stringify({
      api_key: INSTANTLY_API_KEY,
      campaign_id: INSTANTLY_CAMPAIGN_ID,
      skip_if_in_workspace: true,
      leads: [
        {
          email: params.to,
          first_name: params.toName.split(' ')[0] || params.toName,
          last_name: params.toName.split(' ').slice(1).join(' ') || '',
          custom_variables: {
            subject: params.subject,
            body: params.body,
          },
        },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Instantly error: ${response.status} — ${err}`);
  }

  await response.json();
  return { id: `instantly_${Date.now()}` };
}
