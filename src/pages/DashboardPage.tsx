import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, LogOut, Trash2, Trophy } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { UserAvatar } from '../components/UserAvatar';
import { useApp } from '../context/AppContext';

export function DashboardPage() {
  const {
    authReady,
    dashboard,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    isAdmin,
    isSuspended,
    guestHistory,
    clearGuestHistory,
    openAuthModal,
    logout,
    updateGoal,
    deleteAccount,
  } = useApp();

  const [displayName, setDisplayName] = useState(dashboard?.user.name ?? '');
  const [goalWpm, setGoalWpm] = useState(dashboard?.user.dailyGoalWpm ?? 60);
  const [goalMinutes, setGoalMinutes] = useState(dashboard?.user.dailyGoalMinutes ?? 15);
  const [goalMsg, setGoalMsg] = useState('');
  const [goalError, setGoalError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (dashboard) {
      setDisplayName(dashboard.user.name);
      setGoalWpm(dashboard.user.dailyGoalWpm);
      setGoalMinutes(dashboard.user.dailyGoalMinutes);
    }
  }, [dashboard]);

  async function handleSaveGoal(e: React.FormEvent) {
    e.preventDefault();
    setGoalMsg('');
    setGoalError('');
    try {
      await updateGoal(goalWpm, goalMinutes, displayName);
      setGoalMsg('Profile and personal goals updated.');
    } catch (err) {
      setGoalError(err instanceof Error ? err.message : 'Failed to update goals.');
    }
  }

  async function handleDeleteAccount() {
    setDeleteError('');
    try {
      await deleteAccount();
      setConfirmDelete(false);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Account deletion failed.');
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Typing Progress Dashboard – HorseTyping"
        description="Track your personal best WPM, accuracy trends, daily practice streak, goals, and test history on HorseTyping."
        canonicalPath="/dashboard"
      />

      <Breadcrumbs items={[{ label: 'Dashboard' }]} />

      {!authReady ? (
        <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-8 text-center text-sm text-[#9ea0a6]">
          Loading account status...
        </div>
      ) : !dashboard ? (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
            <div>
              <h1 className="text-2xl font-bold text-[#d1d0c5]">Guest Session & Progress</h1>
              <p className="mt-1.5 text-sm text-[#9ea0a6]">
                Tests completed without an account are saved locally in this browser. Sign in with Google to sync your typing history to Cloud Firestore, track streaks, and set personal goals.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openAuthModal}
                className="btn-yellow-pulse rounded-md bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
              >
                Sign In with Google
              </button>
            </div>
          </div>

          <section className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-[#d1d0c5]">
                Local Browser History ({guestHistory.length})
              </h2>
              {guestHistory.length > 0 && (
                <button
                  type="button"
                  onClick={clearGuestHistory}
                  className="text-xs text-[#ca4754] hover:underline"
                >
                  Clear Local History
                </button>
              )}
            </div>

            {guestHistory.length === 0 ? (
              <div className="mt-4 rounded-lg border border-[#3d4044] bg-[#26282b] p-6 text-center">
                <p className="text-sm text-[#9ea0a6]">No typing tests recorded in this browser yet.</p>
                <Link
                  to="/test"
                  className="btn-yellow-pulse mt-3 inline-block rounded-md bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022]"
                >
                  Take Your First Test
                </Link>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-[#3d4044] font-sans text-[#9ea0a6]">
                      <th className="py-2 pr-4">WPM</th>
                      <th className="py-2 pr-4">Raw</th>
                      <th className="py-2 pr-4">Accuracy</th>
                      <th className="py-2 pr-4">Mode</th>
                      <th className="py-2 pr-4">Duration</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3d4044]/60">
                    {guestHistory.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2.5 pr-4 font-bold text-[#e2b714]">{row.wpm}</td>
                        <td className="py-2.5 pr-4 text-[#d1d0c5]">{row.rawWpm}</td>
                        <td className="py-2.5 pr-4 text-[#7ec699]">{row.accuracy}%</td>
                        <td className="py-2.5 pr-4 font-sans capitalize text-[#d1d0c5]">
                          {row.mode} · {row.difficulty}
                        </td>
                        <td className="py-2.5 pr-4 text-[#9ea0a6]">{row.elapsedSeconds}s</td>
                        <td className="py-2.5 text-[#9ea0a6]">
                          {new Date(row.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-8">
          {isSuspended && (
            <div
              role="alert"
              className="rounded-xl border border-[#ca4754]/60 bg-[#ca4754]/10 p-4 text-xs text-[#f28b95]"
            >
              <strong className="font-semibold text-[#ffd6da]">Account Suspended:</strong> Your HorseTyping account has been suspended by an administrator. New test submissions and profile updates are disabled while suspended.
            </div>
          )}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#3d4044] pb-6">
            <div className="flex items-center gap-3.5">
              <UserAvatar
                name={dashboard.user.name}
                avatarUrl={dashboard.user.avatarUrl}
                size="lg"
              />
              <div>
                <h1 className="text-2xl font-bold text-[#d1d0c5]">{dashboard.user.name}</h1>
                <p className="mt-1 text-xs text-[#9ea0a6]">
                  {dashboard.user.email} · Member since{' '}
                  {new Date(dashboard.user.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/champions"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#3d4044] bg-[#2c2e31] px-3.5 py-2 text-xs font-medium text-[#d1d0c5] hover:border-[#e2b714] hover:text-[#e2b714]"
              >
                <Trophy className="h-3.5 w-3.5 text-[#e2b714]" aria-hidden="true" />
                Weekly Champions
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#e2b714]/60 bg-[#e2b714]/10 px-3.5 py-2 text-xs font-semibold text-[#e2b714] hover:bg-[#e2b714]/20"
                >
                  Admin Console
                </Link>
              )}
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#3d4044] bg-[#2c2e31] px-3.5 py-2 text-xs font-medium text-[#d1d0c5] hover:border-[#646669]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </div>

          {notifications.length > 0 && (
            <section
              aria-label="Weekly Champions Awards and Notifications"
              className="rounded-xl border border-[#e2b714]/40 bg-[#2c2e31] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#e2b714]" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-[#d1d0c5]">
                    Weekly Champion Notifications ({notifications.length})
                  </h2>
                </div>
                {unreadNotificationCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllNotificationsRead()}
                    className="text-xs font-medium text-[#e2b714] hover:underline"
                  >
                    Mark all read ({unreadNotificationCount})
                  </button>
                )}
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-4 ${
                      n.read
                        ? 'border-[#3d4044] bg-[#26282b]'
                        : 'border-[#e2b714]/60 bg-[#e2b714]/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={n.linkPath || '/champions'}
                        onClick={() => {
                          if (!n.read) void markNotificationRead(n.id);
                        }}
                        className="text-xs font-bold text-[#e2b714] hover:underline"
                      >
                        {n.title}
                      </Link>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => void markNotificationRead(n.id)}
                          className="text-[11px] text-[#9ea0a6] hover:text-[#d1d0c5]"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#d1d0c5]">{n.message}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[#9ea0a6]">
                      <span className="font-semibold text-[#7ec699]">{n.prizeTitle}</span>
                      <span className="font-mono">{n.weekLabel}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5 font-mono tabular-nums">
            <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-4">
              <span className="font-sans text-xs text-[#9ea0a6]">Personal Best</span>
              <div className="mt-1 text-3xl font-bold text-[#e2b714]">
                {dashboard.stats.bestWpm}
              </div>
              <span className="font-sans text-[11px] text-[#646669]">WPM</span>
            </div>
            <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-4">
              <span className="font-sans text-xs text-[#9ea0a6]">Average WPM</span>
              <div className="mt-1 text-3xl font-bold text-[#d1d0c5]">
                {dashboard.stats.avgWpm}
              </div>
              <span className="font-sans text-[11px] text-[#646669]">All tests</span>
            </div>
            <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-4">
              <span className="font-sans text-xs text-[#9ea0a6]">Avg Accuracy</span>
              <div className="mt-1 text-3xl font-bold text-[#7ec699]">
                {dashboard.stats.avgAccuracy}%
              </div>
              <span className="font-sans text-[11px] text-[#646669]">Precision</span>
            </div>
            <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-4">
              <span className="font-sans text-xs text-[#9ea0a6]">Practice Streak</span>
              <div className="mt-1 text-3xl font-bold text-[#d1d0c5]">
                {dashboard.stats.streakDays}
              </div>
              <span className="font-sans text-[11px] text-[#646669]">Days</span>
            </div>
            <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-4 col-span-2 sm:col-span-1">
              <span className="font-sans text-xs text-[#9ea0a6]">Today</span>
              <div className="mt-1 text-3xl font-bold text-[#d1d0c5]">
                {dashboard.stats.dailyTestsCount}
              </div>
              <span className="font-sans text-[11px] text-[#646669]">
                {dashboard.stats.dailyMinutesPracticed} min practiced
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
              <h2 className="text-base font-semibold text-[#d1d0c5]">Weekly Performance (Last 7 Days)</h2>
              <div className="mt-4 space-y-2.5 font-mono text-xs tabular-nums">
                {dashboard.weeklyPerformance.map((day) => {
                  const widthPct = Math.min(100, Math.round((day.avgWpm / 120) * 100));
                  return (
                    <div key={day.date} className="grid grid-cols-12 items-center gap-3">
                      <span className="col-span-3 text-[#9ea0a6]">{day.date.slice(5)}</span>
                      <div className="col-span-6 h-2.5 overflow-hidden rounded-full bg-[#26282b]">
                        <div
                          className="h-full rounded-full bg-[#e2b714]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                      <span className="col-span-3 text-right text-[#d1d0c5]">
                        {day.tests > 0 ? `${day.avgWpm} WPM (${day.tests})` : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-5 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
              <h2 className="text-base font-semibold text-[#d1d0c5]">Profile & Personal Goals</h2>
              <form onSubmit={handleSaveGoal} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="dash-display-name" className="block text-xs font-medium text-[#d1d0c5]">
                    Display Name
                  </label>
                  <input
                    id="dash-display-name"
                    type="text"
                    required
                    minLength={1}
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 text-sm text-[#d1d0c5]"
                  />
                </div>
                <div>
                  <label htmlFor="dash-goal-wpm" className="block text-xs font-medium text-[#d1d0c5]">
                    Target Speed (WPM)
                  </label>
                  <input
                    id="dash-goal-wpm"
                    type="number"
                    min={10}
                    max={250}
                    value={goalWpm}
                    onChange={(e) => setGoalWpm(Number(e.target.value) || 10)}
                    className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 font-mono text-sm text-[#d1d0c5]"
                  />
                </div>
                <div>
                  <label htmlFor="dash-goal-mins" className="block text-xs font-medium text-[#d1d0c5]">
                    Daily Practice Goal (minutes)
                  </label>
                  <input
                    id="dash-goal-mins"
                    type="number"
                    min={5}
                    max={240}
                    value={goalMinutes}
                    onChange={(e) => setGoalMinutes(Number(e.target.value) || 5)}
                    className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 font-mono text-sm text-[#d1d0c5]"
                  />
                </div>
                {goalMsg && <p className="text-xs text-[#7ec699]">{goalMsg}</p>}
                {goalError && <p className="text-xs text-[#ca4754]">{goalError}</p>}
                <button
                  type="submit"
                  className="btn-yellow-pulse rounded-md bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
                >
                  Save Profile & Goals
                </button>
              </form>
            </section>
          </div>

          <section className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
            <h2 className="text-base font-semibold text-[#d1d0c5]">
              Saved Test History ({dashboard.stats.totalTests})
            </h2>
            {dashboard.history.length === 0 ? (
              <p className="mt-3 text-sm text-[#9ea0a6]">
                Complete a{' '}
                <Link to="/test" className="text-[#e2b714] underline">
                  typing test
                </Link>{' '}
                while signed in to start recording results to your profile.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-[#3d4044] font-sans text-[#9ea0a6]">
                      <th className="py-2 pr-4">WPM</th>
                      <th className="py-2 pr-4">Raw</th>
                      <th className="py-2 pr-4">Accuracy</th>
                      <th className="py-2 pr-4">Consistency</th>
                      <th className="py-2 pr-4">Mode</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3d4044]/60">
                    {dashboard.history.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 pr-4 font-bold text-[#e2b714]">{item.wpm}</td>
                        <td className="py-2.5 pr-4 text-[#d1d0c5]">{item.rawWpm}</td>
                        <td className="py-2.5 pr-4 text-[#7ec699]">{item.accuracy}%</td>
                        <td className="py-2.5 pr-4 text-[#d1d0c5]">{item.consistency}%</td>
                        <td className="py-2.5 pr-4 font-sans capitalize text-[#d1d0c5]">
                          {item.mode} · {item.difficulty}
                        </td>
                        <td className="py-2.5 text-[#9ea0a6]">
                          {new Date(item.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[#ca4754]/40 bg-[#2c2e31] p-6">
            <h2 className="text-base font-semibold text-[#d1d0c5]">Account Deletion</h2>
            <p className="mt-1 text-xs text-[#9ea0a6]">
              Permanently remove your HorseTyping profile, Cloud Firestore typing history, and Firebase Authentication account.
            </p>
            {deleteError && <p className="mt-2 text-xs text-[#ca4754]">{deleteError}</p>}
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-[#ca4754]/60 px-3.5 py-2 text-xs font-medium text-[#f28b95] hover:bg-[#ca4754]/15"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete My Account
              </button>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleDeleteAccount()}
                  className="rounded-md bg-[#ca4754] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b53d49]"
                >
                  Confirm Permanent Deletion
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-md border border-[#3d4044] px-3.5 py-2 text-xs text-[#d1d0c5]"
                >
                  Cancel
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
