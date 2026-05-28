import { NextRequest, NextResponse } from 'next/server';

const OAUTH_PROXY = process.env.OAUTH_PROXY_URL || process.env.NEXT_PUBLIC_OAUTH_PROXY_URL || 'https://oauth.xiangenhu.info';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, token, email, password, name, code } = body;

    let url: string;
    let method = 'POST';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    let reqBody: string | undefined;

    switch (action) {
      case 'userinfo':
        url = `${OAUTH_PROXY}/auth/userinfo`;
        method = 'GET';
        headers['Authorization'] = `Bearer ${token}`;
        break;
      case 'logout':
        url = `${OAUTH_PROXY}/auth/logout`;
        method = 'DELETE';
        headers['Authorization'] = `Bearer ${token}`;
        break;
      case 'login':
        url = `${OAUTH_PROXY}/user/login`;
        reqBody = JSON.stringify({ email, password });
        break;
      case 'register':
        url = `${OAUTH_PROXY}/user/register`;
        reqBody = JSON.stringify({ email, password, name });
        break;
      case 'verify':
        url = `${OAUTH_PROXY}/user/verify`;
        reqBody = JSON.stringify({ email, code });
        break;
      case 'resend-code':
        url = `${OAUTH_PROXY}/user/resend-code`;
        reqBody = JSON.stringify({ email });
        break;
      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }

    const res = await fetch(url, {
      method,
      headers,
      body: method !== 'GET' && method !== 'DELETE' ? reqBody : undefined,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json(
        { error: data.error || data.message || `Request failed (${res.status})` },
        { status: res.status }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error('[Auth proxy] Error:', err);
    return NextResponse.json(
      { error: 'Auth service unavailable' },
      { status: 502 }
    );
  }
}
