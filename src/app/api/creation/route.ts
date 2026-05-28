import { NextRequest, NextResponse } from 'next/server';
import { saveJSON, loadJSON } from '@/lib/gcs';
import type { FocusBox } from '@/lib/types';
import crypto from 'crypto';

interface StoredCreation {
  id: string;
  imageUrl: string;
  title: string;
  message: string;
  form_note: string;
  recipe: string;
  language: string;
  link?: string;
  linkLabel?: string;
  duration?: number;
  tone?: string;
  customVoice?: string;
  focus?: FocusBox[];
  createdBy: string;
  createdAt: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageUrl, title, message, form_note, recipe, language, link, linkLabel, duration, tone, customVoice, focus, email } = body;

    if (!title || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const id = crypto.randomUUID().slice(0, 12);
    const creation: StoredCreation = {
      id,
      imageUrl,
      title,
      message,
      form_note,
      recipe: recipe || '',
      language: language || 'en',
      link: link || '',
      linkLabel: linkLabel || '',
      duration: typeof duration === 'number' ? duration : 30,
      tone: tone || '',
      customVoice: customVoice || '',
      focus: Array.isArray(focus) ? focus : [],
      createdBy: email || 'anonymous',
      createdAt: new Date().toISOString(),
    };

    await saveJSON(`creations/${id}.json`, creation);

    return NextResponse.json({ id, shareUrl: `/s/${id}` });
  } catch (err) {
    console.error('Creation save error:', err);
    return NextResponse.json(
      { error: 'Failed to save creation' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }

    const creation = await loadJSON<StoredCreation>(`creations/${id}.json`);
    if (!creation) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json(creation);
  } catch (err) {
    console.error('Creation load error:', err);
    return NextResponse.json({ error: 'Failed to load creation' }, { status: 500 });
  }
}
