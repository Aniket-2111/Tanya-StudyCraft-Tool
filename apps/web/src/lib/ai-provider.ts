import type { AIRequestPayload, LanguageCode } from '@studycraft/shared';

export interface AIConfig {
  configured: boolean;
  provider?: 'openai' | 'gemini' | 'anthropic' | 'openai-compatible';
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

export function getAIConfig(): AIConfig {
  const apiKey = process.env.AI_API_KEY?.trim();
  const providerRaw = (process.env.AI_PROVIDER?.trim().toLowerCase() || '') as AIConfig['provider'] | '';

  if (!apiKey || !providerRaw) {
    return { configured: false };
  }

  if (!['openai', 'gemini', 'anthropic', 'openai-compatible'].includes(providerRaw)) {
    return { configured: false };
  }

  const defaultModels: Record<NonNullable<AIConfig['provider']>, string> = {
    openai: 'gpt-4o-mini',
    gemini: 'gemini-2.0-flash',
    anthropic: 'claude-3-5-haiku-latest',
    'openai-compatible': 'gpt-4o-mini',
  };

  return {
    configured: true,
    provider: providerRaw,
    apiKey,
    model: process.env.AI_MODEL?.trim() || defaultModels[providerRaw],
    baseUrl: process.env.AI_BASE_URL?.trim(),
  };
}

// Best-effort sliding-window IP rate limiter (note: serverless instances do not share memory globally)
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSeconds: number } {
  const maxPerMinute = Math.max(1, Number(process.env.AI_RATE_LIMIT_PER_MINUTE || 15));
  const now = Date.now();
  const windowMs = 60_000;
  const existing = (rateBuckets.get(clientKey) ?? []).filter((t) => now - t < windowMs);

  if (existing.length >= maxPerMinute) {
    const oldest = existing[0] ?? now;
    rateBuckets.set(clientKey, existing);
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)) };
  }

  existing.push(now);
  rateBuckets.set(clientKey, existing);
  if (rateBuckets.size > 500) {
    const firstKey = rateBuckets.keys().next().value;
    if (firstKey) rateBuckets.delete(firstKey);
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  mr: 'Marathi (मराठी)',
};

const MODE_INSTRUCTIONS: Record<AIRequestPayload['mode'], string> = {
  ask: 'Answer the student question accurately, clearly, and concisely.',
  'explain-simple': 'Explain the topic in very simple, beginner-friendly language using relatable analogies.',
  'explain-detailed': 'Provide a thorough, structured academic explanation covering key concepts and nuances.',
  'step-by-step': 'Solve or explain step-by-step, clearly numbering each reasoning step.',
  examples: 'Provide clear worked examples illustrating the concept.',
  'summary-short': 'Write a crisp, high-yield short summary (bullet points preferred).',
  'summary-long': 'Write a comprehensive structured summary covering all major points.',
  'revision-notes': 'Create exam-ready revision notes with headings, key definitions, and takeaways.',
  'chapter-explanation': 'Break down the chapter content into organized sections with key points.',
  translate: 'Translate the provided content accurately while keeping academic terminology clear.',
  'practice-questions': 'Generate 5–8 practice questions with brief model answers.',
  mcq: 'Generate 5 multiple-choice questions (4 options each) and list the correct answer and short explanation.',
  'exam-prep': 'Provide an exam-focused study guide highlighting likely question types, mistakes to avoid, and key facts.',
};

export function buildSystemAndUserPrompts(payload: AIRequestPayload): {
  system: string;
  user: string;
} {
  const langName = LANGUAGE_LABELS[payload.targetLanguage] ?? 'English';
  const system = [
    'You are STUDYCRAFT Tutor, a supportive, accurate educational assistant for school, college, and exam-prep students.',
    `Respond in ${langName}.`,
    `Task instruction: ${MODE_INSTRUCTIONS[payload.mode]}`,
    'Use clean Markdown formatting. Be honest when a fact is uncertain or missing from the provided text.',
  ].join(' ');

  const parts: string[] = [];
  if (payload.subject) parts.push(`Subject: ${payload.subject}`);
  parts.push(`Student Request:\n${payload.prompt}`);
  if (payload.contextText?.trim()) {
    parts.push(`Student-Provided Reference Text:\n${payload.contextText.trim()}`);
  }

  return { system, user: parts.join('\n\n') };
}

export async function callAIProvider(
  config: AIConfig,
  payload: AIRequestPayload
): Promise<{ content: string; model: string; provider: string }> {
  if (!config.configured || !config.apiKey || !config.provider || !config.model) {
    throw new Error('AI provider is not configured.');
  }

  const { system, user } = buildSystemAndUserPrompts(payload);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);

  try {
    if (config.provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        config.model
      )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
        }),
      });
      if (!res.ok) {
        throw new Error(`AI provider returned status ${res.status}.`);
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text !== 'string' || !text.trim()) {
        throw new Error('AI provider returned an empty response.');
      }
      return { content: text.trim(), model: config.model, provider: config.provider };
    }

    if (config.provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey,
          'anthropic-version': '2023-06-01',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: config.model,
          max_tokens: 2048,
          system,
          messages: [{ role: 'user', content: user }],
        }),
      });
      if (!res.ok) {
        throw new Error(`AI provider returned status ${res.status}.`);
      }
      const data = await res.json();
      const text = data?.content?.[0]?.text;
      if (typeof text !== 'string' || !text.trim()) {
        throw new Error('AI provider returned an empty response.');
      }
      return { content: text.trim(), model: config.model, provider: config.provider };
    }

    // OpenAI & OpenAI-compatible gateways
    const baseUrl = (config.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.model,
        temperature: 0.4,
        max_tokens: 2048,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`AI provider returned status ${res.status}.`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('AI provider returned an empty response.');
    }
    return { content: text.trim(), model: config.model, provider: config.provider };
  } finally {
    clearTimeout(timeout);
  }
}
