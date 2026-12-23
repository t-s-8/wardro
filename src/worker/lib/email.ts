import type { Env } from './env';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<void>;
}

class ResendEmailProvider implements EmailProvider {
  readonly name = 'resend';
  private readonly apiKey: string;
  private readonly from: string;

  constructor(apiKey: string, from: string) {
    this.apiKey = apiKey;
    this.from = from;
  }

  async send(message: EmailMessage): Promise<void> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      throw new Error(`email_provider_error:${res.status}`);
    }
  }
}

export function createEmailProvider(env: Env): EmailProvider | null {
  const provider = (env.EMAIL_PROVIDER ?? '').trim().toLowerCase();
  const apiKey = (env.EMAIL_API_KEY ?? '').trim();
  const from = (env.EMAIL_FROM ?? '').trim();

  if (!provider || !apiKey || !from) {
    return null;
  }
  if (provider === 'resend') {
    return new ResendEmailProvider(apiKey, from);
  }
  return null;
}

export function isPasswordResetEnabled(env: Env): boolean {
  return createEmailProvider(env) !== null;
}
