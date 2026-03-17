import { createServerClient } from './supabase';
import type { PipelineEvent } from '@/types';

export async function logEvent(
  leadId: string | null,
  eventType: PipelineEvent['event_type'],
  description: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  const supabase = createServerClient();

  await supabase.from('pipeline_events').insert({
    lead_id: leadId,
    event_type: eventType,
    description,
    metadata: metadata || {},
  });
}
