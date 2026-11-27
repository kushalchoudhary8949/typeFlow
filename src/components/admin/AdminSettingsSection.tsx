import React, { useEffect, useState } from 'react';
import { ShieldCheck, Sliders, ClipboardList } from 'lucide-react';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../context/AppContext';
import type { AdminRoleEntry } from '../../hooks/useAdminData';
import type { AdminAuditLogEntry, PlatformAdminSettings } from '../../utils/adminMetrics';

interface AdminSettingsSectionProps {
  settings: PlatformAdminSettings;
  adminRoles: AdminRoleEntry[];
  auditLogs: AdminAuditLogEntry[];
  mutatingId: string | null;
  onSaveSettings: (next: PlatformAdminSettings) => Promise<void>;
}

export function AdminSettingsSection({
  settings,
  adminRoles,
  auditLogs,
  mutatingId,
  onSaveSettings,
}: AdminSettingsSectionProps) {
  const [draft, setDraft] = useState<PlatformAdminSettings>(settings);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaveMessage('');
    setSaveError('');
    try {
      await onSaveSettings(draft);
      setSaveMessage('Platform configuration saved to Firestore.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save settings.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Platform Thresholds */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-amber-600 dark:text-[#e2b714]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
              Monitoring & Platform Settings
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9ea0a6]">
            Configure active/inactive classification thresholds and default typing goals.
          </p>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="setting-inactivity-days"
                  className="block text-xs font-medium text-slate-700 dark:text-[#d1d0c5]"
                >
                  Inactivity Threshold (days)
                </label>
                <input
                  id="setting-inactivity-days"
                  type="number"
                  min={1}
                  max={365}
                  value={draft.inactivityThresholdDays}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      inactivityThresholdDays: Number(e.target.value) || 14,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
                />
              </div>

              <div>
                <label
                  htmlFor="setting-online-mins"
                  className="block text-xs font-medium text-slate-700 dark:text-[#d1d0c5]"
                >
                  Live Active Window (minutes)
                </label>
                <input
                  id="setting-online-mins"
                  type="number"
                  min={1}
                  max={1440}
                  value={draft.liveOnlineWindowMinutes}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      liveOnlineWindowMinutes: Number(e.target.value) || 15,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
                />
              </div>

              <div>
                <label
                  htmlFor="setting-goal-wpm"
                  className="block text-xs font-medium text-slate-700 dark:text-[#d1d0c5]"
                >
                  Default User Goal (WPM)
                </label>
                <input
                  id="setting-goal-wpm"
                  type="number"
                  min={10}
                  max={250}
                  value={draft.defaultGoalWpm}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      defaultGoalWpm: Number(e.target.value) || 60,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
                />
              </div>

              <div>
                <label
                  htmlFor="setting-goal-mins"
                  className="block text-xs font-medium text-slate-700 dark:text-[#d1d0c5]"
                >
                  Default Daily Practice (minutes)
                </label>
                <input
                  id="setting-goal-mins"
                  type="number"
                  min={5}
                  max={240}
                  value={draft.defaultGoalMinutes}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      defaultGoalMinutes: Number(e.target.value) || 15,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="setting-banner"
                className="block text-xs font-medium text-slate-700 dark:text-[#d1d0c5]"
              >
                Admin Notice / Maintenance Note (optional)
              </label>
              <input
                id="setting-banner"
                type="text"
                maxLength={240}
                placeholder="Internal status or planned maintenance note..."
                value={draft.maintenanceBanner}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, maintenanceBanner: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-[#d1d0c5]">
              <input
                type="checkbox"
                checked={draft.allowNewRegistrations}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, allowNewRegistrations: e.target.checked }))
                }
                className="h-4 w-4 accent-[#e2b714]"
              />
              <span>Allow new user onboarding sync</span>
            </label>

            {saveMessage && (
              <p className="text-xs text-emerald-600 dark:text-[#7ec699]">{saveMessage}</p>
            )}
            {saveError && (
              <p className="text-xs text-rose-600 dark:text-[#f28b95]">{saveError}</p>
            )}

            <button
              type="submit"
              disabled={mutatingId === 'settings'}
              className="rounded-lg bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729] disabled:opacity-50"
            >
              {mutatingId === 'settings' ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </section>

        {/* Admin Access & RBAC */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-[#7ec699]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
              Role-Based Access Control (RBAC)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9ea0a6]">
            Enforced at the Firestore Security Rules layer. Ordinary users cannot query or mutate administrative collections.
          </p>

          <div className="mt-4 space-y-2.5">
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 dark:border-[#e2b714]/40 dark:bg-[#e2b714]/10">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-amber-900 dark:text-[#e2b714]">
                <span>Primary Bootstrapped Super Admin</span>
                <span className="rounded bg-amber-200/70 px-1.5 py-0.5 text-[10px] dark:bg-[#e2b714]/20">
                  Verified Token
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-amber-800 dark:text-[#d1d0c5]">
                {BOOTSTRAPPED_ADMIN_EMAIL}
              </p>
            </div>

            {adminRoles.length > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9ea0a6]">
                  Delegated Admins ({adminRoles.length})
                </h3>
                {adminRoles.map((entry) => (
                  <div
                    key={entry.uid}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-[#3d4044] dark:bg-[#1e2022]"
                  >
                    <div className="font-medium text-slate-900 dark:text-[#d1d0c5]">
                      {entry.name}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                      {entry.email}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Immutable Audit Log */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-[#3d4044] dark:bg-[#26282b]">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-sky-500" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
            Admin Audit Log ({auditLogs.length})
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-[#9ea0a6]">
          Append-only record of suspensions, reactivations, deletions, role updates, settings changes, and CSV exports.
        </p>

        {auditLogs.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
            No administrative actions recorded yet.
          </p>
        ) : (
          <div className="mt-4 max-h-80 overflow-x-auto overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
                  <th className="py-2 pr-3 font-medium">Action</th>
                  <th className="py-2 pr-3 font-medium">Details</th>
                  <th className="py-2 pr-3 font-medium">Admin</th>
                  <th className="py-2 font-medium text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#3d4044]/60">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-3 font-mono text-[11px] font-semibold capitalize text-amber-600 dark:text-[#e2b714]">
                      {log.action.replace('_', ' ')}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700 dark:text-[#d1d0c5]">
                      {log.details}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                      {log.adminEmail}
                    </td>
                    <td className="py-2.5 text-right font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
