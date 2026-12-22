import type { ProviderStatus } from '@shared/schemas';

export class ApiRequestError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.status = status;
  }
}

async function fetchJson<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...init?.headers,
    },
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    throw new ApiRequestError(
      'invalid_response',
      'Received an unexpected response from the server.',
      response.status,
    );
  }

  if (
    !response.ok ||
    typeof payload !== 'object' ||
    payload === null ||
    !('ok' in payload) ||
    payload.ok !== true ||
    !('data' in payload)
  ) {
    const errObj = (payload as { error?: { code?: string; message?: string } })?.error;
    throw new ApiRequestError(
      errObj?.code ?? 'request_failed',
      errObj?.message ?? 'Unable to complete the request right now.',
      response.status,
    );
  }

  return payload.data as T;
}

export interface HealthData {
  service: string;
  version: string;
  milestone: number;
  status: string;
  timestamp: string;
}

export interface ProvidersStatusData {
  providers: ProviderStatus[];
}

export const api = {
  health: () => fetchJson<HealthData>('/api/v1/health'),
  providersStatus: () => fetchJson<ProvidersStatusData>('/api/v1/providers/status'),
};
