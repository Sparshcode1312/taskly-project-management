import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AmbientGlow } from '@/components/common/AmbientGlow';
import { BrandLogo } from '@/components/common/BrandLogo';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white px-4 text-center">
      <AmbientGlow variant="auth" />
      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <div className="glass-panel rounded-3xl p-8">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#0084FF]/15 bg-[#0084FF]/[0.08] text-[#0084FF]">
            <FileQuestion className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#171A21]">
            Page not found
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#667085]">
            The page you are looking for does not exist or has been moved.
          </p>
          <Button asChild className="mt-6" variant="glass">
            <Link to="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              <span>Return to dashboard</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

