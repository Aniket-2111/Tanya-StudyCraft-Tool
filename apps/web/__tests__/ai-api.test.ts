import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { GET, POST } from '../src/app/api/ai/route';
import { NextRequest } from 'next/server';

describe('AI serverless API route', () => {
  const originalProvider = process.env.AI_PROVIDER;
  const originalKey = process.env.AI_API_KEY;

  beforeEach(() => {
    delete process.env.AI_PROVIDER;
    delete process.env.AI_API_KEY;
  });

  afterEach(() => {
    if (originalProvider !== undefined) process.env.AI_PROVIDER = originalProvider;
    else delete process.env.AI_PROVIDER;
    if (originalKey !== undefined) process.env.AI_API_KEY = originalKey;
    else delete process.env.AI_API_KEY;
  });

  it('reports configured: false without exposing secrets', async () => {
    const res = await GET();
    const json = await res.json();
    expect(json.configured).toBe(false);
    expect(json.provider).toBeNull();
  });

  it('returns 503 when AI provider is not configured', async () => {
    const req = new NextRequest('http://localhost/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'explain-simple',
        prompt: 'Explain photosynthesis',
        targetLanguage: 'en',
        consentGiven: true,
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.configured).toBe(false);
  });

  it('rejects requests without explicit consent when configured', async () => {
    process.env.AI_PROVIDER = 'openai';
    process.env.AI_API_KEY = 'dummy-test-key';
    const req = new NextRequest('http://localhost/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'ask',
        prompt: 'Hello',
        targetLanguage: 'en',
        consentGiven: false,
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.ok).toBe(false);
  });
});
