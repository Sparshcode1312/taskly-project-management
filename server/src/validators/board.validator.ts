import { BoardVisibility, CardPriority } from '@prisma/client';
import { z } from 'zod';
import { BOARD_BACKGROUNDS, paginationQuerySchema } from './common.validator.js';

export const boardIdParamSchema = z.object({
  boardId: z.string().trim().min(1, 'Board ID is required'),
});

export const createBoardSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Board title is required')
    .max(100, 'Board title must be at most 100 characters'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be at most 500 characters')
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null)),
  background: z.enum(BOARD_BACKGROUNDS).default('slate'),
  visibility: z.nativeEnum(BoardVisibility).default(BoardVisibility.WORKSPACE),
});

export const updateBoardSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Board title cannot be empty')
      .max(100, 'Board title must be at most 100 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(500, 'Description must be at most 500 characters')
      .nullable()
      .optional()
      .transform((value) => {
        if (value === undefined) {
          return undefined;
        }
        return value && value.length > 0 ? value : null;
      }),
    background: z.enum(BOARD_BACKGROUNDS).optional(),
    visibility: z.nativeEnum(BoardVisibility).optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.background !== undefined ||
      data.visibility !== undefined,
    { message: 'Provide at least one field to update' }
  );

export const starBoardSchema = z.object({
  starred: z.boolean().optional(),
});

export const boardSearchQuerySchema = paginationQuerySchema.extend({
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  starred: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
});

export const boardDetailFilterQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  priority: z.nativeEnum(CardPriority).optional(),
  labelId: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  due: z.enum(['overdue', 'today', 'week', 'none']).optional(),
  archived: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? false : value === 'true')),
});

export type BoardIdParam = z.infer<typeof boardIdParamSchema>;
export type CreateBoardBody = z.infer<typeof createBoardSchema>;
export type UpdateBoardBody = z.infer<typeof updateBoardSchema>;
export type StarBoardBody = z.infer<typeof starBoardSchema>;
export type BoardSearchQuery = z.infer<typeof boardSearchQuerySchema>;
export type BoardDetailFilterQuery = z.infer<typeof boardDetailFilterQuerySchema>;

