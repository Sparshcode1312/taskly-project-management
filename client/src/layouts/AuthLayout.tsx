import { Link, Outlet } from 'react-router-dom';
import { AmbientGlow } from '@/components/common/AmbientGlow';
import { BrandLogo } from '@/components/common/BrandLogo';

export function AuthLayout() {
  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-white px-4 py-10 sm:px-6">
      <AmbientGlow variant="auth" />

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col items-center">
        <Link
          to="/"
          className="mb-7 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084FF]"
        >
          <BrandLogo />
        </Link>
        <div className="glass-panel w-full rounded-2xl p-6 sm:p-8">
          <Outlet />
        </div>
      </div>

      <footer className="relative z-10 mt-8 text-center text-xs text-[#667085]">
        Taskly — Structured team workflows and project boards
      </footer>
    </div>
  );
}
