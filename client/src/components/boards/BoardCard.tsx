import { Calendar, Columns3, Lock, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { useToggleBoardStar } from '@/hooks/useBoards';
import { getBoardTheme } from '@/lib/board-themes';
import { formatShortDate } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { BoardBackground, BoardVisibility } from '@/types/board.types';
import type { UserSummary } from '@/types/workspace.types';

export interface BoardCardItem {
  id: string;
  title: string;
  description: string | null;
  background: BoardBackground;
  visibility: BoardVisibility;
  isStarred: boolean;
  listCount: number;
  createdAt: string;
  createdBy: UserSummary;
  workspace?: {
    id: string;
    name: string;
  };
}

interface BoardCardProps {
  board: BoardCardItem;
}

export function BoardCard({ board }: BoardCardProps) {
  const toggleStar = useToggleBoardStar();
  const theme = getBoardTheme(board.background);

  const handleToggleStar = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleStar.mutate({ boardId: board.id, starred: !board.isStarred });
  };

  return (
    <Link
      to={`/boards/${board.id}`}
      className="glass-surface group relative flex flex-col overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0084FF]/30 hover:shadow-[0_14px_30px_rgba(0,132,255,0.09)]"
    >
      <div className={cn('h-1.5 w-full', theme.accentBarClass)} />
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <h3 className="font-display truncate text-base font-bold text-[#171A21] transition-colors group-hover:text-[#0084FF]">
                {board.title}
              </h3>
              {board.workspace && (
                <p className="truncate text-xs font-medium text-[#667085]">
                  {board.workspace.name}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleStar}
              aria-label={board.isStarred ? `Unstar ${board.title}` : `Star ${board.title}`}
              className={cn(
                'rounded-lg p-1.5 transition-colors cursor-pointer',
                board.isStarred
                  ? 'bg-amber-50/80 text-[#FF801E] hover:bg-amber-100/80'
                  : 'text-[#667085]/70 hover:bg-black/[0.04] hover:text-[#171A21]'
              )}
            >
              <Star className={cn('h-4 w-4', board.isStarred && 'fill-current')} />
            </button>
          </div>

          {board.description && (
            <p className="line-clamp-2 text-xs leading-relaxed text-[#667085]">
              {board.description}
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3 text-xs text-[#667085]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 font-medium">
              <Columns3 className="h-3.5 w-3.5 text-[#0084FF]" />
              <span>
                {board.listCount} {board.listCount === 1 ? 'list' : 'lists'}
              </span>
            </span>
            {board.visibility === 'PRIVATE' && (
              <Badge variant="outline" className="gap-1 rounded-full px-2 py-0 text-[11px]">
                <Lock className="h-2.5 w-2.5" />
                <span>Private</span>
              </Badge>
            )}
          </div>

          <span className="inline-flex items-center gap-1" title={`Owner: ${board.createdBy.name}`}>
            <Calendar className="h-3 w-3" />
            <span>{formatShortDate(board.createdAt)}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

