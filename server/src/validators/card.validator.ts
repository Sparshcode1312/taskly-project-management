import { CardPriority, CardStatus } from '@prisma/client';
import { z } from 'zod';

const dueDateSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid due date format',
  })
  .transform((val) => new Date(val));

export const cardIdParamSchema = z.object({
  cardId: z.string().trim().min(1, 'Card ID is required'),
});

export const createCardSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Card title is required')
    .max(160, 'Card title must be at most 160 characters'),
  description: z
    .string()
    .trim()
    .max(5000, 'Description must be at most 5000 characters')
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null)),
  priority: z.nativeEnum(CardPriority).default(CardPriority.MEDIUM),
  status: z.nativeEnum(CardStatus).default(CardStatus.TODO),
  dueDate: dueDateSchema.optional().nullable(),
  assigneeId: z
    .string()
    .trim()
    .min(1, 'Assignee ID cannot be empty')
    .nullable()
    .optional(),
});

export const updateCardSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Card title cannot be empty')
      .max(160, 'Card title must be at most 160 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(5000, 'Description must be at most 5000 characters')
      .nullable()
      .optional()
      .transform((value) => {
        if (value === undefined) {
          return undefined;
        }
        return value && value.length > 0 ? value : null;
      }),
    priority: z.nativeEnum(CardPriority).optional(),
    status: z.nativeEnum(CardStatus).optional(),
    dueDate: z.union([dueDateSchema, z.null()]).optional(),
    assigneeId: z
      .string()
      .trim()
      .min(1, 'Assignee ID cannot be empty')
      .nullable()
      .optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.priority !== undefined ||
      data.status !== undefined ||
      data.dueDate !== undefined ||
      data.assigneeId !== undefined,
    { message: 'Provide at least one field to update' }
  );

export const moveCardSchema = z.object({
  targetListId: z.string().trim().min(1, 'Target list ID is required'),
  position: z.number().int('Position must be an integer').min(0, 'Position cannot be negative'),
});

export const reorderCardSchema = z.object({
  position: z.number().int('Position must be an integer').min(0, 'Position cannot be negative'),
});

export const duplicateCardSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Card title cannot be empty')
    .max(160, 'Card title must be at most 160 characters')
    .optional(),
});

export const archiveCardSchema = z.object({
  archived: z.boolean().default(true),
});

export type CardIdParam = z.infer<typeof cardIdParamSchema>;
export type CreateCardBody = z.infer<typeof createCardSchema>;
export type UpdateCardBody = z.infer<typeof updateCardSchema>;
export type MoveCardBody = z.infer<typeof moveCardSchema>;
export type ReorderCardBody = z.infer<typeof reorderCardSchema>;
export type DuplicateCardBody = z.infer<typeof duplicateCardSchema>;
export type ArchiveCardBody = z.infer<typeof archiveCardSchema>;

