import { z } from 'zod';

export const BOARD_BACKGROUND_VALUES = [
  'slate',
  'sky',
  'emerald',
  'amber',
  'rose',
  'indigo',
] as const;

export const createBoardSchema = z.object({
  workspaceId: z.string().trim().min(1, 'Please select a workspace'),
  title: z
    .string()
    .trim()
    .min(1, 'Board title is required')
    .max(100, 'Board title must be at most 100 characters'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be at most 500 characters')
    .optional(),
  background: z.enum(BOARD_BACKGROUND_VALUES),
  visibility: z.enum(['WORKSPACE', 'PRIVATE']),
});

export const updateBoardSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Board title cannot be empty')
    .max(100, 'Board title must be at most 100 characters'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be at most 500 characters')
    .optional(),
  background: z.enum(BOARD_BACKGROUND_VALUES),
  visibility: z.enum(['WORKSPACE', 'PRIVATE']),
});

export const listFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'List title is required')
    .max(100, 'List title must be at most 100 characters'),
});

export const cardCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Card title is required')
    .max(160, 'Card title must be at most 160 characters'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
});

export const cardDetailsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Card title cannot be empty')
    .max(160, 'Card title must be at most 160 characters'),
  description: z
    .string()
    .trim()
    .max(5000, 'Description must be at most 5000 characters')
    .optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  status: z.enum(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']),
  dueDate: z.string().optional(),
  assigneeId: z.string().optional(),
});

export const commentFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(2000, 'Comment must be at most 2000 characters'),
});

export const labelFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Label name is required')
    .max(40, 'Label name must be at most 40 characters'),
  color: z.enum(['blue', 'green', 'yellow', 'red', 'orange', 'purple', 'gray']),
});

export type CreateBoardFormValues = z.infer<typeof createBoardSchema>;
export type UpdateBoardFormValues = z.infer<typeof updateBoardSchema>;
export type ListFormValues = z.infer<typeof listFormSchema>;
export type CardCreateFormValues = z.infer<typeof cardCreateSchema>;
export type CardDetailsFormValues = z.infer<typeof cardDetailsSchema>;
export type CommentFormValues = z.infer<typeof commentFormSchema>;
export type LabelFormValues = z.infer<typeof labelFormSchema>;
