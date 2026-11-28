import { useMemo, useState } from 'react';
import {
  computeAdminAnalytics,
  formatDurationCompact,
  type AdminActivityEvent,
  type DateRangePreset,
  type EnrichedAdminUser,
} from '../../utils/adminMetrics';
import type { StoredTestRecord } from '../../utils/dashboardMetrics';
import { AdminDistributionCard, AdminSeriesChart } from './AdminCharts';

interface AdminAnalyticsSectionProps {
  users: EnrichedAdminUser[];
  results: StoredTestRecord[];
  events: AdminActivityEvent[];
  onSelectUser: (user: EnrichedAdminUser) => void;
}

const DATE_PRESETS: Array<{ value: DateRangePreset; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'all', label: 'All Time' },
];

export function AdminAnalyticsSection({
  users,
  results,
  events,
  onSelectUser,
}: AdminAnalyticsSectionProps) {
  const [preset, setPreset] = useState<DateRangePreset>('30d');

  const analytics = useMemo(
    () => computeAdminAnalytics(users, results, events, preset),
    [users, results, events, preset]
  );

  return (
    <div className="space-y-5">
      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 dark:border-[#3d4044] dark:bg-[#26282b]">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
            Platform Typing & Growth Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#9ea0a6]">
            Live metrics aggregated directly from registered HorseTyping accounts and typing records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Analytics date range">
          {DATE_PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPreset(p.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                preset === p.value
                  ? 'bg-[#e2b714] font-semibold text-[#1e2022]'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#9ea0a6] dark:hover:text-[#d1d0c5]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Registrations & Active Users */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminSeriesChart
          title="Daily User Registrations"
          subtitle="New accounts created per day"
          data={analytics.dailyRegistrations}
          primaryLabel="New Users"
          primaryColor="#38bdf8"
        />
        <AdminSeriesChart
          title="Monthly User Registrations"
          subtitle="Last 6 months account growth"
          data={analytics.monthlyRegistrations}
          primaryLabel="Monthly Signups"
          primaryColor="#6366f1"
        />
        <AdminSeriesChart
          title="Daily Active Users (DAU)"
          subtitle="Distinct users active per day"
          data={analytics.dailyActiveUsers}
          primaryLabel="DAU"
          primaryColor="#10b981"
        />
        <AdminSeriesChart
          title="Weekly Active Users (WAU)"
          subtitle="Distinct active typists per ISO week"
          data={analytics.weeklyActiveUsers}
          primaryLabel="WAU"
          primaryColor="#14b8a6"
        />
      </div>

      {/* Total Tests & Distributions */}
      <AdminSeriesChart
        title="Total Typing Tests & Practice Sessions Completed Over Time"
        subtitle="Stacked daily test volume vs guided practice sessions"
        data={analytics.testsOverTime}
        primaryLabel="Typing Tests"
        secondaryLabel="Practice Sessions"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminDistributionCard
          title="WPM Speed Distribution"
          subtitle="Net WPM tiers across completed sessions"
          buckets={analytics.wpmDistribution}
          accentColor="#e2b714"
        />
        <AdminDistributionCard
          title="Accuracy Distribution"
          subtitle="Precision tiers across completed sessions"
          buckets={analytics.accuracyDistribution}
          accentColor="#10b981"
        />
      </div>

      {/* Most Active Users + User Retention Trends */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
            Most Active Users
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9ea0a6]">
            Ranked by completed tests and practice sessions in the selected range
          </p>

          {analytics.mostActiveUsers.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
              No active typing sessions recorded in this date window.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
                    <th className="py-2 pr-3 font-medium">User</th>
                    <th className="py-2 pr-3 font-medium text-right">Sessions</th>
                    <th className="py-2 pr-3 font-medium text-right">Avg WPM</th>
                    <th className="py-2 pr-3 font-medium text-right">Accuracy</th>
                    <th className="py-2 font-medium text-right">Practice Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#3d4044]/60">
                  {analytics.mostActiveUsers.map((item) => {
                    const full = users.find((u) => u.uid === item.uid);
                    return (
                      <tr key={item.uid}>
                        <td className="py-2.5 pr-3">
                          <button
                            type="button"
                            onClick={() => full && onSelectUser(full)}
                            className="text-left font-medium text-slate-900 hover:text-amber-600 dark:text-[#d1d0c5] dark:hover:text-[#e2b714]"
                          >
                            <div>{item.name}</div>
                            <div className="text-[11px] font-normal text-slate-500 dark:text-[#9ea0a6]">
                              {item.email}
                            </div>
                          </button>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                          {item.totalSessions}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono font-semibold tabular-nums text-amber-600 dark:text-[#e2b714]">
                          {item.avgWpm}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-emerald-600 dark:text-[#7ec699]">
                          {item.avgAccuracy}%
                        </td>
                        <td className="py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-[#9ea0a6]">
                          {formatDurationCompact(item.totalPracticeSeconds)}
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
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
            User Retention Trends
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9ea0a6]">
            Share of eligible registered users returning after Day 1, Day 7, and Day 30
          </p>

          <div className="mt-4 space-y-4 font-mono text-xs tabular-nums">
            {analytics.retentionTrends.map((cohort) => (
              <div
                key={cohort.label}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3.5 dark:border-[#3d4044] dark:bg-[#1e2022]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-sans font-semibold text-slate-800 dark:text-[#d1d0c5]">
                    {cohort.label}
                  </span>
                  <span className="text-sm font-bold text-amber-600 dark:text-[#e2b714]">
                    {cohort.rate}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#26282b]">
                  <div
                    className="h-full rounded-full bg-amber-500 dark:bg-[#e2b714]"
                    style={{ width: `${cohort.rate}%` }}
                  />
                </div>
                <p className="mt-1.5 font-sans text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                  {cohort.retainedUsers} of {cohort.cohortSize} eligible accounts returned
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
