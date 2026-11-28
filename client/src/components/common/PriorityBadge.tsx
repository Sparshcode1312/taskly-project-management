import { Badge } from '@/components/ui/badge';
import { PRIORITY_CONFIG } from '@/lib/board-themes';
import { cn } from '@/lib/utils';
import type { CardPriority } from '@/types/board.types';

interface PriorityBadgeProps {
  priority: CardPriority;
  className?: string;
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const cfg = PRIORITY_CONFIG[priority];

  return (
    <Badge
      variant="outline"
      className={cn('gap-1 px-1.5 py-0 text-[11px]', cfg.badgeClass, className)}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', cfg.dotClass)} />
      <span>{cfg.label}</span>
    </Badge>
  );
}

