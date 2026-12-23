import type { Env } from './env';
import { arrayBufferToBase64, isSafeHttpUrl, validateImageUpload } from './security';

export interface TryOnDispatchInput {
  personImage: { bytes: Uint8Array; mimeType: string };
  garmentImages: Array<{
    itemId: string;
    name: string;
    bytes: Uint8Array;
    mimeType: string;
  }>;
}

export type TryOnDispatchResult =
  | {
      ok: true;
      providerJobId: string;
      imageBytes: Uint8Array;
      mimeType: string;
    }
  | {
      ok: false;
      code: string;
      message: string;
    };

export function isTryOnProviderConfigured(env: Env): boolean {
  const url = env.TRY_ON_API_URL?.trim() ?? '';
  const key = env.TRY_ON_API_KEY?.trim() ?? '';
  return url.length > 0 && key.length > 0 && isSafeHttpUrl(url);
}

/**
 * Dispatches a synchronous virtual try-on request to a configured provider endpoint.
 * Expects either raw image bytes (image/jpeg, image/png, image/webp) OR a JSON object
 * with `{ imageBase64: string, mimeType?: string, jobId?: string }`.
 * Never returns a fabricated result or fake queued status.
 */
export async function dispatchTryOnRequest(
  env: Env,
  input: TryOnDispatchInput,
): Promise<TryOnDispatchResult> {
  const apiUrl = env.TRY_ON_API_URL?.trim() ?? '';
  const apiKey = env.TRY_ON_API_KEY?.trim() ?? '';
  if (!isTryOnProviderConfigured(env)) {
    return {
      ok: false,
      code: 'provider_not_configured',
      message:
        'No virtual try-on provider is currently configured. WARDRO never displays fabricated try-on images.',
    };
  }

  let res: Response;
  try {
    res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'image/webp,image/png,image/jpeg,application/json',
      },
      body: JSON.stringify({
        personImage: {
          mimeType: input.personImage.mimeType,
          dataBase64: arrayBufferToBase64(input.personImage.bytes),
        },
        garments: input.garmentImages.map((g) => ({
          itemId: g.itemId,
          name: g.name,
          mimeType: g.mimeType,
          dataBase64: arrayBufferToBase64(g.bytes),
        })),
      }),
      signal: AbortSignal.timeout(25_000),
    });
  } catch {
    return {
      ok: false,
      code: 'provider_unreachable',
      message:
        'The configured virtual try-on provider could not be reached or timed out.',
    };
  }

  if (!res.ok) {
    return {
      ok: false,
      code: res.status === 429 ? 'quota_exceeded' : 'provider_error',
      message:
        res.status === 429
          ? 'Virtual try-on provider quota was exceeded.'
          : 'The virtual try-on provider returned an error.',
    };
  }

  const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
  const providerJobId = res.headers.get('x-job-id') ?? `ext_${crypto.randomUUID()}`;
  let imageBytes: Uint8Array;

  if (contentType.startsWith('image/')) {
    imageBytes = new Uint8Array(await res.arrayBuffer());
  } else if (contentType.includes('application/json')) {
    const json = (await res.json().catch(() => null)) as {
      imageBase64?: string;
      jobId?: string;
    } | null;
    if (!json?.imageBase64 || typeof json.imageBase64 !== 'string') {
      return {
        ok: false,
        code: 'invalid_provider_response',
        message: 'Provider did not return a valid try-on image.',
      };
    }
    const cleanBase64 = json.imageBase64.replace(/^data:image\/[a-z+]+;base64,/i, '');
    try {
      const binary = atob(cleanBase64);
      imageBytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        imageBytes[i] = binary.charCodeAt(i);
      }
    } catch {
      return {
        ok: false,
        code: 'invalid_provider_response',
        message: 'Provider returned malformed image data.',
      };
    }
    const validation = validateImageUpload(imageBytes);
    if (!validation.ok) {
      return {
        ok: false,
        code: 'invalid_provider_image',
        message: validation.message,
      };
    }
    return {
      ok: true,
      providerJobId: json.jobId ?? providerJobId,
      imageBytes,
      mimeType: validation.mimeType,
    };
  } else {
    return {
      ok: false,
      code: 'invalid_provider_response',
      message: 'Provider returned an unsupported response type.',
    };
  }

  const validation = validateImageUpload(imageBytes, contentType.split(';')[0]);
  if (!validation.ok) {
    return {
      ok: false,
      code: 'invalid_provider_image',
      message: validation.message,
    };
  }

  return {
    ok: true,
    providerJobId,
    imageBytes,
    mimeType: validation.mimeType,
  };
}
