import { Loader2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface LoadingScreenProps {
  label?: string;
}

export function LoadingScreen({ label = 'Loading workspace...' }: LoadingScreenProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-4">
      <BrandLogo />
      <div className="glass-surface inline-flex items-center gap-2.5 rounded-full px-4 py-2">
        <Loader2 className="h-4 w-4 animate-spin text-[#0084FF]" />
        <p className="text-sm font-medium text-[#667085]">{label}</p>
      </div>
    </div>
  );
}

