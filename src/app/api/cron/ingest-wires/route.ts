import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { fetchRSSFeed, WIRE_FEEDS } from '@/lib/rss';
import { fetchPage } from '@/lib/firecrawl';
import { logEvent } from '@/lib/pipeline';

// AccessWire scraping via Firecrawl
async function fetchAccessWireItems() {
  try {
    const html = await fetchPage('https://www.accesswire.com/newsroom');
    // Extract URLs from the scraped text using regex
    const urlMatches = html.match(/https:\/\/www\.accesswire\.com\/\d+\/[^\s"')]+/g) || [];
    const uniqueUrls = Array.from(new Set(urlMatches)).slice(0, 20);
    return uniqueUrls.map((url) => ({
      title: 'AccessWire Release',
      link: url,
      pubDate: new Date().toISOString(),
      description: '',
    }));
  } catch (err) {
    console.error('AccessWire fetch error:', err);
    return [];
  }
}

export async function POST() {
  const supabase = createServerClient();
  let checked = 0;
  let new_found = 0;
  let already_seen = 0;

  try {
    // Fetch all 6 wire services in parallel
    const [prnewswire, businesswire, globenewswire, prweb, ein, accesswire] =
      await Promise.allSettled([
        fetchRSSFeed(WIRE_FEEDS.prnewswire),
        fetchRSSFeed(WIRE_FEEDS.businesswire),
        fetchRSSFeed(WIRE_FEEDS.globenewswire),
        fetchRSSFeed(WIRE_FEEDS.prweb),
        fetchRSSFeed(WIRE_FEEDS.ein),
        fetchAccessWireItems(),
      ]);

    const feeds = [
      { source: 'prnewswire', result: prnewswire },
      { source: 'businesswire', result: businesswire },
      { source: 'globenewswire', result: globenewswire },
      { source: 'prweb', result: prweb },
      { source: 'ein', result: ein },
      { source: 'accesswire', result: accesswire },
    ];

    // Process each feed
    for (const { source, result } of feeds) {
      if (result.status === 'rejected') {
        console.error(`${source} feed failed:`, result.reason);
        continue;
      }

      const items = result.value;
      checked += items.length;

      for (const item of items) {
        if (!item.link) continue;

        // Check if URL already exists (dedup)
        const { data: existing } = await supabase
          .from('leads')
          .select('id')
          .eq('source_url', item.link)
          .single();

        if (existing) {
          already_seen++;
          continue;
        }

        // Fetch full press release text
        let rawContent = '';
        try {
          rawContent = await fetchPage(item.link);
        } catch (err) {
          console.error(`Scrape failed for ${item.link}:`, err);
          rawContent = item.description || item.title || '';
        }

        // Insert new lead
        const { data: lead, error: insertError } = await supabase
          .from('leads')
          .insert({
            wire_source: source,
            source_url: item.link,
            raw_content: rawContent.slice(0, 4000),
            status: 'new',
          })
          .select('id')
          .single();

        if (insertError || !lead) {
          console.error('Insert error:', insertError);
          continue;
        }

        new_found++;

        // Log signal detection
        await logEvent(lead.id, 'signal_detected', `${item.title} — ${source}`, {
          source,
          url: item.link,
          title: item.title,
        });

        // Fire scoring in background (non-blocking)
        fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/enrich/score`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lead_id: lead.id }),
        }).catch((err) => console.error('Score trigger failed:', err));
      }
    }

    return NextResponse.json({
      checked,
      new_found,
      already_seen,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Ingest error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
