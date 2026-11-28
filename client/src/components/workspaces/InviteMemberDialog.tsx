import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Copy, Loader2, MailPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useInviteMember } from '@/hooks/useMembers';
import { inviteMemberSchema, type InviteMemberFormValues } from '@/schemas/member.schema';

interface InviteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
}

export function InviteMemberDialog({
  open,
  onOpenChange,
  workspaceId,
}: InviteMemberDialogProps) {
  const inviteMember = useInviteMember(workspaceId);
  const [devInviteUrl, setDevInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteMemberFormValues>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: {
      email: '',
      role: 'MEMBER',
    },
  });

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      reset();
      setDevInviteUrl(null);
      setCopied(false);
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (values: InviteMemberFormValues) => {
    const invitation = await inviteMember.mutateAsync(values);
    reset({ email: '', role: 'MEMBER' });
    if (invitation.devInviteUrl) {
      setDevInviteUrl(invitation.devInviteUrl);
    } else {
      handleClose(false);
    }
  };

  const handleCopyLink = async () => {
    if (!devInviteUrl) return;
    await navigator.clipboard.writeText(devInviteUrl);
    setCopied(true);
    toast.success('Invitation link copied');
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MailPlus className="h-4 w-4 text-muted-foreground" />
            <span>Invite workspace member</span>
          </DialogTitle>
          <DialogDescription>
            Invite a collaborator by email and assign their workspace permission level.
          </DialogDescription>
        </DialogHeader>

        {devInviteUrl ? (
          <div className="space-y-4">
            <div className="rounded-md border border-border bg-background p-3 text-xs space-y-2">
              <p className="font-medium text-foreground">
                Development invitation link generated
              </p>
              <p className="text-muted-foreground">
                No SMTP provider is configured. Share this secure one-time link with the invited user:
              </p>
              <div className="flex items-center gap-2">
                <Input readOnly value={devInviteUrl} className="h-8 text-xs font-mono" />
                <Button type="button" size="sm" variant="outline" onClick={() => void handleCopyLink()}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" onClick={() => handleClose(false)}>
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="invite-email">Email address</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="teammate@company.com"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="invite-role">Role</Label>
              <Select id="invite-role" {...register('role')}>
                <option value="MEMBER">Member — Create & edit boards, lists, and cards</option>
                <option value="VIEWER">Viewer — Read-only access to boards and activity</option>
              </Select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleClose(false)}
                disabled={inviteMember.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={inviteMember.isPending}>
                {inviteMember.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{inviteMember.isPending ? 'Sending...' : 'Send invitation'}</span>
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

