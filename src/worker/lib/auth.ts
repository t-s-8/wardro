import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/d1';
import { authSchema } from '../db/schema';
import type { Env } from './env';

export function resolveAuthBaseUrl(env: Env, requestUrl?: string): string {
  if (env.BETTER_AUTH_URL && env.BETTER_AUTH_URL.trim().length > 0) {
    return env.BETTER_AUTH_URL.trim().replace(/\/+$/, '');
  }
  if (requestUrl) {
    return new URL(requestUrl).origin;
  }
  return 'http://localhost:5173';
}

export function createAuth(env: Env, requestUrl?: string) {
  if (!env.DB) {
    throw new Error('D1 database binding (DB) is not configured.');
  }

  const baseURL = resolveAuthBaseUrl(env, requestUrl);
  const secret =
    env.BETTER_AUTH_SECRET && env.BETTER_AUTH_SECRET.trim().length >= 16
      ? env.BETTER_AUTH_SECRET.trim()
      : 'wardro-local-dev-only-secret-change-in-production-32bytes';

  const db = drizzle(env.DB, { schema: authSchema });

  return betterAuth({
    baseURL,
    secret,
    database: drizzleAdapter(db, {
      provider: 'sqlite',
      schema: authSchema,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification: false,
    },
    trustedOrigins: [baseURL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24,
      cookieCache: {
        enabled: true,
        maxAge: 60 * 5,
      },
    },
    advanced: {
      ipAddress: {
        ipAddressHeaders: ['cf-connecting-ip', 'x-forwarded-for'],
      },
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        secure: baseURL.startsWith('https://'),
      },
    },
  });
}
