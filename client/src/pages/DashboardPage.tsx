import { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Clock,
  FolderKanban,
  Kanban,
  Plus,
  Star,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BoardCard } from '@/components/boards/BoardCard';
import { CreateBoardDialog } from '@/components/boards/CreateBoardDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { RoleBadge } from '@/components/common/RoleBadge';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CreateWorkspaceDialog } from '@/components/workspaces/CreateWorkspaceDialog';
import { useDashboardOverview } from '@/hooks/useDashboard';
import { formatActivityAction } from '@/lib/board-themes';
import { formatFullDateTime } from '@/lib/date';
import { getApiErrorMessage } from '@/services/api';

export function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery.trim());
  const [workspaceDialogOpen, setWorkspaceDialogOpen] = useState(false);
  const [boardDialogOpen, setBoardDialogOpen] = useState(false);

  useEffect(() => {
    const paramQuery = searchParams.get('q') ?? '';
    setSearchInput(paramQuery);
    setDebouncedQuery(paramQuery.trim());
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, error, refetch } = useDashboardOverview({
    q: debouncedQuery || undefined,
    limit: 24,
  });

  const workspaces = data?.workspaces ?? [];
  const editableWorkspaces = workspaces.filter((ws) => ws.currentUserRole !== 'VIEWER');

  return (
    <div className="space-y-7">
      <PageHeader
        title="Good to see you again."
        description="Here's what's happening across your projects."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setWorkspaceDialogOpen(true)}
            >
              <Plus className="h-4 w-4" />
              <span>New workspace</span>
            </Button>
            <Button
              type="button"
              variant="glass"
              size="sm"
              disabled={editableWorkspaces.length === 0}
              title={
                editableWorkspaces.length === 0
                  ? 'Create a workspace first to add a board'
                  : 'Create a new board'
              }
              onClick={() => setBoardDialogOpen(true)}
            >
              <Plus className="h-4 w-4" />
              <span>New board</span>
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="space-y-6" aria-label="Loading dashboard">
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
          </div>
        </div>
      ) : isError ? (
        <Card className="border-destructive/30">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <AlertCircle className="h-6 w-6 text-destructive" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                Failed to load dashboard
              </p>
              <p className="text-xs text-muted-foreground">
                {getApiErrorMessage(error, 'Unable to fetch dashboard overview.')}
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : data ? (
        <>
          {/* Summary metrics */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="glass-surface">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Workspaces
                </CardTitle>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0084FF]/10 text-[#0084FF]">
                  <FolderKanban className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="font-display text-3xl font-bold text-foreground">
                  {data.stats.totalWorkspaces}
                </p>
              </CardContent>
            </Card>

            <Card className="glass-surface">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Total Boards
                </CardTitle>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#319AFF]/10 text-[#319AFF]">
                  <Kanban className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="font-display text-3xl font-bold text-foreground">
                  {data.stats.totalBoards}
                </p>
              </CardContent>
            </Card>

            <Card className="glass-surface">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Starred Boards
                </CardTitle>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF801E]/10 text-[#FF801E]">
                  <Star className="h-4 w-4 fill-current" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="font-display text-3xl font-bold text-foreground">
                  {data.stats.starredBoardsCount}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Search bar */}
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Search boards by title or description..."
            aria-label="Search boards"
            containerClassName="max-w-md"
          />

          {/* Starred boards */}
          {data.starredBoards.length > 0 && !debouncedQuery && (
            <section id="starred" className="space-y-3 scroll-mt-20">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-[#FF801E] text-[#FF801E]" />
                <h2 className="font-display text-base font-semibold text-foreground">
                  Starred boards
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.starredBoards.map((board) => (
                  <BoardCard key={board.id} board={board} />
                ))}
              </div>
            </section>
          )}

          {/* Recently accessed boards */}
          {data.recentBoards.length > 0 && !debouncedQuery && (
            <section id="recent" className="space-y-3 scroll-mt-20">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#0084FF]" />
                <h2 className="font-display text-base font-semibold text-foreground">
                  Recently viewed
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.recentBoards.map((board) => (
                  <BoardCard key={board.id} board={board} />
                ))}
              </div>
            </section>
          )}

          {/* My boards + Activity */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section id="boards" className="space-y-3 scroll-mt-20 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-foreground">
                  {debouncedQuery ? `Search results for "${debouncedQuery}"` : 'My boards'}
                </h2>
                <span className="text-xs text-muted-foreground">
                  {data.pagination.total} {data.pagination.total === 1 ? 'board' : 'boards'}
                </span>
              </div>

              {data.workspaces.length === 0 ? (
                <EmptyState
                  icon={FolderKanban}
                  title="Your workspace starts here."
                  description="Create your first workspace and bring your projects together."
                  action={
                    <Button
                      variant="glass"
                      size="sm"
                      onClick={() => setWorkspaceDialogOpen(true)}
                    >
                      <Plus className="h-4 w-4" />
                      <span>Create Workspace</span>
                    </Button>
                  }
                />
              ) : data.myBoards.length === 0 ? (
                <EmptyState
                  icon={Kanban}
                  title={debouncedQuery ? 'No matching boards' : 'No boards yet'}
                  description={
                    debouncedQuery
                      ? 'Try adjusting your search query.'
                      : 'Create a board to start organizing lists and tasks.'
                  }
                  action={
                    !debouncedQuery && editableWorkspaces.length > 0 ? (
                      <Button
                        variant="glass"
                        size="sm"
                        onClick={() => setBoardDialogOpen(true)}
                      >
                        <Plus className="h-4 w-4" />
                        <span>Create board</span>
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {data.myBoards.map((board) => (
                    <BoardCard key={board.id} board={board} />
                  ))}
                </div>
              )}
            </section>

            <aside id="workspaces" className="space-y-4 scroll-mt-20">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold">Your workspaces</CardTitle>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => setWorkspaceDialogOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {data.workspaces.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No workspaces created yet.
                    </p>
                  ) : (
                    data.workspaces.map((ws) => (
                      <Link
                        key={ws.id}
                        to={`/workspaces/${ws.id}`}
                        className="flex items-center justify-between rounded-xl border border-black/[0.07] bg-white/80 px-3 py-2.5 text-sm transition-colors hover:border-[#0084FF]/30 hover:bg-white"
                      >
                        <span className="min-w-0 truncate font-medium text-foreground">
                          {ws.name}
                        </span>
                        <RoleBadge role={ws.currentUserRole} className="ml-2 shrink-0" />
                      </Link>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-[#0084FF]" />
                    <CardTitle className="text-sm font-semibold">Recent activity</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  {data.recentActivity.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Activity will appear here as you create workspaces, boards, lists, and cards.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {data.recentActivity.map((item) => (
                        <li
                          key={item.id}
                          className="border-b border-black/[0.06] pb-2.5 last:border-b-0 last:pb-0"
                        >
                          <p className="text-xs leading-relaxed text-foreground">
                            <span className="font-medium">{item.actor.name}</span>{' '}
                            <span className="text-muted-foreground">
                              {formatActivityAction(item.action)}
                            </span>
                            {item.card?.title
                              ? ` "${item.card.title}"`
                              : item.board?.title
                                ? ` "${item.board.title}"`
                                : ''}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {item.workspace.name} • {formatFullDateTime(item.createdAt)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </aside>
          </div>
        </>
      ) : null}

      <CreateWorkspaceDialog
        open={workspaceDialogOpen}
        onOpenChange={setWorkspaceDialogOpen}
        onCreated={(ws) => navigate(`/workspaces/${ws.id}`)}
      />

      <CreateBoardDialog
        open={boardDialogOpen}
        onOpenChange={setBoardDialogOpen}
        workspaces={workspaces}
        onCreated={(board) => navigate(`/boards/${board.id}`)}
      />
    </div>
  );
}
