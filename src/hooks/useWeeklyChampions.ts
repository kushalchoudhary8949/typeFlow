import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { timestampToIso, useApp } from '../context/AppContext';
import {
  computeHallOfFameSummary,
  computeWeeklyStandings,
  getWeekWindowForDate,
  type HallOfFameChampionSummary,
  type WeekWindowInfo,
  type WeeklyCompetitionRecord,
  type WeeklyCompetitionStatus,
  type WeeklyComputationSummary,
  type WeeklyEntryRecord,
  type WeeklyWinnerRecord,
} from '../utils/weeklyChampions';

export interface PublishedWeekGroup {
  weekId: string;
  weekLabel: string;
  startAt: string;
  endAt: string;
  publishedAt?: string;
  winners: WeeklyWinnerRecord[];
}

export interface UseWeeklyChampionsResult {
  activeWeekWindow: WeekWindowInfo;
  activeCompetition: WeeklyCompetitionRecord | null;
  liveComputation: WeeklyComputationSummary;
  competitions: WeeklyCompetitionRecord[];
  publishedWinners: WeeklyWinnerRecord[];
  publishedWeeks: PublishedWeekGroup[];
  latestPublishedWeek: PublishedWeekGroup | null;
  hallOfFameSummary: HallOfFameChampionSummary[];
  loading: boolean;
}

export function useWeeklyChampions(): UseWeeklyChampionsResult {
  const { weeklySettings } = useApp();

  const [serverWeekWindow, setServerWeekWindow] = useState<WeekWindowInfo | null>(null);
  const [competitions, setCompetitions] = useState<WeeklyCompetitionRecord[]>([]);
  const [activeEntries, setActiveEntries] = useState<WeeklyEntryRecord[]>([]);
  const [publishedWinners, setPublishedWinners] = useState<WeeklyWinnerRecord[]>([]);
  const [loadingComps, setLoadingComps] = useState(true);
  const [loadingWinners, setLoadingWinners] = useState(true);

  const activeWeekWindow = useMemo(() => {
    if (
      serverWeekWindow &&
      serverWeekWindow.timezone === weeklySettings.timezone
    ) {
      return serverWeekWindow;
    }
    return getWeekWindowForDate(new Date(), weeklySettings.timezone);
  }, [serverWeekWindow, weeklySettings.timezone]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/weekly/schedule-status?timezone=${encodeURIComponent(weeklySettings.timezone)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.weekWindow?.weekId) {
          setServerWeekWindow(data.weekWindow as WeekWindowInfo);
        }
      })
      .catch(() => {
        // Fallback to local timezone window calculation
      });
    return () => {
      cancelled = true;
    };
  }, [weeklySettings.timezone]);

  useEffect(() => {
    const unsubComps = onSnapshot(
      collection(db, 'weeklyCompetitions'),
      (snap) => {
        const list: WeeklyCompetitionRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              weekId: String(data.weekId || d.id),
              weekLabel: String(data.weekLabel || d.id),
              timezone: String(data.timezone || 'Asia/Kolkata'),
              startAt: timestampToIso(data.startAt),
              endAt: timestampToIso(data.endAt),
              status: (data.status || 'active') as WeeklyCompetitionStatus,
              minAccuracy: Number(data.minAccuracy ?? 90),
              minTests: Number(data.minTests ?? 3),
              minWpm: Number(data.minWpm ?? 20),
              prize1Title: String(data.prize1Title || ''),
              prize1Description: String(data.prize1Description || ''),
              prize2Title: String(data.prize2Title || ''),
              prize2Description: String(data.prize2Description || ''),
              prize3Title: String(data.prize3Title || ''),
              prize3Description: String(data.prize3Description || ''),
              participantCount: Number(data.participantCount ?? 0),
              qualifiedCount: Number(data.qualifiedCount ?? 0),
              highestWpm: Number(data.highestWpm ?? 0),
              leaderUid: typeof data.leaderUid === 'string' ? data.leaderUid : undefined,
              leaderName: typeof data.leaderName === 'string' ? data.leaderName : undefined,
              rejectionReason:
                typeof data.rejectionReason === 'string' ? data.rejectionReason : undefined,
              publishedAt: data.publishedAt ? timestampToIso(data.publishedAt) : undefined,
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
          .sort((a, b) => (b.weekId > a.weekId ? 1 : b.weekId < a.weekId ? -1 : 0));
        setCompetitions(list);
        setLoadingComps(false);
      },
      () => {
        setLoadingComps(false);
      }
    );

    const winnersQuery = query(
      collection(db, 'weeklyWinners'),
      where('status', '==', 'published')
    );

    const unsubWinners = onSnapshot(
      winnersQuery,
      (snap) => {
        const list: WeeklyWinnerRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            const rankNum = Number(data.rank || 1);
            return {
              id: d.id,
              weekId: String(data.weekId || ''),
              weekLabel: String(data.weekLabel || ''),
              startAt: timestampToIso(data.startAt),
              endAt: timestampToIso(data.endAt),
              rank: (rankNum === 2 ? 2 : rankNum === 3 ? 3 : 1) as 1 | 2 | 3,
              userId: String(data.userId || ''),
              displayName: String(data.displayName || 'HorseTyping Champion'),
              avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : undefined,
              wpm: Number(data.wpm || 0),
              accuracy: Number(data.accuracy || 0),
              totalTests: Number(data.totalTests || 1),
              prizeTitle: String(data.prizeTitle || ''),
              prizeDescription: String(data.prizeDescription || ''),
              achievedAt: timestampToIso(data.achievedAt),
              status: 'published' as const,
              publishedAt: data.publishedAt ? timestampToIso(data.publishedAt) : undefined,
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
          .sort((a, b) =>
            b.weekId !== a.weekId ? (b.weekId > a.weekId ? 1 : -1) : a.rank - b.rank
          );
        setPublishedWinners(list);
        setLoadingWinners(false);
      },
      () => {
        setLoadingWinners(false);
      }
    );

    return () => {
      unsubComps();
      unsubWinners();
    };
  }, []);

  useEffect(() => {
    const unsubEntries = onSnapshot(
      collection(db, 'weeklyCompetitions', activeWeekWindow.weekId, 'entries'),
      (snap) => {
        const list: WeeklyEntryRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid || d.id),
            weekId: String(data.weekId || activeWeekWindow.weekId),
            displayName: String(data.displayName || 'HorseTyping Typist'),
            avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : undefined,
            bestWpm: Number(data.bestWpm || 0),
            bestAccuracy: Number(data.bestAccuracy || 0),
            bestRawWpm: Number(data.bestRawWpm || 0),
            bestConsistency: Number(data.bestConsistency || 0),
            bestResultId: String(data.bestResultId || ''),
            achievedAt: timestampToIso(data.achievedAt),
            validTestsCount: Number(data.validTestsCount || 1),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
        setActiveEntries(list);
      },
      () => {
        setActiveEntries([]);
      }
    );
    return () => unsubEntries();
  }, [activeWeekWindow.weekId]);

  const activeCompetition = useMemo(
    () => competitions.find((c) => c.weekId === activeWeekWindow.weekId) ?? null,
    [competitions, activeWeekWindow.weekId]
  );

  const liveComputation = useMemo(() => {
    return computeWeeklyStandings({
      weekId: activeWeekWindow.weekId,
      startAtIso: activeWeekWindow.startAtIso,
      endAtIso: activeWeekWindow.endAtIso,
      config: {
        minAccuracy: weeklySettings.minAccuracy,
        minTests: weeklySettings.minTests,
        minWpm: weeklySettings.minWpm,
      },
      users: [],
      results: [],
      fallbackEntries: activeEntries,
    });
  }, [activeWeekWindow, weeklySettings, activeEntries]);

  const publishedWeeks = useMemo<PublishedWeekGroup[]>(() => {
    const byWeek = new Map<string, PublishedWeekGroup>();
    for (const w of publishedWinners) {
      if (w.status !== 'published') continue;
      let group = byWeek.get(w.weekId);
      if (!group) {
        group = {
          weekId: w.weekId,
          weekLabel: w.weekLabel,
          startAt: w.startAt,
          endAt: w.endAt,
          publishedAt: w.publishedAt,
          winners: [],
        };
        byWeek.set(w.weekId, group);
      }
      group.winners.push(w);
    }
    return Array.from(byWeek.values())
      .map((g) => ({
        ...g,
        winners: [...g.winners].sort((a, b) => a.rank - b.rank),
      }))
      .sort((a, b) => (b.weekId > a.weekId ? 1 : b.weekId < a.weekId ? -1 : 0));
  }, [publishedWinners]);

  const latestPublishedWeek = publishedWeeks[0] ?? null;

  const hallOfFameSummary = useMemo(
    () => computeHallOfFameSummary(publishedWinners),
    [publishedWinners]
  );

  return {
    activeWeekWindow,
    activeCompetition,
    liveComputation,
    competitions,
    publishedWinners,
    publishedWeeks,
    latestPublishedWeek,
    hallOfFameSummary,
    loading: loadingComps || loadingWinners,
  };
}
