import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Clock,
  FileSpreadsheet,
  Home,
  Info,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { PageRoute } from '../../types/emotiscope';

interface NavItem {
  id: PageRoute;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analyze', label: 'Text Analysis', icon: MessageSquareText },
  { id: 'bulk', label: 'Bulk CSV', icon: FileSpreadsheet },
  { id: 'performance', label: 'Model Performance', icon: Activity },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'about', label: 'About', icon: Info },
];

interface AppShellProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  totalAnalyzed: number;
  modelName: string;
  children: ReactNode;
}

function BrandMark({ transitionKey }: { transitionKey?: string }) {
  return (
    <motion.div
      key={transitionKey}
      initial={transitionKey ? { opacity: 0.85, scale: 0.98 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="group flex items-center gap-2.5"
    >
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#121216]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-lg bg-[#89F336]/0 blur-md transition-colors duration-300 group-hover:bg-[#89F336]/25"
        />
        <img
          src="/affectsignal-symbol.png"
          alt="AffectSignal logo"
          className="relative h-6 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
        Affect<span className="text-[#89F336]">Signal</span>
      </span>
    </motion.div>
  );
}

export function AppShell({
  activePage,
  onNavigate,
  totalAnalyzed,
  modelName,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (page: PageRoute) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-[#0B0B0C] text-white">
      {/* Top atmospheric lime glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-signal-radial"
      />

      {/* Sticky Futuristic Glassmorphic Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0B0C]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Logo */}
          <button
            type="button"
            onClick={() => handleSelect('home')}
            aria-label="AffectSignal home"
            className="shrink-0 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#89F336]/60"
          >
            <BrandMark transitionKey={activePage} />
          </button>

          {/* Center: Desktop Single-Line Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`relative rounded-lg px-3 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[#89F336]'
                      : 'text-[#A6A6B0] hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="topNavActiveIndicator"
                      className="absolute right-2.5 -bottom-[9px] left-2.5 h-[2px] rounded-full bg-[#89F336]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Session Counter & Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden font-mono text-[11px] text-[#7E7E88] tabular-nums xl:inline whitespace-nowrap">
              {totalAnalyzed.toLocaleString()} analyzed
            </span>
            <button
              type="button"
              onClick={() => handleSelect('analyze')}
              className="hidden items-center gap-1.5 rounded-lg bg-[#89F336] px-4 py-2 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-[#9FF759] sm:inline-flex whitespace-nowrap shrink-0"
            >
              Start Analyzing
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-white/[0.1] bg-[#121216] p-2 text-[#A6A6B0] hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 right-0 z-50 flex w-72 flex-col border-l border-white/[0.1] bg-[#0D0D10] lg:hidden"
            >
              <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5">
                <BrandMark />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-[#A6A6B0] hover:bg-white/[0.06] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav aria-label="Mobile navigation" className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#89F336]/14 text-[#89F336]'
                          : 'text-[#A6A6B0] hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="space-y-3 border-t border-white/[0.08] p-4">
                <button
                  type="button"
                  onClick={() => handleSelect('analyze')}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#89F336] px-4 py-2.5 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-[#9FF759]"
                >
                  Start Analyzing
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <div className="space-y-0.5 text-center">
                  <p className="text-[11px] font-medium text-[#C4C4CC]">
                    Every word carries a signal.
                  </p>
                  <p className="font-mono text-[10px] text-[#7E7E88]">
                    {modelName} · {totalAnalyzed.toLocaleString()} session events
                  </p>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {children}
      </main>

      {/* Quiet Futuristic Footer */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#0B0B0C] px-4 py-7 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1360px] flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <img
              src="/affectsignal-symbol.png"
              alt="AffectSignal logo"
              className="h-8 w-auto shrink-0 object-contain opacity-95"
            />
            <div>
              <p className="text-sm font-semibold text-white">
                Affect<span className="text-[#89F336]">Signal</span> — Every word carries a signal.
              </p>
              <p className="text-xs text-[#8E8E98]">
                Text Emotion Intelligence &amp; Analytics Platform
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#8E8E98]">
            {NAV_ITEMS.map((item) => (
              <button
                key={`footer-${item.id}`}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`transition-colors hover:text-[#89F336] whitespace-nowrap ${
                  activePage === item.id ? 'text-[#89F336]' : ''
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="font-mono text-[11px] text-[#6E6E78] whitespace-nowrap">
            React + Flask · {modelName}
          </p>
        </div>
      </footer>
    </div>
  );
}
