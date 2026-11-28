import { z } from 'zod';

export const memberIdParamSchema = z.object({
  workspaceId: z.string().trim().min(1, 'Workspace ID is required'),
  memberId: z.string().trim().min(1, 'Member ID is required'),
});

export const memberSearchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(['MEMBER', 'VIEWER'], {
    message: 'Role must be MEMBER or VIEWER',
  }),
});

export const transferOwnershipSchema = z.object({
  newOwnerUserId: z.string().trim().min(1, 'New owner user ID is required'),
});

export type MemberIdParam = z.infer<typeof memberIdParamSchema>;
export type MemberSearchQuery = z.infer<typeof memberSearchQuerySchema>;
export type UpdateMemberRoleBody = z.infer<typeof updateMemberRoleSchema>;
export type TransferOwnershipBody = z.infer<typeof transferOwnershipSchema>;

