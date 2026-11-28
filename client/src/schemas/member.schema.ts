import { z } from 'zod';

export const inviteMemberSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  role: z.enum(['MEMBER', 'VIEWER']),
});

export const transferOwnershipSchema = z.object({
  newOwnerUserId: z.string().trim().min(1, 'Please select a workspace member'),
});

export type InviteMemberFormValues = z.infer<typeof inviteMemberSchema>;
export type TransferOwnershipFormValues = z.infer<typeof transferOwnershipSchema>;

