import { describe, expect, it } from 'vitest';
import {
  aiRequestSchema,
  hasPdfMagicBytes,
  validatePdfFile,
} from '@studycraft/validation';
import { isSafeExternalUrl, buildWhatsAppShareUrl } from '@studycraft/shared';

describe('validation & security helpers', () => {
  it('accepts valid PDF files and rejects unsupported types', () => {
    expect(validatePdfFile({ name: 'notes.pdf', size: 1024, type: 'application/pdf' }).valid).toBe(true);
    expect(validatePdfFile({ name: 'photo.exe', size: 1024, type: 'application/octet-stream' }).valid).toBe(false);
    expect(validatePdfFile({ name: 'empty.pdf', size: 0, type: 'application/pdf' }).valid).toBe(false);
    expect(validatePdfFile({ name: 'huge.pdf', size: 60 * 1024 * 1024, type: 'application/pdf' }).valid).toBe(false);
  });

  it('checks %PDF- magic bytes', () => {
    const valid = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    const invalid = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
    expect(hasPdfMagicBytes(valid)).toBe(true);
    expect(hasPdfMagicBytes(invalid)).toBe(false);
  });

  it('enforces explicit consent on AI requests', () => {
    const bad = aiRequestSchema.safeParse({
      mode: 'explain-simple',
      prompt: 'What is osmosis?',
      targetLanguage: 'en',
      consentGiven: false,
    });
    expect(bad.success).toBe(false);

    const good = aiRequestSchema.safeParse({
      mode: 'explain-simple',
      prompt: 'What is osmosis?',
      targetLanguage: 'hi',
      consentGiven: true,
    });
    expect(good.success).toBe(true);
  });

  it('validates safe external URLs and builds WhatsApp share links', () => {
    expect(isSafeExternalUrl('https://example.com')).toBe(true);
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false);
    expect(buildWhatsAppShareUrl('Study pack!')).toContain('https://wa.me/?text=');
  });
});
