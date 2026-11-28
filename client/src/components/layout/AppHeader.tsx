import { useState } from 'react';
import { Bell, ChevronDown, FolderKanban, Menu } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDashboardOverview } from '@/hooks/useDashboard';
import { useWorkspaces } from '@/hooks/useWorkspaces';
import { formatActivityAction } from '@/lib/board-themes';
import { formatShortDate } from '@/lib/date';
import { UserMenu } from './UserMenu';

interface AppHeaderProps {
  onOpenMobileNav: () => void;
}

export function AppHeader({ onOpenMobileNav }: AppHeaderProps) {
  const navigate = useNavigate();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const [headerSearch, setHeaderSearch] = useState('');

  const { data } = useWorkspaces({ limit: 20 });
  const dashboardQuery = useDashboardOverview({ limit: 6 });

  const workspaces = data?.workspaces ?? [];
  const activeWorkspace = workspaces.find((ws) => ws.id === workspaceId);
  const recentActivity = dashboardQuery.data?.recentActivity.slice(0, 5) ?? [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerSearch.trim();
    navigate(q ? `/dashboard?q=${encodeURIComponent(q)}` : '/dashboard');
  };

  return (
    <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b border-black/[0.08] bg-white/75 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onOpenMobileNav}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 gap-2 rounded-xl font-medium">
              <FolderKanban className="h-3.5 w-3.5 text-[#0084FF]" />
              <span className="max-w-[140px] truncate">
                {activeWorkspace ? activeWorkspace.name : 'Switch workspace'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-60 rounded-xl">
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {workspaces.length === 0 ? (
              <div className="px-2.5 py-2 text-xs text-muted-foreground">
                No workspaces yet
              </div>
            ) : (
              workspaces.map((ws) => (
                <DropdownMenuItem
                  key={ws.id}
                  onSelect={() => navigate(`/workspaces/${ws.id}`)}
                >
                  <FolderKanban className="h-3.5 w-3.5 text-[#0084FF]" />
                  <span className="flex-1 truncate">{ws.name}</span>
                  <span className="text-xs text-muted-foreground">{ws.boardCount}</span>
                </DropdownMenuItem>
              ))
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/dashboard')}>
              <span>All workspaces & dashboard</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <form onSubmit={handleSearchSubmit} className="hidden max-w-xs flex-1 md:block">
          <SearchInput
            value={headerSearch}
            onChange={setHeaderSearch}
            placeholder="Quick search boards..."
            aria-label="Quick search boards"
            className="h-9 text-xs"
          />
        </form>
      </div>

      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-9 w-9 rounded-xl"
              aria-label="Recent activity notifications"
            >
              <Bell className="h-4 w-4 text-[#667085]" />
              {recentActivity.length > 0 && (
                <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#0084FF]" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 rounded-xl">
            <DropdownMenuLabel>Recent activity</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {recentActivity.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                No recent notifications
              </div>
            ) : (
              recentActivity.map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  onSelect={() =>
                    navigate(
                      item.board
                        ? `/boards/${item.board.id}`
                        : `/workspaces/${item.workspace.id}`
                    )
                  }
                  className="flex flex-col items-start gap-0.5 py-2"
                >
                  <span className="line-clamp-2 text-xs text-foreground">
                    <strong>{item.actor.name}</strong>{' '}
                    {formatActivityAction(item.action)}
                    {item.card?.title
                      ? ` "${item.card.title}"`
                      : item.board?.title
                        ? ` "${item.board.title}"`
                        : ''}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {item.workspace.name} • {formatShortDate(item.createdAt)}
                  </span>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <UserMenu />
      </div>
    </header>
  );
}
