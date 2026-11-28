import { z } from 'zod';

export const BOARD_BACKGROUNDS = [
  'slate',
  'sky',
  'emerald',
  'amber',
  'rose',
  'indigo',
] as const;

export type BoardBackground = (typeof BOARD_BACKGROUNDS)[number];

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export function resourceIdParamSchema(paramName: string) {
  return z.object({
    [paramName]: z.string().trim().min(1, `${paramName} is required`),
  });
}

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

