import { Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  compact?: boolean;
}

export function BrandLogo({ className, compact = false }: BrandLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <div
        className="flex h-8 w-8 items-center justify-center rounded-xl text-white"
        style={{
          background: 'linear-gradient(135deg, #319AFF 0%, #0084FF 100%)',
          boxShadow:
            'inset 0 2px 3px rgba(255, 255, 255, 0.4), 0 4px 12px rgba(0, 132, 255, 0.22)',
        }}
      >
        <Layers className="h-4 w-4" />
      </div>
      {!compact && (
        <span className="font-display text-base font-bold tracking-tight text-foreground">
          Taskly
        </span>
      )}
    </div>
  );
}
