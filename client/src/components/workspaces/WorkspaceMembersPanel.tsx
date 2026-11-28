import { useMemo, useState } from 'react';
import {
  Mail,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { RoleBadge } from '@/components/common/RoleBadge';
import { SearchInput } from '@/components/common/SearchInput';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useChangeMemberRole,
  useRemoveMember,
  useResendInvitation,
  useRevokeInvitation,
  useWorkspaceInvitations,
} from '@/hooks/useMembers';
import { formatShortDate } from '@/lib/date';
import { getInitials } from '@/lib/utils';
import { usePermissions } from '@/permissions/use-permissions';
import type {
  AssignableWorkspaceRole,
  WorkspaceMemberItem,
} from '@/types/workspace.types';
import { InviteMemberDialog } from './InviteMemberDialog';
import { TransferOwnershipDialog } from './TransferOwnershipDialog';

interface WorkspaceMembersPanelProps {
  workspaceId: string;
  ownerId: string;
  ownerName: string;
  members: WorkspaceMemberItem[];
}

export function WorkspaceMembersPanel({
  workspaceId,
  ownerId,
  ownerName,
  members,
}: WorkspaceMembersPanelProps) {
  const { canManageMembers, canTransferOwnership } = usePermissions();

  const [tab, setTab] = useState<'members' | 'invitations'>('members');
  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const invitationsQuery = useWorkspaceInvitations(workspaceId, canManageMembers);
  const changeRole = useChangeMemberRole(workspaceId);
  const removeMember = useRemoveMember(workspaceId);
  const resendInvitation = useResendInvitation(workspaceId);
  const revokeInvitation = useRevokeInvitation(workspaceId);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.user.name.toLowerCase().includes(q) || m.user.email.toLowerCase().includes(q)
    );
  }, [members, search]);

  const invitations = invitationsQuery.data ?? [];
  const pendingCount = invitations.filter((inv) => inv.status === 'PENDING').length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span>Workspace members</span>
            </CardTitle>
            <CardDescription>
              Owner: {ownerName} • {members.length}{' '}
              {members.length === 1 ? 'member' : 'members'}
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManageMembers && (
              <Button type="button" size="sm" onClick={() => setInviteOpen(true)}>
                <UserPlus className="h-4 w-4" />
                <span>Invite member</span>
              </Button>
            )}
            {canTransferOwnership && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTransferOpen(true)}
              >
                <Shield className="h-4 w-4" />
                <span>Transfer ownership</span>
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {canManageMembers && (
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Button
                type="button"
                size="sm"
                variant={tab === 'members' ? 'secondary' : 'ghost'}
                onClick={() => setTab('members')}
              >
                Members ({members.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={tab === 'invitations' ? 'secondary' : 'ghost'}
                onClick={() => setTab('invitations')}
              >
                Pending invitations ({pendingCount})
              </Button>
            </div>
          )}

          {tab === 'members' ? (
            <div className="space-y-4">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search members by name or email..."
                aria-label="Search workspace members"
                containerClassName="max-w-sm"
                className="h-9 text-xs"
              />

              {filteredMembers.length === 0 ? (
                <p className="glass-surface rounded-2xl border-dashed border-black/[0.12] p-6 text-center text-xs text-[#667085]">
                  No matching members found.
                </p>
              ) : (
                <div className="glass-surface divide-y divide-black/[0.06] overflow-hidden rounded-2xl">
                  {filteredMembers.map((member) => {
                    const isWorkspaceOwner =
                      member.user.id === ownerId || member.role === 'OWNER';
                    const isConfirmingRemove = confirmRemoveId === member.id;

                    return (
                      <div
                        key={member.id}
                        className="flex flex-col gap-3 p-3.5 transition-colors hover:bg-[#0084FF]/[0.02] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar className="h-9 w-9 border border-black/[0.08]">
                            <AvatarFallback>{getInitials(member.user.name)}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-medium text-[#171A21]">
                                {member.user.name}
                              </p>
                              <RoleBadge role={member.role} />
                            </div>
                            <p className="truncate text-xs text-[#667085]">
                              {member.user.email} • Joined {formatShortDate(member.joinedAt)}
                            </p>
                          </div>
                        </div>

                        {canManageMembers && !isWorkspaceOwner && (
                          <div className="flex items-center gap-2">
                            <Select
                              aria-label={`Change role for ${member.user.name}`}
                              className="h-8 w-28 text-xs"
                              value={member.role === 'VIEWER' ? 'VIEWER' : 'MEMBER'}
                              disabled={changeRole.isPending}
                              onChange={(e) =>
                                changeRole.mutate({
                                  memberId: member.id,
                                  role: e.target.value as AssignableWorkspaceRole,
                                })
                              }
                            >
                              <option value="MEMBER">Member</option>
                              <option value="VIEWER">Viewer</option>
                            </Select>

                            {isConfirmingRemove ? (
                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2 text-xs"
                                  onClick={() => setConfirmRemoveId(null)}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  className="h-8 px-2 text-xs"
                                  disabled={removeMember.isPending}
                                  onClick={() => {
                                    removeMember.mutate(member.id);
                                    setConfirmRemoveId(null);
                                  }}
                                >
                                  Remove
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                aria-label={`Remove ${member.user.name}`}
                                onClick={() => setConfirmRemoveId(member.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : invitationsQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : invitations.length === 0 ? (
            <div className="glass-surface rounded-2xl border-dashed border-black/[0.12] p-6 text-center text-xs text-[#667085]">
              No invitations sent for this workspace yet.
            </div>
          ) : (
            <div className="glass-surface divide-y divide-black/[0.06] overflow-hidden rounded-2xl">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col gap-3 p-3.5 transition-colors hover:bg-[#0084FF]/[0.02] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0084FF]/[0.08] text-[#0084FF]">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium text-[#171A21]">
                          {inv.email}
                        </span>
                        <RoleBadge role={inv.role} />
                        <Badge
                          variant={
                            inv.status === 'PENDING'
                              ? 'warning'
                              : inv.status === 'ACCEPTED'
                                ? 'success'
                                : 'secondary'
                          }
                          className="text-[10px]"
                        >
                          {inv.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#667085]">
                        Invited by {inv.invitedBy.name} • Expires {formatShortDate(inv.expiresAt)}
                      </p>
                    </div>
                  </div>

                  {inv.status === 'PENDING' || inv.status === 'EXPIRED' ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={resendInvitation.isPending}
                        onClick={() => resendInvitation.mutate(inv.id)}
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Resend</span>
                      </Button>
                      {inv.status === 'PENDING' && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10"
                          disabled={revokeInvitation.isPending}
                          onClick={() => revokeInvitation.mutate(inv.id)}
                        >
                          <XCircle className="h-3 w-3" />
                          <span>Cancel</span>
                        </Button>
                      )}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <InviteMemberDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        workspaceId={workspaceId}
      />

      <TransferOwnershipDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        workspaceId={workspaceId}
        currentOwnerId={ownerId}
        members={members}
      />
    </div>
  );
}

