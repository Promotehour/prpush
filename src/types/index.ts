// PromoteHour TypeScript Types v3.0

export interface Lead {
  id: string;
  wire_source: 'prnewswire' | 'businesswire' | 'globenewswire' | 'prweb' | 'ein' | 'accesswire';
  source_url: string;
  company_name?: string;
  contact_name?: string;
  contact_email?: string;
  contact_title?: string;
  product_or_news_summary?: string;
  news_type?: 'product_launch' | 'funding' | 'partnership' | 'award' | 'other';
  industry_keywords?: string[];
  target_audience?: string;
  opportunity_score?: number;
  pitch_angle?: string;
  raw_content?: string;
  status: 'new' | 'enriched' | 'discovery_done' | 'contacted' | 'confirmed' | 'pitching' | 'complete' | 'refunded';
  campaign_tier?: 'starter' | 'growth';
  created_at: string;
  contacted_at?: string;
  confirmed_at?: string;
  launched_at?: string;
}

export interface Journalist {
  id: string;
  name: string;
  outlet: string;
  email?: string;
  beat?: string;
  recent_article_headline?: string;
  recent_article_url?: string;
  audience_size?: number;
  response_rate?: number;
  last_pitched_at?: string;
  discovery_source: 'manual' | 'knowledge_base' | 'web_search';
  dedup_key: string;
  verified: boolean;
  active: boolean;
  created_at: string;
}

export interface MatchedJournalist {
  id: string;
  lead_id: string;
  journalist_id: string;
  match_score?: number;
  match_reason?: string;
  discovery_layer?: 'database' | 'knowledge_base' | 'web_search';
  pitch_subject?: string;
  pitch_body?: string;
  status: 'matched' | 'pitch_sent' | 'opened' | 'replied' | 'interested' | 'declined' | 'published';
  sent_at?: string;
  opened_at?: string;
  replied_at?: string;
  article_url?: string;
  published_at?: string;
  followup_number?: number;
  // Joined journalist data
  journalist?: Journalist;
}

export interface OutreachLog {
  id: string;
  lead_id: string;
  recipient_type: 'company' | 'journalist';
  recipient_email: string;
  recipient_name?: string;
  subject: string;
  body: string;
  sent_via?: 'instantly' | 'resend';
  sent_at: string;
  opened_at?: string;
  replied_at?: string;
  is_followup: boolean;
  followup_number?: number;
}

export interface PipelineEvent {
  id: string;
  lead_id?: string;
  event_type:
    | 'signal_detected'
    | 'scored'
    | 'contact_enriched'
    | 'journalists_discovered'
    | 'company_emailed'
    | 'manually_confirmed'
    | 'pitching_started'
    | 'journalist_replied'
    | 'article_published';
  description?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface Stats {
  leads_today: number;
  high_value_today: number;
  outreach_sent_today: number;
  awaiting_confirmation: number;
  active_campaigns: number;
  published_all_time: number;
}

export interface DiscoveredJournalist {
  name: string;
  outlet: string;
  beat: string;
  relevance_reason: string;
  match_score: number;
  recent_article_headline?: string;
  recent_article_url?: string;
}

export interface ParsedRelease {
  company_name: string;
  contact_name: string | null;
  contact_email: string | null;
  contact_title: string | null;
  product_or_news_summary: string;
  news_type: 'product_launch' | 'funding' | 'partnership' | 'award' | 'other';
  industry_keywords: string[];
  target_audience: string;
  opportunity_score: number;
  pitch_angle: string;
}

export interface GeneratedEmail {
  subject: string;
  body: string;
}

export interface RSSItem {
  title: string;
  link: string;
  pubDate: string;
  description?: string;
}
