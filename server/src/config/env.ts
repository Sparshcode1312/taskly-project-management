import 'dotenv/config';
import { z } from 'zod';

function withDefaultConnectTimeout(urlValue: string): string {
  try {
    const parsed = new URL(urlValue);
    if (parsed.protocol === 'postgresql:' || parsed.protocol === 'postgres:') {
      if (!parsed.searchParams.has('connect_timeout')) {
        parsed.searchParams.set('connect_timeout', '30');
      }
      if (!parsed.searchParams.has('pool_timeout')) {
        parsed.searchParams.set('pool_timeout', '30');
      }
      return parsed.toString();
    }
  } catch {
    // Keep original string if URL parsing fails
  }
  return urlValue;
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required').optional(),
    JWT_SECRET: z
      .string()
      .min(32, 'JWT_SECRET must be at least 32 characters long'),
    JWT_EXPIRES_IN: z.string().min(1).default('7d'),
    COOKIE_NAME: z.string().min(1).default('pmt_auth_token'),
    COOKIE_SECURE: z
      .enum(['true', 'false'])
      .optional()
      .transform((val) => val === 'true'),
    COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    CLIENT_URL: z.string().min(1).optional(),
    GEMINI_API_KEY: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : undefined)),
    GEMINI_MODEL: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : 'gemini-3.8-flash'))
      .refine((value) => /^[a-zA-Z0-9._-]+$/.test(value), {
        message: 'GEMINI_MODEL must be a valid Gemini model identifier',
      }),
    AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(25000),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (!data.DATABASE_URL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['DATABASE_URL'],
          message: 'DATABASE_URL must be explicitly set in production',
        });
      }
      if (!data.CLIENT_URL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['CLIENT_URL'],
          message: 'CLIENT_URL must be explicitly set in production',
        });
      }
      if (data.COOKIE_SAME_SITE === 'none' && !data.COOKIE_SECURE) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['COOKIE_SECURE'],
          message: 'COOKIE_SECURE must be true when COOKIE_SAME_SITE is none',
        });
      }
    }
  })
  .transform((data) => {
    const clientUrlRaw = data.CLIENT_URL ?? 'http://localhost:5173';
    const allowedOrigins = clientUrlRaw
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);

    const resolvedDbUrl = withDefaultConnectTimeout(
      data.DATABASE_URL ??
        'postgresql://postgres:postgres@localhost:5432/project_management?schema=public'
    );
    if (data.DATABASE_URL && process.env.DATABASE_URL) {
      process.env.DATABASE_URL = resolvedDbUrl;
    }

    return {
      ...data,
      DATABASE_URL: resolvedDbUrl,
      CLIENT_URL: allowedOrigins[0] ?? 'http://localhost:5173',
      ALLOWED_ORIGINS: allowedOrigins,
    };
  });

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${formatted}`);
  }

  return parsed.data;
}

export const env = loadEnv();
