-- PromoteHour Database Schema v3.0
-- Run this file to create all tables in Supabase

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. LEADS TABLE
CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wire_source text NOT NULL CHECK (wire_source IN ('prnewswire', 'businesswire', 'globenewswire', 'prweb', 'ein', 'accesswire')),
  source_url text UNIQUE NOT NULL,
  company_name text,
  contact_name text,
  contact_email text,
  contact_title text,
  product_or_news_summary text,
  news_type text CHECK (news_type IN ('product_launch', 'funding', 'partnership', 'award', 'other')),
  industry_keywords text[],
  target_audience text,
  opportunity_score integer CHECK (opportunity_score >= 0 AND opportunity_score <= 100),
  pitch_angle text,
  raw_content text,
  status text DEFAULT 'new' CHECK (status IN ('new', 'enriched', 'discovery_done', 'contacted', 'confirmed', 'pitching', 'complete', 'refunded')),
  campaign_tier text CHECK (campaign_tier IN ('starter', 'growth')),
  created_at timestamptz DEFAULT now(),
  contacted_at timestamptz,
  confirmed_at timestamptz,
  launched_at timestamptz
);

CREATE INDEX IF NOT EXISTS leads_status_idx ON leads(status);
CREATE INDEX IF NOT EXISTS leads_created_at_idx ON leads(created_at DESC);
CREATE INDEX IF NOT EXISTS leads_opportunity_score_idx ON leads(opportunity_score DESC);
CREATE INDEX IF NOT EXISTS leads_wire_source_idx ON leads(wire_source);

-- 2. JOURNALISTS TABLE
CREATE TABLE IF NOT EXISTS journalists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  outlet text NOT NULL,
  email text,
  beat text,
  recent_article_headline text,
  recent_article_url text,
  audience_size integer,
  response_rate decimal(3,2),
  last_pitched_at timestamptz,
  discovery_source text DEFAULT 'manual' CHECK (discovery_source IN ('manual', 'knowledge_base', 'web_search')),
  dedup_key text UNIQUE NOT NULL,
  verified boolean DEFAULT false,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS journalists_dedup_key_idx ON journalists(dedup_key);
CREATE INDEX IF NOT EXISTS journalists_beat_idx ON journalists(beat);
CREATE INDEX IF NOT EXISTS journalists_discovery_source_idx ON journalists(discovery_source);
CREATE INDEX IF NOT EXISTS journalists_last_pitched_at_idx ON journalists(last_pitched_at);

-- 3. MATCHED_JOURNALISTS TABLE
CREATE TABLE IF NOT EXISTS matched_journalists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  journalist_id uuid NOT NULL REFERENCES journalists(id),
  match_score integer CHECK (match_score >= 0 AND match_score <= 100),
  match_reason text,
  discovery_layer text CHECK (discovery_layer IN ('database', 'knowledge_base', 'web_search')),
  pitch_subject text,
  pitch_body text,
  status text DEFAULT 'matched' CHECK (status IN ('matched', 'pitch_sent', 'opened', 'replied', 'interested', 'declined', 'published')),
  sent_at timestamptz,
  opened_at timestamptz,
  replied_at timestamptz,
  article_url text,
  published_at timestamptz,
  followup_number integer
);

CREATE INDEX IF NOT EXISTS matched_journalists_lead_id_idx ON matched_journalists(lead_id);
CREATE INDEX IF NOT EXISTS matched_journalists_journalist_id_idx ON matched_journalists(journalist_id);
CREATE INDEX IF NOT EXISTS matched_journalists_status_idx ON matched_journalists(status);
CREATE INDEX IF NOT EXISTS matched_journalists_sent_at_idx ON matched_journalists(sent_at);

-- 4. OUTREACH_LOG TABLE
CREATE TABLE IF NOT EXISTS outreach_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES leads(id),
  recipient_type text NOT NULL CHECK (recipient_type IN ('company', 'journalist')),
  recipient_email text NOT NULL,
  recipient_name text,
  subject text NOT NULL,
  body text NOT NULL,
  sent_via text CHECK (sent_via IN ('instantly', 'resend')),
  sent_at timestamptz DEFAULT now(),
  opened_at timestamptz,
  replied_at timestamptz,
  is_followup boolean DEFAULT false,
  followup_number integer
);

CREATE INDEX IF NOT EXISTS outreach_log_lead_id_idx ON outreach_log(lead_id);
CREATE INDEX IF NOT EXISTS outreach_log_sent_at_idx ON outreach_log(sent_at DESC);
CREATE INDEX IF NOT EXISTS outreach_log_recipient_type_idx ON outreach_log(recipient_type);

-- 5. PIPELINE_EVENTS TABLE
CREATE TABLE IF NOT EXISTS pipeline_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES leads(id),
  event_type text NOT NULL CHECK (event_type IN (
    'signal_detected', 'scored', 'contact_enriched', 'journalists_discovered',
    'company_emailed', 'manually_confirmed', 'pitching_started',
    'journalist_replied', 'article_published'
  )),
  description text,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pipeline_events_lead_id_idx ON pipeline_events(lead_id);
CREATE INDEX IF NOT EXISTS pipeline_events_created_at_idx ON pipeline_events(created_at DESC);
CREATE INDEX IF NOT EXISTS pipeline_events_event_type_idx ON pipeline_events(event_type);

-- Enable Row Level Security (optional for internal admin dashboard)
-- For MVP with no authentication, RLS can remain disabled
-- ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE journalists ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE matched_journalists ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE outreach_log ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE pipeline_events ENABLE ROW LEVEL SECURITY;
