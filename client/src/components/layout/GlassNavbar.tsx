import { useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

interface NavLinkItem {
  label: string;
  href: string;
  id: string;
}

const navLinks: NavLinkItem[] = [
  { label: 'Home', href: '#home', id: 'home' },
  { label: 'Features', href: '#features', id: 'features' },
  { label: 'Company', href: '#company', id: 'company' },
  { label: 'Pricing', href: '#pricing', id: 'pricing' },
];

export function GlassNavbar() {
  const { isAuthenticated } = useAuth();
  const [activeId, setActiveId] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-[30px] z-40 mx-auto w-full max-w-[1600px] px-4 sm:px-6">
      <div className="mx-auto w-full md:w-fit animate-navbar-enter">
        <nav
          aria-label="Primary site navigation"
          className="glass-navbar flex items-center justify-between gap-4 rounded-[16px] px-3.5 py-2 md:gap-8 md:px-4"
        >
          <a
            href="#home"
            onClick={() => setActiveId('home')}
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084FF]"
          >
            <BrandLogo />
          </a>

          {/* Desktop links */}
          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => setActiveId(item.id)}
                  className={cn(
                    'relative rounded-xl px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084FF]',
                    isActive
                      ? 'bg-white/75 text-[#171A21] shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_4px_rgba(0,0,0,0.04)]'
                      : 'text-[#667085] hover:bg-white/50 hover:text-[#171A21]'
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            {!isAuthenticated && (
              <Link
                to="/login"
                className="rounded-xl px-3 py-1.5 text-sm font-medium text-[#667085] transition-colors hover:bg-white/50 hover:text-[#171A21] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084FF]"
              >
                Sign in
              </Link>
            )}
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="glass-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium text-white transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084FF] focus-visible:ring-offset-2"
            >
              <span>{isAuthenticated ? 'Dashboard' : 'SignUp'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.08] bg-white/70 text-[#171A21] md:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </nav>

        {/* Mobile menu panel */}
        {mobileOpen && (
          <div className="glass-panel mt-2 flex flex-col gap-1 rounded-2xl p-3 md:hidden">
            {navLinks.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => {
                  setActiveId(item.id);
                  setMobileOpen(false);
                }}
                className={cn(
                  'rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                  activeId === item.id
                    ? 'bg-[#0084FF]/10 text-[#0084FF]'
                    : 'text-[#667085] hover:bg-secondary hover:text-[#171A21]'
                )}
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-black/[0.08] pt-3">
              {!isAuthenticated && (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-black/[0.08] bg-white px-4 py-2 text-center text-sm font-medium text-[#171A21]"
                >
                  Sign in
                </Link>
              )}
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                onClick={() => setMobileOpen(false)}
                className="glass-cta inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white"
              >
                <span>{isAuthenticated ? 'Go to Dashboard' : 'SignUp'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

