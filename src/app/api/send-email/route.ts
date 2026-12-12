import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { nativeRequest, studio } from '@/lib/studio-server';
export async function POST(request: NextRequest) {
  try {
    const req = nativeRequest(request); studio().originCheck(req); const user = await studio().user(req);
    if (!user) return NextResponse.json({ error: 'Sign in through the Studio account to send email.' }, { status: 401 });
    const { to, subject, body, requestId = randomUUID() } = await request.json();
    if (typeof to !== 'string' || !/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(to) || typeof subject !== 'string' || !subject.trim() || subject.length > 200 || typeof body !== 'string' || body.length > 20000 || typeof requestId !== 'string' || !/^[A-Za-z0-9_-]{16,100}$/.test(requestId)) return NextResponse.json({ error: 'Provide a single valid recipient, subject, plain-text message and request ID.' }, { status: 400 });
    const result = await studio().call('/services/smtp/send', { to, subject, body, requestId });
    if (result.success !== true || result.requestId !== requestId) return NextResponse.json({ error: 'Email delivery could not be confirmed. Do not automatically retry.' }, { status: 502 });
    return NextResponse.json({ success: true, requestId });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Registered email is unavailable.' }, { status: (error as { status?: number }).status || 503 }); }
}
