# PromoteHour — Press Release Monitor & PR Autopilot
# Claude Code Project Brief — v3.0

## What This App Does
Monitors 6 press release wire services every 15 minutes.
Scores each release with Claude API. Leads scoring 60+:
 1. Contact email enriched via Apollo.io if missing
 2. Journalists discovered via 3 layers:
    - Layer 1: query existing journalist database
    - Layer 2: Claude knowledge base (Prompt 3A)
    - Layer 3: Claude web search (Prompt 3B)
 3. New journalists auto-added to journalists table
 4. Company outreach email sent via Instantly.ai
Team manually confirms payment, then clicks Launch in dashboard.
Claude writes personalised pitches → sent via Resend.

## Wire Services (ALL 6 must run in parallel)
1. PR Newswire:   prnewswire.com/rss/news-releases-list.rss
2. BusinessWire:  businesswire.com/rss/home/?rss=G1
3. GlobeNewswire: globenewswire.com/RssFeed/subjectcode/15
4. PRWeb:         prweb.com/rss/news-releases.xml
5. EIN Presswire: einpresswire.com/rss/
6. AccessWire:    HTTP scrape via Firecrawl (no RSS)

## Daily Volume Target
400-600 company outreach emails per day.
1-2% conversion = 5-10 paying customers per day.

## Pricing
Starter: $99  — 100 personalised journalist pitches
Growth:  $199 — 300 personalised journalist pitches
Both: Day 3 + Day 5 follow-ups. Results report Day 5.
NO STRIPE in MVP. Team invoices manually.

## No Categories
Categories have been REMOVED in v3.
Journalist matching uses: industry_keywords + target_audience
+ Claude knowledge base + web search. No fixed taxonomy.

## Journalist Auto-Discovery Rules
- Dedup key: normalise(name) + '_' + normalise(outlet)
- Check dedup_key before every insert to journalists table
- Set discovery_source: manual | knowledge_base | web_search
- Attempt Apollo email lookup for all new journalists found
- Never pitch journalist where last_pitched_at < 30 days ago

## Follow-up & Report Schedule
Day 0: Campaign launch (100 or 300 pitches sent)
Day 3: First follow-up to non-responders
Day 5: Second + final follow-up to non-responders
Day 5: Results report email sent to company
Max 2 follow-ups per journalist. Stop if journalist replies.

## Manual Campaign Flow (no Stripe)
1. Company replies to outreach email
2. Team clicks 'Mark as Paid' + selects tier in dashboard
3. Team clicks 'Launch Campaign' in dashboard
4. System generates + sends all pitches automatically

## Critical Rules
1. source_url UNIQUE — check before every leads insert
2. Truncate press release text to 4000 chars before Claude
3. Wrap all JSON.parse(claude_response) in try/catch
4. DELETE leads where score < 60 or news_type = other
5. NEVER pitch journalist: last_pitched_at < 30 days ago
6. Max 2 follow-ups per journalist per campaign
7. SUPABASE_SERVICE_ROLE_KEY: server-side only
8. Cron routes: POST method, return {processed,added,skipped}
9. Prompt 3B needs tools:[{type:'web_search_20250305',
   name:'web_search'}] in the API call body

## Database Tables
leads               — one row per press release
journalists         — seeded + auto-grows from discovery
matched_journalists — lead x journalist pairings + pitches
outreach_log        — append-only log of all emails sent
pipeline_events     — event sourcing for activity feed

## Tech Stack
Next.js 14 App Router · TypeScript · Tailwind · Supabase
Claude API (with web_search tool for Prompt 3B)
Instantly.ai · Resend · Apollo.io · Firecrawl · Railway

## Design
Background #0a0a0a · Cards #161616 · Borders #262626
Accent #00d4aa teal · Syne (display) + DM Sans (body)

## Current Session
SESSION: [NUMBER]
GOAL: [WHAT YOU ARE BUILDING THIS SESSION]

PromoteHour  ·  PRD v3.0 — Wire Services + AI Discovery  ·  March 2026  ·  Confidential
