import { useState } from 'react';
import { Activity, Archive, RotateCcw, Trash2 } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useBoardActivity } from '@/hooks/useBoards';
import { useArchiveCard, useArchivedCards, useDeleteCard } from '@/hooks/useCards';
import { formatActivityAction } from '@/lib/board-themes';
import { formatFullDateTime } from '@/lib/date';
import { cn, getInitials } from '@/lib/utils';

interface BoardActivityPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  boardId: string;
  canEdit: boolean;
  initialTab?: 'activity' | 'archived';
  onSelectCard: (cardId: string) => void;
}

export function BoardActivityPanel({
  open,
  onOpenChange,
  boardId,
  canEdit,
  initialTab = 'activity',
  onSelectCard,
}: BoardActivityPanelProps) {
  const [tab, setTab] = useState<'activity' | 'archived'>(initialTab);

  const activityQuery = useBoardActivity(boardId, open && tab === 'activity');
  const archivedQuery = useArchivedCards(boardId, open && tab === 'archived');
  const archiveCard = useArchiveCard(boardId);
  const deleteCard = useDeleteCard(boardId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Board activity & archive</DialogTitle>
          <DialogDescription>
            Inspect recent board events or restore archived cards.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 border-b border-border pb-2">
          <Button
            type="button"
            variant={tab === 'activity' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setTab('activity')}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Activity</span>
          </Button>
          <Button
            type="button"
            variant={tab === 'archived' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setTab('archived')}
          >
            <Archive className="h-3.5 w-3.5" />
            <span>Archived cards</span>
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {tab === 'activity' ? (
            activityQuery.isLoading ? (
              <div className="space-y-3 py-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : !activityQuery.data || activityQuery.data.activities.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No activity recorded on this board yet.
              </p>
            ) : (
              <ul className="space-y-3 py-2">
                {activityQuery.data.activities.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-start gap-2.5 border-b border-border/60 pb-2.5 last:border-b-0"
                  >
                    <Avatar className="mt-0.5 h-6 w-6">
                      <AvatarFallback className="text-[10px]">
                        {getInitials(entry.actor.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="text-foreground">
                        <span className="font-medium">{entry.actor.name}</span>{' '}
                        <span className="text-muted-foreground">
                          {formatActivityAction(entry.action, entry.description)}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {formatFullDateTime(entry.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : archivedQuery.isLoading ? (
            <div className="space-y-3 py-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : !archivedQuery.data || archivedQuery.data.cards.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              No archived cards on this board.
            </p>
          ) : (
            <ul className="space-y-2 py-2">
              {archivedQuery.data.cards.map((card) => (
                <li
                  key={card.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-background p-2.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      onSelectCard(card.id);
                    }}
                    className={cn(
                      'min-w-0 flex-1 text-left cursor-pointer hover:text-primary'
                    )}
                  >
                    <p className="truncate text-xs font-medium text-foreground">{card.title}</p>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                        {card.list.title}
                      </Badge>
                      <span>Archived {formatFullDateTime(card.updatedAt)}</span>
                    </div>
                  </button>

                  {canEdit && (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={archiveCard.isPending}
                        onClick={() =>
                          archiveCard.mutate({ cardId: card.id, archived: false })
                        }
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Restore</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        aria-label={`Delete ${card.title}`}
                        disabled={deleteCard.isPending}
                        onClick={() => deleteCard.mutate(card.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

