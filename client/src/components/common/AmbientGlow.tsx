import { cn } from '@/lib/utils';

interface AmbientGlowProps {
  variant?: 'landing' | 'auth' | 'app';
  className?: string;
}

export function AmbientGlow({ variant = 'app', className }: AmbientGlowProps) {
  if (variant === 'landing') {
    return (
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none fixed inset-0 z-0 overflow-hidden select-none',
          className
        )}
      >
        {/* Top-left light blue ambient ellipse */}
        <div
          className="absolute -top-44 -left-36 h-[560px] w-[620px] rounded-full opacity-[0.22] blur-[130px]"
          style={{ background: 'radial-gradient(circle, #60B1FF 0%, transparent 72%)' }}
        />
        {/* Secondary electric blue upper-center glow */}
        <div
          className="absolute top-10 left-[22%] h-[420px] w-[520px] rounded-full opacity-[0.14] blur-[140px]"
          style={{ background: 'radial-gradient(circle, #319AFF 0%, transparent 72%)' }}
        />
        {/* Right-side subtle backdrop under glassy orb */}
        <div
          className="absolute top-24 -right-28 h-[520px] w-[540px] rounded-full opacity-[0.18] blur-[140px]"
          style={{ background: 'radial-gradient(circle, #60B1FF 0%, transparent 74%)' }}
        />
      </div>
    );
  }

  if (variant === 'auth') {
    return (
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none fixed inset-0 z-0 overflow-hidden select-none',
          className
        )}
      >
        <div
          className="absolute -top-40 -left-32 h-[480px] w-[520px] rounded-full opacity-[0.2] blur-[130px]"
          style={{ background: 'radial-gradient(circle, #60B1FF 0%, transparent 72%)' }}
        />
        <div
          className="absolute -bottom-40 -right-24 h-[440px] w-[480px] rounded-full opacity-[0.14] blur-[130px]"
          style={{ background: 'radial-gradient(circle, #319AFF 0%, transparent 72%)' }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none fixed inset-0 z-0 overflow-hidden select-none',
        className
      )}
    >
      <div
        className="absolute -top-48 -left-24 h-[440px] w-[500px] rounded-full opacity-[0.12] blur-[140px]"
        style={{ background: 'radial-gradient(circle, #60B1FF 0%, transparent 74%)' }}
      />
      <div
        className="absolute top-1/3 -right-32 h-[420px] w-[460px] rounded-full opacity-[0.09] blur-[140px]"
        style={{ background: 'radial-gradient(circle, #319AFF 0%, transparent 74%)' }}
      />
    </div>
  );
}

