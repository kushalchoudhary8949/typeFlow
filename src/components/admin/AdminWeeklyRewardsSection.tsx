import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Gauge,
  Gift,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sliders,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import {
  computeWeeklyStandings,
  getWeekWindowFromWeekId,
  SUPPORTED_WEEKLY_TIMEZONES,
  type WeekWindowInfo,
  type WeeklyAdminAnalyticsStats,
  type WeeklyCompetitionRecord,
  type WeeklyCompetitionStatus,
  type WeeklyRewardsConfig,
  type WeeklyWinnerRecord,
} from '../../utils/weeklyChampions';
import type { EnrichedAdminUser } from '../../utils/adminMetrics';
import type { StoredTestRecord } from '../../utils/dashboardMetrics';
import { UserAvatar } from '../UserAvatar';

interface AdminWeeklyRewardsSectionProps {
  users: EnrichedAdminUser[];
  results: StoredTestRecord[];
  weeklySettings: WeeklyRewardsConfig;
  weeklyCompetitions: WeeklyCompetitionRecord[];
  weeklyWinners: WeeklyWinnerRecord[];
  currentWeekWindow: WeekWindowInfo;
  weeklyAnalytics: WeeklyAdminAnalyticsStats;
  mutatingId: string | null;
  onSaveWeeklySettings: (next: WeeklyRewardsConfig) => Promise<void>;
  onCalculateWinners: (weekId: string) => Promise<unknown>;
  onApproveWinners: (
    weekId: string,
    prizeEdits?: Array<{ id: string; prizeTitle: string; prizeDescription: string }>
  ) => Promise<void>;
  onRejectWinners: (weekId: string, reason: string) => Promise<void>;
  onPublishWinners: (
    weekId: string,
    prizeEdits?: Array<{ id: string; prizeTitle: string; prizeDescription: string }>
  ) => Promise<void>;
  onSelectUser: (user: EnrichedAdminUser) => void;
}

const STATUS_BADGE: Record<WeeklyCompetitionStatus, { label: string; cls: string }> = {
  active: {
    label: 'Active Week',
    cls: 'bg-emerald-500/15 text-emerald-600 dark:text-[#7ec699] border-emerald-500/30',
  },
  pending_approval: {
    label: 'Pending Approval',
    cls: 'bg-amber-500/15 text-amber-700 dark:text-[#e2b714] border-amber-500/30',
  },
  approved: {
    label: 'Approved · Ready to Publish',
    cls: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30',
  },
  published: {
    label: 'Published Officially',
    cls: 'bg-emerald-500/20 text-emerald-700 dark:text-[#7ec699] border-emerald-500/40',
  },
  rejected: {
    label: 'Rejected · Needs Recalculation',
    cls: 'bg-rose-500/15 text-rose-600 dark:text-[#f28b95] border-rose-500/30',
  },
  disabled: {
    label: 'Competition Paused',
    cls: 'bg-slate-500/15 text-slate-600 dark:text-[#9ea0a6] border-slate-500/30',
  },
};

const RANK_MEDAL: Record<1 | 2 | 3, { emoji: string; label: string }> = {
  1: { emoji: '🥇', label: '1st Place – Weekly Champion' },
  2: { emoji: '🥈', label: '2nd Place – Runner Up' },
  3: { emoji: '🥉', label: '3rd Place – Third Place' },
};

export function AdminWeeklyRewardsSection({
  users,
  results,
  weeklySettings,
  weeklyCompetitions,
  weeklyWinners,
  currentWeekWindow,
  weeklyAnalytics,
  mutatingId,
  onSaveWeeklySettings,
  onCalculateWinners,
  onApproveWinners,
  onRejectWinners,
  onPublishWinners,
  onSelectUser,
}: AdminWeeklyRewardsSectionProps) {
  const [configForm, setConfigForm] = useState<WeeklyRewardsConfig>(weeklySettings);
  const [selectedWeekId, setSelectedWeekId] = useState<string>(currentWeekWindow.weekId);
  const [prizeEdits, setPrizeEdits] = useState<
    Record<string, { prizeTitle: string; prizeDescription: string }>
  >({});
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setConfigForm(weeklySettings);
  }, [weeklySettings]);

  const selectableWeeks = useMemo(() => {
    const map = new Map<string, { weekId: string; weekLabel: string; status: WeeklyCompetitionStatus }>();
    map.set(currentWeekWindow.weekId, {
      weekId: currentWeekWindow.weekId,
      weekLabel: currentWeekWindow.weekLabel,
      status: weeklySettings.enabled ? 'active' : 'disabled',
    });
    const prevWin = getWeekWindowFromWeekId(
      currentWeekWindow.previousWeekId,
      currentWeekWindow.timezone
    );
    if (prevWin) {
      map.set(prevWin.weekId, {
        weekId: prevWin.weekId,
        weekLabel: prevWin.weekLabel,
        status: 'pending_approval',
      });
    }
    for (const c of weeklyCompetitions) {
      map.set(c.weekId, {
        weekId: c.weekId,
        weekLabel: c.weekLabel,
        status: c.status,
      });
    }
    return Array.from(map.values()).sort((a, b) =>
      b.weekId > a.weekId ? 1 : b.weekId < a.weekId ? -1 : 0
    );
  }, [currentWeekWindow, weeklyCompetitions, weeklySettings.enabled]);

  const selectedCompetition = useMemo(
    () => weeklyCompetitions.find((c) => c.weekId === selectedWeekId) ?? null,
    [weeklyCompetitions, selectedWeekId]
  );

  const selectedWindow = useMemo(() => {
    if (selectedWeekId === currentWeekWindow.weekId) return currentWeekWindow;
    return (
      getWeekWindowFromWeekId(
        selectedWeekId,
        selectedCompetition?.timezone || weeklySettings.timezone
      ) ?? currentWeekWindow
    );
  }, [selectedWeekId, currentWeekWindow, selectedCompetition, weeklySettings.timezone]);

  const selectedStatus: WeeklyCompetitionStatus =
    selectedCompetition?.status ??
    (selectedWeekId === currentWeekWindow.weekId
      ? weeklySettings.enabled
        ? 'active'
        : 'disabled'
      : 'pending_approval');

  const selectedComputation = useMemo(
    () =>
      computeWeeklyStandings({
        weekId: selectedWindow.weekId,
        startAtIso: selectedWindow.startAtIso,
        endAtIso: selectedWindow.endAtIso,
        config: {
          minAccuracy: selectedCompetition?.minAccuracy ?? weeklySettings.minAccuracy,
          minTests: selectedCompetition?.minTests ?? weeklySettings.minTests,
          minWpm: selectedCompetition?.minWpm ?? weeklySettings.minWpm,
        },
        users,
        results,
      }),
    [selectedWindow, selectedCompetition, weeklySettings, users, results]
  );

  const selectedWeekWinners = useMemo(
    () =>
      weeklyWinners
        .filter((w) => w.weekId === selectedWeekId)
        .sort((a, b) => a.rank - b.rank),
    [weeklyWinners, selectedWeekId]
  );

  useEffect(() => {
    const initial: Record<string, { prizeTitle: string; prizeDescription: string }> = {};
    for (const w of selectedWeekWinners) {
      initial[w.id] = {
        prizeTitle: w.prizeTitle,
        prizeDescription: w.prizeDescription,
      };
    }
    setPrizeEdits(initial);
    setShowRejectBox(false);
    setRejectReason('');
  }, [selectedWeekId, selectedWeekWinners]);

  const prizeEditPayload = useMemo(
    () =>
      Object.entries(prizeEdits).map(([id, val]) => ({
        id,
        prizeTitle: val.prizeTitle,
        prizeDescription: val.prizeDescription,
      })),
    [prizeEdits]
  );

  const publishedHistory = useMemo(
    () =>
      weeklyWinners
        .filter((w) => w.status === 'published')
        .sort((a, b) => (b.weekId !== a.weekId ? (b.weekId > a.weekId ? 1 : -1) : a.rank - b.rank)),
    [weeklyWinners]
  );

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    try {
      await onSaveWeeklySettings(configForm);
      setFeedback({ type: 'ok', text: 'Weekly Rewards configuration and prizes saved.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save Weekly Rewards settings.',
      });
    }
  }

  async function handleCalculate() {
    setFeedback(null);
    try {
      await onCalculateWinners(selectedWeekId);
      setFeedback({
        type: 'ok',
        text: `Calculated candidate Top 3 winners for ${selectedWeekId}. Review prizes below and Approve before publishing.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to calculate winners.',
      });
    }
  }

  async function handleApprove() {
    setFeedback(null);
    try {
      await onApproveWinners(selectedWeekId, prizeEditPayload);
      setFeedback({
        type: 'ok',
        text: `Winners for ${selectedWeekId} approved. Click "Publish Official Results" to announce publicly and notify winners.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to approve winners.',
      });
    }
  }

  async function handleReject() {
    setFeedback(null);
    try {
      await onRejectWinners(selectedWeekId, rejectReason);
      setShowRejectBox(false);
      setRejectReason('');
      setFeedback({
        type: 'ok',
        text: `Candidate winners for ${selectedWeekId} marked rejected. You can recalculate after reviewing suspicious entries or thresholds.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to reject winners.',
      });
    }
  }

  async function handlePublish() {
    setFeedback(null);
    try {
      await onPublishWinners(selectedWeekId, prizeEditPayload);
      setFeedback({
        type: 'ok',
        text: `Official Weekly Champions for ${selectedWeekId} published! Winners now appear on the homepage and Weekly Champions page, and winner notifications have been sent.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to publish weekly winners.',
      });
    }
  }

  const badgeMeta = STATUS_BADGE[selectedStatus];
  const isBusy = mutatingId !== null;
  const isPublished = selectedStatus === 'published';

  const analyticsCards = [
    {
      label: 'Weekly Participants',
      value: weeklyAnalytics.totalWeeklyParticipants.toLocaleString(),
      sub: `${weeklyAnalytics.qualifiedParticipants} qualified for podium`,
      icon: Users,
      accent: 'text-sky-500 dark:text-sky-400',
    },
    {
      label: 'Current Highest WPM',
      value: weeklyAnalytics.currentHighestWpm > 0 ? `${weeklyAnalytics.currentHighestWpm}` : '—',
      sub: 'Top verified weekly score',
      icon: Gauge,
      accent: 'text-amber-600 dark:text-[#e2b714]',
    },
    {
      label: 'Current 1st-Place User',
      value: weeklyAnalytics.currentFirstPlaceName,
      sub:
        weeklyAnalytics.currentFirstPlaceWpm > 0
          ? `${weeklyAnalytics.currentFirstPlaceWpm} WPM leading`
          : 'Awaiting qualified leader',
      icon: Crown,
      accent: 'text-amber-600 dark:text-[#e2b714]',
      isText: true,
    },
    {
      label: 'Total Prizes Awarded',
      value: weeklyAnalytics.totalPrizesAwardedCount.toLocaleString(),
      sub: 'Official published podium awards',
      icon: Gift,
      accent: 'text-emerald-600 dark:text-[#7ec699]',
    },
    {
      label: 'Competition Status',
      value: STATUS_BADGE[weeklyAnalytics.currentWeekStatus].label,
      sub: `${currentWeekWindow.weekId} (${currentWeekWindow.timezone})`,
      icon: Clock,
      accent: 'text-indigo-500 dark:text-indigo-400',
      isText: true,
    },
    {
      label: 'Previous Winners',
      value: weeklyAnalytics.previousWinnersSummary,
      sub: 'Most recent published week',
      icon: Trophy,
      accent: 'text-amber-600 dark:text-[#e2b714]',
      isText: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 6 Weekly Competition Analytics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {analyticsCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-[#9ea0a6]">
                  {card.label}
                </span>
                <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} aria-hidden="true" />
              </div>
              <div
                className={`mt-2 font-bold text-slate-900 dark:text-[#d1d0c5] ${
                  card.isText
                    ? 'truncate text-base sm:text-lg'
                    : 'font-mono text-3xl tabular-nums'
                }`}
                title={card.value}
              >
                {card.value}
              </div>
              <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-[#646669]">
                {card.sub}
              </p>
            </div>
          );
        })}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-[#7ec699]'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-[#f28b95]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Main Split: Configuration vs Winner Review & Publishing */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Weekly Rules & Prize Configuration */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3 dark:border-[#3d4044]">
            <Sliders className="h-4 w-4 text-amber-600 dark:text-[#e2b714]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
                Prize & Qualification Configuration
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                Configure weekly rewards, timezone, and anti-cheat eligibility rules
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveConfig} className="mt-4 space-y-4 text-xs">
            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-[#3d4044] dark:bg-[#1e2022]">
              <div>
                <div className="font-semibold text-slate-900 dark:text-[#d1d0c5]">
                  Enable Weekly Competitions
                </div>
                <div className="text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                  Allow verified typing tests to rank on weekly leaderboards
                </div>
              </div>
              <input
                type="checkbox"
                checked={configForm.enabled}
                onChange={(e) => setConfigForm((p) => ({ ...p, enabled: e.target.checked }))}
                className="h-4 w-4 accent-[#e2b714]"
              />
            </label>

            <div>
              <label
                htmlFor="weekly-tz-select"
                className="block font-medium text-slate-700 dark:text-[#d1d0c5]"
              >
                Competition Timezone (Mon 00:00 – Sun 23:59)
              </label>
              <select
                id="weekly-tz-select"
                value={configForm.timezone}
                onChange={(e) => setConfigForm((p) => ({ ...p, timezone: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
              >
                {SUPPORTED_WEEKLY_TIMEZONES.map((tz) => (
                  <option key={tz.id} value={tz.id}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="weekly-min-acc"
                  className="block font-medium text-slate-700 dark:text-[#d1d0c5]"
                >
                  Min Acc (%)
                </label>
                <input
                  id="weekly-min-acc"
                  type="number"
                  min={50}
                  max={100}
                  value={configForm.minAccuracy}
                  onChange={(e) =>
                    setConfigForm((p) => ({ ...p, minAccuracy: Number(e.target.value) || 90 }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
                />
              </div>
              <div>
                <label
                  htmlFor="weekly-min-tests"
                  className="block font-medium text-slate-700 dark:text-[#d1d0c5]"
                >
                  Min Tests/Wk
                </label>
                <input
                  id="weekly-min-tests"
                  type="number"
                  min={1}
                  max={50}
                  value={configForm.minTests}
                  onChange={(e) =>
                    setConfigForm((p) => ({ ...p, minTests: Number(e.target.value) || 1 }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
                />
              </div>
              <div>
                <label
                  htmlFor="weekly-min-wpm"
                  className="block font-medium text-slate-700 dark:text-[#d1d0c5]"
                >
                  Min WPM
                </label>
                <input
                  id="weekly-min-wpm"
                  type="number"
                  min={0}
                  max={200}
                  value={configForm.minWpm}
                  onChange={(e) =>
                    setConfigForm((p) => ({ ...p, minWpm: Number(e.target.value) || 0 }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-[#3d4044]">
              <div className="font-semibold text-slate-900 dark:text-[#d1d0c5]">
                Weekly Podium Prizes
              </div>

              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 space-y-2">
                <label className="block font-semibold text-amber-700 dark:text-[#e2b714]">
                  🥇 1st Place Prize
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={configForm.prize1Title}
                  onChange={(e) => setConfigForm((p) => ({ ...p, prize1Title: e.target.value }))}
                  placeholder="e.g. ₹500 Cash Reward"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
                />
                <input
                  type="text"
                  maxLength={240}
                  value={configForm.prize1Description}
                  onChange={(e) =>
                    setConfigForm((p) => ({ ...p, prize1Description: e.target.value }))
                  }
                  placeholder="Prize details or claim notes"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-700 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#9ea0a6]"
                />
              </div>

              <div className="rounded-lg border border-slate-300/60 bg-slate-100/60 p-3 space-y-2 dark:border-[#3d4044] dark:bg-[#1e2022]/60">
                <label className="block font-semibold text-slate-700 dark:text-slate-200">
                  🥈 2nd Place Prize
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={configForm.prize2Title}
                  onChange={(e) => setConfigForm((p) => ({ ...p, prize2Title: e.target.value }))}
                  placeholder="e.g. ₹300 Cash Reward"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
                />
                <input
                  type="text"
                  maxLength={240}
                  value={configForm.prize2Description}
                  onChange={(e) =>
                    setConfigForm((p) => ({ ...p, prize2Description: e.target.value }))
                  }
                  placeholder="Prize details or claim notes"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-700 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#9ea0a6]"
                />
              </div>

              <div className="rounded-lg border border-amber-700/30 bg-amber-700/5 p-3 space-y-2">
                <label className="block font-semibold text-amber-800 dark:text-amber-400">
                  🥉 3rd Place Prize
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={configForm.prize3Title}
                  onChange={(e) => setConfigForm((p) => ({ ...p, prize3Title: e.target.value }))}
                  placeholder="e.g. ₹200 Cash Reward"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
                />
                <input
                  type="text"
                  maxLength={240}
                  value={configForm.prize3Description}
                  onChange={(e) =>
                    setConfigForm((p) => ({ ...p, prize3Description: e.target.value }))
                  }
                  placeholder="Prize details or claim notes"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-700 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#9ea0a6]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#e2b714] px-4 py-2.5 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {mutatingId === 'weekly-settings'
                  ? 'Saving Configuration...'
                  : 'Save Prize & Rules Configuration'}
              </span>
            </button>
          </form>
        </section>

        {/* Right: Competition Week Review, Winner Calculation, Approval & Publishing */}
        <section className="xl:col-span-7 space-y-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-[#3d4044]">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-600 dark:text-[#e2b714]" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
                  Weekly Winner Review & Publishing
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                  Preview live rankings, calculate winners, edit prizes, approve, and publish
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="admin-week-select" className="sr-only">
                Select competition week
              </label>
              <select
                id="admin-week-select"
                value={selectedWeekId}
                onChange={(e) => setSelectedWeekId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
              >
                {selectableWeeks.map((w) => (
                  <option key={w.weekId} value={w.weekId}>
                    {w.weekId} · {w.weekLabel}
                  </option>
                ))}
              </select>
              <span
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${badgeMeta.cls}`}
              >
                {badgeMeta.label}
              </span>
            </div>
          </div>

          {/* Workflow Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isBusy || isPublished}
              onClick={() => void handleCalculate()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#e2b714] disabled:opacity-50 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  mutatingId === `calc-${selectedWeekId}` ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              <span>
                {selectedWeekWinners.length > 0 ? 'Recalculate Winners' : 'Calculate Winners'}
              </span>
            </button>

            {!isPublished && selectedWeekWinners.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleApprove()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 disabled:opacity-50 dark:text-sky-300"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {selectedStatus === 'approved' ? 'Save Edits & Keep Approved' : 'Approve Winners'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setShowRejectBox((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-500/20 disabled:opacity-50 dark:text-[#f28b95]"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reject</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy || selectedStatus !== 'approved'}
                  title={
                    selectedStatus !== 'approved'
                      ? 'Approve calculated winners before publishing'
                      : 'Publish official winners publicly'
                  }
                  onClick={() => void handlePublish()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Publish Official Results</span>
                </button>
              </>
            )}
          </div>

          {selectedCompetition?.rejectionReason && selectedStatus === 'rejected' && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#f28b95]">
              <strong>Rejection Note:</strong> {selectedCompetition.rejectionReason}
            </div>
          )}

          {showRejectBox && !isPublished && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 space-y-2.5">
              <label
                htmlFor="reject-reason-input"
                className="block text-xs font-medium text-rose-700 dark:text-[#f28b95]"
              >
                Rejection Reason (logged in Admin Audit Log)
              </label>
              <input
                id="reject-reason-input"
                type="text"
                maxLength={240}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Investigating flagged score or adjusting minimum weekly tests"
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleReject()}
                  className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirm Reject
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectBox(false)}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs dark:border-[#3d4044]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Calculated / Approved / Published Winners Card List with Pre-Publish Prize Editing */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-[#d1d0c5]">
                Official Winner Candidates ({selectedWeekWinners.length}/3)
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                {isPublished
                  ? 'Published & locked permanently'
                  : 'Edit prize titles/descriptions before publishing'}
              </span>
            </div>

            {selectedWeekWinners.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
                No winners calculated for <span className="font-mono">{selectedWeekId}</span> yet.
                Click <strong>Calculate Winners</strong> when ready to snapshot the Top 3 qualified
                typists for review.
              </div>
            ) : (
              <div className="space-y-3">
                {selectedWeekWinners.map((w) => {
                  const medal = RANK_MEDAL[w.rank];
                  const editState = prizeEdits[w.id] ?? {
                    prizeTitle: w.prizeTitle,
                    prizeDescription: w.prizeDescription,
                  };
                  const matchedUser = users.find((u) => u.uid === w.userId);
                  return (
                    <div
                      key={w.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#3d4044] dark:bg-[#1e2022]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-xl" aria-hidden="true">
                            {medal.emoji}
                          </span>
                          <UserAvatar
                            name={w.displayName}
                            avatarUrl={w.avatarUrl}
                            size="sm"
                            rank={w.rank}
                          />
                          <div>
                            <button
                              type="button"
                              onClick={() => matchedUser && onSelectUser(matchedUser)}
                              className="text-xs font-bold text-slate-900 hover:text-amber-600 dark:text-[#d1d0c5] dark:hover:text-[#e2b714]"
                            >
                              {w.displayName}
                            </button>
                            <div className="text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                              {medal.label} · {w.totalTests} valid tests
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                          <div className="text-right">
                            <div className="font-bold text-amber-600 dark:text-[#e2b714]">
                              {w.wpm} WPM
                            </div>
                            <div className="text-[11px] text-emerald-600 dark:text-[#7ec699]">
                              {w.accuracy}% acc
                            </div>
                          </div>
                          {w.status === 'published' && (
                            <CheckCircle2
                              className="h-4 w-4 text-emerald-500"
                              aria-label="Published"
                            />
                          )}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          disabled={isPublished}
                          maxLength={100}
                          value={editState.prizeTitle}
                          onChange={(e) =>
                            setPrizeEdits((prev) => ({
                              ...prev,
                              [w.id]: { ...editState, prizeTitle: e.target.value },
                            }))
                          }
                          aria-label={`Rank ${w.rank} prize title`}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 disabled:opacity-70 dark:border-[#3d4044] dark:bg-[#26282b] dark:text-[#d1d0c5]"
                        />
                        <input
                          type="text"
                          disabled={isPublished}
                          maxLength={240}
                          value={editState.prizeDescription}
                          onChange={(e) =>
                            setPrizeEdits((prev) => ({
                              ...prev,
                              [w.id]: { ...editState, prizeDescription: e.target.value },
                            }))
                          }
                          aria-label={`Rank ${w.rank} prize description`}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 disabled:opacity-70 dark:border-[#3d4044] dark:bg-[#26282b] dark:text-[#9ea0a6]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Leaderboard Preview for Selected Week */}
          <div className="border-t border-slate-200 pt-4 dark:border-[#3d4044]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-800 dark:text-[#d1d0c5]">
                Live Standings Preview · {selectedWindow.weekLabel}
              </h3>
              <span className="font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                {selectedComputation.qualifiedParticipants} qualified ·{' '}
                {selectedComputation.ineligible.length} pending requirements ·{' '}
                {selectedComputation.ignoredResultsCount} excluded/invalid
              </span>
            </div>

            {selectedComputation.standings.length === 0 &&
            selectedComputation.ineligible.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
                No completed typing tests recorded during {selectedWindow.weekLabel}.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
                      <th className="py-2 pr-3 font-medium">Rank</th>
                      <th className="py-2 pr-3 font-medium">User</th>
                      <th className="py-2 pr-3 font-medium">Best WPM</th>
                      <th className="py-2 pr-3 font-medium">Accuracy</th>
                      <th className="py-2 pr-3 font-medium">Valid Tests</th>
                      <th className="py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#3d4044]/60">
                    {selectedComputation.standings.map((row) => {
                      const matchedUser = users.find((u) => u.uid === row.uid);
                      return (
                        <tr key={row.uid}>
                          <td className="py-2 pr-3 font-mono font-bold text-amber-600 dark:text-[#e2b714]">
                            #{row.rank}
                          </td>
                          <td className="py-2 pr-3">
                            <button
                              type="button"
                              onClick={() => matchedUser && onSelectUser(matchedUser)}
                              className="inline-flex items-center gap-2 font-medium text-slate-900 hover:text-amber-600 dark:text-[#d1d0c5] dark:hover:text-[#e2b714]"
                            >
                              <UserAvatar name={row.displayName} avatarUrl={row.avatarUrl} size="xs" />
                              <span>{row.displayName}</span>
                            </button>
                          </td>
                          <td className="py-2 pr-3 font-mono font-bold tabular-nums text-slate-900 dark:text-[#d1d0c5]">
                            {row.bestWpm}
                          </td>
                          <td className="py-2 pr-3 font-mono tabular-nums text-emerald-600 dark:text-[#7ec699]">
                            {row.bestAccuracy}%
                          </td>
                          <td className="py-2 pr-3 font-mono tabular-nums text-slate-600 dark:text-[#9ea0a6]">
                            {row.validTestsCount}
                          </td>
                          <td className="py-2">
                            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-[#7ec699]">
                              Qualified
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {selectedComputation.ineligible.slice(0, 8).map((row) => (
                      <tr key={`inelig-${row.uid}`} className="opacity-75">
                        <td className="py-2 pr-3 font-mono text-slate-400">—</td>
                        <td className="py-2 pr-3 text-slate-600 dark:text-[#9ea0a6]">
                          {row.displayName}
                        </td>
                        <td className="py-2 pr-3 font-mono tabular-nums text-slate-600 dark:text-[#9ea0a6]">
                          {row.bestWpm}
                        </td>
                        <td className="py-2 pr-3 font-mono tabular-nums text-slate-600 dark:text-[#9ea0a6]">
                          {row.bestAccuracy}%
                        </td>
                        <td className="py-2 pr-3 font-mono tabular-nums text-slate-500">
                          {row.validTestsCount}
                        </td>
                        <td className="py-2 text-[11px] text-amber-700 dark:text-[#e2b714]">
                          {row.disqualificationReason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Prize Distribution History Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">
              Published Winners & Prize Distribution History
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#9ea0a6]">
              Permanent archive of all officially published weekly podium champions and awarded prizes
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-[#9ea0a6]">
            {publishedHistory.length} awards published
          </span>
        </div>

        {publishedHistory.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
            No weekly winners have been officially published yet. Approved and published results are
            archived here permanently.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
                  <th className="py-2 pr-3 font-medium">Week</th>
                  <th className="py-2 pr-3 font-medium">Rank</th>
                  <th className="py-2 pr-3 font-medium">Champion</th>
                  <th className="py-2 pr-3 font-medium">WPM</th>
                  <th className="py-2 pr-3 font-medium">Accuracy</th>
                  <th className="py-2 pr-3 font-medium">Tests</th>
                  <th className="py-2 pr-3 font-medium">Prize Awarded</th>
                  <th className="py-2 font-medium">Published</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#3d4044]/60">
                {publishedHistory.map((item) => {
                  const medal = RANK_MEDAL[item.rank];
                  return (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-700 dark:text-[#d1d0c5]">
                        <div>{item.weekId}</div>
                        <div className="text-[10px] text-slate-500 dark:text-[#9ea0a6]">
                          {item.weekLabel}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">
                        {medal.emoji} #{item.rank}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2">
                          <UserAvatar
                            name={item.displayName}
                            avatarUrl={item.avatarUrl}
                            size="xs"
                            rank={item.rank}
                          />
                          <span className="font-medium text-slate-900 dark:text-[#d1d0c5]">
                            {item.displayName}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-bold tabular-nums text-amber-600 dark:text-[#e2b714]">
                        {item.wpm} WPM
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-emerald-600 dark:text-[#7ec699]">
                        {item.accuracy}%
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-600 dark:text-[#9ea0a6]">
                        {item.totalTests}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-900 dark:text-[#d1d0c5]">
                          {item.prizeTitle}
                        </div>
                        {item.prizeDescription && (
                          <div className="max-w-xs truncate text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                            {item.prizeDescription}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                        {item.publishedAt
                          ? new Date(item.publishedAt).toLocaleDateString()
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
