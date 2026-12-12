import { NextResponse } from 'next/server';
export async function POST() { return NextResponse.json({ error: 'Use the common Studio account page for login, verification and password recovery.', signInUrl: '/auth/studio?method=email' }, { status: 409 }); }
