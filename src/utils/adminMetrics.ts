import type { StoredTestRecord } from './dashboardMetrics';

export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'inactive' | 'suspended';
export type DateRangePreset = 'today' | '7d' | '30d' | '90d' | 'all';

export type ActivityEventType =
  | 'register'
  | 'login'
  | 'test_completed'
  | 'practice_completed'
  | 'profile_updated';

export type AuditActionType =
  | 'user_suspended'
  | 'user_reactivated'
  | 'user_deleted'
  | 'role_updated'
  | 'settings_updated'
  | 'report_exported'
  | 'weekly_settings_updated'
  | 'weekly_winners_calculated'
  | 'weekly_winners_approved'
  | 'weekly_winners_rejected'
  | 'weekly_winners_published';

export interface AdminUserRecord {
  uid: string;
  name: string;
  email: string;
  avatarUrl?: string;
  dailyGoalWpm: number;
  dailyGoalMinutes: number;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
  lastActiveAt: string;
  totalTests: number;
  totalPracticeSessions: number;
  totalPracticeSeconds: number;
  avgWpm: number;
  bestWpm: number;
  avgAccuracy: number;
}

export interface AdminActivityEvent {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  eventType: ActivityEventType;
  wpm?: number;
  accuracy?: number;
  mode?: string;
  exerciseTitle?: string;
  createdAt: string;
}

export interface AdminAuditLogEntry {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: AuditActionType;
  targetUserId?: string;
  targetEmail?: string;
  details: string;
  createdAt: string;
}

export interface PlatformAdminSettings {
  inactivityThresholdDays: number;
  liveOnlineWindowMinutes: number;
  allowNewRegistrations: boolean;
  maintenanceBanner: string;
  defaultGoalWpm: number;
  defaultGoalMinutes: number;
  updatedByUid?: string;
  updatedByEmail?: string;
  updatedAt?: string;
}

export const DEFAULT_PLATFORM_ADMIN_SETTINGS: PlatformAdminSettings = {
  inactivityThresholdDays: 14,
  liveOnlineWindowMinutes: 15,
  allowNewRegistrations: true,
  maintenanceBanner: '',
  defaultGoalWpm: 60,
  defaultGoalMinutes: 15,
};

export interface EnrichedAdminUser extends AdminUserRecord {
  effectiveStatus: UserStatus;
  totalSessions: number;
  isCurrentlyOnline: boolean;
}

export interface AdminOverviewStats {
  totalUsers: number;
  activeUsers: number;
  currentlyOnlineUsers: number;
  suspendedUsers: number;
  newUsersToday: number;
  newUsersThisWeek: number;
  totalTypingTests: number;
  totalPracticeSessions: number;
  avgWpm: number;
  avgAccuracy: number;
}

export type UserSortField =
  | 'avgWpm'
  | 'bestWpm'
  | 'avgAccuracy'
  | 'lastActiveAt'
  | 'createdAt'
  | 'totalTests';

export interface UserFilterOptions {
  search: string;
  status: 'all' | UserStatus;
  datePreset: DateRangePreset;
  sortBy: UserSortField;
  sortDir: 'asc' | 'desc';
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  count: number;
  secondaryCount?: number;
}

export interface BucketDistributionPoint {
  label: string;
  count: number;
  percentage: number;
}

export interface RetentionCohortPoint {
  label: string;
  cohortSize: number;
  retainedUsers: number;
  rate: number;
}

export interface TopActiveUserPoint {
  uid: string;
  name: string;
  email: string;
  totalSessions: number;
  avgWpm: number;
  avgAccuracy: number;
  totalPracticeSeconds: number;
}

export interface AdminAnalyticsBundle {
  dailyRegistrations: DailySeriesPoint[];
  monthlyRegistrations: DailySeriesPoint[];
  dailyActiveUsers: DailySeriesPoint[];
  weeklyActiveUsers: DailySeriesPoint[];
  testsOverTime: DailySeriesPoint[];
  wpmDistribution: BucketDistributionPoint[];
  accuracyDistribution: BucketDistributionPoint[];
  mostActiveUsers: TopActiveUserPoint[];
  retentionTrends: RetentionCohortPoint[];
}

export function isPracticeResult(record: Pick<StoredTestRecord, 'sessionType' | 'id'>): boolean {
  if (record.sessionType === 'practice') return true;
  if (record.sessionType === 'test') return false;
  return record.id.startsWith('practice-');
}

export function deriveEffectiveStatus(
  user: AdminUserRecord,
  inactivityThresholdDays = 14,
  referenceNow: Date = new Date()
): UserStatus {
  if (user.status === 'suspended') return 'suspended';
  const lastActiveMs = Date.parse(user.lastActiveAt || user.updatedAt || user.createdAt);
  if (!Number.isFinite(lastActiveMs)) return user.status || 'active';
  const thresholdMs = Math.max(1, inactivityThresholdDays) * 86400000;
  if (referenceNow.getTime() - lastActiveMs > thresholdMs) {
    return 'inactive';
  }
  return user.status === 'inactive' ? 'inactive' : 'active';
}

export function enrichAdminUsers(
  users: AdminUserRecord[],
  results: StoredTestRecord[],
  settings: Pick<PlatformAdminSettings, 'inactivityThresholdDays' | 'liveOnlineWindowMinutes'> = DEFAULT_PLATFORM_ADMIN_SETTINGS,
  referenceNow: Date = new Date()
): EnrichedAdminUser[] {
  const resultsByUser = new Map<string, StoredTestRecord[]>();
  for (const r of results) {
    const existing = resultsByUser.get(r.userId);
    if (existing) {
      existing.push(r);
    } else {
      resultsByUser.set(r.userId, [r]);
    }
  }

  const onlineWindowMs = Math.max(1, settings.liveOnlineWindowMinutes) * 60000;

  return users.map((u) => {
    const userResults = resultsByUser.get(u.uid) || [];
    const hasSubResults = userResults.length > 0;

    let testsCount = 0;
    let practiceCount = 0;
    let totalSeconds = 0;
    let wpmSum = 0;
    let accSum = 0;
    let bestWpm = 0;
    let latestResultIso = '';

    for (const r of userResults) {
      if (isPracticeResult(r)) {
        practiceCount++;
      } else {
        testsCount++;
      }
      totalSeconds += Number(r.elapsedSeconds || 0);
      wpmSum += Number(r.wpm || 0);
      accSum += Number(r.accuracy || 0);
      if (r.wpm > bestWpm) bestWpm = r.wpm;
      if (!latestResultIso || r.createdAt > latestResultIso) {
        latestResultIso = r.createdAt;
      }
    }

    const totalTests = hasSubResults ? testsCount : Number(u.totalTests || 0);
    const totalPracticeSessions = hasSubResults
      ? practiceCount
      : Number(u.totalPracticeSessions || 0);
    const totalSessions = totalTests + totalPracticeSessions;
    const totalPracticeSeconds = hasSubResults
      ? Math.round(totalSeconds)
      : Number(u.totalPracticeSeconds || 0);
    const avgWpm = hasSubResults
      ? Math.round(wpmSum / userResults.length)
      : Number(u.avgWpm || 0);
    const avgAccuracy = hasSubResults
      ? Math.round((accSum / userResults.length) * 10) / 10
      : Number(u.avgAccuracy || 0);
    const resolvedBestWpm = hasSubResults ? bestWpm : Number(u.bestWpm || 0);

    const lastActiveAt =
      latestResultIso && (!u.lastActiveAt || latestResultIso > u.lastActiveAt)
        ? latestResultIso
        : u.lastActiveAt || u.updatedAt || u.createdAt;

    const merged: AdminUserRecord = {
      ...u,
      lastActiveAt,
      totalTests,
      totalPracticeSessions,
      totalPracticeSeconds,
      avgWpm,
      bestWpm: resolvedBestWpm,
      avgAccuracy,
    };

    const effectiveStatus = deriveEffectiveStatus(
      merged,
      settings.inactivityThresholdDays,
      referenceNow
    );
    const activeMs = Date.parse(lastActiveAt);
    const isCurrentlyOnline =
      effectiveStatus !== 'suspended' &&
      Number.isFinite(activeMs) &&
      referenceNow.getTime() - activeMs <= onlineWindowMs;

    return {
      ...merged,
      effectiveStatus,
      totalSessions,
      isCurrentlyOnline,
    };
  });
}

export function computeAdminOverviewStats(
  users: EnrichedAdminUser[],
  results: StoredTestRecord[],
  referenceNow: Date = new Date()
): AdminOverviewStats {
  const todayKey = referenceNow.toISOString().slice(0, 10);
  const weekCutoffMs = referenceNow.getTime() - 7 * 86400000;

  let activeUsers = 0;
  let currentlyOnlineUsers = 0;
  let suspendedUsers = 0;
  let newUsersToday = 0;
  let newUsersThisWeek = 0;

  for (const u of users) {
    if (u.effectiveStatus === 'active') activeUsers++;
    if (u.effectiveStatus === 'suspended') suspendedUsers++;
    if (u.isCurrentlyOnline) currentlyOnlineUsers++;
    if (u.createdAt.slice(0, 10) === todayKey) newUsersToday++;
    const createdMs = Date.parse(u.createdAt);
    if (Number.isFinite(createdMs) && createdMs >= weekCutoffMs) {
      newUsersThisWeek++;
    }
  }

  let totalTypingTests = 0;
  let totalPracticeSessions = 0;
  let wpmSum = 0;
  let accSum = 0;

  for (const r of results) {
    if (isPracticeResult(r)) {
      totalPracticeSessions++;
    } else {
      totalTypingTests++;
    }
    wpmSum += Number(r.wpm || 0);
    accSum += Number(r.accuracy || 0);
  }

  // Fallback to aggregated user totals if subcollection array is empty
  if (results.length === 0 && users.length > 0) {
    for (const u of users) {
      totalTypingTests += u.totalTests;
      totalPracticeSessions += u.totalPracticeSessions;
    }
    const usersWithSpeed = users.filter((u) => u.totalSessions > 0);
    const avgWpm =
      usersWithSpeed.length > 0
        ? Math.round(
            usersWithSpeed.reduce((sum, u) => sum + u.avgWpm, 0) / usersWithSpeed.length
          )
        : 0;
    const avgAccuracy =
      usersWithSpeed.length > 0
        ? Math.round(
            (usersWithSpeed.reduce((sum, u) => sum + u.avgAccuracy, 0) / usersWithSpeed.length) *
              10
          ) / 10
        : 0;

    return {
      totalUsers: users.length,
      activeUsers,
      currentlyOnlineUsers,
      suspendedUsers,
      newUsersToday,
      newUsersThisWeek,
      totalTypingTests,
      totalPracticeSessions,
      avgWpm,
      avgAccuracy,
    };
  }

  const totalSessions = results.length;
  return {
    totalUsers: users.length,
    activeUsers,
    currentlyOnlineUsers,
    suspendedUsers,
    newUsersToday,
    newUsersThisWeek,
    totalTypingTests,
    totalPracticeSessions,
    avgWpm: totalSessions > 0 ? Math.round(wpmSum / totalSessions) : 0,
    avgAccuracy: totalSessions > 0 ? Math.round((accSum / totalSessions) * 10) / 10 : 0,
  };
}

export function isWithinDatePreset(
  isoTimestamp: string,
  preset: DateRangePreset,
  referenceNow: Date = new Date()
): boolean {
  if (preset === 'all') return true;
  const ts = Date.parse(isoTimestamp);
  if (!Number.isFinite(ts)) return false;
  if (preset === 'today') {
    return isoTimestamp.slice(0, 10) === referenceNow.toISOString().slice(0, 10);
  }
  const days = preset === '7d' ? 7 : preset === '30d' ? 30 : 90;
  return ts >= referenceNow.getTime() - days * 86400000;
}

export function filterAndSortAdminUsers(
  users: EnrichedAdminUser[],
  filters: UserFilterOptions,
  referenceNow: Date = new Date()
): EnrichedAdminUser[] {
  const q = filters.search.trim().toLowerCase();

  const filtered = users.filter((u) => {
    if (q) {
      const hay = `${u.name} ${u.email} ${u.uid}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.status !== 'all' && u.effectiveStatus !== filters.status) {
      return false;
    }
    if (!isWithinDatePreset(u.createdAt, filters.datePreset, referenceNow)) {
      return false;
    }
    return true;
  });

  const dir = filters.sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'avgWpm':
        return (a.avgWpm - b.avgWpm) * dir;
      case 'bestWpm':
        return (a.bestWpm - b.bestWpm) * dir;
      case 'avgAccuracy':
        return (a.avgAccuracy - b.avgAccuracy) * dir;
      case 'totalTests':
        return (a.totalSessions - b.totalSessions) * dir;
      case 'createdAt':
        return (Date.parse(a.createdAt) - Date.parse(b.createdAt)) * dir;
      case 'lastActiveAt':
      default:
        return (Date.parse(a.lastActiveAt) - Date.parse(b.lastActiveAt)) * dir;
    }
  });
}

function getIsoWeekKey(date: Date): string {
  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function computeAdminAnalytics(
  users: EnrichedAdminUser[],
  results: StoredTestRecord[],
  events: AdminActivityEvent[],
  preset: DateRangePreset,
  referenceNow: Date = new Date()
): AdminAnalyticsBundle {
  const windowDays =
    preset === 'today' ? 1 : preset === '7d' ? 7 : preset === '30d' ? 30 : preset === '90d' ? 90 : 30;

  const filteredUsers = users.filter((u) => isWithinDatePreset(u.createdAt, preset, referenceNow));
  const filteredResults = results.filter((r) => isWithinDatePreset(r.createdAt, preset, referenceNow));
  const filteredEvents = events.filter((e) => isWithinDatePreset(e.createdAt, preset, referenceNow));

  // Build ordered day keys covering the window
  const dayKeys: string[] = [];
  for (let i = windowDays - 1; i >= 0; i--) {
    const d = new Date(referenceNow.getTime() - i * 86400000).toISOString().slice(0, 10);
    dayKeys.push(d);
  }

  const regByDay = new Map<string, number>(dayKeys.map((k) => [k, 0]));
  for (const u of filteredUsers) {
    const key = u.createdAt.slice(0, 10);
    if (regByDay.has(key)) {
      regByDay.set(key, (regByDay.get(key) || 0) + 1);
    }
  }
  const dailyRegistrations: DailySeriesPoint[] = dayKeys.map((d) => ({
    date: d,
    label: d.slice(5),
    count: regByDay.get(d) || 0,
  }));

  // Monthly registrations (last 6 months covering available data)
  const monthKeys: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(referenceNow.getUTCFullYear(), referenceNow.getUTCMonth() - i, 1));
    monthKeys.push(d.toISOString().slice(0, 7));
  }
  const regByMonth = new Map<string, number>(monthKeys.map((m) => [m, 0]));
  for (const u of users) {
    const mKey = u.createdAt.slice(0, 7);
    if (regByMonth.has(mKey)) {
      regByMonth.set(mKey, (regByMonth.get(mKey) || 0) + 1);
    }
  }
  const monthlyRegistrations: DailySeriesPoint[] = monthKeys.map((m) => ({
    date: m,
    label: m,
    count: regByMonth.get(m) || 0,
  }));

  // DAU & Tests over time
  const dauMap = new Map<string, Set<string>>(dayKeys.map((k) => [k, new Set()]));
  const testsDayMap = new Map<string, { tests: number; practice: number }>(
    dayKeys.map((k) => [k, { tests: 0, practice: 0 }])
  );

  for (const r of filteredResults) {
    const day = r.createdAt.slice(0, 10);
    dauMap.get(day)?.add(r.userId);
    const bucket = testsDayMap.get(day);
    if (bucket) {
      if (isPracticeResult(r)) bucket.practice++;
      else bucket.tests++;
    }
  }
  for (const e of filteredEvents) {
    const day = e.createdAt.slice(0, 10);
    dauMap.get(day)?.add(e.userId);
  }
  for (const u of users) {
    const activeDay = (u.lastActiveAt || '').slice(0, 10);
    dauMap.get(activeDay)?.add(u.uid);
  }

  const dailyActiveUsers: DailySeriesPoint[] = dayKeys.map((d) => ({
    date: d,
    label: d.slice(5),
    count: dauMap.get(d)?.size || 0,
  }));

  const testsOverTime: DailySeriesPoint[] = dayKeys.map((d) => {
    const b = testsDayMap.get(d) || { tests: 0, practice: 0 };
    return {
      date: d,
      label: d.slice(5),
      count: b.tests,
      secondaryCount: b.practice,
    };
  });

  // WAU (last 8 ISO weeks)
  const weekKeys: string[] = [];
  for (let i = 7; i >= 0; i--) {
    const wk = getIsoWeekKey(new Date(referenceNow.getTime() - i * 7 * 86400000));
    if (!weekKeys.includes(wk)) weekKeys.push(wk);
  }
  const wauMap = new Map<string, Set<string>>(weekKeys.map((w) => [w, new Set()]));
  for (const r of results) {
    const d = new Date(r.createdAt);
    if (Number.isFinite(d.getTime())) {
      wauMap.get(getIsoWeekKey(d))?.add(r.userId);
    }
  }
  for (const e of events) {
    const d = new Date(e.createdAt);
    if (Number.isFinite(d.getTime())) {
      wauMap.get(getIsoWeekKey(d))?.add(e.userId);
    }
  }
  const weeklyActiveUsers: DailySeriesPoint[] = weekKeys.map((wk) => ({
    date: wk,
    label: wk,
    count: wauMap.get(wk)?.size || 0,
  }));

  // WPM distribution
  const wpmBuckets = [
    { label: '0–29', min: 0, max: 29, count: 0 },
    { label: '30–49', min: 30, max: 49, count: 0 },
    { label: '50–69', min: 50, max: 69, count: 0 },
    { label: '70–89', min: 70, max: 89, count: 0 },
    { label: '90–119', min: 90, max: 119, count: 0 },
    { label: '120+', min: 120, max: 999, count: 0 },
  ];
  for (const r of filteredResults) {
    const bucket = wpmBuckets.find((b) => r.wpm >= b.min && r.wpm <= b.max);
    if (bucket) bucket.count++;
  }
  const totalRes = Math.max(1, filteredResults.length);
  const wpmDistribution: BucketDistributionPoint[] = wpmBuckets.map((b) => ({
    label: `${b.label} WPM`,
    count: b.count,
    percentage: filteredResults.length > 0 ? Math.round((b.count / totalRes) * 100) : 0,
  }));

  // Accuracy distribution
  const accBuckets = [
    { label: '< 85%', min: 0, max: 84.99, count: 0 },
    { label: '85–89%', min: 85, max: 89.99, count: 0 },
    { label: '90–94%', min: 90, max: 94.99, count: 0 },
    { label: '95–97%', min: 95, max: 97.99, count: 0 },
    { label: '98–100%', min: 98, max: 100, count: 0 },
  ];
  for (const r of filteredResults) {
    const bucket = accBuckets.find((b) => r.accuracy >= b.min && r.accuracy <= b.max);
    if (bucket) bucket.count++;
  }
  const accuracyDistribution: BucketDistributionPoint[] = accBuckets.map((b) => ({
    label: b.label,
    count: b.count,
    percentage: filteredResults.length > 0 ? Math.round((b.count / totalRes) * 100) : 0,
  }));

  // Most active users within selected window (or overall if 'all')
  const userWindowStats = new Map<
    string,
    { count: number; wpmSum: number; accSum: number; seconds: number }
  >();
  for (const r of filteredResults) {
    const cur = userWindowStats.get(r.userId) || { count: 0, wpmSum: 0, accSum: 0, seconds: 0 };
    cur.count++;
    cur.wpmSum += r.wpm;
    cur.accSum += r.accuracy;
    cur.seconds += r.elapsedSeconds;
    userWindowStats.set(r.userId, cur);
  }
  const mostActiveUsers: TopActiveUserPoint[] = users
    .map((u) => {
      const wStat = userWindowStats.get(u.uid);
      const count = wStat ? wStat.count : preset === 'all' ? u.totalSessions : 0;
      return {
        uid: u.uid,
        name: u.name,
        email: u.email,
        totalSessions: count,
        avgWpm: wStat ? Math.round(wStat.wpmSum / wStat.count) : u.avgWpm,
        avgAccuracy: wStat ? Math.round((wStat.accSum / wStat.count) * 10) / 10 : u.avgAccuracy,
        totalPracticeSeconds: wStat ? Math.round(wStat.seconds) : u.totalPracticeSeconds,
      };
    })
    .filter((u) => u.totalSessions > 0)
    .sort((a, b) => b.totalSessions - a.totalSessions || b.avgWpm - a.avgWpm)
    .slice(0, 8);

  // User Retention Trends (Day 1, Day 7, Day 30 returning users based on real timestamps)
  const retentionWindows = [
    { label: 'Day 1+ Return', daysAfterSignup: 1 },
    { label: 'Day 7+ Return', daysAfterSignup: 7 },
    { label: 'Day 30+ Return', daysAfterSignup: 30 },
  ];
  const retentionTrends: RetentionCohortPoint[] = retentionWindows.map((win) => {
    const eligible = users.filter((u) => {
      const cMs = Date.parse(u.createdAt);
      return Number.isFinite(cMs) && referenceNow.getTime() - cMs >= win.daysAfterSignup * 86400000;
    });
    const retained = eligible.filter((u) => {
      const cMs = Date.parse(u.createdAt);
      const aMs = Date.parse(u.lastActiveAt || u.lastLoginAt || u.createdAt);
      return Number.isFinite(aMs) && aMs - cMs >= win.daysAfterSignup * 86400000;
    });
    return {
      label: win.label,
      cohortSize: eligible.length,
      retainedUsers: retained.length,
      rate: eligible.length > 0 ? Math.round((retained.length / eligible.length) * 100) : 0,
    };
  });

  return {
    dailyRegistrations,
    monthlyRegistrations,
    dailyActiveUsers,
    weeklyActiveUsers,
    testsOverTime,
    wpmDistribution,
    accuracyDistribution,
    mostActiveUsers,
    retentionTrends,
  };
}

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export function buildUsersCsv(users: EnrichedAdminUser[]): string {
  const headers = [
    'User ID',
    'Full Name',
    'Email',
    'Role',
    'Status',
    'Registration Date',
    'Last Active',
    'Total Tests',
    'Practice Sessions',
    'Average WPM',
    'Best WPM',
    'Accuracy (%)',
    'Total Practice Minutes',
  ];
  const rows = users.map((u) =>
    [
      u.uid,
      u.name,
      u.email,
      u.role,
      u.effectiveStatus,
      u.createdAt,
      u.lastActiveAt,
      u.totalTests,
      u.totalPracticeSessions,
      u.avgWpm,
      u.bestWpm,
      u.avgAccuracy,
      Math.round(u.totalPracticeSeconds / 60),
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function buildTestReportCsv(
  results: StoredTestRecord[],
  usersById: Map<string, AdminUserRecord>
): string {
  const headers = [
    'Result ID',
    'User ID',
    'User Name',
    'User Email',
    'Session Type',
    'Mode',
    'Difficulty',
    'WPM',
    'Raw WPM',
    'Accuracy (%)',
    'Consistency (%)',
    'Elapsed Seconds',
    'Completed At',
  ];
  const rows = results.map((r) => {
    const user = usersById.get(r.userId);
    return [
      r.id,
      r.userId,
      user?.name || 'Unknown',
      user?.email || '',
      isPracticeResult(r) ? 'practice' : 'test',
      r.mode,
      r.difficulty,
      r.wpm,
      r.rawWpm,
      r.accuracy,
      r.consistency,
      r.elapsedSeconds,
      r.createdAt,
    ]
      .map(escapeCsvCell)
      .join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export function formatDurationCompact(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  if (safe < 60) return `${safe}s`;
  const mins = Math.floor(safe / 60);
  if (mins < 60) return `${mins}m ${safe % 60}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}
