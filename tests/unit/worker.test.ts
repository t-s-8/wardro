import { describe, expect, it } from 'vitest';
import { app } from '../../src/worker/index';

describe('WARDRO Worker API', () => {
  it('returns healthy status with security headers for monitoring', async () => {
    const res = await app.request('/api/v1/health', undefined, {});
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');

    const body = (await res.json()) as {
      ok: boolean;
      data: { service: string; storageMode: string; status: string };
    };
    expect(body.ok).toBe(true);
    expect(body.data.service).toBe('wardro-api');
    expect(body.data.storageMode).toBe('d1-chunked-no-card');
    expect(body.data.status).toBe('healthy');
  });

  it('removes the developer-facing /api/v1/providers/status route', async () => {
    const res = await app.request('/api/v1/providers/status', undefined, {});
    expect(res.status).toBe(404);
  });

  it('returns plain boolean capabilities without exposing provider names or secrets', async () => {
    const secret = 'super-secret-test-key-should-never-leak';
    const res = await app.request('/api/v1/capabilities', undefined, {
      GEMINI_API_KEY: secret,
    });
    expect(res.status).toBe(200);

    const rawText = await res.text();
    expect(rawText).not.toContain(secret);
    expect(rawText.toLowerCase()).not.toContain('gemini');
    expect(rawText.toLowerCase()).not.toContain('brevo');
    expect(rawText.toLowerCase()).not.toContain('resend');

    const body = JSON.parse(rawText) as {
      ok: boolean;
      data: {
        passwordResetAvailable: boolean;
        aiAnalysisAvailable: boolean;
        aiStylingAvailable: boolean;
      };
    };
    expect(body.data.passwordResetAvailable).toBe(false);
    expect(body.data.aiAnalysisAvailable).toBe(true);
    expect(body.data.aiStylingAvailable).toBe(true);
  });

  it('blocks unauthenticated access to protected routes', async () => {
    const protectedEndpoints: Array<[string, string]> = [
      ['GET', '/api/v1/me'],
      ['GET', '/api/v1/wardrobe'],
      ['POST', '/api/v1/outfits/generate'],
      ['GET', '/api/v1/media/some-key.webp'],
      ['GET', '/api/v1/media/cutout/itm_123'],
      ['DELETE', '/api/v1/me'],
    ];
    for (const [method, path] of protectedEndpoints) {
      const res = await app.request(path, { method }, {});
      expect(res.status).toBe(401);
    }
  });

  it('returns safe 404 envelope for unknown API routes', async () => {
    const res = await app.request('/api/v1/does-not-exist', undefined, {});
    expect(res.status).toBe(404);
    const body = (await res.json()) as { ok: boolean; error: { code: string } };
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe('not_found');
  });
});
