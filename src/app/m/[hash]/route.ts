import { NextRequest, NextResponse } from 'next/server';
import { downloadAsBuffer } from '@/lib/gcs';
import { listVariants, loadVariant, pickRandom } from '@/lib/movie';

// A movie URL serves a *random* variant on each request, so never cache it.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ hash: string }> }
) {
  const { hash } = await params;

  const variants = await listVariants(hash);
  if (!variants.length) {
    return NextResponse.json({ error: 'No movie found' }, { status: 404 });
  }

  const id = pickRandom(variants);
  const format = request.nextUrl.searchParams.get('format');

  // JSON for the React app; self-contained HTML (default) for direct delivery.
  if (format === 'json') {
    const movie = await loadVariant(hash, id);
    if (!movie) return NextResponse.json({ error: 'No movie found' }, { status: 404 });
    return NextResponse.json(movie, { headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    const html = await downloadAsBuffer(`movies/${hash}/${id}/index.html`);
    return new NextResponse(new Uint8Array(html), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json({ error: 'No movie found' }, { status: 404 });
  }
}
