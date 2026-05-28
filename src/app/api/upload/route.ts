import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { uploadImage } from '@/lib/gcs';

const MAX_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Use JPEG, PNG, WEBP, or GIF.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 8MB.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    // Content hash so the same photo maps to the same movie pool across re-uploads.
    const imageHash = crypto.createHash('sha256').update(buffer).digest('hex');
    const { gcsPath, publicUrl } = await uploadImage(buffer, file.name, file.type);

    return NextResponse.json({
      publicUrl,
      gcsPath,
      imageHash,
      fileName: file.name,
      fileSize: file.size,
      mediaType: file.type,
    });
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json(
      { error: 'Upload failed. Check GCS configuration.' },
      { status: 500 }
    );
  }
}
