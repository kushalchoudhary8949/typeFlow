import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import {
  buildTestReportCsv,
  buildUsersCsv,
  isPracticeResult,
  isWithinDatePreset,
  type DateRangePreset,
  type EnrichedAdminUser,
} from '../../utils/adminMetrics';
import type { StoredTestRecord } from '../../utils/dashboardMetrics';

interface AdminReportsSectionProps {
  users: EnrichedAdminUser[];
  results: StoredTestRecord[];
  onLogExport: (reportName: string, rowCount: number) => Promise<void>;
}

export function AdminReportsSection({
  users,
  results,
  onLogExport,
}: AdminReportsSectionProps) {
  const [datePreset, setDatePreset] = useState<DateRangePreset>('30d');
  const [reportType, setReportType] = useState<'users' | 'tests'>('users');

  const usersById = useMemo(() => new Map(users.map((u) => [u.uid, u])), [users]);

  const filteredUsers = useMemo(
    () => users.filter((u) => isWithinDatePreset(u.createdAt, datePreset)),
    [users, datePreset]
  );

  const filteredResults = useMemo(
    () => results.filter((r) => isWithinDatePreset(r.createdAt, datePreset)),
    [results, datePreset]
  );

  function triggerDownload(csvContent: string, filename: string, reportLabel: string, count: number) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    void onLogExport(reportLabel, count);
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
              Exportable Platform Reports
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9ea0a6]">
              Generate RFC-4180 CSV reports from live Firestore records. All exports are recorded in the admin audit trail.
            </p>
          </div>

          <select
            aria-label="Report date window"
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as DateRangePreset)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#3d4044] dark:bg-[#1e2022]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-[#d1d0c5]">
                  <FileSpreadsheet className="h-4 w-4 text-amber-600 dark:text-[#e2b714]" aria-hidden="true" />
                  <span>User Accounts & Performance Report</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                  Includes User ID, name, email, role, status, registration & active timestamps, test counts, and WPM/accuracy averages.
                </p>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-amber-600 dark:text-[#e2b714]">
                {filteredUsers.length} rows
              </span>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                disabled={filteredUsers.length === 0}
                onClick={() =>
                  triggerDownload(
                    buildUsersCsv(filteredUsers),
                    `horsetyping-users-report-${datePreset}.csv`,
                    `User Report (${datePreset})`,
                    filteredUsers.length
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#e2b714] px-3.5 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download Users CSV
              </button>
              <button
                type="button"
                onClick={() => setReportType('users')}
                className={`rounded-lg px-3 py-2 text-xs font-medium ${
                  reportType === 'users'
                    ? 'bg-slate-200 text-slate-900 dark:bg-[#323437] dark:text-[#d1d0c5]'
                    : 'text-slate-500 hover:text-slate-800 dark:text-[#9ea0a6]'
                }`}
              >
                Preview
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#3d4044] dark:bg-[#1e2022]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-[#d1d0c5]">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-[#7ec699]" aria-hidden="true" />
                  <span>Typing Tests & Practice Logs Report</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                  Includes every completed typing test and practice drill with WPM, Raw WPM, accuracy, consistency, and duration.
                </p>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-emerald-600 dark:text-[#7ec699]">
                {filteredResults.length} rows
              </span>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                disabled={filteredResults.length === 0}
                onClick={() =>
                  triggerDownload(
                    buildTestReportCsv(filteredResults, usersById),
                    `horsetyping-typing-logs-${datePreset}.csv`,
                    `Typing Logs Report (${datePreset})`,
                    filteredResults.length
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#e2b714] px-3.5 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download Tests CSV
              </button>
              <button
                type="button"
                onClick={() => setReportType('tests')}
                className={`rounded-lg px-3 py-2 text-xs font-medium ${
                  reportType === 'tests'
                    ? 'bg-slate-200 text-slate-900 dark:bg-[#323437] dark:text-[#d1d0c5]'
                    : 'text-slate-500 hover:text-slate-800 dark:text-[#9ea0a6]'
                }`}
              >
                Preview
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Report Preview */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9ea0a6]">
          {reportType === 'users'
            ? `User Report Preview (${filteredUsers.length})`
            : `Typing Logs Preview (${filteredResults.length})`}
        </h3>

        {reportType === 'users' ? (
          filteredUsers.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-[#646669]">
              No users registered during this period.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px] tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 font-sans text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3 text-right">Tests</th>
                    <th className="py-2 pr-3 text-right">Avg WPM</th>
                    <th className="py-2 text-right">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#3d4044]/60">
                  {filteredUsers.slice(0, 25).map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2 pr-3 font-sans font-medium">{u.name}</td>
                      <td className="py-2 pr-3 font-sans text-slate-500 dark:text-[#9ea0a6]">
                        {u.email}
                      </td>
                      <td className="py-2 pr-3 font-sans capitalize">{u.effectiveStatus}</td>
                      <td className="py-2 pr-3 text-right">{u.totalSessions}</td>
                      <td className="py-2 pr-3 text-right text-amber-600 dark:text-[#e2b714]">
                        {u.avgWpm}
                      </td>
                      <td className="py-2 text-right text-emerald-600 dark:text-[#7ec699]">
                        {u.avgAccuracy}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredResults.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-[#646669]">
            No typing sessions recorded during this period.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 font-sans text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2 pr-3 text-right">WPM</th>
                  <th className="py-2 pr-3 text-right">Accuracy</th>
                  <th className="py-2 text-right">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#3d4044]/60">
                {filteredResults.slice(0, 25).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 font-sans">
                      {usersById.get(r.userId)?.name || r.userId.slice(0, 8)}
                    </td>
                    <td className="py-2 pr-3 font-sans capitalize">
                      {isPracticeResult(r) ? 'Practice' : 'Test'}
                    </td>
                    <td className="py-2 pr-3 font-sans capitalize">{r.mode}</td>
                    <td className="py-2 pr-3 text-right text-amber-600 dark:text-[#e2b714]">
                      {r.wpm}
                    </td>
                    <td className="py-2 pr-3 text-right text-emerald-600 dark:text-[#7ec699]">
                      {r.accuracy}%
                    </td>
                    <td className="py-2 text-right text-slate-500 dark:text-[#9ea0a6]">
                      {new Date(r.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
