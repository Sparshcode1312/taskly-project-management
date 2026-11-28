import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  Check,
  FolderPlus,
  Kanban,
  Layers,
  MessageSquare,
  Move,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AmbientGlow } from '@/components/common/AmbientGlow';
import { BrandLogo } from '@/components/common/BrandLogo';
import { GlassNavbar } from '@/components/layout/GlassNavbar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';

const featureCards = [
  {
    icon: Kanban,
    title: 'Smart Project Boards',
    description:
      'Structure roadmaps, sprints, and releases into clean horizontal boards with custom themes and visibility controls.',
  },
  {
    icon: Move,
    title: 'Drag & Drop Task Management',
    description:
      'Reorder lists and move cards seamlessly across columns with instant feedback and transactional database persistence.',
  },
  {
    icon: MessageSquare,
    title: 'Real-Time Team Collaboration',
    description:
      'Discuss work directly inside cards with threaded comments, colored labels, and instant status updates.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    description:
      'Enforce Owner, Member, and Viewer permissions across workspaces, private boards, and invitation workflows.',
  },
  {
    icon: CalendarClock,
    title: 'Task Priorities and Deadlines',
    description:
      'Flag urgent deliverables, assign due dates, and filter boards by priority, label, or overdue schedule.',
  },
  {
    icon: Activity,
    title: 'Activity Tracking',
    description:
      'Inspect transparent, backend-verified audit timelines for every board update, card movement, and comment.',
  },
];

const workflowSteps = [
  {
    step: '01',
    icon: FolderPlus,
    title: 'Create your workspace',
    description:
      'Set up a dedicated workspace for your engineering, design, or operations team and invite collaborators by email.',
  },
  {
    step: '02',
    icon: Layers,
    title: 'Organize projects and tasks',
    description:
      'Build boards with custom lists, labels, priorities, and due dates tailored to how your team ships.',
  },
  {
    step: '03',
    icon: Users,
    title: 'Collaborate and get work done',
    description:
      'Drag cards across stages, review progress in card panels, and track every milestone in your activity feed.',
  },
];

function PlaceholderCompanyLogos() {
  const companies = [
    { name: 'ApexFlow', path: 'M6 18L14 6l8 12h-4l-4-6-4 6H6z' },
    { name: 'Veloce', path: 'M4 8l8 10 8-10h-4l-4 5-4-5H4z' },
    { name: 'Northstar', path: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3z' },
    { name: 'Kinetix', path: 'M5 6h5v12H5V6zm9 0h5l-5 6 5 6h-5l-4-6 4-6z' },
    { name: 'Lumina', path: 'M12 4a8 8 0 100 16 8 8 0 000-16zm0 4a4 4 0 110 8 4 4 0 010-8z' },
  ];

  return (
    <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-12 lg:gap-[100px]">
      {companies.map((company) => (
        <div
          key={company.name}
          className="inline-flex items-center gap-2.5 text-[#667085] opacity-55 grayscale transition-opacity hover:opacity-80"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            className="shrink-0"
          >
            <path d={company.path} />
          </svg>
          <span className="font-display text-base font-semibold tracking-tight">
            {company.name}
          </span>
        </div>
      ))}
    </div>
  );
}

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [videoFailed, setVideoFailed] = useState(false);
  const [legalDialog, setLegalDialog] = useState<'privacy' | 'terms' | null>(null);

  const primaryDestination = isAuthenticated ? '/dashboard' : '/register';

  return (
    <div className="relative min-h-screen overflow-x-clip bg-white text-[#171A21]">
      <AmbientGlow variant="landing" />

      <GlassNavbar />

      <main className="relative z-10 mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-14">
        {/* Hero Section */}
        <section
          id="home"
          className="grid items-center gap-12 pt-12 pb-16 lg:grid-cols-12 lg:gap-8 lg:pt-20 lg:pb-24"
        >
          {/* Left Column */}
          <div className="space-y-7 lg:col-span-6">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-black/[0.08] bg-white/75 px-3.5 py-1.5 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_2px_10px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-0.5" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-3.5 w-3.5 fill-[#FF801E] text-[#FF801E]"
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-[#171A21]">
                Rated 4.9/5 by 2700+ customers
              </span>
            </div>

            <div className="space-y-5">
              <h1
                className="font-display font-bold text-[#171A21]"
                style={{
                  fontSize: 'clamp(2.5rem, 5.1vw, 4.6875rem)',
                  lineHeight: 1.05,
                  letterSpacing: '-0.03em',
                }}
              >
                Work smarter, achieve faster
              </h1>

              <p
                className="max-w-xl text-[#667085]"
                style={{
                  fontSize: 'clamp(1rem, 1.35vw, 1.125rem)',
                  lineHeight: 1.6,
                  letterSpacing: '-0.02em',
                }}
              >
                Effortlessly manage your projects, collaborate with your team, and
                achieve your goals with our intuitive task management tool.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                to={primaryDestination}
                className="glass-cta inline-flex items-center gap-3 rounded-[16px] px-6 py-3.5 text-base font-medium text-white transition-all duration-200 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084FF] focus-visible:ring-offset-2"
              >
                <span>{isAuthenticated ? 'Open Your Dashboard' : 'Get Started Now'}</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0084FF]">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>

              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-[16px] border border-black/[0.08] bg-white/80 px-5 py-3.5 text-sm font-medium text-[#171A21] backdrop-blur-md transition-colors hover:bg-secondary/80"
                >
                  Sign in to workspace
                </Link>
              )}
            </div>
          </div>

          {/* Right Column — Glassy Orb */}
          <div
            aria-hidden="true"
            className="relative flex min-h-[300px] items-center justify-center lg:col-span-6 lg:min-h-[480px]"
          >
            <div className="relative flex w-full max-w-[540px] items-center justify-center lg:translate-x-6">
              {!videoFailed ? (
                <video
                  autoPlay
                  loop
                  muted
                  playsInline
                  aria-hidden="true"
                  onError={() => setVideoFailed(true)}
                  className="pointer-events-none h-auto w-full max-w-[480px] scale-125 select-none object-contain mix-blend-screen"
                  style={{
                    filter:
                      'hue-rotate(-55deg) saturate(250%) brightness(1.2) contrast(1.1)',
                  }}
                >
                  <source
                    src="https://future.co/images/homepage/glassy-orb/orb-purple.webm"
                    type="video/webm"
                  />
                </video>
              ) : (
                <div
                  className="pointer-events-none h-[340px] w-[340px] rounded-full sm:h-[420px] sm:w-[420px]"
                  style={{
                    background:
                      'radial-gradient(circle at 32% 30%, rgba(255,255,255,0.95) 0%, rgba(96,177,255,0.72) 28%, rgba(0,132,255,0.58) 58%, rgba(49,154,255,0.12) 82%, transparent 100%)',
                    boxShadow:
                      'inset 0 12px 32px rgba(255,255,255,0.75), 0 30px 90px rgba(0,132,255,0.22)',
                  }}
                />
              )}
            </div>
          </div>
        </section>

        {/* Trusted By Section */}
        <section className="border-y border-black/[0.06] py-12 text-center">
          <p className="mb-8 text-xs font-medium uppercase tracking-[0.14em] text-[#667085]">
            Trusted by Top-tier product companies
          </p>
          <PlaceholderCompanyLogos />
        </section>

        {/* Features Section */}
        <section id="features" className="py-20 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center rounded-full border border-[#0084FF]/20 bg-[#0084FF]/8 px-3 py-1 text-xs font-medium text-[#0084FF]">
              Capabilities
            </span>
            <h2
              className="font-display mt-4 font-bold tracking-tight text-[#171A21]"
              style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', lineHeight: 1.12 }}
            >
              Everything your team needs to move forward.
            </h2>
            <p className="mt-3 text-base text-[#667085]">
              Purpose-built project boards, drag-and-drop workflows, and strict workspace permissions in one cohesive interface.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featureCards.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="glass-surface group rounded-2xl p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0084FF]/25 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_14px_34px_rgba(0,132,255,0.07)]"
                >
                  <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#0084FF]/15 bg-[#0084FF]/8 text-[#0084FF] transition-colors group-hover:bg-[#0084FF] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#171A21]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#667085]">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works / Company Section */}
        <section id="company" className="py-16 lg:py-20">
          <div className="glass-surface rounded-3xl p-8 sm:p-12">
            <div className="max-w-xl">
              <span className="inline-flex items-center rounded-full border border-black/[0.08] bg-white px-3 py-1 text-xs font-medium text-[#667085]">
                How Taskly Works
              </span>
              <h2
                className="font-display mt-3 font-bold tracking-tight text-[#171A21]"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.35rem)', lineHeight: 1.15 }}
              >
                From idea to shipped in three focused steps.
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {workflowSteps.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-black/[0.07] bg-white/85 p-6 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-bold tracking-widest text-[#0084FF]">
                        STEP {item.step}
                      </span>
                      <Icon className="h-4 w-4 text-[#667085]" />
                    </div>
                    <h3 className="font-display mt-4 text-lg font-semibold text-[#171A21]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#667085]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="py-16 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center rounded-full border border-black/[0.08] bg-white px-3 py-1 text-xs font-medium text-[#667085]">
              Simple Pricing
            </span>
            <h2
              className="font-display mt-3 font-bold tracking-tight text-[#171A21]"
              style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.35rem)', lineHeight: 1.15 }}
            >
              Start free with full core capabilities.
            </h2>
          </div>

          <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
            <div className="glass-surface flex flex-col justify-between rounded-2xl p-7">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#171A21]">
                  Starter Workspace
                </h3>
                <p className="mt-1 text-sm text-[#667085]">
                  For individuals and small teams launching their first boards.
                </p>
                <p className="font-display mt-5 text-4xl font-bold text-[#171A21]">
                  \$0
                  <span className="ml-1 font-sans text-sm font-normal text-[#667085]">
                    / forever
                  </span>
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-[#171A21]">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#0084FF]" />
                    <span>Unlimited boards, lists, and cards</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#0084FF]" />
                    <span>Drag-and-drop & card comments</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#0084FF]" />
                    <span>Labels, priorities, and activity logs</span>
                  </li>
                </ul>
              </div>
              <Link
                to={primaryDestination}
                className="mt-8 inline-flex items-center justify-center rounded-xl border border-black/[0.1] bg-white px-4 py-2.5 text-sm font-medium text-[#171A21] transition-colors hover:bg-secondary"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Get Started Free'}
              </Link>
            </div>

            <div className="glass-panel flex flex-col justify-between rounded-2xl border-[#0084FF]/25 p-7">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-[#171A21]">
                    Team Collaboration
                  </h3>
                  <span className="rounded-full bg-[#0084FF]/10 px-2.5 py-0.5 text-xs font-medium text-[#0084FF]">
                    Included
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#667085]">
                  Complete RBAC governance for growing product organizations.
                </p>
                <p className="font-display mt-5 text-4xl font-bold text-[#171A21]">
                  \$0
                  <span className="ml-1 font-sans text-sm font-normal text-[#667085]">
                    / preview access
                  </span>
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-[#171A21]">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#0084FF]" />
                    <span>Owner, Member, and Viewer RBAC</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#0084FF]" />
                    <span>Secure email workspace invitations</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#0084FF]" />
                    <span>Ownership transfer & private boards</span>
                  </li>
                </ul>
              </div>
              <Link
                to={primaryDestination}
                className="glass-cta mt-8 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white transition-transform hover:scale-[1.01]"
              >
                <span>{isAuthenticated ? 'Go to Dashboard' : 'Create Free Workspace'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="py-16 lg:py-24">
          <div className="glass-panel relative overflow-hidden rounded-3xl px-6 py-14 text-center sm:px-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full opacity-20 blur-[90px]"
              style={{ background: 'radial-gradient(circle, #0084FF 0%, transparent 72%)' }}
            />
            <h2
              className="font-display relative z-10 mx-auto max-w-2xl font-bold tracking-tight text-[#171A21]"
              style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.75rem)', lineHeight: 1.1 }}
            >
              Your next productive day starts here.
            </h2>
            <p className="relative z-10 mx-auto mt-3 max-w-lg text-sm text-[#667085] sm:text-base">
              Launch a workspace in seconds and bring clarity to every board, list, and milestone.
            </p>
            <div className="relative z-10 mt-8">
              <Link
                to={primaryDestination}
                className="glass-cta inline-flex items-center gap-2.5 rounded-[16px] px-7 py-3.5 text-sm font-medium text-white transition-transform duration-150 hover:scale-[1.02]"
              >
                <span>
                  {isAuthenticated ? 'Open Your Dashboard' : 'Create Your Free Workspace'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-black/[0.08] py-10">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <BrandLogo />
              <p className="text-xs text-[#667085]">
                Structured project management with high-clarity collaboration.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-sm text-[#667085]">
              <a href="#features" className="hover:text-[#171A21]">
                Features
              </a>
              <a href="#company" className="hover:text-[#171A21]">
                Company
              </a>
              <a href="#pricing" className="hover:text-[#171A21]">
                Pricing
              </a>
              <button
                type="button"
                onClick={() => setLegalDialog('privacy')}
                className="hover:text-[#171A21] cursor-pointer"
              >
                Privacy
              </button>
              <button
                type="button"
                onClick={() => setLegalDialog('terms')}
                className="hover:text-[#171A21] cursor-pointer"
              >
                Terms
              </button>
            </div>
          </div>

          <div className="mt-8 border-t border-black/[0.06] pt-6 text-xs text-[#667085]">
            © {new Date().getFullYear()} Taskly. All rights reserved.
          </div>
        </footer>
      </main>

      <Dialog open={Boolean(legalDialog)} onOpenChange={(open) => !open && setLegalDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {legalDialog === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
            </DialogTitle>
            <DialogDescription>
              {legalDialog === 'privacy'
                ? 'Taskly stores authentication sessions exclusively in HTTP-only cookies and persists workspace data in PostgreSQL with workspace-scoped access controls.'
                : 'Taskly workspaces, boards, and member invitations are governed by Owner, Member, and Viewer role policies.'}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}

