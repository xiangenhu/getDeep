import { NextRequest, NextResponse } from 'next/server';

const OAUTH_PROXY = process.env.OAUTH_PROXY_URL || 'https://oauth.xiangenhu.info';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { to, subject, body: emailBody, html, gatewayToken } = body;

    if (!to || !subject || !gatewayToken) {
      return NextResponse.json(
        { error: 'Missing required fields: to, subject, gatewayToken' },
        { status: 400 }
      );
    }

    const res = await fetch(`${OAUTH_PROXY}/api/send-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to,
        subject,
        body: emailBody || '',
        html: html || '',
        gatewayToken,
        provider: 'google',
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error('[SMTP] Send failed:', res.status, text);
      return NextResponse.json(
        { error: `Email send failed: ${text.slice(0, 200)}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error('[SMTP] Proxy error:', err);
    return NextResponse.json(
      { error: 'Failed to send email' },
      { status: 500 }
    );
  }
}
