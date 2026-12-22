import { describe, expect, it } from 'vitest';
import { app } from '../../src/worker/index';

describe('WARDRO Worker API', () => {
  it('returns healthy status with security headers', async () => {
    const res = await app.request('/api/v1/health', undefined, {});
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');

    const body = (await res.json()) as {
      ok: boolean;
      data: { service: string; milestone: number; status: string };
    };
    expect(body.ok).toBe(true);
    expect(body.data.service).toBe('wardro-api');
    expect(body.data.milestone).toBe(1);
    expect(body.data.status).toBe('healthy');
  });

  it('reports truthful provider statuses when no secrets are configured', async () => {
    const res = await app.request('/api/v1/providers/status', undefined, {});
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      ok: boolean;
      data: { providers: Array<{ id: string; configured: boolean; mode: string }> };
    };
    expect(body.ok).toBe(true);

    const tryOn = body.data.providers.find((p) => p.id === 'tryOn');
    expect(tryOn?.configured).toBe(false);
    expect(tryOn?.mode).toBe('not_configured');

    const textGen = body.data.providers.find((p) => p.id === 'textGeneration');
    expect(textGen?.configured).toBe(false);
    expect(textGen?.mode).toBe('fallback');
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

  it('returns safe 404 envelope for unknown API routes', async () => {
    const res = await app.request('/api/v1/does-not-exist', undefined, {});
    expect(res.status).toBe(404);
    const body = (await res.json()) as { ok: boolean; error: { code: string } };
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe('not_found');
  });
});
