// PromoteHour Claude API Prompt Templates v3.0
// All placeholders use {{TOKEN}} format

// PROMPT 1 — Press Release Parser & Scorer
export const PROMPT_1_SYSTEM = `You are a PR intelligence analyst. Extract structured data from press releases and score their media appeal. Return valid JSON only. No markdown.`;

export function buildPrompt1(text: string): string {
  const truncated = text.slice(0, 4000);
  return `Analyse this press release and return JSON:
{
  "company_name": "string",
  "contact_name": "string or null — check the FOOTER for media contact",
  "contact_email": "string or null — look for email in the footer",
  "contact_title": "string or null",
  "product_or_news_summary": "string — 2 sentences max",
  "news_type": "product_launch | funding | partnership | award | other",
  "industry_keywords": ["3 to 5 keywords describing the product/company space"],
  "target_audience": "string — who this product or news is aimed at",
  "opportunity_score": integer 0-100,
  "pitch_angle": "string — one sentence, why journalists specifically care"
}
Scoring: 90-100 major newsworthy launch; 75-89 clear differentiation; 60-74 moderate appeal; below 60 assign news_type: other.
Press release: ${truncated}`;
}

// PROMPT 2 — Company Outreach Email
export const PROMPT_2_SYSTEM = `You are a PR outreach specialist at PromoteHour. Write concise, personalised cold emails. Return JSON only: { "subject": "string", "body": "string" }`;

export function buildPrompt2(params: {
  newsType: string;
  companyName: string;
  firstName: string;
  summary: string;
  pitchAngle: string;
  journalist1: { name: string; outlet: string; beat: string };
  journalist2: { name: string; outlet: string; beat: string };
  journalist3: { name: string; outlet: string; beat: string };
  totalCount: number;
}): string {
  return `Write a cold email offering to pitch journalists for this company.
News type: ${params.newsType}
Company name: ${params.companyName}
Contact first name: ${params.firstName}
Summary: ${params.summary}
Pitch angle: ${params.pitchAngle}
Top 3 journalists found:
  1. ${params.journalist1.name} at ${params.journalist1.outlet} — ${params.journalist1.beat}
  2. ${params.journalist2.name} at ${params.journalist2.outlet} — ${params.journalist2.beat}
  3. ${params.journalist3.name} at ${params.journalist3.outlet} — ${params.journalist3.beat}
Total journalists found: ${params.totalCount}
Rules:
  - Subject: 8 words max, curiosity-driven, specific to their news
  - Body: 110 words max
  - Open with one specific detail from their press release
  - Show the 3 journalist names and their outlets
  - Mention total number found (e.g. we found 47 journalists)
  - Pricing: $99 for 100 pitches, $199 for 300 pitches
  - Money-back guarantee if zero journalists respond
  - CTA: reply with the word interested
  - Sign off: PromoteHour Team
  - Never use: excited, leverage, game-changing, thrilled`;
}

// PROMPT 3A — Journalist Discovery via Knowledge Base
export const PROMPT_3A_SYSTEM = `You are a media intelligence expert with comprehensive knowledge of journalism, blogging, newsletters, and podcasts worldwide. Return JSON only.`;

export function buildPrompt3A(params: {
  summary: string;
  newsType: string;
  keywords: string[];
  targetAudience: string;
  pitchAngle: string;
}): string {
  return `Find journalists, editors, bloggers, newsletter writers, and podcast hosts who cover this type of story. Think broadly — include tier-one outlets, trade publications, niche blogs, newsletters, and regional press.
Story: ${params.summary}
News type: ${params.newsType}
Keywords: ${params.keywords.join(', ')}
Target audience: ${params.targetAudience}
Pitch angle: ${params.pitchAngle}
Return JSON array (max 25):
[{
  "name": "string — journalist full name",
  "outlet": "string — publication, newsletter, podcast, or blog name",
  "beat": "string — describe their coverage area specifically",
  "relevance_reason": "one sentence why they cover this",
  "match_score": integer 0-100
}]
Include outlets from any country. Do not limit to US.`;
}

// PROMPT 3B — Journalist Discovery via Web Search
export const PROMPT_3B_SYSTEM = `You are a media researcher. Use web search to find journalists and outlets actively covering this topic right now. Return JSON only.`;

export function buildPrompt3B(params: {
  summary: string;
  keywords: string[];
  targetAudience: string;
}): string {
  return `Search the web to find who is currently writing about this product area.
Story: ${params.summary}
Search using these keywords: ${params.keywords.join(', ')}
Search strategy:
  1. Search for recent reviews or articles about ${params.keywords[0] || 'this topic'}
  2. Search for journalists who wrote about similar products recently
  3. Search for newsletters or blogs covering ${params.targetAudience}
  4. Check bylines in top results to identify writer names
For each result found, extract the journalist name and outlet.
Return JSON array (max 20):
[{
  "name": "string or null if author not found",
  "outlet": "string",
  "beat": "string",
  "recent_article_headline": "string",
  "recent_article_url": "string",
  "relevance_reason": "one sentence",
  "match_score": integer 0-100
}]`;
}

// PROMPT 4 — Journalist Pitch Writer
export const PROMPT_4_SYSTEM = `You are a senior PR specialist writing personalised journalist pitches. Return JSON only: { "subject": "string", "body": "string" }. No markdown.`;

export function buildPrompt4(params: {
  journalistName: string;
  outlet: string;
  beat: string;
  recentArticleHeadline?: string;
  companyName: string;
  summary: string;
  pitchAngle: string;
}): string {
  return `Write a personalised pitch to this journalist.
Journalist: ${params.journalistName} at ${params.outlet}
Beat: ${params.beat}
${params.recentArticleHeadline ? `Recent article: ${params.recentArticleHeadline}` : ''}
Company: ${params.companyName}
Summary: ${params.summary}
Pitch angle: ${params.pitchAngle}
Rules:
  - Subject: 8 words max, specific to this product
  - Body: 130 words max, one paragraph
  - Open by referencing their recent article as context (not flattery)
  - Never start the body with I or My name is
  - Lead with the news angle, not the company name
  - No bullet points
  - End: Happy to send a sample or press kit if useful
  - Never use: excited, revolutionary, game-changing, thrilled`;
}

// FOLLOW-UP PROMPTS
export const FOLLOWUP_DAY3_SYSTEM = `You are a PR specialist writing brief follow-up emails. Return JSON only: { "subject": "string", "body": "string" }`;

export function buildFollowupDay3(params: {
  originalSubject: string;
  journalistName: string;
  companyName: string;
  summary: string;
}): string {
  return `Write a short Day 3 follow-up email for a journalist pitch that received no response.
Original subject: ${params.originalSubject}
Journalist: ${params.journalistName}
Company: ${params.companyName}
Summary: ${params.summary}
Rules:
  - Subject must start with "Re: " then the original subject
  - Body: 3 sentences max
  - Do not repeat the original pitch verbatim
  - Gentle nudge only — offer to provide more information or samples
  - No bullet points`;
}

export const FOLLOWUP_DAY5_SYSTEM = `You are a PR specialist writing final follow-up emails. Return JSON only: { "subject": "string", "body": "string" }`;

export function buildFollowupDay5(params: {
  originalSubject: string;
  journalistName: string;
  companyName: string;
  summary: string;
  pitchAngle: string;
}): string {
  return `Write a final Day 5 follow-up email for a journalist pitch that has not received a response.
Original subject: ${params.originalSubject}
Journalist: ${params.journalistName}
Company: ${params.companyName}
Summary: ${params.summary}
Alternative angle: ${params.pitchAngle}
Rules:
  - Subject must start with "Re: " then the original subject
  - Body: 3 sentences max
  - Offer a slightly different angle or ask if the timing is wrong
  - This is the final follow-up — make it count without being pushy
  - No bullet points`;
}

// RESULTS REPORT PROMPT
export const REPORT_SYSTEM = `You are a PR campaign analyst writing results summaries for clients. Return JSON only: { "subject": "string", "body": "string" }`;

export function buildReportPrompt(params: {
  companyName: string;
  contactFirstName: string;
  pitchesSent: number;
  openCount: number;
  replyCount: number;
  interestedCount: number;
  interestedJournalists: Array<{ name: string; outlet: string }>;
}): string {
  const openRate = params.pitchesSent > 0
    ? Math.round((params.openCount / params.pitchesSent) * 100)
    : 0;

  return `Write a Day 5 campaign results report for this company.
Company: ${params.companyName}
Contact: ${params.contactFirstName}
Results:
  - Pitches sent: ${params.pitchesSent}
  - Open rate: ${openRate}% (${params.openCount} opens)
  - Replies: ${params.replyCount}
  - Interested journalists: ${params.interestedCount}
${params.interestedJournalists.length > 0
    ? `Interested journalists:\n${params.interestedJournalists.map(j => `  - ${j.name} at ${j.outlet}`).join('\n')}`
    : ''}
Rules:
  - Subject: Campaign results for [Company] — 5-day summary
  - Body: 2 paragraphs
  - First paragraph: campaign performance summary with stats
  - Second paragraph: next steps + soft upsell (reply to start a second campaign)
  - Professional but warm tone
  - Include all stat numbers in first paragraph`;
}
