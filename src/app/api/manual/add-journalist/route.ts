import { NextRequest, NextResponse } from 'next/server';

// Redirect to the journalists API
export async function POST(req: NextRequest) {
  const body = await req.json();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const response = await fetch(`${appUrl}/api/journalists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json();
  return NextResponse.json(data, { status: response.status });
}
