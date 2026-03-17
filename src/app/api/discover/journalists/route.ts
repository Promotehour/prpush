import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { callClaudeJSON } from '@/lib/anthropic';
import {
  buildPrompt3A,
  PROMPT_3A_SYSTEM,
  buildPrompt3B,
  PROMPT_3B_SYSTEM,
} from '@/lib/prompts';
import { buildDedupKey } from '@/lib/dedup';
import { findEmail } from '@/lib/apollo';
import { logEvent } from '@/lib/pipeline';
import type { DiscoveredJournalist } from '@/types';

interface Layer3BResult {
  name: string | null;
  outlet: string;
  beat: string;
  relevance_reason: string;
  match_score: number;
  recent_article_headline?: string;
  recent_article_url?: string;
}

export async function POST(req: NextRequest) {
  const { lead_id } = await req.json() as { lead_id: string };

  if (!lead_id) {
    return NextResponse.json({ error: 'lead_id required' }, { status: 400 });
  }

  const supabase = createServerClient();

  const { data: lead } = await supabase
    .from('leads')
    .select('*')
    .eq('id', lead_id)
    .single();

  if (!lead) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }

  const keywords: string[] = lead.industry_keywords || [];
  const summary = lead.product_or_news_summary || '';
  const newsType = lead.news_type || 'other';
  const targetAudience = lead.target_audience || '';
  const pitchAngle = lead.pitch_angle || '';

  let dbCount = 0;
  let knowledgeCount = 0;
  let webCount = 0;

  const allMatches: Array<{
    journalist_id: string;
    match_score: number;
    match_reason: string;
    discovery_layer: 'database' | 'knowledge_base' | 'web_search';
    recent_article_headline?: string;
    recent_article_url?: string;
  }> = [];

  // LAYER 1: Database query
  try {
    const { data: dbJournalists } = await supabase
      .from('journalists')
      .select('id, name, outlet, beat, dedup_key')
      .eq('active', true)
      .not('last_pitched_at', 'gte', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .limit(50);

    if (dbJournalists) {
      // Simple keyword matching on beat field
      const scored = dbJournalists
        .map((j) => {
          const beatLower = (j.beat || '').toLowerCase();
          const matchingKeywords = keywords.filter((kw) =>
            beatLower.includes(kw.toLowerCase())
          );
          const score = Math.min(100, 50 + matchingKeywords.length * 15);
          return { journalist: j, score, matchingKeywords };
        })
        .filter((j) => j.score >= 50)
        .sort((a, b) => b.score - a.score)
        .slice(0, 30);

      for (const { journalist, score } of scored) {
        allMatches.push({
          journalist_id: journalist.id,
          match_score: score,
          match_reason: `Covers ${journalist.beat} — matches ${keywords.join(', ')}`,
          discovery_layer: 'database',
        });
        dbCount++;
      }
    }
  } catch (err) {
    console.error('DB discovery error:', err);
  }

  // LAYER 2: Claude knowledge base
  const knowledgeJournalists: DiscoveredJournalist[] = [];
  try {
    const results = await callClaudeJSON<DiscoveredJournalist[]>(
      buildPrompt3A({ summary, newsType, keywords, targetAudience, pitchAngle }),
      PROMPT_3A_SYSTEM
    );
    knowledgeJournalists.push(...(Array.isArray(results) ? results : []));
  } catch (err) {
    console.error('Knowledge base discovery error:', err);
  }

  // LAYER 3: Claude web search
  const webJournalists: Layer3BResult[] = [];
  try {
    const results = await callClaudeJSON<Layer3BResult[]>(
      buildPrompt3B({ summary, keywords, targetAudience }),
      PROMPT_3B_SYSTEM,
      [{ type: 'web_search_20250305', name: 'web_search' }]
    );
    webJournalists.push(...(Array.isArray(results) ? results : []));
  } catch (err) {
    console.error('Web search discovery error:', err);
  }

  // Process and dedup knowledge base + web search results
  const processDiscoveredJournalist = async (
    j: Partial<Layer3BResult>,
    discoverySource: 'knowledge_base' | 'web_search',
    discoveryLayer: 'knowledge_base' | 'web_search'
  ) => {
    const name = j.name || 'Unknown Writer';
    const outlet = j.outlet || 'Unknown Publication';

    if (!outlet || outlet === 'Unknown Publication') return;

    const dedupKey = buildDedupKey(name, outlet);

    // Check if journalist already exists
    const { data: existing } = await supabase
      .from('journalists')
      .select('id')
      .eq('dedup_key', dedupKey)
      .single();

    let journalistId: string;

    if (existing) {
      journalistId = existing.id;
      // Update recent article if found via web search
      if (j.recent_article_headline && discoveryLayer === 'web_search') {
        await supabase
          .from('journalists')
          .update({
            recent_article_headline: j.recent_article_headline,
            recent_article_url: j.recent_article_url,
          })
          .eq('id', journalistId);
      }
    } else {
      // Insert new journalist
      let email: string | null = null;
      if (name !== 'Unknown Writer') {
        const nameParts = name.split(' ');
        try {
          email = await findEmail({
            firstName: nameParts[0] || '',
            lastName: nameParts.slice(1).join(' ') || '',
            company: outlet,
          });
        } catch {
          // Apollo lookup optional
        }
      }

      const { data: inserted } = await supabase
        .from('journalists')
        .insert({
          name,
          outlet,
          email,
          beat: j.beat || '',
          recent_article_headline: j.recent_article_headline,
          recent_article_url: j.recent_article_url,
          discovery_source: discoverySource,
          dedup_key: dedupKey,
          verified: false,
          active: true,
        })
        .select('id')
        .single();

      if (!inserted) return;
      journalistId = inserted.id;

      if (discoveryLayer === 'knowledge_base') knowledgeCount++;
      else webCount++;
    }

    // Add to matches if not already matched
    const alreadyMatched = allMatches.find((m) => m.journalist_id === journalistId);
    if (!alreadyMatched) {
      allMatches.push({
        journalist_id: journalistId,
        match_score: j.match_score || 70,
        match_reason: j.relevance_reason || '',
        discovery_layer: discoveryLayer,
        recent_article_headline: j.recent_article_headline,
        recent_article_url: j.recent_article_url,
      });
    }
  };

  for (const j of knowledgeJournalists) {
    await processDiscoveredJournalist(j, 'knowledge_base', 'knowledge_base');
  }

  for (const j of webJournalists) {
    await processDiscoveredJournalist(j, 'web_search', 'web_search');
  }

  // Insert all matches into matched_journalists
  if (allMatches.length > 0) {
    const matchRows = allMatches
      .sort((a, b) => b.match_score - a.match_score)
      .map((m) => ({
        lead_id,
        journalist_id: m.journalist_id,
        match_score: m.match_score,
        match_reason: m.match_reason,
        discovery_layer: m.discovery_layer,
        status: 'matched',
      }));

    await supabase.from('matched_journalists').insert(matchRows);
  }

  // Update lead status
  await supabase
    .from('leads')
    .update({ status: 'discovery_done' })
    .eq('id', lead_id);

  const totalFound = allMatches.length;

  await logEvent(
    lead_id,
    'journalists_discovered',
    `${totalFound} journalists found (${dbCount} DB · ${knowledgeCount} knowledge · ${webCount} web search)`,
    { total: totalFound, db: dbCount, knowledge: knowledgeCount, web: webCount }
  );

  // Fire company outreach
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  fetch(`${appUrl}/api/outreach/company-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lead_id }),
  }).catch(console.error);

  return NextResponse.json({
    lead_id,
    total_found: totalFound,
    db_count: dbCount,
    knowledge_count: knowledgeCount,
    web_count: webCount,
  });
}
