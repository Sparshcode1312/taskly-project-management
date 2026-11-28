import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Loader2, ShieldAlert } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useTransferOwnership } from '@/hooks/useMembers';
import {
  transferOwnershipSchema,
  type TransferOwnershipFormValues,
} from '@/schemas/member.schema';
import type { WorkspaceMemberItem } from '@/types/workspace.types';

interface TransferOwnershipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  currentOwnerId: string;
  members: WorkspaceMemberItem[];
}

export function TransferOwnershipDialog({
  open,
  onOpenChange,
  workspaceId,
  currentOwnerId,
  members,
}: TransferOwnershipDialogProps) {
  const transferOwnership = useTransferOwnership(workspaceId);
  const [confirmStep, setConfirmStep] = useState(false);

  const eligibleMembers = members.filter((m) => m.user.id !== currentOwnerId);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<TransferOwnershipFormValues>({
    resolver: zodResolver(transferOwnershipSchema),
    defaultValues: {
      newOwnerUserId: eligibleMembers[0]?.user.id ?? '',
    },
  });

  const selectedUserId = watch('newOwnerUserId');
  const selectedMember = eligibleMembers.find((m) => m.user.id === selectedUserId);
  const firstEligibleUserId = eligibleMembers[0]?.user.id ?? '';

  useEffect(() => {
    if (open) {
      setConfirmStep(false);
      reset({ newOwnerUserId: firstEligibleUserId });
    }
  }, [open, firstEligibleUserId, reset]);

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setConfirmStep(false);
      reset({ newOwnerUserId: eligibleMembers[0]?.user.id ?? '' });
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (values: TransferOwnershipFormValues) => {
    if (!confirmStep) {
      setConfirmStep(true);
      return;
    }

    await transferOwnership.mutateAsync(values.newOwnerUserId);
    handleClose(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            <span>Transfer workspace ownership</span>
          </DialogTitle>
          <DialogDescription>
            Transfer full administrative control to another member. Your role will become Member.
          </DialogDescription>
        </DialogHeader>

        {eligibleMembers.length === 0 ? (
          <div className="space-y-4">
            <p className="rounded-md border border-dashed border-border p-4 text-xs text-muted-foreground">
              Invite and add at least one other member before transferring workspace ownership.
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleClose(false)}>
                Close
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="new-owner-select">New workspace owner</Label>
              <Select
                id="new-owner-select"
                disabled={confirmStep}
                {...register('newOwnerUserId')}
              >
                {eligibleMembers.map((member) => (
                  <option key={member.id} value={member.user.id}>
                    {member.user.name} ({member.user.email}) — {member.role}
                  </option>
                ))}
              </Select>
              {errors.newOwnerUserId && (
                <p className="text-xs text-destructive">{errors.newOwnerUserId.message}</p>
              )}
            </div>

            {confirmStep && selectedMember && (
              <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Confirm transferring ownership to{' '}
                  <strong>{selectedMember.user.name}</strong>? You will lose owner privileges
                  immediately.
                </span>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => (confirmStep ? setConfirmStep(false) : handleClose(false))}
                disabled={transferOwnership.isPending}
              >
                {confirmStep ? 'Back' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                variant={confirmStep ? 'destructive' : 'default'}
                disabled={transferOwnership.isPending}
              >
                {transferOwnership.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {confirmStep ? 'Confirm transfer' : 'Continue'}
                </span>
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

