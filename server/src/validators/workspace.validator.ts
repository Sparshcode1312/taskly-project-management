import { z } from 'zod';

export const workspaceIdParamSchema = z.object({
  workspaceId: z.string().trim().min(1, 'Workspace ID is required'),
});

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Workspace name is required')
    .max(80, 'Workspace name must be at most 80 characters'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be at most 500 characters')
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export const updateWorkspaceSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Workspace name cannot be empty')
      .max(80, 'Workspace name must be at most 80 characters')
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
  })
  .refine((data) => data.name !== undefined || data.description !== undefined, {
    message: 'Provide at least one field to update',
  });

export type WorkspaceIdParam = z.infer<typeof workspaceIdParamSchema>;
export type CreateWorkspaceBody = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceBody = z.infer<typeof updateWorkspaceSchema>;

