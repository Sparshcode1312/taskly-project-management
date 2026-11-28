import { z } from 'zod';

export const invitationIdParamSchema = z.object({
  workspaceId: z.string().trim().min(1, 'Workspace ID is required'),
  invitationId: z.string().trim().min(1, 'Invitation ID is required'),
});

export const createInvitationSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .max(255)
    .transform((value) => value.toLowerCase()),
  role: z.enum(['MEMBER', 'VIEWER'], {
    message: 'Invitation role must be MEMBER or VIEWER',
  }),
});

export const invitationTokenQuerySchema = z.object({
  token: z.string().trim().min(16, 'Invalid invitation token'),
});

export const acceptInvitationSchema = z.object({
  token: z.string().trim().min(16, 'Invalid invitation token'),
});

export type InvitationIdParam = z.infer<typeof invitationIdParamSchema>;
export type CreateInvitationBody = z.infer<typeof createInvitationSchema>;
export type InvitationTokenQuery = z.infer<typeof invitationTokenQuerySchema>;
export type AcceptInvitationBody = z.infer<typeof acceptInvitationSchema>;

