import { NextResponse } from 'next/server';

export async function POST() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const response = await fetch(`${appUrl}/api/cron/ingest-wires`, {
    method: 'POST',
  });

  const data = await response.json();
  return NextResponse.json(data);
}
