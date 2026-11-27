import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Trophy } from 'lucide-react';
import { useWeeklyChampions } from '../hooks/useWeeklyChampions';
import { UserAvatar } from './UserAvatar';

const MEDALS: Record<1 | 2 | 3, { emoji: string; label: string; border: string }> = {
  1: {
    emoji: '🥇',
    label: '1st Place',
    border: 'border-[#e2b714]/60 bg-[#e2b714]/10',
  },
  2: {
    emoji: '🥈',
    label: '2nd Place',
    border: 'border-slate-300/35 bg-[#26282b]',
  },
  3: {
    emoji: '🥉',
    label: '3rd Place',
    border: 'border-amber-600/40 bg-[#26282b]',
  },
};

export function WeeklyChampionsBanner() {
  const { latestPublishedWeek } = useWeeklyChampions();

  if (!latestPublishedWeek || latestPublishedWeek.winners.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Weekly Typing Champions Announcement"
      className="champion-glow mt-8 rounded-2xl border border-[#e2b714]/45 bg-gradient-to-br from-[#2c2e31] via-[#26282b] to-[#2c2e31] p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="celebrate-float flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e2b714]/40 bg-[#e2b714]/15 text-[#e2b714]">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e2b714]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{latestPublishedWeek.weekLabel}</span>
            </div>
            <h2 className="mt-0.5 text-xl font-bold text-[#d1d0c5]">
              Congratulations to Our Weekly Champions!
            </h2>
          </div>
        </div>

        <Link
          to="/champions"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] transition-colors hover:bg-[#f0c729]"
        >
          <span>View Complete Leaderboard</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
        {latestPublishedWeek.winners.map((winner) => {
          const medal = MEDALS[winner.rank];
          return (
            <div
              key={winner.id}
              className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${medal.border}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar
                  name={winner.displayName}
                  avatarUrl={winner.avatarUrl}
                  size="md"
                  rank={winner.rank}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#e2b714]">
                    <span aria-hidden="true">{medal.emoji}</span>
                    <span>{medal.label}</span>
                  </div>
                  <div className="truncate text-sm font-bold text-[#d1d0c5]">
                    {winner.displayName}
                  </div>
                  <div className="truncate text-[11px] font-medium text-[#7ec699]">
                    {winner.prizeTitle}
                  </div>
                </div>
              </div>

              <div className="shrink-0 text-right font-mono tabular-nums">
                <div className="text-lg font-bold text-[#e2b714]">{winner.wpm}</div>
                <div className="text-[11px] text-[#9ea0a6]">{winner.accuracy}% acc</div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
