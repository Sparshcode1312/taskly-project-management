import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'glass-surface flex flex-col items-center justify-center rounded-2xl border-dashed border-black/[0.12] px-6 py-12 text-center',
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#0084FF]/15 bg-[#0084FF]/[0.08] text-[#0084FF] shadow-[inset_0_1px_1px_rgba(255,255,255,0.6)]">
        <Icon className="h-5 w-5" />
      </div>
      <h2 className="font-display text-base font-bold tracking-tight text-[#171A21]">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#667085]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

