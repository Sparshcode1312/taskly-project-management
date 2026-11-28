import { memo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlignLeft,
  Archive,
  Calendar,
  Copy,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getLabelColorConfig } from '@/lib/board-themes';
import { formatShortDate, isDueOverdue } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { CardSummary } from '@/types/board.types';

interface BoardTaskCardProps {
  card: CardSummary;
  canEdit: boolean;
  dndEnabled?: boolean;
  isOverlay?: boolean;
  onSelect: (cardId: string) => void;
  onDuplicate?: (cardId: string) => void;
  onArchive?: (cardId: string, archived: boolean) => void;
  onDelete?: (cardId: string) => void;
}

export const BoardTaskCard = memo(function BoardTaskCard({
  card,
  canEdit,
  dndEnabled = false,
  isOverlay = false,
  onSelect,
  onDuplicate,
  onArchive,
  onDelete,
}: BoardTaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `card:${card.id}`,
    disabled: !dndEnabled || isOverlay,
    data: {
      type: 'card',
      card,
      listId: card.listId,
    },
  });

  const style = isOverlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  const overdue = card.status !== 'DONE' && isDueOverdue(card.dueDate);

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay || !dndEnabled ? {} : listeners)}
      className={cn(
        'group relative rounded-xl border border-black/[0.08] bg-white/95 p-3 text-left shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all duration-150',
        dndEnabled ? 'cursor-grab active:cursor-grabbing touch-manipulation' : 'cursor-pointer',
        isDragging && 'opacity-40 ring-1 ring-[#0084FF]/40',
        isOverlay &&
          'rotate-1 border-[#0084FF]/30 bg-white shadow-[0_20px_40px_rgba(0,132,255,0.18)] ring-2 ring-[#0084FF]/30 cursor-grabbing',
        !isDragging &&
          'hover:border-[#0084FF]/30 hover:bg-white hover:shadow-[0_6px_16px_rgba(0,0,0,0.05)]'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelect(card.id)}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs cursor-pointer"
        >
          {card.labels.length > 0 && (
            <div className="mb-1.5 flex flex-wrap gap-1">
              {card.labels.map((label) => {
                const colorCfg = getLabelColorConfig(label.color);
                return (
                  <span
                    key={label.id}
                    className={cn(
                      'inline-flex items-center rounded border px-1.5 py-0 text-[10px] font-medium',
                      colorCfg.badgeClass
                    )}
                  >
                    {label.name}
                  </span>
                );
              })}
            </div>
          )}

          <p className="text-sm font-medium leading-snug text-foreground">{card.title}</p>
        </button>

        {canEdit && !isOverlay && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label={`Card actions for ${card.title}`}
                className="shrink-0 rounded p-1 text-muted-foreground opacity-70 transition-opacity hover:bg-secondary hover:text-foreground group-hover:opacity-100 cursor-pointer"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onSelect={() => onSelect(card.id)}>
                <Pencil className="h-3.5 w-3.5" />
                <span>Open details</span>
              </DropdownMenuItem>
              {onDuplicate && (
                <DropdownMenuItem onSelect={() => onDuplicate(card.id)}>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Duplicate</span>
                </DropdownMenuItem>
              )}
              {onArchive && (
                <DropdownMenuItem onSelect={() => onArchive(card.id, !card.isArchived)}>
                  <Archive className="h-3.5 w-3.5" />
                  <span>{card.isArchived ? 'Restore card' : 'Archive card'}</span>
                </DropdownMenuItem>
              )}
              {onDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => onDelete(card.id)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete card</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <button
        type="button"
        onClick={() => onSelect(card.id)}
        className="mt-2.5 flex w-full flex-wrap items-center gap-1.5 text-left focus-visible:outline-none cursor-pointer"
      >
        <PriorityBadge priority={card.priority} />

        {card.dueDate && (
          <Badge
            variant="outline"
            className={cn(
              'gap-1 px-1.5 py-0 text-[11px]',
              overdue
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-border bg-background text-muted-foreground'
            )}
          >
            <Calendar className="h-2.5 w-2.5" />
            <span>{formatShortDate(card.dueDate)}</span>
          </Badge>
        )}

        {card.isArchived && (
          <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
            Archived
          </Badge>
        )}

        {card.description && (
          <span className="inline-flex items-center text-muted-foreground" title="Has description">
            <AlignLeft className="h-3 w-3" />
          </span>
        )}

        {card.commentCount > 0 && (
          <span className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground">
            <MessageSquare className="h-3 w-3" />
            <span>{card.commentCount}</span>
          </span>
        )}

        {card.assignee && (
          <span
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-[#171A21]"
            title={`Assigned to ${card.assignee.name}`}
          >
            {card.assignee.name}
          </span>
        )}
      </button>
    </div>
  );
});
