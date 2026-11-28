import { z } from 'zod';

export const LABEL_COLORS = [
  'blue',
  'green',
  'yellow',
  'red',
  'orange',
  'purple',
  'gray',
] as const;

export type LabelColor = (typeof LABEL_COLORS)[number];

export const labelIdParamSchema = z.object({
  labelId: z.string().trim().min(1, 'Label ID is required'),
});

export const cardLabelParamsSchema = z.object({
  cardId: z.string().trim().min(1, 'Card ID is required'),
  labelId: z.string().trim().min(1, 'Label ID is required'),
});

export const createLabelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Label name is required')
    .max(40, 'Label name must be at most 40 characters'),
  color: z.enum(LABEL_COLORS),
});

export const updateLabelSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Label name cannot be empty')
      .max(40, 'Label name must be at most 40 characters')
      .optional(),
    color: z.enum(LABEL_COLORS).optional(),
  })
  .refine((data) => data.name !== undefined || data.color !== undefined, {
    message: 'Provide at least one field to update',
  });

export type LabelIdParam = z.infer<typeof labelIdParamSchema>;
export type CardLabelParams = z.infer<typeof cardLabelParamsSchema>;
export type CreateLabelBody = z.infer<typeof createLabelSchema>;
export type UpdateLabelBody = z.infer<typeof updateLabelSchema>;

