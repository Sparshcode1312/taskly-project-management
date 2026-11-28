import { z } from 'zod';

export const listIdParamSchema = z.object({
  listId: z.string().trim().min(1, 'List ID is required'),
});

export const createListSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'List title is required')
    .max(100, 'List title must be at most 100 characters'),
});

export const updateListSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'List title cannot be empty')
    .max(100, 'List title must be at most 100 characters'),
});

export const reorderListSchema = z.object({
  position: z.number().int('Position must be an integer').min(0, 'Position cannot be negative'),
});

export type ListIdParam = z.infer<typeof listIdParamSchema>;
export type CreateListBody = z.infer<typeof createListSchema>;
export type UpdateListBody = z.infer<typeof updateListSchema>;
export type ReorderListBody = z.infer<typeof reorderListSchema>;

