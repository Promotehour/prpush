// Firecrawl API wrapper for scraping press release full text

const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY!;
const FIRECRAWL_BASE_URL = 'https://api.firecrawl.dev/v0';

export async function fetchPage(url: string): Promise<string> {
  const response = await fetch(`${FIRECRAWL_BASE_URL}/scrape`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
    },
    body: JSON.stringify({
      url,
      pageOptions: {
        onlyMainContent: true,
        removeBase64Images: true,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Firecrawl error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json() as { data?: { markdown?: string; content?: string } };

  if (!data.data) {
    throw new Error('No data returned from Firecrawl');
  }

  const text = data.data.markdown || data.data.content || '';
  return text.slice(0, 4000);
}
