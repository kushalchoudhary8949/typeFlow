import { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatDurationCompact,
  isPracticeResult,
  type AdminActivityEvent,
  type EnrichedAdminUser,
} from '../../utils/adminMetrics';
import type { StoredTestRecord } from '../../utils/dashboardMetrics';
import { UserProgressChart } from './AdminCharts';

interface AdminUserProfileModalProps {
  user: EnrichedAdminUser;
  results: StoredTestRecord[];
  events: AdminActivityEvent[];
  currentAdminUid?: string;
  canManageRoles: boolean;
  mutatingId: string | null;
  onClose: () => void;
  onToggleStatus: (user: EnrichedAdminUser, nextStatus: 'active' | 'suspended') => Promise<void>;
  onToggleRole: (user: EnrichedAdminUser, makeAdmin: boolean) => Promise<void>;
  onDeleteUser: (user: EnrichedAdminUser) => Promise<void>;
}

export function AdminUserProfileModal({
  user,
  results,
  events,
  currentAdminUid,
  canManageRoles,
  mutatingId,
  onClose,
  onToggleStatus,
  onToggleRole,
  onDeleteUser,
}: AdminUserProfileModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const userResults = results
    .filter((r) => r.userId === user.uid)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const chronologicalPoints = [...userResults]
    .reverse()
    .slice(-40)
    .map((r) => ({
      label: new Date(r.createdAt).toLocaleDateString(),
      wpm: r.wpm,
      accuracy: r.accuracy,
    }));

  const userEvents = events
    .filter((e) => e.userId === user.uid)
    .slice(0, 12);

  const isSelf = user.uid === currentAdminUid;
  const busy = mutatingId === user.uid;

  async function runAction(fn: () => Promise<void>) {
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed.');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-profile-modal-title"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/65 p-4 sm:py-8"
    >
      <div className="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-[#3d4044] dark:bg-[#26282b] dark:text-[#d1d0c5]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-6 dark:border-[#3d4044]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="user-profile-modal-title" className="text-xl font-bold">
                {user.name}
              </h2>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  user.effectiveStatus === 'suspended'
                    ? 'bg-rose-100 text-rose-700 dark:bg-[#ca4754]/20 dark:text-[#f28b95]'
                    : user.effectiveStatus === 'inactive'
                      ? 'bg-slate-100 text-slate-600 dark:bg-[#323437] dark:text-[#9ea0a6]'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-[#7ec699]/15 dark:text-[#7ec699]'
                }`}
              >
                {user.effectiveStatus}
              </span>
              {user.role === 'admin' && (
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-[#e2b714]/20 dark:text-[#e2b714]">
                  Admin
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#9ea0a6]">
              {user.email} · UID: <span className="font-mono">{user.uid}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-slate-500 dark:text-[#9ea0a6]">
              <span>Registered: {new Date(user.createdAt).toLocaleString()}</span>
              <span>Last Login: {new Date(user.lastLoginAt).toLocaleString()}</span>
              <span>Last Active: {new Date(user.lastActiveAt).toLocaleString()}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close user profile"
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 dark:border-[#3d4044] dark:text-[#9ea0a6] dark:hover:bg-[#323437]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-[#ca4754]/50 dark:bg-[#ca4754]/10 dark:text-[#f28b95]"
            >
              {error}
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 font-mono tabular-nums">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#3d4044] dark:bg-[#1e2022]">
              <span className="font-sans text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                Total Tests
              </span>
              <div className="mt-1 text-xl font-bold">{user.totalTests}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#3d4044] dark:bg-[#1e2022]">
              <span className="font-sans text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                Practice Runs
              </span>
              <div className="mt-1 text-xl font-bold">{user.totalPracticeSessions}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#3d4044] dark:bg-[#1e2022]">
              <span className="font-sans text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                Best WPM
              </span>
              <div className="mt-1 text-xl font-bold text-amber-600 dark:text-[#e2b714]">
                {user.bestWpm}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#3d4044] dark:bg-[#1e2022]">
              <span className="font-sans text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                Avg WPM
              </span>
              <div className="mt-1 text-xl font-bold">{user.avgWpm}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#3d4044] dark:bg-[#1e2022]">
              <span className="font-sans text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                Avg Accuracy
              </span>
              <div className="mt-1 text-xl font-bold text-emerald-600 dark:text-[#7ec699]">
                {user.avgAccuracy}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#3d4044] dark:bg-[#1e2022]">
              <span className="font-sans text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                Practice Time
              </span>
              <div className="mt-1 flex items-center gap-1 text-lg font-bold">
                <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                {formatDurationCompact(user.totalPracticeSeconds)}
              </div>
            </div>
          </div>

          {/* Progress Chart */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#3d4044] dark:bg-[#1e2022]">
            <UserProgressChart points={chronologicalPoints} />
          </div>

          {/* History + Recent Activity */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#3d4044] dark:bg-[#1e2022]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9ea0a6]">
                Typing Test History ({userResults.length})
              </h3>
              {userResults.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500 dark:text-[#646669]">
                  No completed tests or practice sessions yet.
                </p>
              ) : (
                <div className="mt-3 max-h-64 overflow-y-auto">
                  <table className="w-full text-left font-mono text-[11px] tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 font-sans text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
                        <th className="py-1.5 pr-3">WPM</th>
                        <th className="py-1.5 pr-3">Acc</th>
                        <th className="py-1.5 pr-3">Type / Mode</th>
                        <th className="py-1.5">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-[#3d4044]/60">
                      {userResults.slice(0, 30).map((r) => (
                        <tr key={r.id}>
                          <td className="py-2 pr-3 font-bold text-amber-600 dark:text-[#e2b714]">
                            {r.wpm}
                          </td>
                          <td className="py-2 pr-3 text-emerald-600 dark:text-[#7ec699]">
                            {r.accuracy}%
                          </td>
                          <td className="py-2 pr-3 font-sans capitalize">
                            {isPracticeResult(r) ? 'Practice' : 'Test'} · {r.mode}
                          </td>
                          <td className="py-2 text-slate-500 dark:text-[#9ea0a6]">
                            {new Date(r.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#3d4044] dark:bg-[#1e2022]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9ea0a6]">
                Recent Activity
              </h3>
              {userEvents.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500 dark:text-[#646669]">
                  No recent activity events recorded for this user.
                </p>
              ) : (
                <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto text-xs">
                  {userEvents.map((ev) => (
                    <li
                      key={ev.id}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-[#3d4044] dark:bg-[#26282b]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium capitalize">
                          {ev.eventType.replace('_', ' ')}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {new Date(ev.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      {typeof ev.wpm === 'number' && (
                        <div className="mt-0.5 font-mono text-[11px] text-amber-600 dark:text-[#e2b714]">
                          {ev.wpm} WPM · {ev.accuracy}% acc
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Moderation Controls */}
          {!isSelf && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-[#3d4044]">
              <div className="flex flex-wrap items-center gap-2">
                {user.effectiveStatus === 'suspended' ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAction(() => onToggleStatus(user, 'active'))}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Reactivate Account
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAction(() => onToggleStatus(user, 'suspended'))}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                    Suspend Account
                  </button>
                )}

                {canManageRoles && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runAction(() => onToggleRole(user, user.role !== 'admin'))
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-[#3d4044] dark:text-[#d1d0c5] dark:hover:bg-[#323437]"
                  >
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    {user.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                  </button>
                )}
              </div>

              <div>
                {!confirmDelete ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-[#ca4754]/60 dark:text-[#f28b95] dark:hover:bg-[#ca4754]/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete Account
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void runAction(async () => {
                          await onDeleteUser(user);
                          onClose();
                        })
                      }
                      className="rounded-lg bg-[#ca4754] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b53d49]"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-[#3d4044]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
