import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  Kanban,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BoardCard } from '@/components/boards/BoardCard';
import { CreateBoardDialog } from '@/components/boards/CreateBoardDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { RoleBadge } from '@/components/common/RoleBadge';
import { SearchInput } from '@/components/common/SearchInput';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EditWorkspaceDialog } from '@/components/workspaces/EditWorkspaceDialog';
import { WorkspaceMembersPanel } from '@/components/workspaces/WorkspaceMembersPanel';
import {
  useDeleteWorkspace,
  useWorkspaceDetails,
  useWorkspaces,
} from '@/hooks/useWorkspaces';
import { PermissionProvider } from '@/permissions/permission-context';
import { usePermissions } from '@/permissions/use-permissions';
import { getApiErrorMessage } from '@/services/api';
import type { WorkspaceDetails } from '@/types/workspace.types';

function WorkspaceContent({ workspace }: { workspace: WorkspaceDetails }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    role,
    isViewer,
    canCreateBoard,
    canManageWorkspace,
    canDeleteWorkspace,
  } = usePermissions();

  const { data: workspaceListData } = useWorkspaces({ limit: 50 });
  const deleteWorkspace = useDeleteWorkspace();

  const initialTab = searchParams.get('tab') === 'members' ? 'members' : 'boards';
  const [activeTab, setActiveTab] = useState<'boards' | 'members'>(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [starredOnly, setStarredOnly] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [createBoardOpen, setCreateBoardOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab === 'members') {
      setActiveTab('members');
    } else if (paramTab === 'boards') {
      setActiveTab('boards');
    }
  }, [searchParams]);

  const handleTabChange = (nextTab: 'boards' | 'members') => {
    setActiveTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    if (nextTab === 'members') {
      nextParams.set('tab', 'members');
    } else {
      nextParams.delete('tab');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const filteredBoards = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return workspace.boards.filter((board) => {
      if (starredOnly && !board.isStarred) return false;
      if (!term) return true;
      return (
        board.title.toLowerCase().includes(term) ||
        (board.description?.toLowerCase().includes(term) ?? false)
      );
    });
  }, [workspace.boards, searchTerm, starredOnly]);

  const handleDeleteWorkspace = async () => {
    await deleteWorkspace.mutateAsync(workspace.id);
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={workspace.name}
        description={workspace.description || `Owned by ${workspace.owner.name}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadge role={role} />
            {isViewer && (
              <Badge variant="outline" className="gap-1 rounded-full">
                <Eye className="h-3 w-3" />
                <span>Read-only</span>
              </Badge>
            )}
            {canCreateBoard && (
              <Button size="sm" onClick={() => setCreateBoardOpen(true)}>
                <Plus className="h-4 w-4" />
                <span>Create board</span>
              </Button>
            )}
            {canManageWorkspace && (
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Button>
            )}
            {canDeleteWorkspace &&
              (!confirmDelete ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </Button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleteWorkspace.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => void handleDeleteWorkspace()}
                    disabled={deleteWorkspace.isPending}
                  >
                    {deleteWorkspace.isPending && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>Confirm delete</span>
                  </Button>
                </div>
              ))}
          </div>
        }
      />

      {/* Workspace navigation tabs */}
      <div className="glass-surface inline-flex items-center gap-1.5 rounded-2xl p-1.5">
        <Button
          type="button"
          variant={activeTab === 'boards' ? 'secondary' : 'ghost'}
          size="sm"
          className="rounded-xl"
          onClick={() => handleTabChange('boards')}
        >
          <Kanban className="h-4 w-4 text-[#0084FF]" />
          <span>Boards ({workspace.boards.length})</span>
        </Button>
        <Button
          type="button"
          variant={activeTab === 'members' ? 'secondary' : 'ghost'}
          size="sm"
          className="rounded-xl"
          onClick={() => handleTabChange('members')}
        >
          <Users className="h-4 w-4 text-[#0084FF]" />
          <span>Members & Invitations ({workspace.members.length})</span>
        </Button>
      </div>

      {activeTab === 'boards' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SearchInput
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Filter workspace boards..."
              aria-label="Filter workspace boards"
              containerClassName="flex-1 min-w-[200px] sm:max-w-sm"
            />

            <Button
              type="button"
              variant={starredOnly ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setStarredOnly((prev) => !prev)}
            >
              <Star
                className={
                  starredOnly ? 'h-3.5 w-3.5 fill-amber-500 text-amber-500' : 'h-3.5 w-3.5'
                }
              />
              <span>Starred</span>
            </Button>
          </div>

          {filteredBoards.length === 0 ? (
            <EmptyState
              icon={Kanban}
              title={
                workspace.boards.length === 0 ? 'No boards in this workspace' : 'No matching boards'
              }
              description={
                workspace.boards.length === 0
                  ? canCreateBoard
                    ? 'Create a board to begin adding lists and cards.'
                    : 'No boards have been shared in this workspace yet.'
                  : 'Try clearing the search or starred filter.'
              }
              action={
                workspace.boards.length === 0 && canCreateBoard ? (
                  <Button size="sm" onClick={() => setCreateBoardOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Create board</span>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredBoards.map((board) => (
                <BoardCard
                  key={board.id}
                  board={{
                    ...board,
                    workspace: { id: workspace.id, name: workspace.name },
                  }}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <WorkspaceMembersPanel
          workspaceId={workspace.id}
          ownerId={workspace.ownerId}
          ownerName={workspace.owner.name}
          members={workspace.members}
        />
      )}

      <EditWorkspaceDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        workspace={workspace}
      />

      <CreateBoardDialog
        open={createBoardOpen}
        onOpenChange={setCreateBoardOpen}
        workspaces={
          workspaceListData?.workspaces ?? [
            {
              id: workspace.id,
              name: workspace.name,
              slug: workspace.slug,
              description: workspace.description,
              currentUserRole: workspace.currentUserRole,
              memberCount: workspace.members.length,
              boardCount: workspace.boards.length,
              createdAt: workspace.createdAt,
              updatedAt: workspace.updatedAt,
            },
          ]
        }
        defaultWorkspaceId={workspace.id}
        onCreated={(board) => navigate(`/boards/${board.id}`)}
      />
    </div>
  );
}

export function WorkspacePage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { data: workspace, isLoading, isError, error, refetch } =
    useWorkspaceDetails(workspaceId);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-full" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 w-full lg:col-span-2" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !workspace) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircle className="h-6 w-6 text-destructive" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">Workspace unavailable</p>
            <p className="text-xs text-muted-foreground">
              {getApiErrorMessage(error, 'Workspace could not be loaded.')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/dashboard">Back to dashboard</Link>
            </Button>
            <Button type="button" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <PermissionProvider
      role={workspace.currentUserRole}
      overrides={workspace.permissions}
    >
      <WorkspaceContent workspace={workspace} />
    </PermissionProvider>
  );
}
