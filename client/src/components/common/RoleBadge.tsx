import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface RoleBadgeProps {
  role: string;
  className?: string;
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  const normalized = role.toUpperCase();

  if (normalized === 'OWNER') {
    return (
      <Badge
        variant="outline"
        className={cn(
          'border-[#0084FF]/25 bg-[#0084FF]/10 text-[#0084FF] font-semibold text-[10px]',
          className
        )}
      >
        OWNER
      </Badge>
    );
  }

  if (normalized === 'VIEWER') {
    return (
      <Badge
        variant="outline"
        className={cn(
          'border-black/[0.08] bg-slate-100/90 text-[#667085] font-medium text-[10px]',
          className
        )}
      >
        VIEWER
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        'border-black/[0.08] bg-white text-[#171A21] font-medium text-[10px]',
        className
      )}
    >
      {normalized}
    </Badge>
  );
}

