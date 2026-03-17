import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

export interface ClaudeTool {
  type: string;
  name: string;
}

export async function callClaude(
  userPrompt: string,
  systemPrompt: string,
  tools?: ClaudeTool[]
): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const params: any = {
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1000,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  };

  if (tools && tools.length > 0) {
    params.tools = tools;
  }

  const response = await client.messages.create(params as Anthropic.MessageCreateParamsNonStreaming);

  // Extract text content from response
  const textBlock = response.content.find((block) => block.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('No text content in Claude response');
  }

  return textBlock.text;
}

export async function callClaudeJSON<T>(
  userPrompt: string,
  systemPrompt: string,
  tools?: ClaudeTool[]
): Promise<T> {
  const raw = await callClaude(userPrompt, systemPrompt, tools);

  // Strip markdown code fences if present
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Attempt to extract JSON from response
    const jsonMatch = cleaned.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]) as T;
    }
    throw new Error(`Failed to parse Claude JSON response: ${cleaned.slice(0, 200)}`);
  }
}

export default client;
