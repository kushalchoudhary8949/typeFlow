import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function NotificationsMenu() {
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={
          unreadNotificationCount > 0
            ? `Notifications (${unreadNotificationCount} unread)`
            : 'Notifications'
        }
        aria-expanded={open}
        className="relative inline-flex items-center justify-center rounded-md border border-[#3d4044] bg-[#2c2e31] p-2 text-[#d1d0c5] transition-colors hover:border-[#e2b714] hover:text-[#e2b714]"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadNotificationCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#e2b714] px-1 font-mono text-[10px] font-bold text-[#1e2022]">
            {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Winner notifications"
          className="absolute right-0 z-50 mt-2 w-80 sm:w-96 rounded-xl border border-[#3d4044] bg-[#26282b] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[#3d4044] px-4 py-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#e2b714]" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#d1d0c5]">Notifications</span>
            </div>
            {unreadNotificationCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllNotificationsRead()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#e2b714] hover:underline"
              >
                <CheckCheck className="h-3 w-3" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#3d4044]/60">
            {notifications.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-[#9ea0a6]">
                No notifications yet. Place in the weekly Top 3 to receive winner announcements and prize details here.
              </div>
            ) : (
              notifications.slice(0, 12).map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3 transition-colors ${
                    n.read ? 'bg-transparent' : 'bg-[#e2b714]/5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={n.linkPath || '/champions'}
                      onClick={() => {
                        if (!n.read) void markNotificationRead(n.id);
                        setOpen(false);
                      }}
                      className="text-xs font-semibold text-[#d1d0c5] hover:text-[#e2b714]"
                    >
                      {n.title}
                    </Link>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => void markNotificationRead(n.id)}
                        title="Mark as read"
                        aria-label="Mark notification as read"
                        className="shrink-0 rounded p-1 text-[#9ea0a6] hover:bg-[#323437] hover:text-[#e2b714]"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#9ea0a6]">{n.message}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#e2b714]">{n.prizeTitle}</span>
                    <span className="font-mono text-[#646669]">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-[#3d4044] px-4 py-2.5 text-center">
            <Link
              to="/champions"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-[#e2b714] hover:underline"
            >
              View Weekly Champions Leaderboard
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
