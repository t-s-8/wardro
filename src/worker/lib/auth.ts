import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/d1';
import { authSchema } from '../db/schema';
import { createEmailProvider } from './email';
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

  const secret = env.BETTER_AUTH_SECRET?.trim() ?? '';
  if (secret.length < 16) {
    throw new Error(
      'BETTER_AUTH_SECRET is not configured (must be at least 16 characters).',
    );
  }

  const baseURL = resolveAuthBaseUrl(env, requestUrl);
  const emailProvider = createEmailProvider(env);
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
      ...(emailProvider
        ? {
            sendResetPassword: async ({
              user,
              url,
            }: {
              user: { email: string };
              url: string;
            }) => {
              await emailProvider.send({
                to: user.email,
                subject: 'Reset your WARDRO password',
                text: `Use the link below to reset your WARDRO password:\n\n${url}\n\nIf you did not request this, you can safely ignore this email.`,
              });
            },
          }
        : {}),
    },
    trustedOrigins: [baseURL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24,
      cookieCache: {
        enabled: false,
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

/**
 * Generates Set-Cookie headers that expire Better Auth session and cookieCache cookies
 * immediately (both standard and __Secure- prefixed variants).
 */
export function buildClearAuthCookieHeaders(isHttps: boolean): string[] {
  const names = [
    'better-auth.session_token',
    'better-auth.session_data',
    '__Secure-better-auth.session_token',
    '__Secure-better-auth.session_data',
  ];
  return names.map((name) => {
    const secure = isHttps || name.startsWith('__Secure-') ? '; Secure' : '';
    return `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
  });
}
