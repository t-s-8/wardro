import type { D1Database } from '@cloudflare/workers-types';

export function createId(prefix = ''): string {
  const raw = crypto.randomUUID();
  return prefix ? `${prefix}_${raw}` : raw;
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

// Max 1.5 MB per stored object (chunked into <=256KB rows for D1 Free no-card storage)
export const MAX_IMAGE_BYTES = 1_572_864;
export const CHUNK_SIZE_BYTES = 262_144;

/**
 * Validates actual decoded magic bytes so spoofed extensions or Content-Type headers are rejected.
 */
export function detectImageMimeFromBytes(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF" ???? "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export function validateImageUpload(
  bytes: Uint8Array,
  declaredMime?: string,
): { ok: true; mimeType: string } | { ok: false; code: string; message: string } {
  if (bytes.byteLength === 0) {
    return { ok: false, code: 'empty_file', message: 'Image file is empty.' };
  }
  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      code: 'file_too_large',
      message: `Image exceeds the ${Math.round((MAX_IMAGE_BYTES / 1024 / 1024) * 10) / 10} MB storage limit. Please resize or compress before uploading.`,
    };
  }
  const detected = detectImageMimeFromBytes(bytes);
  if (!detected || !ALLOWED_IMAGE_MIME_TYPES.has(detected)) {
    return {
      ok: false,
      code: 'unsupported_image_type',
      message: 'Only valid JPEG, PNG, or WebP images are accepted.',
    };
  }
  if (
    declaredMime &&
    declaredMime !== detected &&
    ALLOWED_IMAGE_MIME_TYPES.has(declaredMime)
  ) {
    // Prefer actual detected MIME type if mismatch within allowed set, reject non-images
  }
  return { ok: true, mimeType: detected };
}

export function getClientIp(headers: Headers): string {
  return (
    headers.get('cf-connecting-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'local'
  );
}

/**
 * Fixed-window rate limiter persisted in D1 rate_limit_buckets.
 */
export async function checkRateLimit(
  db: D1Database,
  bucketKey: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const windowStart = Math.floor(nowSec / windowSeconds) * windowSeconds;

  const existing = await db
    .prepare('SELECT window_start, count FROM rate_limit_buckets WHERE bucket_key = ?')
    .bind(bucketKey)
    .first<{ window_start: number; count: number }>();

  if (!existing || existing.window_start !== windowStart) {
    await db
      .prepare(
        'INSERT INTO rate_limit_buckets (bucket_key, window_start, count) VALUES (?, ?, 1) ON CONFLICT(bucket_key) DO UPDATE SET window_start = excluded.window_start, count = 1',
      )
      .bind(bucketKey, windowStart)
      .run();
    return { allowed: true, remaining: Math.max(0, maxRequests - 1) };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  const next = existing.count + 1;
  await db
    .prepare('UPDATE rate_limit_buckets SET count = ? WHERE bucket_key = ?')
    .bind(next, bucketKey)
    .run();
  return { allowed: true, remaining: Math.max(0, maxRequests - next) };
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isUploadedFile(
  value: unknown,
): value is { arrayBuffer(): Promise<ArrayBuffer>; type: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'arrayBuffer' in value &&
    typeof (value as { arrayBuffer?: unknown }).arrayBuffer === 'function'
  );
}

export function arrayBufferToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}
