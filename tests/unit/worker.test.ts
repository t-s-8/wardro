import { describe, expect, it } from 'vitest';
import { app } from '../../src/worker/index';

describe('WARDRO Worker API', () => {
  it('returns healthy status with security headers and no-card storage mode', async () => {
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

  it('reports truthful provider statuses without requiring a credit card for storage', async () => {
    const res = await app.request('/api/v1/providers/status', undefined, {});
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      ok: boolean;
      data: {
        providers: Array<{
          id: string;
          configured: boolean;
          mode: string;
          cardRequired?: string;
        }>;
      };
    };
    const storage = body.data.providers.find((p) => p.id === 'storage');
    expect(storage?.cardRequired).toBe('no');

    const tryOn = body.data.providers.find((p) => p.id === 'tryOn');
    expect(tryOn?.configured).toBe(false);
    expect(tryOn?.mode).toBe('not_configured');
  });

  it('detects optional Gemini key without exposing its value', async () => {
    const secret = 'super-secret-test-key-should-never-leak';
    const res = await app.request('/api/v1/providers/status', undefined, {
      GEMINI_API_KEY: secret,
    });
    const rawText = await res.text();
    expect(rawText).not.toContain(secret);

    const body = JSON.parse(rawText) as {
      ok: boolean;
      data: { providers: Array<{ id: string; configured: boolean; mode: string }> };
    };
    const vision = body.data.providers.find((p) => p.id === 'vision');
    expect(vision?.configured).toBe(true);
    expect(vision?.mode).toBe('active');
  });

  it('blocks unauthenticated access to protected routes', async () => {
    const protectedEndpoints: Array<[string, string]> = [
      ['GET', '/api/v1/me'],
      ['GET', '/api/v1/wardrobe'],
      ['POST', '/api/v1/outfits/generate'],
      ['GET', '/api/v1/media/some-key.webp'],
      ['POST', '/api/v1/try-on'],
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
