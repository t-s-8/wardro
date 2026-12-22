import type { D1Database } from '@cloudflare/workers-types';

export interface Env {
  DB?: D1Database;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  IMAGE_ENHANCEMENT_PROVIDER?: string;
  IMAGE_ENHANCEMENT_API_KEY?: string;
  TRY_ON_PROVIDER?: string;
  TRY_ON_API_URL?: string;
  TRY_ON_API_KEY?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  EMAIL_PROVIDER?: string;
  EMAIL_API_KEY?: string;
  EMAIL_FROM?: string;
  WEATHER_API_KEY?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface AppVariables {
  user: AuthUser | null;
}

export type WorkerContext = {
  Bindings: Env;
  Variables: AppVariables;
};
