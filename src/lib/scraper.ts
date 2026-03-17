import { fetchPage } from './firecrawl';

export async function scrapeFullText(url: string): Promise<string> {
  try {
    const text = await fetchPage(url);
    // Strip excessive whitespace
    return text
      .replace(/\n{3,}/g, '\n\n')
      .replace(/\s{3,}/g, ' ')
      .trim()
      .slice(0, 4000);
  } catch (err) {
    console.error(`Failed to scrape ${url}:`, err);
    return '';
  }
}
