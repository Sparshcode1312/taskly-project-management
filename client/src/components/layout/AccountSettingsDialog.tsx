import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Loader2, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { AUTH_QUERY_KEY } from '@/contexts/AuthContext';
import { getApiErrorMessage } from '@/services/api';
import { authService } from '@/services/auth.service';
import type { User } from '@/types/auth.types';

interface AccountSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export function AccountSettingsDialog({
  open,
  onOpenChange,
  user,
}: AccountSettingsDialogProps) {
  const queryClient = useQueryClient();

  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (open) {
      setName(user.name);
      setAvatarUrl(user.avatarUrl ?? '');
      setCurrentPassword('');
      setNewPassword('');
    }
  }, [open, user]);

  const profileMutation = useMutation({
    mutationFn: () =>
      authService.updateProfile({
        name: name.trim(),
        avatarUrl: avatarUrl.trim() || null,
      }),
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, updatedUser);
      toast.success('Profile updated');
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to update profile'));
    },
  });

  const passwordMutation = useMutation({
    mutationFn: () =>
      authService.changePassword({
        currentPassword,
        newPassword,
      }),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Password updated');
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to update password'));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold">
            <UserIcon className="h-4 w-4 text-[#0084FF]" />
            <span>Account settings</span>
          </DialogTitle>
          <DialogDescription>
            Update your Taskly display profile or change your password.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              profileMutation.mutate();
            }}
            className="space-y-3"
          >
            <div className="space-y-1.5">
              <Label htmlFor="account-name">Full name</Label>
              <Input
                id="account-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                maxLength={80}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="account-avatar">Avatar URL (optional)</Label>
              <Input
                id="account-avatar"
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/avatar.png"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={profileMutation.isPending || name.trim().length < 2}
              >
                {profileMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Save profile</span>
              </Button>
            </div>
          </form>

          <Separator />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              passwordMutation.mutate();
            }}
            className="space-y-3"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#171A21]">
              <KeyRound className="h-3.5 w-3.5 text-[#0084FF]" />
              <span>Change password</span>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, number"
                required
                minLength={8}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="outline"
                size="sm"
                disabled={
                  passwordMutation.isPending ||
                  !currentPassword ||
                  newPassword.length < 8
                }
              >
                {passwordMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Update password</span>
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
