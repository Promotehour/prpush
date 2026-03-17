import Parser from 'rss-parser';
import type { RSSItem } from '@/types';

const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'PromoteHour/1.0 RSS Monitor',
  },
});

export async function fetchRSSFeed(url: string): Promise<RSSItem[]> {
  const feed = await parser.parseURL(url);

  return feed.items
    .filter((item) => item.link)
    .map((item) => ({
      title: item.title || '',
      link: item.link!,
      pubDate: item.pubDate || item.isoDate || new Date().toISOString(),
      description: item.contentSnippet || item.summary || item.content || '',
    }));
}

// Wire service RSS feed URLs
export const WIRE_FEEDS = {
  prnewswire: 'https://www.prnewswire.com/rss/news-releases-list.rss',
  businesswire: 'https://feed.businesswire.com/rss/home/?rss=G1',
  globenewswire: 'https://www.globenewswire.com/RssFeed/subjectcode/15',
  prweb: 'https://www.prweb.com/rss/news-releases.xml',
  ein: 'https://www.einpresswire.com/rss/',
} as const;

export type WireSource = keyof typeof WIRE_FEEDS | 'accesswire';
