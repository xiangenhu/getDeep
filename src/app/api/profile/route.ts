import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { saveJSON, loadJSON } from '@/lib/gcs';
import { nativeRequest, studio } from '@/lib/studio-server';
import type { UserProfile } from '@/lib/profile';
const pathFor = (subject: string) => 'profiles/studio/' + createHash('sha256').update(subject).digest('hex') + '.json';
export async function GET(request: NextRequest) {
  try {
    const user = await studio().user(nativeRequest(request));
    if (!user) return NextResponse.json({ error: 'Sign in through Studio to load your profile.' }, { status: 401 });
    const email = request.nextUrl.searchParams.get('email');
    if (email && email.toLowerCase() !== user.email) return NextResponse.json({ error: 'This profile belongs to another account.' }, { status: 403 });
    const profile = await loadJSON<UserProfile>(pathFor(user.subject)) || await loadJSON<UserProfile>('profiles/' + user.email.replace(/[^a-zA-Z0-9@._-]/g, '_') + '.json');
    return NextResponse.json({ profile }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ error: 'Your private profile is temporarily unavailable.' }, { status: 503 }); }
}
export async function POST(request: NextRequest) {
  try {
    const req = nativeRequest(request); studio().originCheck(req); const user = await studio().user(req);
    if (!user) return NextResponse.json({ error: 'Sign in through Studio to save your profile.' }, { status: 401 });
    const { email, profile } = await request.json() as { email?: string; profile?: UserProfile };
    if (email && email.toLowerCase() !== user.email) return NextResponse.json({ error: 'This profile belongs to another account.' }, { status: 403 });
    if (!profile || typeof profile !== 'object' || !['dark', 'classic', 'delight'].includes(profile.theme) || typeof profile.defaultLanguage !== 'string') return NextResponse.json({ error: 'Provide a valid profile.' }, { status: 400 });
    await saveJSON(pathFor(user.subject), profile); return NextResponse.json({ success: true });
  } catch (error) { return NextResponse.json({ error: 'Your private profile could not be saved.' }, { status: (error as { status?: number }).status || 503 }); }
}
