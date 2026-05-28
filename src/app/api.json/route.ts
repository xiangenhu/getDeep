// Machine-readable API spec for third-party apps/agents: GET /api.json
import { NextRequest, NextResponse } from 'next/server';
import { buildOpenApiSpec } from '@/lib/openapi';

export async function GET(request: NextRequest) {
  const origin = process.env.APP_URL || new URL(request.url).origin;
  return NextResponse.json(buildOpenApiSpec(origin), {
    headers: {
      'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*', // let third-party tools fetch the spec
    },
  });
}
