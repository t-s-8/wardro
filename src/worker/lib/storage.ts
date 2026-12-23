import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';
import type { StorageProvider } from '@shared/providers';
import { CHUNK_SIZE_BYTES, createId } from './security';

export type MediaPurpose =
  | 'garment_original'
  | 'garment_enhanced'
  | 'try_on_person'
  | 'try_on_result'
  | 'inspiration';

export interface StoredMediaMeta {
  objectKey: string;
  userId: string;
  purpose: MediaPurpose;
  contentType: string;
  byteSize: number;
  chunkCount: number;
  createdAt: string;
}

/**
 * Per-user storage quota on the free 500 MB D1 database (no card required).
 * Client compresses uploads to WebP <= ~250 KB (~80 garments per 20 MB user quota).
 */
export const MAX_USER_STORAGE_BYTES = 20 * 1024 * 1024; // 20 MB

export async function getUserStorageUsage(
  db: D1Database,
  userId: string,
): Promise<{ usedBytes: number; quotaBytes: number; objectCount: number }> {
  const row = await db
    .prepare(
      'SELECT COALESCE(SUM(byte_size), 0) AS used_bytes, COUNT(*) AS object_count FROM media_objects WHERE user_id = ?',
    )
    .bind(userId)
    .first<{ used_bytes: number; object_count: number }>();

  return {
    usedBytes: Number(row?.used_bytes ?? 0),
    quotaBytes: MAX_USER_STORAGE_BYTES,
    objectCount: Number(row?.object_count ?? 0),
  };
}

export async function checkUserStorageQuota(
  db: D1Database,
  userId: string,
  incomingBytes: number,
  replacingBytes = 0,
): Promise<
  | { allowed: true; usedBytes: number; quotaBytes: number }
  | { allowed: false; usedBytes: number; quotaBytes: number; message: string }
> {
  const usage = await getUserStorageUsage(db, userId);
  const projected = Math.max(0, usage.usedBytes - replacingBytes) + incomingBytes;
  if (projected > usage.quotaBytes) {
    const usedMb = (usage.usedBytes / (1024 * 1024)).toFixed(1);
    const limitMb = Math.round(usage.quotaBytes / (1024 * 1024));
    return {
      allowed: false,
      usedBytes: usage.usedBytes,
      quotaBytes: usage.quotaBytes,
      message: `Storage quota exceeded (${usedMb} MB of ${limitMb} MB used). Delete unused photos or try-on results to free space.`,
    };
  }
  return {
    allowed: true,
    usedBytes: usage.usedBytes,
    quotaBytes: usage.quotaBytes,
  };
}

export async function pruneExpiredRateLimitBuckets(
  db: D1Database,
  maxAgeSeconds = 86_400,
): Promise<number> {
  const cutoff = Math.floor(Date.now() / 1000) - maxAgeSeconds;
  const res = await db
    .prepare('DELETE FROM rate_limit_buckets WHERE window_start < ?')
    .bind(cutoff)
    .run();
  return Number(res.meta?.changes ?? 0);
}

/**
 * No-card Cloudflare D1 chunked object storage adapter.
 * Stores binary payloads split into <=256KB BLOB rows inside media_chunks
 * so every row stays well below D1's 2MB row/BLOB limit.
 */
export class D1ChunkedStorageProvider implements StorageProvider {
  readonly name = 'cloudflare-d1-chunked';
  private readonly db: D1Database;
  private readonly ownerUserId: string;
  private readonly purpose: MediaPurpose;

  constructor(db: D1Database, ownerUserId: string, purpose: MediaPurpose) {
    this.db = db;
    this.ownerUserId = ownerUserId;
    this.purpose = purpose;
  }

  async putObject(key: string, body: ArrayBuffer, contentType: string): Promise<void> {
    const bytes = new Uint8Array(body);
    const chunkCount = Math.max(1, Math.ceil(bytes.byteLength / CHUNK_SIZE_BYTES));
    const createdAt = new Date().toISOString();

    const statements: D1PreparedStatement[] = [
      this.db
        .prepare(
          'INSERT INTO media_objects (object_key, user_id, purpose, content_type, byte_size, chunk_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          key,
          this.ownerUserId,
          this.purpose,
          contentType,
          bytes.byteLength,
          chunkCount,
          createdAt,
        ),
    ];

    for (let i = 0; i < chunkCount; i++) {
      const start = i * CHUNK_SIZE_BYTES;
      const end = Math.min(start + CHUNK_SIZE_BYTES, bytes.byteLength);
      const slice = bytes.slice(start, end);
      statements.push(
        this.db
          .prepare(
            'INSERT INTO media_chunks (object_key, chunk_index, data) VALUES (?, ?, ?)',
          )
          .bind(key, i, slice),
      );
    }

    await this.db.batch(statements);
  }

  async getObject(
    key: string,
  ): Promise<{ body: ArrayBuffer; contentType: string } | null> {
    const meta = await this.db
      .prepare(
        'SELECT object_key, content_type, byte_size FROM media_objects WHERE object_key = ? AND user_id = ?',
      )
      .bind(key, this.ownerUserId)
      .first<{ object_key: string; content_type: string; byte_size: number }>();

    if (!meta) return null;

    const chunks = await this.db
      .prepare(
        'SELECT chunk_index, data FROM media_chunks WHERE object_key = ? ORDER BY chunk_index ASC',
      )
      .bind(key)
      .all<{ chunk_index: number; data: ArrayBuffer | number[] }>();

    const combined = new Uint8Array(meta.byte_size);
    let offset = 0;
    for (const row of chunks.results) {
      const chunkBytes =
        row.data instanceof ArrayBuffer
          ? new Uint8Array(row.data)
          : new Uint8Array(row.data);
      combined.set(chunkBytes, offset);
      offset += chunkBytes.byteLength;
    }

    return { body: combined.buffer, contentType: meta.content_type };
  }

  async deleteObject(key: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM media_objects WHERE object_key = ? AND user_id = ?')
      .bind(key, this.ownerUserId)
      .run();
  }
}

export function generateSafeMediaKey(purpose: MediaPurpose, mimeType: string): string {
  const ext =
    mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  return `${purpose}-${createId('obj')}.${ext}`;
}
