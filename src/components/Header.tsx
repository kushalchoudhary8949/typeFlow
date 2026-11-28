import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Keyboard, Menu, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NotificationsMenu } from './NotificationsMenu';

const NAV_LINKS = [
  { to: '/test', label: 'Test', match: (p: string) => p === '/' || p === '/test' },
  { to: '/champions', label: 'Champions', match: (p: string) => p.startsWith('/champions') },
  { to: '/practice', label: 'Practice', match: (p: string) => p.startsWith('/practice') },
  { to: '/lessons', label: 'Lessons', match: (p: string) => p.startsWith('/lessons') },
  { to: '/typing-tools', label: 'Typing Tools', match: (p: string) => p.startsWith('/typing-tools') },
  { to: '/articles', label: 'Articles', match: (p: string) => p.startsWith('/articles') },
];

export function Header() {
  const { pathname } = useLocation();
  const { dashboard, openAuthModal } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="border-b border-[#3d4044] bg-[#323437]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#d1d0c5] transition-colors hover:text-[#e2b714] whitespace-nowrap shrink-0"
        >
          <Keyboard className="h-5 w-5 text-[#e2b714]" aria-hidden="true" />
          <span>HorseTyping</span>
        </Link>

        {/* Zone 2: Primary Navigation Links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#e2b714] underline decoration-[#e2b714]/60 decoration-2 underline-offset-8'
                    : 'text-[#9ea0a6] hover:text-[#d1d0c5]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Notifications + Primary Action + Mobile Drawer Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          {dashboard ? (
            <>
              <NotificationsMenu />
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-md border border-[#3d4044] bg-[#2c2e31] px-3.5 py-2 text-xs font-medium text-[#d1d0c5] transition-colors hover:border-[#e2b714] hover:text-[#e2b714] whitespace-nowrap shrink-0"
              >
                <User className="h-3.5 w-3.5 text-[#e2b714]" aria-hidden="true" />
                <span className="max-w-[120px] truncate">{dashboard.user.name}</span>
              </Link>
            </>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="rounded-md bg-[#2c2e31] border border-[#3d4044] px-4 py-2 text-xs font-medium text-[#d1d0c5] transition-colors hover:border-[#e2b714] hover:text-[#e2b714] whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex items-center justify-center rounded-md border border-[#3d4044] p-2 text-[#9ea0a6] hover:text-[#d1d0c5] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#3d4044] bg-[#2c2e31] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`rounded-md px-3 py-2.5 text-sm font-medium ${
                    active ? 'bg-[#323437] text-[#e2b714]' : 'text-[#d1d0c5] hover:bg-[#323437]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              to="/dashboard"
              className={`rounded-md px-3 py-2.5 text-sm font-medium ${
                pathname === '/dashboard'
                  ? 'bg-[#323437] text-[#e2b714]'
                  : 'text-[#9ea0a6] hover:bg-[#323437] hover:text-[#d1d0c5]'
              }`}
            >
              Progress Dashboard
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
