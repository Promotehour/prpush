// Deduplication utilities for journalist database

export function normalise(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

export function buildDedupKey(name: string, outlet: string): string {
  return `${normalise(name)}_${normalise(outlet)}`;
}
