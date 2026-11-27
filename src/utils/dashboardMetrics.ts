export interface StoredTestRecord {
  id: string;
  userId: string;
  mode: string;
  difficulty: string;
  sessionType?: 'test' | 'practice';
  exerciseTitle?: string;
  durationSeconds: number;
  elapsedSeconds: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  consistency: number;
  createdAt: string;
}

export interface ComputedDashboardStats {
  totalTests: number;
  bestWpm: number;
  avgWpm: number;
  avgAccuracy: number;
  streakDays: number;
  dailyTestsCount: number;
  dailyMinutesPracticed: number;
}

export interface WeeklyDayStat {
  date: string;
  tests: number;
  avgWpm: number;
  avgAccuracy: number;
}

export function computeStreakDays(
  results: Array<{ createdAt: string }>,
  referenceNow: Date = new Date()
): number {
  if (results.length === 0) return 0;
  const dayKeys = new Set(results.map((r) => r.createdAt.slice(0, 10)));
  let streak = 0;

  for (let offset = 0; offset < 365; offset++) {
    const d = new Date(referenceNow.getTime() - offset * 86400000);
    const key = d.toISOString().slice(0, 10);
    if (dayKeys.has(key)) {
      streak++;
    } else if (offset === 0) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function computeDashboardMetrics(
  results: StoredTestRecord[],
  referenceNow: Date = new Date()
): {
  stats: ComputedDashboardStats;
  weeklyPerformance: WeeklyDayStat[];
} {
  const totalTests = results.length;
  const bestWpm = totalTests > 0 ? Math.max(...results.map((r) => r.wpm)) : 0;
  const avgWpm =
    totalTests > 0
      ? Math.round(results.reduce((sum, r) => sum + r.wpm, 0) / totalTests)
      : 0;
  const avgAccuracy =
    totalTests > 0
      ? Math.round(
          (results.reduce((sum, r) => sum + r.accuracy, 0) / totalTests) * 10
        ) / 10
      : 0;

  const todayKey = referenceNow.toISOString().slice(0, 10);
  const todayResults = results.filter((r) => r.createdAt.slice(0, 10) === todayKey);
  const dailyMinutesPracticed = Math.round(
    todayResults.reduce((sum, r) => sum + r.elapsedSeconds, 0) / 60
  );

  const weeklyMap = new Map<string, { tests: number; wpmSum: number; accSum: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(referenceNow.getTime() - i * 86400000)
      .toISOString()
      .slice(0, 10);
    weeklyMap.set(d, { tests: 0, wpmSum: 0, accSum: 0 });
  }

  for (const r of results) {
    const key = r.createdAt.slice(0, 10);
    const bucket = weeklyMap.get(key);
    if (bucket) {
      bucket.tests++;
      bucket.wpmSum += r.wpm;
      bucket.accSum += r.accuracy;
    }
  }

  const weeklyPerformance = Array.from(weeklyMap.entries()).map(([date, bucket]) => ({
    date,
    tests: bucket.tests,
    avgWpm: bucket.tests > 0 ? Math.round(bucket.wpmSum / bucket.tests) : 0,
    avgAccuracy:
      bucket.tests > 0 ? Math.round((bucket.accSum / bucket.tests) * 10) / 10 : 0,
  }));

  return {
    stats: {
      totalTests,
      bestWpm,
      avgWpm,
      avgAccuracy,
      streakDays: computeStreakDays(results, referenceNow),
      dailyTestsCount: todayResults.length,
      dailyMinutesPracticed,
    },
    weeklyPerformance,
  };
}
