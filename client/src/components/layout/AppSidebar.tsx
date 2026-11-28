import { useState } from 'react';
import {
  Clock,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  Plus,
  Settings,
  Star,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BrandLogo } from '@/components/common/BrandLogo';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { CreateWorkspaceDialog } from '@/components/workspaces/CreateWorkspaceDialog';
import { useAuth } from '@/hooks/useAuth';
import { useWorkspaces } from '@/hooks/useWorkspaces';
import { cn, getInitials } from '@/lib/utils';

interface AppSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({ mobileOpen, onCloseMobile }: AppSidebarProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const { user } = useAuth();
  const { data, isLoading } = useWorkspaces({ limit: 20 });
  const workspaces = data?.workspaces ?? [];

  const settingsTarget = workspaceId
    ? `/workspaces/${workspaceId}?tab=members`
    : workspaces[0]
      ? `/workspaces/${workspaces[0].id}?tab=members`
      : '/dashboard';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white/75 backdrop-blur-xl">
      <div className="flex h-15 items-center justify-between px-4">
        <Link to="/" onClick={onCloseMobile}>
          <BrandLogo />
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onCloseMobile}
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <Separator />

      <div className="flex-1 space-y-5 overflow-y-auto p-3">
        <nav className="space-y-1" aria-label="Primary navigation">
          <NavLink
            to="/dashboard"
            end
            onClick={onCloseMobile}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                isActive && !location.hash
                  ? 'bg-[#0084FF]/10 text-[#0084FF]'
                  : 'text-[#667085] hover:bg-secondary/80 hover:text-[#171A21]'
              )
            }
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>Dashboard</span>
          </NavLink>

          <Link
            to="/dashboard#boards"
            onClick={onCloseMobile}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
              location.pathname === '/dashboard' && location.hash === '#boards'
                ? 'bg-[#0084FF]/10 text-[#0084FF]'
                : 'text-[#667085] hover:bg-secondary/80 hover:text-[#171A21]'
            )}
          >
            <Kanban className="h-4 w-4 shrink-0" />
            <span>My Boards</span>
          </Link>

          <Link
            to="/dashboard#recent"
            onClick={onCloseMobile}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
              location.pathname === '/dashboard' && location.hash === '#recent'
                ? 'bg-[#0084FF]/10 text-[#0084FF]'
                : 'text-[#667085] hover:bg-secondary/80 hover:text-[#171A21]'
            )}
          >
            <Clock className="h-4 w-4 shrink-0" />
            <span>Recent</span>
          </Link>

          <Link
            to="/dashboard#starred"
            onClick={onCloseMobile}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
              location.pathname === '/dashboard' && location.hash === '#starred'
                ? 'bg-[#0084FF]/10 text-[#0084FF]'
                : 'text-[#667085] hover:bg-secondary/80 hover:text-[#171A21]'
            )}
          >
            <Star className="h-4 w-4 shrink-0" />
            <span>Starred</span>
          </Link>

          <Link
            to={settingsTarget}
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#667085] transition-colors hover:bg-secondary/80 hover:text-[#171A21]"
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Settings</span>
          </Link>
        </nav>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Workspaces
            </span>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              title="Create workspace"
              aria-label="Create workspace"
              className="rounded-lg p-1 text-[#667085] transition-colors hover:bg-secondary hover:text-[#171A21] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-1.5 px-2">
              <Skeleton className="h-8 w-full rounded-xl" />
              <Skeleton className="h-8 w-full rounded-xl" />
            </div>
          ) : workspaces.length === 0 ? (
            <div className="px-2.5 py-2">
              <p className="text-xs text-[#667085]">No workspaces yet.</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 h-8 w-full justify-start text-xs"
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create workspace</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-0.5">
              {workspaces.map((ws) => (
                <NavLink
                  key={ws.id}
                  to={`/workspaces/${ws.id}`}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-sm transition-colors',
                      isActive
                        ? 'bg-[#0084FF]/10 font-medium text-[#0084FF]'
                        : 'text-[#667085] hover:bg-secondary/80 hover:text-[#171A21]'
                    )
                  }
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <FolderKanban className="h-4 w-4 shrink-0" />
                    <span className="truncate">{ws.name}</span>
                  </span>
                  <span className="text-xs opacity-75">{ws.boardCount}</span>
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </div>

      {user && (
        <div className="border-t border-black/[0.08] p-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-black/[0.06] bg-white/80 px-2.5 py-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#171A21]">{user.name}</p>
              <p className="truncate text-[11px] text-[#667085]">{user.email}</p>
            </div>
          </div>
        </div>
      )}

      <CreateWorkspaceDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(ws) => {
          onCloseMobile();
          navigate(`/workspaces/${ws.id}`);
        }}
      />
    </div>
  );

  return (
    <>
      <aside className="relative z-20 hidden w-64 shrink-0 border-r border-black/[0.08] lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/25 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-68 border-r border-black/[0.08] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
