import { NextRequest, NextResponse } from 'next/server';
import { aiRequestSchema } from '@studycraft/validation';
import { callAIProvider, checkRateLimit, getAIConfig } from '@/lib/ai-provider';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getCorsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export async function GET() {
  const cfg = getAIConfig();
  return NextResponse.json(
    {
      configured: cfg.configured,
      provider: cfg.configured ? cfg.provider : null,
      model: cfg.configured ? cfg.model : null,
    },
    { headers: getCorsHeaders() }
  );
}

export async function POST(req: NextRequest) {
  const headers = getCorsHeaders();
  const cfg = getAIConfig();

  if (!cfg.configured) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error: 'AI provider is not configured on this deployment.',
        message:
          'Configure AI_PROVIDER and AI_API_KEY in server environment variables (e.g., Vercel Settings) to enable the optional AI Tutor.',
      },
      { status: 503, headers }
    );
  }

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';

  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: `Rate limit reached. Please try again in ${rate.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: { ...headers, 'Retry-After': String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, configured: true, error: 'Invalid JSON request body.' },
      { status: 400, headers }
    );
  }

  const parsed = aiRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: parsed.error.issues[0]?.message ?? 'Invalid AI request.',
      },
      { status: 400, headers }
    );
  }

  try {
    // Intentionally NEVER logs prompt or document contents to preserve student privacy
    const result = await callAIProvider(cfg, parsed.data);
    return NextResponse.json(
      {
        ok: true,
        configured: true,
        provider: result.provider,
        model: result.model,
        content: result.content,
      },
      { headers }
    );
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'AbortError'
        ? 'The AI provider timed out. Please try again with a shorter prompt.'
        : 'Unable to complete the AI request. Please verify provider status or try again.';
    return NextResponse.json({ ok: false, configured: true, error: message }, { status: 502, headers });
  }
}
