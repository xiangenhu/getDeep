import { NextRequest, NextResponse } from 'next/server';

const LRS_ENDPOINT = process.env.LRS_ENDPOINT;
const LRS_USERNAME = process.env.LRS_USERNAME;
const LRS_PASSWORD = process.env.LRS_PASSWORD;

export async function POST(request: NextRequest) {
  if (!LRS_ENDPOINT || !LRS_USERNAME || !LRS_PASSWORD) {
    const statement = await request.json();
    console.log('[xAPI] LRS not configured. Statement:', JSON.stringify(statement, null, 2));
    return NextResponse.json({ stored: false, reason: 'LRS not configured' });
  }

  try {
    const statement = await request.json();

    const auth = Buffer.from(`${LRS_USERNAME}:${LRS_PASSWORD}`).toString('base64');

    const res = await fetch(`${LRS_ENDPOINT}/statements`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
        'X-Experience-API-Version': '1.0.3',
      },
      body: JSON.stringify([statement]),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error('[xAPI] LRS error:', res.status, text);
      return NextResponse.json(
        { stored: false, error: text.slice(0, 200) },
        { status: res.status }
      );
    }

    return NextResponse.json({ stored: true });
  } catch (err) {
    console.error('[xAPI] Proxy error:', err);
    return NextResponse.json(
      { stored: false, error: 'Failed to forward statement' },
      { status: 500 }
    );
  }
}
