import { describe, expect, it } from 'vitest';
import {
  isSafeHttpUrl,
  MAX_IMAGE_BYTES,
  validateImageUpload,
} from '../../src/worker/lib/security';

describe('security upload & URL validators', () => {
  it('accepts valid JPEG magic bytes', () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    const res = validateImageUpload(jpeg, 'image/jpeg');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.mimeType).toBe('image/jpeg');
  });

  it('accepts valid PNG magic bytes', () => {
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const res = validateImageUpload(png, 'image/png');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.mimeType).toBe('image/png');
  });

  it('rejects HTML/script disguised with image/jpeg MIME header', () => {
    const fake = new TextEncoder().encode('<script>alert(1)</script>');
    const res = validateImageUpload(fake, 'image/jpeg');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe('unsupported_image_type');
  });

  it('rejects empty and oversized uploads', () => {
    expect(validateImageUpload(new Uint8Array(0)).ok).toBe(false);
    expect(validateImageUpload(new Uint8Array(MAX_IMAGE_BYTES + 1)).ok).toBe(false);
  });

  it('rejects dangerous URL schemes', () => {
    expect(isSafeHttpUrl('https://example.com')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,hi')).toBe(false);
  });
});
