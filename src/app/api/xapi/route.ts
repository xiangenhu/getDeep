import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { nativeRequest, studio, studioConfigured } from '@/lib/studio-server';
import { VERBS } from '@/lib/xapi';

const endpoint = 'https://oauth.skoonline.org/genai/services/activity/subtext/statements';
const verbs = new Set<string>(Object.values(VERBS).map(v => v.id));
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

export async function POST(request: NextRequest) {
  if (!studioConfigured() || process.env.USE_SYSTEM_LRS === 'false')
    return NextResponse.json({ stored: false, reason: 'Studio Activity unavailable' });
  try {
    const req = nativeRequest(request);
    studio().originCheck(req);
    const user = await studio().user(req);
    if (!user?.handle) return NextResponse.json({ stored: false }, { status: 401 });

    const row = await request.json();
    // Never reassign an event from a previous account after a login change.
    if (typeof row?.actor?.mbox !== 'string' || row.actor.mbox.toLowerCase() !== 'mailto:' + user.email.toLowerCase() ||
        (row.actor.objectType !== undefined && row.actor.objectType !== 'Agent') ||
        Object.keys(row.actor).some(key => !['mbox','name','objectType'].includes(key)))
      return NextResponse.json({ stored: false }, { status: 403 });
    if (!verbs.has(row?.verb?.id) || typeof row?.object?.id !== 'string' ||
        !row.object.id.startsWith('https://subtext.app/activities/') ||
        (row.id !== undefined && (typeof row.id !== 'string' || !uuid.test(row.id))))
      return NextResponse.json({ stored: false }, { status: 400 });

    // Old tabs may omit the ID. The server commits only on a gateway receipt.
    const id = row.id ?? randomUUID();
    // The signed-in account was verified above. Forward the original actor
    // and statement, keeping the session proof outside the payload.
    const statement = { ...row, id };
    const auth = Buffer.from(`${process.env.PROXY_CLIENT_ID}:${process.env.PROXY_CLIENT_SECRET}`).toString('base64');
    const response = await fetch(endpoint + '?statementId=' + id, {
      method: 'PUT', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: 'Basic ' + auth,
        'X-Studio-Session': user.handle,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(statement),
    });
    if (response.status !== 204) return NextResponse.json({ stored: false }, { status: 502 });
    return NextResponse.json({ stored: true, id });
  } catch (error) {
    const status = (error as {status?: number})?.status;
    return NextResponse.json({ stored: false }, { status: status === 403 ? 403 : 502 });
  }
}
