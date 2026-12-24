// @vitest-environment node
import http from 'node:http';
import { describe, expect, it } from 'vitest';
import {
  BrevoEmailProvider,
  createEmailProvider,
  isPasswordResetEnabled,
  parseSender,
} from '../../src/worker/lib/email';

describe('email providers (Resend & Brevo)', () => {
  it('returns null when any required EMAIL_* variable is missing', () => {
    expect(createEmailProvider({})).toBeNull();
    expect(
      createEmailProvider({ EMAIL_PROVIDER: 'brevo', EMAIL_API_KEY: 'xkeysib-test' }),
    ).toBeNull();
    expect(
      createEmailProvider({ EMAIL_PROVIDER: 'brevo', EMAIL_FROM: 'a@example.com' }),
    ).toBeNull();
    expect(
      createEmailProvider({ EMAIL_API_KEY: 'xkeysib-test', EMAIL_FROM: 'a@example.com' }),
    ).toBeNull();
    expect(
      isPasswordResetEnabled({ EMAIL_PROVIDER: 'brevo', EMAIL_API_KEY: 'xkeysib-test' }),
    ).toBe(false);
  });

  it('selects BrevoEmailProvider when EMAIL_PROVIDER=brevo and all vars are set', () => {
    const provider = createEmailProvider({
      EMAIL_PROVIDER: 'brevo',
      EMAIL_API_KEY: 'xkeysib-test-key',
      EMAIL_FROM: 'WARDRO <sender@gmail.com>',
    });
    expect(provider).not.toBeNull();
    expect(provider?.name).toBe('brevo');
  });

  it('parses EMAIL_FROM with display name and bare address cleanly', () => {
    expect(parseSender('WARDRO <address@gmail.com>')).toEqual({
      name: 'WARDRO',
      email: 'address@gmail.com',
    });
    expect(parseSender('"WARDRO Studio" <address@gmail.com>')).toEqual({
      name: 'WARDRO Studio',
      email: 'address@gmail.com',
    });
    expect(parseSender('address@gmail.com')).toEqual({
      email: 'address@gmail.com',
    });
  });

  it('sends expected api-key header, sender, and recipient to local HTTP stub', async () => {
    const captured: {
      apiKey?: string;
      body?: {
        sender?: { name?: string; email?: string };
        to?: Array<{ email?: string }>;
        subject?: string;
        textContent?: string;
      };
    } = {};

    const server = http.createServer((req, res) => {
      captured.apiKey = req.headers['api-key'] as string | undefined;
      const chunks: Buffer[] = [];
      req.on('data', (chunk: Buffer) => chunks.push(chunk));
      req.on('end', () => {
        captured.body = JSON.parse(
          Buffer.concat(chunks).toString('utf8'),
        ) as typeof captured.body;
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ messageId: '<stub-123@brevo>' }));
      });
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as { port: number };

    try {
      const provider = new BrevoEmailProvider(
        'xkeysib-stub-secret',
        'WARDRO <verified@gmail.com>',
        `http://127.0.0.1:${addr.port}/v3/smtp/email`,
      );
      await provider.send({
        to: 'user@example.com',
        subject: 'Reset your WARDRO password',
        text: 'Reset link body',
      });

      expect(captured.apiKey).toBe('xkeysib-stub-secret');
      expect(captured.body?.sender).toEqual({
        name: 'WARDRO',
        email: 'verified@gmail.com',
      });
      expect(captured.body?.to).toEqual([{ email: 'user@example.com' }]);
      expect(captured.body?.subject).toBe('Reset your WARDRO password');
      expect(captured.body?.textContent).toBe('Reset link body');
    } finally {
      server.close();
    }
  });

  it('surfaces a 400 response as email_provider_error:400', async () => {
    const server = http.createServer((_req, res) => {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({ code: 'invalid_parameter', message: 'Sender not verified' }),
      );
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as { port: number };

    try {
      const provider = new BrevoEmailProvider(
        'xkeysib-stub-secret',
        'unverified@gmail.com',
        `http://127.0.0.1:${addr.port}/v3/smtp/email`,
      );
      await expect(
        provider.send({
          to: 'user@example.com',
          subject: 'Reset',
          text: 'Body',
        }),
      ).rejects.toThrow('email_provider_error:400');
    } finally {
      server.close();
    }
  });
});
