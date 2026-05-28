import { NextRequest, NextResponse } from 'next/server';
import { saveJSON, loadJSON } from '@/lib/gcs';
import type { UserProfile } from '@/lib/profile';

function emailToPath(email: string): string {
  const safe = email.replace(/[^a-zA-Z0-9@._-]/g, '_');
  return `profiles/${safe}.json`;
}

export async function GET(request: NextRequest) {
  try {
    const email = request.nextUrl.searchParams.get('email');
    if (!email) {
      return NextResponse.json({ error: 'Missing email' }, { status: 400 });
    }

    const profile = await loadJSON<UserProfile>(emailToPath(email));
    return NextResponse.json({ profile });
  } catch (err) {
    console.error('Profile load error:', err);
    return NextResponse.json({ profile: null });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, profile } = body as { email: string; profile: UserProfile };

    if (!email || !profile) {
      return NextResponse.json({ error: 'Missing email or profile' }, { status: 400 });
    }

    await saveJSON(emailToPath(email), profile);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Profile save error:', err);
    return NextResponse.json(
      { error: 'Failed to save profile' },
      { status: 500 }
    );
  }
}
