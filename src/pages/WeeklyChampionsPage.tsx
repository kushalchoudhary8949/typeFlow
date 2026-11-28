import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Gift,
  Info,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { UserAvatar } from '../components/UserAvatar';
import { useApp } from '../context/AppContext';
import { useWeeklyChampions } from '../hooks/useWeeklyChampions';
import type { WeeklyWinnerRecord } from '../utils/weeklyChampions';

const PODIUM_META: Record<
  1 | 2 | 3,
  {
    emoji: string;
    title: string;
    cardClass: string;
    badgeClass: string;
    orderClass: string;
  }
> = {
  1: {
    emoji: '🥇',
    title: '1st Place – Weekly Champion',
    cardClass:
      'champion-glow border-[#e2b714]/70 bg-gradient-to-b from-[#e2b714]/15 via-[#2c2e31] to-[#26282b] md:-translate-y-3',
    badgeClass: 'bg-[#e2b714] text-[#1e2022]',
    orderClass: 'order-1 md:order-2',
  },
  2: {
    emoji: '🥈',
    title: '2nd Place – Runner Up',
    cardClass: 'border-slate-300/40 bg-[#2c2e31]',
    badgeClass: 'bg-slate-200 text-[#1e2022]',
    orderClass: 'order-2 md:order-1',
  },
  3: {
    emoji: '🥉',
    title: '3rd Place – Third Place',
    cardClass: 'border-amber-600/45 bg-[#2c2e31]',
    badgeClass: 'bg-amber-600 text-white',
    orderClass: 'order-3 md:order-3',
  },
};

function formatCountdown(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

function PodiumCard({ winner }: { winner: WeeklyWinnerRecord }) {
  const meta = PODIUM_META[winner.rank];
  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border p-6 transition-transform ${meta.cardClass} ${meta.orderClass}`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold ${meta.badgeClass}`}
          >
            <span aria-hidden="true">{meta.emoji}</span>
            <span>{meta.title}</span>
          </span>
          {winner.rank === 1 && (
            <Crown className="celebrate-float h-5 w-5 text-[#e2b714]" aria-hidden="true" />
          )}
        </div>

        <div className="mt-5 flex items-center gap-4">
          <UserAvatar
            name={winner.displayName}
            avatarUrl={winner.avatarUrl}
            size="lg"
            rank={winner.rank}
          />
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold text-[#d1d0c5]">{winner.displayName}</h3>
            <p className="text-xs text-[#9ea0a6]">
              Rank #{winner.rank} · {winner.totalTests} valid weekly tests
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 font-mono tabular-nums">
          <div className="rounded-xl border border-[#3d4044] bg-[#26282b] p-3">
            <span className="font-sans text-[11px] text-[#9ea0a6]">Highest Valid WPM</span>
            <div className="mt-0.5 text-2xl font-bold text-[#e2b714]">{winner.wpm}</div>
          </div>
          <div className="rounded-xl border border-[#3d4044] bg-[#26282b] p-3">
            <span className="font-sans text-[11px] text-[#9ea0a6]">Accuracy</span>
            <div className="mt-0.5 text-2xl font-bold text-[#7ec699]">{winner.accuracy}%</div>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-[#3d4044] bg-[#1e2022] p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#e2b714]">
          <Gift className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Prize Awarded: {winner.prizeTitle}</span>
        </div>
        {winner.prizeDescription && (
          <p className="mt-1 text-[11px] leading-relaxed text-[#9ea0a6]">
            {winner.prizeDescription}
          </p>
        )}
      </div>
    </article>
  );
}

export function WeeklyChampionsPage() {
  const { firebaseUser, weeklySettings, openAuthModal } = useApp();
  const {
    activeWeekWindow,
    liveComputation,
    publishedWeeks,
    latestPublishedWeek,
    hallOfFameSummary,
    loading,
  } = useWeeklyChampions();

  const [selectedPublishedWeekId, setSelectedPublishedWeekId] = useState<string>('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showPendingPlayers, setShowPendingPlayers] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!selectedPublishedWeekId && latestPublishedWeek) {
      setSelectedPublishedWeekId(latestPublishedWeek.weekId);
    }
  }, [latestPublishedWeek, selectedPublishedWeekId]);

  const displayedPublishedWeek = useMemo(() => {
    if (!selectedPublishedWeekId) return latestPublishedWeek;
    return publishedWeeks.find((w) => w.weekId === selectedPublishedWeekId) ?? latestPublishedWeek;
  }, [publishedWeeks, selectedPublishedWeekId, latestPublishedWeek]);

  const countdownText = formatCountdown(activeWeekWindow.endAtMs, nowMs);

  const myLiveQualified = firebaseUser
    ? liveComputation.standings.find((r) => r.uid === firebaseUser.uid)
    : undefined;
  const myLiveIneligible = firebaseUser
    ? liveComputation.ineligible.find((r) => r.uid === firebaseUser.uid)
    : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Weekly Typing Champions & Leaderboard – HorseTyping"
        description="Compete every Monday–Sunday for the Top 3 highest valid WPM podium spots on HorseTyping. View Weekly Champions, live rankings, prizes, and the Hall of Fame."
        canonicalPath="/champions"
      />

      <Breadcrumbs items={[{ label: 'Weekly Champions' }]} />

      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#3d4044] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#e2b714]">
            <Trophy className="h-4 w-4" aria-hidden="true" />
            <span>Weekly Typing Competition</span>
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#d1d0c5]">
            Weekly Champions
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#9ea0a6]">
            Every week from Monday 00:00 to Sunday 23:59 ({activeWeekWindow.timezone}), the top 3
            qualified typists with the highest verified WPM earn official podium recognition and
            weekly rewards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] px-4 py-2.5 text-right">
            <div className="flex items-center justify-end gap-1.5 text-[11px] text-[#9ea0a6]">
              <Clock className="h-3.5 w-3.5 text-[#e2b714]" aria-hidden="true" />
              <span>Week Closes In ({activeWeekWindow.weekId})</span>
            </div>
            <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#d1d0c5]">
              {countdownText}
            </div>
          </div>

          <Link
            to="/test"
            className="btn-yellow-pulse rounded-lg bg-[#e2b714] px-4 py-3 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
          >
            Take Qualifying Test
          </Link>
        </div>
      </div>

      {/* Section 1: Official Published Champions Podium */}
      <section aria-labelledby="official-podium-heading" className="mt-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#e2b714]" aria-hidden="true" />
            <h2 id="official-podium-heading" className="text-xl font-bold text-[#d1d0c5]">
              {displayedPublishedWeek
                ? `Official Champions · ${displayedPublishedWeek.weekLabel}`
                : 'Official Weekly Podium'}
            </h2>
          </div>

          {publishedWeeks.length > 1 && (
            <div className="flex items-center gap-2">
              <label htmlFor="champions-week-select" className="text-xs text-[#9ea0a6]">
                Archive Week:
              </label>
              <select
                id="champions-week-select"
                value={displayedPublishedWeek?.weekId ?? ''}
                onChange={(e) => setSelectedPublishedWeekId(e.target.value)}
                className="rounded-lg border border-[#3d4044] bg-[#2c2e31] px-3 py-1.5 font-mono text-xs text-[#d1d0c5]"
              >
                {publishedWeeks.map((pw) => (
                  <option key={pw.weekId} value={pw.weekId}>
                    {pw.weekId} · {pw.weekLabel}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-60 animate-pulse rounded-2xl border border-[#3d4044] bg-[#2c2e31]"
              />
            ))}
          </div>
        ) : displayedPublishedWeek && displayedPublishedWeek.winners.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-3 md:items-end">
            {displayedPublishedWeek.winners.map((w) => (
              <PodiumCard key={w.id} winner={w} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#3d4044] bg-[#2c2e31]/60 p-8 text-center">
            <Trophy className="mx-auto h-8 w-8 text-[#e2b714]/70" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-[#d1d0c5]">
              First Official Podium Pending Sunday Close
            </h3>
            <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-[#9ea0a6]">
              Official Weekly Champions are crowned after Sunday 23:59 ({activeWeekWindow.timezone})
              once verified scores pass anti-cheat checks and administrator approval. Compete in the
              live standings below!
            </p>
          </div>
        )}
      </section>

      {/* Prize Pool & Qualification Requirements */}
      <section
        aria-label="Current Week Prizes and Qualification Rules"
        className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <div className="lg:col-span-7 rounded-2xl border border-[#3d4044] bg-[#2c2e31] p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#d1d0c5]">
              <Gift className="h-4 w-4 text-[#e2b714]" aria-hidden="true" />
              <span>This Week&apos;s Official Prize Pool ({activeWeekWindow.weekLabel})</span>
            </h2>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                weeklySettings.enabled
                  ? 'bg-[#7ec699]/15 text-[#7ec699]'
                  : 'bg-[#ca4754]/15 text-[#f28b95]'
              }`}
            >
              {weeklySettings.enabled ? 'Open for Entries' : 'Paused by Admin'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#e2b714]/45 bg-[#26282b] p-4">
              <div className="text-xs font-semibold text-[#e2b714]">🥇 1st Place</div>
              <div className="mt-1 text-sm font-bold text-[#d1d0c5]">
                {weeklySettings.prize1Title}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#9ea0a6]">
                {weeklySettings.prize1Description}
              </p>
            </div>
            <div className="rounded-xl border border-slate-300/30 bg-[#26282b] p-4">
              <div className="text-xs font-semibold text-slate-200">🥈 2nd Place</div>
              <div className="mt-1 text-sm font-bold text-[#d1d0c5]">
                {weeklySettings.prize2Title}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#9ea0a6]">
                {weeklySettings.prize2Description}
              </p>
            </div>
            <div className="rounded-xl border border-amber-600/35 bg-[#26282b] p-4">
              <div className="text-xs font-semibold text-amber-400">🥉 3rd Place</div>
              <div className="mt-1 text-sm font-bold text-[#d1d0c5]">
                {weeklySettings.prize3Title}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#9ea0a6]">
                {weeklySettings.prize3Description}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#3d4044] bg-[#2c2e31] p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#d1d0c5]">
            <ShieldCheck className="h-4 w-4 text-[#7ec699]" aria-hidden="true" />
            <span>Qualification & Tie-Breaker Rules</span>
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-[#9ea0a6]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7ec699]" aria-hidden="true" />
              <span>
                Minimum accuracy: <strong className="text-[#d1d0c5]">{weeklySettings.minAccuracy}%</strong>{' '}
                and minimum speed: <strong className="text-[#d1d0c5]">{weeklySettings.minWpm} WPM</strong>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7ec699]" aria-hidden="true" />
              <span>
                Minimum completed valid tests this week:{' '}
                <strong className="text-[#d1d0c5]">{weeklySettings.minTests}</strong> (at least 10s
                &amp; 25 chars; practice drills excluded)
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7ec699]" aria-hidden="true" />
              <span>
                Ranked by <strong className="text-[#d1d0c5]">Highest Valid WPM</strong>, then{' '}
                <strong className="text-[#d1d0c5]">Accuracy %</strong>, then{' '}
                <strong className="text-[#d1d0c5]">Earliest Achievement Timestamp</strong>.
              </span>
            </li>
          </ul>

          {/* Signed-in user personal qualification status */}
          <div className="mt-4 rounded-xl border border-[#3d4044] bg-[#26282b] p-3.5 text-xs">
            {!firebaseUser ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9ea0a6]">Sign in to track your weekly rank &amp; prizes.</span>
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="shrink-0 font-semibold text-[#e2b714] hover:underline"
                >
                  Sign In
                </button>
              </div>
            ) : myLiveQualified ? (
              <div className="text-[#7ec699]">
                <strong>You are Qualified!</strong> Ranked{' '}
                <span className="font-mono font-bold text-[#e2b714]">#{myLiveQualified.rank}</span>{' '}
                with <span className="font-mono font-bold">{myLiveQualified.bestWpm} WPM</span> (
                {myLiveQualified.bestAccuracy}% · {myLiveQualified.validTestsCount} valid tests).
              </div>
            ) : myLiveIneligible ? (
              <div className="text-[#d1d0c5]">
                <span className="font-semibold text-[#e2b714]">In Progress:</span>{' '}
                {myLiveIneligible.disqualificationReason} (Best: {myLiveIneligible.bestWpm} WPM ·{' '}
                {myLiveIneligible.bestAccuracy}%).
              </div>
            ) : (
              <div className="text-[#9ea0a6]">
                Complete {weeklySettings.minTests} validated typing tests with ≥
                {weeklySettings.minAccuracy}% accuracy this week to enter the rankings.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Current Week Live Leaderboard */}
      <section
        aria-labelledby="live-standings-heading"
        className="mt-10 rounded-2xl border border-[#3d4044] bg-[#2c2e31] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3d4044] pb-4">
          <div>
            <h2 id="live-standings-heading" className="text-lg font-bold text-[#d1d0c5]">
              Current Week Live Leaderboard ({activeWeekWindow.weekId})
            </h2>
            <p className="mt-0.5 text-xs text-[#9ea0a6]">
              {liveComputation.qualifiedParticipants} qualified contender
              {liveComputation.qualifiedParticipants === 1 ? '' : 's'} ·{' '}
              {liveComputation.totalParticipants} total participant
              {liveComputation.totalParticipants === 1 ? '' : 's'}
            </p>
          </div>

          {liveComputation.ineligible.length > 0 && (
            <button
              type="button"
              onClick={() => setShowPendingPlayers((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3d4044] bg-[#26282b] px-3 py-1.5 text-xs text-[#9ea0a6] hover:border-[#646669] hover:text-[#d1d0c5]"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {showPendingPlayers
                  ? 'Hide Pending Qualification'
                  : `Show Pending Qualification (${liveComputation.ineligible.length})`}
              </span>
            </button>
          )}
        </div>

        {liveComputation.standings.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-[#9ea0a6]">
              No typist has met all weekly qualification thresholds yet ({weeklySettings.minTests}{' '}
              tests at ≥{weeklySettings.minAccuracy}% accuracy).
            </p>
            <Link
              to="/test"
              className="mt-3 inline-block text-xs font-semibold text-[#e2b714] hover:underline"
            >
              Be the first to claim #1 on this week&apos;s leaderboard
            </Link>
          </div>
        ) : (
          <>
            {/* Live Top 3 Preview */}
            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
              {liveComputation.top3.map((row) => {
                const rank = (row.rank || 1) as 1 | 2 | 3;
                const medal = PODIUM_META[rank];
                return (
                  <div
                    key={row.uid}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#3d4044] bg-[#26282b] p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar
                        name={row.displayName}
                        avatarUrl={row.avatarUrl}
                        size="md"
                        rank={rank}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[#e2b714]">
                          {medal.emoji} Current #{rank}
                        </div>
                        <div className="truncate text-sm font-bold text-[#d1d0c5]">
                          {row.displayName}
                        </div>
                        <div className="text-[11px] text-[#9ea0a6]">
                          {row.validTestsCount} valid tests
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right font-mono tabular-nums">
                      <div className="text-lg font-bold text-[#e2b714]">{row.bestWpm} WPM</div>
                      <div className="text-[11px] text-[#7ec699]">{row.bestAccuracy}%</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Complete Qualified Standings Table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#3d4044] text-[#9ea0a6]">
                    <th className="py-2.5 pr-4 font-medium">Rank</th>
                    <th className="py-2.5 pr-4 font-medium">Typist</th>
                    <th className="py-2.5 pr-4 font-medium">Highest Valid WPM</th>
                    <th className="py-2.5 pr-4 font-medium">Accuracy</th>
                    <th className="py-2.5 pr-4 font-medium">Valid Tests</th>
                    <th className="py-2.5 font-medium">Achieved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3d4044]/60">
                  {liveComputation.standings.map((row) => {
                    const isMe = firebaseUser?.uid === row.uid;
                    return (
                      <tr
                        key={row.uid}
                        className={isMe ? 'bg-[#e2b714]/10' : 'hover:bg-[#323437]/60'}
                      >
                        <td className="py-3 pr-4 font-mono font-bold text-[#e2b714]">
                          #{row.rank}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            <UserAvatar
                              name={row.displayName}
                              avatarUrl={row.avatarUrl}
                              size="xs"
                              rank={row.rank && row.rank <= 3 ? (row.rank as 1 | 2 | 3) : undefined}
                            />
                            <span className="font-semibold text-[#d1d0c5]">
                              {row.displayName}
                              {isMe && (
                                <span className="ml-2 rounded bg-[#e2b714]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#e2b714]">
                                  You
                                </span>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-mono font-bold tabular-nums text-[#e2b714]">
                          {row.bestWpm} WPM
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-[#7ec699]">
                          {row.bestAccuracy}%
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-[#d1d0c5]">
                          {row.validTestsCount}
                        </td>
                        <td className="py-3 font-mono text-[11px] text-[#9ea0a6]">
                          {new Date(row.achievedAt).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {showPendingPlayers && liveComputation.ineligible.length > 0 && (
          <div className="mt-5 border-t border-[#3d4044] pt-4">
            <h3 className="text-xs font-semibold text-[#9ea0a6]">
              Pending Weekly Qualification ({liveComputation.ineligible.length})
            </h3>
            <div className="mt-2.5 overflow-x-auto">
              <table className="w-full text-left text-xs opacity-85">
                <thead>
                  <tr className="border-b border-[#3d4044] text-[#646669]">
                    <th className="py-2 pr-4 font-medium">Typist</th>
                    <th className="py-2 pr-4 font-medium">Best WPM</th>
                    <th className="py-2 pr-4 font-medium">Accuracy</th>
                    <th className="py-2 pr-4 font-medium">Valid Tests</th>
                    <th className="py-2 font-medium">Requirement Remaining</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3d4044]/40">
                  {liveComputation.ineligible.map((row) => (
                    <tr key={row.uid}>
                      <td className="py-2 pr-4 font-medium text-[#d1d0c5]">{row.displayName}</td>
                      <td className="py-2 pr-4 font-mono tabular-nums text-[#d1d0c5]">
                        {row.bestWpm}
                      </td>
                      <td className="py-2 pr-4 font-mono tabular-nums text-[#9ea0a6]">
                        {row.bestAccuracy}%
                      </td>
                      <td className="py-2 pr-4 font-mono tabular-nums text-[#9ea0a6]">
                        {row.validTestsCount}
                      </td>
                      <td className="py-2 text-[11px] text-[#e2b714]">
                        {row.disqualificationReason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Section 3: Hall of Fame & Historical Weekly Results */}
      <section aria-labelledby="hall-of-fame-heading" className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-[#3d4044] bg-[#2c2e31] p-6">
          <h2 id="hall-of-fame-heading" className="flex items-center gap-2 text-base font-bold text-[#d1d0c5]">
            <Award className="h-4 w-4 text-[#e2b714]" aria-hidden="true" />
            <span>Hall of Fame (All-Time Weekly Victories)</span>
          </h2>
          <p className="mt-1 text-xs text-[#9ea0a6]">
            Most weekly championships and official podium finishes across all published weeks.
          </p>

          {hallOfFameSummary.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-[#3d4044] p-5 text-center text-xs text-[#646669]">
              Hall of Fame records populate permanently as weekly results are officially published.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {hallOfFameSummary.slice(0, 10).map((champ, idx) => (
                <div
                  key={champ.userId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#3d4044] bg-[#26282b] px-3.5 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#e2b714]">
                      #{idx + 1}
                    </span>
                    <UserAvatar name={champ.displayName} avatarUrl={champ.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[#d1d0c5]">
                        {champ.displayName}
                      </div>
                      <div className="text-[11px] text-[#9ea0a6]">
                        {champ.firstPlaceCount}x Champion · {champ.podiumCount}x Podium
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <div className="text-xs font-bold text-[#e2b714]">{champ.bestWpm} WPM</div>
                    <div className="text-[10px] text-[#7ec699]">{champ.bestAccuracy}% best</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[#3d4044] bg-[#2c2e31] p-6">
          <h2 className="text-base font-bold text-[#d1d0c5]">Previous Weekly Results Archive</h2>
          <p className="mt-1 text-xs text-[#9ea0a6]">
            Permanent historical record of published Weekly Typing Champions and their prizes.
          </p>

          {publishedWeeks.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-[#3d4044] p-5 text-center text-xs text-[#646669]">
              No completed weeks have been published yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {publishedWeeks.map((pw) => (
                <div
                  key={pw.weekId}
                  className="rounded-xl border border-[#3d4044] bg-[#26282b] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3d4044]/70 pb-2">
                    <span className="font-mono text-xs font-bold text-[#e2b714]">
                      {pw.weekId} · {pw.weekLabel}
                    </span>
                    <span className="text-[11px] text-[#9ea0a6]">
                      {pw.publishedAt
                        ? `Published ${new Date(pw.publishedAt).toLocaleDateString()}`
                        : 'Official Result'}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {pw.winners.map((w) => (
                      <div
                        key={w.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#3d4044]/70 bg-[#1e2022] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-[#d1d0c5]">
                            {PODIUM_META[w.rank].emoji} {w.displayName}
                          </div>
                          <div className="truncate text-[10px] text-[#7ec699]">{w.prizeTitle}</div>
                        </div>
                        <div className="shrink-0 text-right font-mono text-xs font-bold tabular-nums text-[#e2b714]">
                          {w.wpm}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
