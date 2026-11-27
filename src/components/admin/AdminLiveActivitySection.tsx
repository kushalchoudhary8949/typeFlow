import { Activity, Keyboard, Radio, UserCheck, UserPlus } from 'lucide-react';
import {
  isPracticeResult,
  type AdminActivityEvent,
  type EnrichedAdminUser,
  type PlatformAdminSettings,
} from '../../utils/adminMetrics';
import type { StoredTestRecord } from '../../utils/dashboardMetrics';

interface AdminLiveActivitySectionProps {
  users: EnrichedAdminUser[];
  results: StoredTestRecord[];
  events: AdminActivityEvent[];
  settings: PlatformAdminSettings;
  lastSyncedAt: Date | null;
  onSelectUser: (user: EnrichedAdminUser) => void;
}

export function AdminLiveActivitySection({
  users,
  results,
  events,
  settings,
  lastSyncedAt,
  onSelectUser,
}: AdminLiveActivitySectionProps) {
  const usersById = new Map(users.map((u) => [u.uid, u]));
  const onlineUsers = users.filter((u) => u.isCurrentlyOnline);
  const recentRegistrations = [...users]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 8);
  const latestTests = results.slice(0, 12);

  return (
    <div className="space-y-5">
      {/* Live Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 dark:border-[#3d4044] dark:bg-[#26282b]">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span className="font-semibold text-slate-900 dark:text-[#d1d0c5]">
            Real-time Firestore Subscription Active
          </span>
          <span className="text-slate-500 dark:text-[#9ea0a6]">
            · Tracking activity within last {settings.liveOnlineWindowMinutes} minutes
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
          {lastSyncedAt ? `Last update: ${lastSyncedAt.toLocaleTimeString()}` : 'Listening...'}
        </span>
      </div>

      {/* Top Row: Currently Active & Recent Registrations */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
                Currently Active Users ({onlineUsers.length})
              </h2>
            </div>
            <Radio className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
          </div>

          {onlineUsers.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
              No users active in the last {settings.liveOnlineWindowMinutes} minutes.
            </p>
          ) : (
            <div className="space-y-2">
              {onlineUsers.map((u) => (
                <button
                  key={u.uid}
                  type="button"
                  onClick={() => onSelectUser(u)}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-left hover:border-emerald-400 dark:border-[#3d4044] dark:bg-[#1e2022]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-[#d1d0c5]">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                      <span className="truncate">{u.name}</span>
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                      {u.email}
                    </div>
                  </div>
                  <div className="ml-3 text-right font-mono text-[11px]">
                    <div className="font-semibold text-amber-600 dark:text-[#e2b714]">
                      {u.avgWpm} WPM
                    </div>
                    <div className="text-slate-400">
                      {new Date(u.lastActiveAt).toLocaleTimeString()}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="mb-3 flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-sky-500" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
              Recently Registered Users
            </h2>
          </div>

          {recentRegistrations.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
              New user registrations will appear here automatically.
            </p>
          ) : (
            <div className="space-y-2">
              {recentRegistrations.map((u) => (
                <button
                  key={u.uid}
                  type="button"
                  onClick={() => onSelectUser(u)}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2 text-left hover:border-amber-400 dark:border-[#3d4044] dark:bg-[#1e2022]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-900 dark:text-[#d1d0c5]">
                      {u.name}
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                      {u.email}
                    </div>
                  </div>
                  <span className="ml-3 shrink-0 font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                    {new Date(u.createdAt).toLocaleString()}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Latest Typing Scores & Activity Stream */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="mb-3 flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-amber-600 dark:text-[#e2b714]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
              Latest Completed Typing Tests & Scores
            </h2>
          </div>

          {latestTests.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
              Completed tests appear here the instant a user finishes typing.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
                    <th className="py-2 pr-3 font-medium">Typist</th>
                    <th className="py-2 pr-3 font-medium">Mode</th>
                    <th className="py-2 pr-3 font-medium text-right">WPM</th>
                    <th className="py-2 pr-3 font-medium text-right">Accuracy</th>
                    <th className="py-2 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#3d4044]/60">
                  {latestTests.map((r) => {
                    const owner = usersById.get(r.userId);
                    return (
                      <tr key={r.id}>
                        <td className="py-2.5 pr-3">
                          {owner ? (
                            <button
                              type="button"
                              onClick={() => onSelectUser(owner)}
                              className="font-medium text-slate-900 hover:text-amber-600 dark:text-[#d1d0c5] dark:hover:text-[#e2b714]"
                            >
                              {owner.name}
                            </button>
                          ) : (
                            <span className="font-mono text-[11px] text-slate-500">
                              {r.userId.slice(0, 8)}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 capitalize text-slate-600 dark:text-[#9ea0a6]">
                          {isPracticeResult(r) ? 'Practice' : 'Test'} · {r.mode}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums text-amber-600 dark:text-[#e2b714]">
                          {r.wpm}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-emerald-600 dark:text-[#7ec699]">
                          {r.accuracy}%
                        </td>
                        <td className="py-2.5 text-right font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                          {new Date(r.createdAt).toLocaleTimeString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
              Recent Account Activities
            </h2>
          </div>

          {events.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
              Registrations, logins, profile edits, and completions stream here live.
            </p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto text-xs">
              {events.slice(0, 30).map((ev) => {
                const owner = usersById.get(ev.userId);
                return (
                  <li
                    key={ev.id}
                    className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 dark:border-[#3d4044] dark:bg-[#1e2022]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={!owner}
                        onClick={() => owner && onSelectUser(owner)}
                        className="truncate font-semibold text-slate-900 hover:text-amber-600 disabled:hover:text-slate-900 dark:text-[#d1d0c5]"
                      >
                        {ev.userName}
                      </button>
                      <span className="shrink-0 font-mono text-[10px] text-slate-400">
                        {new Date(ev.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                      <span className="capitalize">{ev.eventType.replace('_', ' ')}</span>
                      {typeof ev.wpm === 'number' && (
                        <span className="font-mono font-semibold text-amber-600 dark:text-[#e2b714]">
                          {ev.wpm} WPM ({ev.accuracy}%)
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
