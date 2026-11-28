import {
  Activity,
  Award,
  BookOpen,
  CalendarPlus,
  Clock,
  Crown,
  Gauge,
  Gift,
  Keyboard,
  Target,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  computeAdminAnalytics,
  computeAdminOverviewStats,
  type AdminActivityEvent,
  type EnrichedAdminUser,
} from '../../utils/adminMetrics';
import type { StoredTestRecord } from '../../utils/dashboardMetrics';
import type { WeeklyAdminAnalyticsStats } from '../../utils/weeklyChampions';
import { AdminSeriesChart } from './AdminCharts';

interface AdminOverviewSectionProps {
  users: EnrichedAdminUser[];
  results: StoredTestRecord[];
  events: AdminActivityEvent[];
  weeklyAnalytics: WeeklyAdminAnalyticsStats;
  loading: boolean;
  onSelectUser: (user: EnrichedAdminUser) => void;
  onNavigateTab: (tab: 'users' | 'live' | 'analytics' | 'weekly') => void;
}

export function AdminOverviewSection({
  users,
  results,
  events,
  weeklyAnalytics,
  loading,
  onSelectUser,
  onNavigateTab,
}: AdminOverviewSectionProps) {
  const stats = computeAdminOverviewStats(users, results);
  const analytics = computeAdminAnalytics(users, results, events, '7d');

  const weeklyCards = [
    {
      label: 'Total Weekly Participants',
      value: weeklyAnalytics.totalWeeklyParticipants.toLocaleString(),
      sub: `${weeklyAnalytics.qualifiedParticipants} qualified`,
      icon: Users,
      accent: 'text-sky-600 dark:text-sky-400',
    },
    {
      label: 'Current Highest WPM',
      value: weeklyAnalytics.currentHighestWpm > 0 ? `${weeklyAnalytics.currentHighestWpm}` : '—',
      sub: 'Verified weekly high',
      icon: Gauge,
      accent: 'text-amber-600 dark:text-[#e2b714]',
    },
    {
      label: 'Current 1st-Place User',
      value: weeklyAnalytics.currentFirstPlaceName,
      sub:
        weeklyAnalytics.currentFirstPlaceWpm > 0
          ? `${weeklyAnalytics.currentFirstPlaceWpm} WPM`
          : 'Awaiting qualified leader',
      icon: Crown,
      accent: 'text-amber-600 dark:text-[#e2b714]',
      isText: true,
    },
    {
      label: 'Total Prizes Awarded',
      value: weeklyAnalytics.totalPrizesAwardedCount.toLocaleString(),
      sub: 'Published awards',
      icon: Gift,
      accent: 'text-emerald-600 dark:text-[#7ec699]',
    },
    {
      label: 'Weekly Competition Status',
      value: weeklyAnalytics.currentWeekStatus.replace(/_/g, ' '),
      sub: 'Live competition state',
      icon: Clock,
      accent: 'text-indigo-600 dark:text-indigo-400',
      isText: true,
    },
    {
      label: 'Previous Competition Winners',
      value: weeklyAnalytics.previousWinnersSummary,
      sub: 'Latest published podium',
      icon: Trophy,
      accent: 'text-amber-600 dark:text-[#e2b714]',
      isText: true,
    },
  ];

  const recentUsers = [...users]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 5);

  const kpiCards = [
    {
      label: 'Total Registered Users',
      value: stats.totalUsers.toLocaleString(),
      sub: `${stats.suspendedUsers} suspended`,
      icon: Users,
      accent: 'text-amber-600 dark:text-[#e2b714]',
    },
    {
      label: 'Active Users',
      value: stats.activeUsers.toLocaleString(),
      sub: `${stats.currentlyOnlineUsers} active right now`,
      icon: UserCheck,
      accent: 'text-emerald-600 dark:text-[#7ec699]',
    },
    {
      label: 'New Users Today',
      value: stats.newUsersToday.toLocaleString(),
      sub: 'Registered today',
      icon: CalendarPlus,
      accent: 'text-sky-600 dark:text-sky-400',
    },
    {
      label: 'Users This Week',
      value: stats.newUsersThisWeek.toLocaleString(),
      sub: 'Last 7 days signups',
      icon: Activity,
      accent: 'text-indigo-600 dark:text-indigo-400',
    },
    {
      label: 'Total Typing Tests Completed',
      value: stats.totalTypingTests.toLocaleString(),
      sub: 'Timed & text modes',
      icon: Keyboard,
      accent: 'text-amber-600 dark:text-[#e2b714]',
    },
    {
      label: 'Total Practice Sessions',
      value: stats.totalPracticeSessions.toLocaleString(),
      sub: 'Practice & lesson drills',
      icon: BookOpen,
      accent: 'text-teal-600 dark:text-teal-400',
    },
    {
      label: 'Average Typing Speed',
      value: `${stats.avgWpm}`,
      sub: 'WPM platform average',
      icon: Gauge,
      accent: 'text-amber-600 dark:text-[#e2b714]',
    },
    {
      label: 'Average Accuracy',
      value: `${stats.avgAccuracy}%`,
      sub: 'Platform precision',
      icon: Target,
      accent: 'text-emerald-600 dark:text-[#7ec699]',
    },
  ];

  if (loading && users.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-[#3d4044] dark:bg-[#26282b]"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 transition-colors dark:border-[#3d4044] dark:bg-[#26282b]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-[#9ea0a6]">
                  {card.label}
                </span>
                <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} aria-hidden="true" />
              </div>
              <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-[#d1d0c5]">
                {card.value}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-[#646669]">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* 6 Weekly Competition Analytics Cards */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-600 dark:text-[#e2b714]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
                Weekly Champions Competition Analytics
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#9ea0a6]">
                Real-time weekly participation, current leader, and prize distribution overview
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('weekly')}
            className="text-xs font-semibold text-amber-600 hover:underline dark:text-[#e2b714]"
          >
            Manage Weekly Rewards
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {weeklyCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-[#3d4044] dark:bg-[#1e2022]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-[#9ea0a6]">
                    {card.label}
                  </span>
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${card.accent}`} aria-hidden="true" />
                </div>
                <div
                  className={`mt-1.5 font-bold capitalize text-slate-900 dark:text-[#d1d0c5] ${
                    card.isText ? 'truncate text-sm' : 'font-mono text-2xl tabular-nums'
                  }`}
                  title={card.value}
                >
                  {card.value}
                </div>
                <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-[#646669]">
                  {card.sub}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7-Day Activity Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminSeriesChart
          title="Tests & Practice Volume (Last 7 Days)"
          subtitle="Live daily completion totals across all registered users"
          data={analytics.testsOverTime}
          primaryLabel="Typing Tests"
          secondaryLabel="Practice Drills"
        />
        <AdminSeriesChart
          title="Daily Active Users (Last 7 Days)"
          subtitle="Distinct users completing tests or logging in each day"
          data={analytics.dailyActiveUsers}
          primaryLabel="Active Users"
          primaryColor="#10b981"
        />
      </div>

      {/* Recent Users & Leaderboard */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
                Recently Registered Users
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#9ea0a6]">
                Click any user to inspect full typing metrics and moderation controls
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('users')}
              className="text-xs font-medium text-amber-600 hover:underline dark:text-[#e2b714]"
            >
              View all users
            </button>
          </div>

          {recentUsers.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
              No registered users found in Firestore yet. New HorseTyping sign-ups appear here automatically.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
                    <th className="py-2 pr-3 font-medium">User</th>
                    <th className="py-2 pr-3 font-medium">Joined</th>
                    <th className="py-2 pr-3 font-medium">Tests</th>
                    <th className="py-2 font-medium">Avg WPM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#3d4044]/60">
                  {recentUsers.map((u) => (
                    <tr
                      key={u.uid}
                      className="hover:bg-slate-50 dark:hover:bg-[#323437]/50"
                    >
                      <td className="py-2.5 pr-3">
                        <button
                          type="button"
                          onClick={() => onSelectUser(u)}
                          className="text-left font-medium text-slate-900 hover:text-amber-600 dark:text-[#d1d0c5] dark:hover:text-[#e2b714]"
                        >
                          <div>{u.name}</div>
                          <div className="text-[11px] font-normal text-slate-500 dark:text-[#9ea0a6]">
                            {u.email}
                          </div>
                        </button>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-700 dark:text-[#d1d0c5]">
                        {u.totalSessions}
                      </td>
                      <td className="py-2.5 font-mono font-semibold tabular-nums text-amber-600 dark:text-[#e2b714]">
                        {u.avgWpm} WPM
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-600 dark:text-[#e2b714]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
                Most Active Typists
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="text-xs font-medium text-amber-600 hover:underline dark:text-[#e2b714]"
            >
              Analytics
            </button>
          </div>

          {analytics.mostActiveUsers.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
              Completed typing tests will populate the activity leaderboard in real time.
            </p>
          ) : (
            <div className="space-y-2.5">
              {analytics.mostActiveUsers.slice(0, 5).map((item, idx) => {
                const fullUser = users.find((u) => u.uid === item.uid);
                return (
                  <button
                    key={item.uid}
                    type="button"
                    onClick={() => fullUser && onSelectUser(fullUser)}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 text-left transition-colors hover:border-amber-400 dark:border-[#3d4044] dark:bg-[#1e2022] dark:hover:border-[#e2b714]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-[#d1d0c5]">
                        #{idx + 1} {item.name}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                        {item.totalSessions} sessions · {item.avgAccuracy}% acc
                      </div>
                    </div>
                    <span className="ml-3 shrink-0 font-mono text-xs font-bold tabular-nums text-amber-600 dark:text-[#e2b714]">
                      {item.avgWpm} WPM
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
