// Apollo.io API wrapper for contact email enrichment

const APOLLO_API_KEY = process.env.APOLLO_API_KEY!;
const APOLLO_BASE_URL = 'https://api.apollo.io/v1';

export async function findEmail(params: {
  firstName: string;
  lastName: string;
  company: string;
}): Promise<string | null> {
  const response = await fetch(`${APOLLO_BASE_URL}/people/match`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
      'X-Api-Key': APOLLO_API_KEY,
    },
    body: JSON.stringify({
      first_name: params.firstName,
      last_name: params.lastName,
      organization_name: params.company,
      reveal_personal_emails: false,
    }),
  });

  if (!response.ok) {
    console.error(`Apollo error: ${response.status} ${response.statusText}`);
    return null;
  }

  const data = await response.json() as {
    person?: { email?: string; email_status?: string };
  };

  if (data.person?.email && data.person.email_status !== 'invalid') {
    return data.person.email;
  }

  return null;
}
