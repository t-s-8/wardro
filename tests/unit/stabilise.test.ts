// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { D1Database } from '@cloudflare/workers-types';
import { buildClearAuthCookieHeaders, createAuth } from '../../src/worker/lib/auth';
import { isPasswordResetEnabled } from '../../src/worker/lib/email';
import {
  checkUserStorageQuota,
  MAX_USER_STORAGE_BYTES,
  pruneExpiredRateLimitBuckets,
} from '../../src/worker/lib/storage';
import { app } from '../../src/worker/index';

function makeMockDb(overrides: {
  usedBytes?: number;
  objectCount?: number;
  prunedChanges?: number;
  aiOptIn?: number | null;
}) {
  return {
    prepare(sql: string) {
      return {
        bind(..._args: unknown[]) {
          return {
            async first() {
              if (sql.includes('SUM(byte_size)')) {
                return {
                  used_bytes: overrides.usedBytes ?? 0,
                  object_count: overrides.objectCount ?? 0,
                };
              }
              if (sql.includes('ai_analysis_opt_in')) {
                return overrides.aiOptIn === null
                  ? null
                  : { ai_analysis_opt_in: overrides.aiOptIn ?? 0 };
              }
              return null;
            },
            async all() {
              return { results: [] };
            },
            async run() {
              return { meta: { changes: overrides.prunedChanges ?? 0 } };
            },
          };
        },
      };
    },
    async batch() {
      return [];
    },
  } as unknown as D1Database;
}

describe('stabilise-and-ship guarantees', () => {
  it('throws instead of using a fallback BETTER_AUTH_SECRET', () => {
    const db = makeMockDb({});
    expect(() => createAuth({ DB: db })).toThrow(/BETTER_AUTH_SECRET/);
    expect(() => createAuth({ DB: db, BETTER_AUTH_SECRET: 'too-short' })).toThrow(
      /BETTER_AUTH_SECRET/,
    );
  });

  it('expires both standard and __Secure- session cookies on account deletion', () => {
    const headers = buildClearAuthCookieHeaders(true);
    expect(headers.length).toBeGreaterThanOrEqual(4);
    for (const h of headers) {
      expect(h).toContain('Max-Age=0');
      expect(h).toContain('HttpOnly');
      expect(h).toContain('Secure');
    }
  });

  it('gates password reset strictly on configured EmailProvider env vars', () => {
    expect(isPasswordResetEnabled({})).toBe(false);
    expect(isPasswordResetEnabled({ EMAIL_API_KEY: 'key' })).toBe(false);
    expect(
      isPasswordResetEnabled({
        EMAIL_PROVIDER: 'resend',
        EMAIL_API_KEY: 're_test_123',
        EMAIL_FROM: 'WARDRO <no-reply@example.com>',
      }),
    ).toBe(true);
  });

  it('enforces the 20 MB per-user storage quota and supports replacement credit', async () => {
    expect(MAX_USER_STORAGE_BYTES).toBe(20 * 1024 * 1024);

    const dbNearFull = makeMockDb({ usedBytes: MAX_USER_STORAGE_BYTES - 100 });
    const rejected = await checkUserStorageQuota(dbNearFull, 'user_1', 200);
    expect(rejected.allowed).toBe(false);

    // Replacing a 500-byte image with a 200-byte image fits inside quota
    const replaced = await checkUserStorageQuota(dbNearFull, 'user_1', 200, 500);
    expect(replaced.allowed).toBe(true);
  });

  it('prunes expired rate_limit_buckets rows', async () => {
    const db = makeMockDb({ prunedChanges: 7 });
    const deleted = await pruneExpiredRateLimitBuckets(db);
    expect(deleted).toBe(7);
  });

  it('returns 401 from GET /api/v1/me when signed out', async () => {
    const res = await app.request('/api/v1/me', undefined, {});
    expect(res.status).toBe(401);
  });
});
