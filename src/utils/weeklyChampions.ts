import type { StoredTestRecord } from './dashboardMetrics';
import type { AdminUserRecord } from './adminMetrics';

export type WeeklyCompetitionStatus =
  | 'active'
  | 'pending_approval'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'disabled';

export interface WeeklyRewardsConfig {
  enabled: boolean;
  timezone: string;
  minAccuracy: number;
  minTests: number;
  minWpm: number;
  prize1Title: string;
  prize1Description: string;
  prize2Title: string;
  prize2Description: string;
  prize3Title: string;
  prize3Description: string;
  updatedByUid?: string;
  updatedByEmail?: string;
  updatedAt?: string;
}

export const SUPPORTED_WEEKLY_TIMEZONES = [
  { id: 'Asia/Kolkata', label: 'India Standard Time (IST / Asia/Kolkata)' },
  { id: 'UTC', label: 'Coordinated Universal Time (UTC)' },
  { id: 'America/New_York', label: 'US Eastern Time (America/New_York)' },
  { id: 'America/Los_Angeles', label: 'US Pacific Time (America/Los_Angeles)' },
  { id: 'Europe/London', label: 'UK Time (Europe/London)' },
];

export const DEFAULT_WEEKLY_REWARDS_CONFIG: WeeklyRewardsConfig = {
  enabled: true,
  timezone: 'Asia/Kolkata',
  minAccuracy: 90,
  minTests: 3,
  minWpm: 20,
  prize1Title: '₹500 Cash Reward',
  prize1Description: 'Weekly 1st Place Champion cash prize & permanent Hall of Fame badge.',
  prize2Title: '₹300 Cash Reward',
  prize2Description: 'Weekly 2nd Place Runner Up cash prize & leaderboard recognition.',
  prize3Title: '₹200 Cash Reward',
  prize3Description: 'Weekly 3rd Place podium finish cash prize & leaderboard recognition.',
};

export interface WeekWindowInfo {
  weekId: string;
  weekLabel: string;
  timezone: string;
  startAtIso: string;
  endAtIso: string;
  startAtMs: number;
  endAtMs: number;
  previousWeekId: string;
}

export interface WeeklyEntryRecord {
  uid: string;
  weekId: string;
  displayName: string;
  avatarUrl?: string;
  bestWpm: number;
  bestAccuracy: number;
  bestRawWpm: number;
  bestConsistency: number;
  bestResultId: string;
  achievedAt: string;
  validTestsCount: number;
  updatedAt: string;
}

export interface WeeklyWinnerRecord {
  id: string;
  weekId: string;
  weekLabel: string;
  startAt: string;
  endAt: string;
  rank: 1 | 2 | 3;
  userId: string;
  displayName: string;
  avatarUrl?: string;
  wpm: number;
  accuracy: number;
  totalTests: number;
  prizeTitle: string;
  prizeDescription: string;
  achievedAt: string;
  status: 'pending_approval' | 'approved' | 'published' | 'rejected';
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyCompetitionRecord {
  weekId: string;
  weekLabel: string;
  timezone: string;
  startAt: string;
  endAt: string;
  status: WeeklyCompetitionStatus;
  minAccuracy: number;
  minTests: number;
  minWpm: number;
  prize1Title: string;
  prize1Description: string;
  prize2Title: string;
  prize2Description: string;
  prize3Title: string;
  prize3Description: string;
  participantCount: number;
  qualifiedCount: number;
  highestWpm: number;
  leaderUid?: string;
  leaderName?: string;
  rejectionReason?: string;
  approvedByUid?: string;
  approvedByEmail?: string;
  publishedByUid?: string;
  publishedByEmail?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserNotificationRecord {
  id: string;
  userId: string;
  weekId: string;
  weekLabel: string;
  rank: 1 | 2 | 3;
  prizeTitle: string;
  prizeDescription: string;
  wpm: number;
  accuracy: number;
  title: string;
  message: string;
  linkPath: string;
  read: boolean;
  createdAt: string;
  readAt?: string;
}

export interface WeeklyLeaderboardRow {
  rank: number | null;
  uid: string;
  displayName: string;
  avatarUrl?: string;
  bestWpm: number;
  bestAccuracy: number;
  bestRawWpm: number;
  bestConsistency: number;
  bestResultId: string;
  validTestsCount: number;
  totalAttemptsThisWeek: number;
  achievedAt: string;
  achievedAtMs: number;
  qualified: boolean;
  disqualificationReason?: string;
}

export interface WeeklyComputationSummary {
  weekId: string;
  totalParticipants: number;
  qualifiedParticipants: number;
  highestWpm: number;
  leader: WeeklyLeaderboardRow | null;
  top3: WeeklyLeaderboardRow[];
  standings: WeeklyLeaderboardRow[];
  ineligible: WeeklyLeaderboardRow[];
  ignoredResultsCount: number;
}

export interface HallOfFameChampionSummary {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  victories: number;
  firstPlaceCount: number;
  podiumCount: number;
  bestWpm: number;
  bestAccuracy: number;
  latestWeekLabel: string;
}

export interface WeeklyAdminAnalyticsStats {
  totalWeeklyParticipants: number;
  qualifiedParticipants: number;
  currentHighestWpm: number;
  currentFirstPlaceName: string;
  currentFirstPlaceWpm: number;
  totalPrizesAwardedCount: number;
  currentWeekStatus: WeeklyCompetitionStatus;
  previousWinnersSummary: string;
}

export interface ServerScoreValidationInput {
  mode: string;
  difficulty: string;
  sessionType?: 'test' | 'practice';
  durationSeconds: number;
  elapsedSeconds: number;
  targetText: string;
  typedText: string;
  keystrokeCorrect: number;
  keystrokeTotal: number;
  samples?: Array<{ second: number; wpm: number; rawWpm: number; errors: number }>;
}

export interface ServerScoreValidationResult {
  validForWeekly: boolean;
  rejectionReason?: string;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  consistency: number;
  elapsedSeconds: number;
  validatedAtIso: string;
}

export function sanitizeAvatarUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function getUserInitials(name: string): string {
  const cleaned = (name || 'TF').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function normalizeTimezone(tz: string | undefined): string {
  const candidate = (tz || 'Asia/Kolkata').trim();
  try {
    Intl.DateTimeFormat('en-US', { timeZone: candidate });
    return candidate;
  } catch {
    return 'UTC';
  }
}

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekdayIndex: number; // 0 = Sun ... 6 = Sat
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function getZonedParts(date: Date, timeZone: string): ZonedParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const byType: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') byType[p.type] = p.value;
  }
  const hour = Number(byType.hour === '24' ? '0' : byType.hour || '0');
  return {
    year: Number(byType.year),
    month: Number(byType.month),
    day: Number(byType.day),
    hour,
    minute: Number(byType.minute),
    second: Number(byType.second),
    weekdayIndex: WEEKDAY_MAP[byType.weekday] ?? 1,
  };
}

/**
 * Resolves a local wall-clock timestamp (year, month, day, h, m, s, ms) in `timeZone`
 * to an exact UTC epoch millisecond instant using iterative offset convergence.
 */
function zonedWallClockToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  ms: number,
  timeZone: string
): number {
  let guessUtc = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  for (let i = 0; i < 3; i++) {
    const actual = getZonedParts(new Date(guessUtc), timeZone);
    const actualAsUtc = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
      actual.second,
      ms
    );
    const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, second, ms);
    const diff = targetAsUtc - actualAsUtc;
    if (diff === 0) break;
    guessUtc += diff;
  }
  return guessUtc;
}

function getIsoWeekIdFromCalendarDate(year: number, month: number, day: number): string {
  const tmp = new Date(Date.UTC(year, month - 1, day));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function formatShortDateUtc(year: number, month: number, day: number): string {
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Returns the Monday 00:00:00.000 to Sunday 23:59:59.999 competition window
 * containing `referenceDate` in the configured IANA timezone.
 */
export function getWeekWindowForDate(
  referenceDate: Date = new Date(),
  rawTimezone = 'Asia/Kolkata'
): WeekWindowInfo {
  const timezone = normalizeTimezone(rawTimezone);
  const local = getZonedParts(referenceDate, timezone);

  // Days since Monday (Mon=0, Tue=1, ..., Sun=6)
  const daysSinceMonday = (local.weekdayIndex + 6) % 7;

  const mondayCalendar = new Date(Date.UTC(local.year, local.month - 1, local.day - daysSinceMonday));
  const monY = mondayCalendar.getUTCFullYear();
  const monM = mondayCalendar.getUTCMonth() + 1;
  const monD = mondayCalendar.getUTCDate();

  const sundayCalendar = new Date(Date.UTC(monY, monM - 1, monD + 6));
  const sunY = sundayCalendar.getUTCFullYear();
  const sunM = sundayCalendar.getUTCMonth() + 1;
  const sunD = sundayCalendar.getUTCDate();

  const prevMondayCalendar = new Date(Date.UTC(monY, monM - 1, monD - 7));
  const previousWeekId = getIsoWeekIdFromCalendarDate(
    prevMondayCalendar.getUTCFullYear(),
    prevMondayCalendar.getUTCMonth() + 1,
    prevMondayCalendar.getUTCDate()
  );

  const startAtMs = zonedWallClockToUtcMs(monY, monM, monD, 0, 0, 0, 0, timezone);
  const endAtMs = zonedWallClockToUtcMs(sunY, sunM, sunD, 23, 59, 59, 999, timezone);
  const weekId = getIsoWeekIdFromCalendarDate(monY, monM, monD);
  const weekLabel = `${formatShortDateUtc(monY, monM, monD)} – ${formatShortDateUtc(sunY, sunM, sunD)}`;

  return {
    weekId,
    weekLabel,
    timezone,
    startAtIso: new Date(startAtMs).toISOString(),
    endAtIso: new Date(endAtMs).toISOString(),
    startAtMs,
    endAtMs,
    previousWeekId,
  };
}

/**
 * Deterministically derives a WeekWindowInfo directly from an ISO `YYYY-Www` weekId.
 */
export function getWeekWindowFromWeekId(
  weekId: string,
  rawTimezone = 'Asia/Kolkata'
): WeekWindowInfo | null {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekId.trim());
  if (!match) return null;
  const isoYear = Number(match[1]);
  const isoWeek = Number(match[2]);
  if (isoWeek < 1 || isoWeek > 53) return null;

  // Jan 4 is always in ISO week 1; compute Monday of ISO week 1 then add (isoWeek - 1) * 7 days
  const jan4 = new Date(Date.UTC(isoYear, 0, 4));
  const jan4IsoDay = jan4.getUTCDay() || 7;
  const week1Monday = new Date(Date.UTC(isoYear, 0, 4 - (jan4IsoDay - 1)));
  const targetMonday = new Date(week1Monday.getTime() + (isoWeek - 1) * 7 * 86400000);

  const timezone = normalizeTimezone(rawTimezone);
  const noonUtcMs = zonedWallClockToUtcMs(
    targetMonday.getUTCFullYear(),
    targetMonday.getUTCMonth() + 1,
    targetMonday.getUTCDate(),
    12,
    0,
    0,
    0,
    timezone
  );
  return getWeekWindowForDate(new Date(noonUtcMs), timezone);
}

/**
 * Authoritative server-side scoring & anti-cheat validator.
 * Never trusts client-submitted WPM or accuracy; recomputes from targetText, typedText,
 * keystroke counters, and elapsedSeconds.
 */
export function validateAndScoreTypingSubmission(
  input: ServerScoreValidationInput,
  now: Date = new Date()
): ServerScoreValidationResult {
  const targetText = typeof input.targetText === 'string' ? input.targetText : '';
  const typedText = typeof input.typedText === 'string' ? input.typedText : '';
  const elapsedSecondsRaw = Number(input.elapsedSeconds);
  const elapsedSeconds = Number.isFinite(elapsedSecondsRaw)
    ? Math.max(0.1, Math.min(3600, Math.round(elapsedSecondsRaw * 10) / 10))
    : 1;

  const limit = Math.min(targetText.length, typedText.length);
  let correctChars = 0;
  let incorrectChars = 0;
  for (let i = 0; i < limit; i++) {
    if (typedText[i] === targetText[i]) {
      correctChars++;
    } else {
      incorrectChars++;
    }
  }
  const extraChars = Math.max(0, typedText.length - targetText.length);
  incorrectChars += extraChars;
  const totalChars = typedText.length;

  const minutes = elapsedSeconds / 60;
  const wpm = elapsedSeconds > 0 && correctChars > 0 ? Math.max(0, Math.round(correctChars / 5 / minutes)) : 0;
  const rawWpm = elapsedSeconds > 0 && totalChars > 0 ? Math.max(0, Math.round(totalChars / 5 / minutes)) : 0;

  const safeKeyTotal = Math.max(
    totalChars,
    Number.isFinite(input.keystrokeTotal) ? Math.round(input.keystrokeTotal) : totalChars
  );
  const safeKeyCorrect = Math.min(
    safeKeyTotal,
    Math.max(0, Number.isFinite(input.keystrokeCorrect) ? Math.round(input.keystrokeCorrect) : correctChars)
  );

  const accuracy =
    safeKeyTotal > 0
      ? Math.min(100, Math.max(0, Math.round((safeKeyCorrect / safeKeyTotal) * 1000) / 10))
      : 100;

  const sampleWpms = Array.isArray(input.samples)
    ? input.samples.map((s) => Number(s.wpm)).filter((v) => Number.isFinite(v) && v >= 0)
    : [];

  let consistency = 0;
  if (sampleWpms.length === 1 && sampleWpms[0] > 0) {
    consistency = 100;
  } else if (sampleWpms.length >= 2) {
    const mean = sampleWpms.reduce((sum, v) => sum + v, 0) / sampleWpms.length;
    if (mean > 0) {
      const variance = sampleWpms.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / sampleWpms.length;
      const cv = (Math.sqrt(variance) / mean) * 100;
      consistency = Math.max(0, Math.min(100, Math.round(100 - cv)));
    }
  }

  let validForWeekly = true;
  let rejectionReason: string | undefined;

  const charsPerSecond = totalChars / elapsedSeconds;

  if (input.sessionType === 'practice') {
    validForWeekly = false;
    rejectionReason = 'Practice drills do not count toward the Weekly Champions competition.';
  } else if (targetText.trim().length < 25 || totalChars < 25) {
    validForWeekly = false;
    rejectionReason = 'Test submission is too short (minimum 25 characters typed required).';
  } else if (elapsedSeconds < 10) {
    validForWeekly = false;
    rejectionReason = 'Test duration too short for weekly ranking (minimum 10 seconds required).';
  } else if (charsPerSecond > 28 || wpm > 260 || rawWpm > 320) {
    validForWeekly = false;
    rejectionReason = 'Submission exceeded human physical typing speed validation bounds.';
  } else if (input.keystrokeTotal < totalChars * 0.85) {
    validForWeekly = false;
    rejectionReason = 'Suspicious paste or synthetic input mismatch detected.';
  } else if (sampleWpms.length >= 3) {
    const maxSample = Math.max(...sampleWpms);
    if (maxSample > 320 || (wpm > 30 && maxSample > wpm * 3.5 && maxSample > 180)) {
      validForWeekly = false;
      rejectionReason = 'Anomalous WPM spike detected in per-second telemetry.';
    }
  }

  return {
    validForWeekly,
    rejectionReason,
    wpm: Math.min(350, wpm),
    rawWpm: Math.min(400, rawWpm),
    accuracy,
    correctChars,
    incorrectChars,
    totalChars,
    consistency,
    elapsedSeconds,
    validatedAtIso: now.toISOString(),
  };
}

export function isTestResultValidForCompetition(record: StoredTestRecord): {
  valid: boolean;
  reason?: string;
} {
  if (record.sessionType === 'practice' || record.id.startsWith('practice-')) {
    return { valid: false, reason: 'Practice session' };
  }
  if (!Number.isFinite(record.wpm) || record.wpm <= 0 || record.wpm > 260) {
    return { valid: false, reason: 'WPM outside validated competition bounds' };
  }
  if (!Number.isFinite(record.rawWpm) || record.rawWpm < 0 || record.rawWpm > 320) {
    return { valid: false, reason: 'Raw WPM outside validated bounds' };
  }
  if (!Number.isFinite(record.accuracy) || record.accuracy < 0 || record.accuracy > 100) {
    return { valid: false, reason: 'Invalid accuracy value' };
  }
  if (!Number.isFinite(record.elapsedSeconds) || record.elapsedSeconds < 10) {
    return { valid: false, reason: 'Incomplete duration (<10s)' };
  }
  if (!Number.isFinite(record.totalChars) || record.totalChars < 25) {
    return { valid: false, reason: 'Insufficient characters (<25)' };
  }
  const cps = record.totalChars / record.elapsedSeconds;
  if (cps > 28) {
    return { valid: false, reason: 'Anomalous character rate' };
  }
  return { valid: true };
}

export function compareLeaderboardRows(a: WeeklyLeaderboardRow, b: WeeklyLeaderboardRow): number {
  if (b.bestWpm !== a.bestWpm) return b.bestWpm - a.bestWpm;
  if (b.bestAccuracy !== a.bestAccuracy) return b.bestAccuracy - a.bestAccuracy;
  if (a.achievedAtMs !== b.achievedAtMs) return a.achievedAtMs - b.achievedAtMs;
  return a.uid.localeCompare(b.uid);
}

/**
 * Authoritative ranking calculation over testResults or fallback competition entries.
 * Enforces:
 * - Week timestamp bounds [startAtMs, endAtMs]
 * - Anti-cheat & completed test validation
 * - Suspended account exclusion
 * - Duplicate result ID suppression
 * - Minimum accuracy, minimum WPM, and minimum test count thresholds
 * - Deterministic tie-breaking: Best WPM desc -> Accuracy desc -> Earlier achievement asc
 */
export function computeWeeklyStandings(params: {
  weekId: string;
  startAtIso: string;
  endAtIso: string;
  config: Pick<WeeklyRewardsConfig, 'minAccuracy' | 'minTests' | 'minWpm'>;
  users: AdminUserRecord[];
  results: StoredTestRecord[];
  fallbackEntries?: WeeklyEntryRecord[];
}): WeeklyComputationSummary {
  const startAtMs = Date.parse(params.startAtIso);
  const endAtMs = Date.parse(params.endAtIso);
  const minAcc = Math.max(0, Math.min(100, Number(params.config.minAccuracy ?? 90)));
  const minTests = Math.max(1, Number(params.config.minTests ?? 3));
  const minWpm = Math.max(0, Number(params.config.minWpm ?? 20));

  const usersById = new Map<string, AdminUserRecord>();
  for (const u of params.users) {
    usersById.set(u.uid, u);
  }

  // Deduplicate test result IDs and filter to competition window
  const seenResultIds = new Set<string>();
  const userBuckets = new Map<
    string,
    {
      totalAttempts: number;
      qualifyingAttempts: StoredTestRecord[];
      allValidAttempts: StoredTestRecord[];
    }
  >();

  let ignoredResultsCount = 0;

  for (const r of params.results) {
    if (!r.id || seenResultIds.has(r.id)) {
      ignoredResultsCount++;
      continue;
    }
    seenResultIds.add(r.id);

    const createdMs = Date.parse(r.createdAt);
    if (!Number.isFinite(createdMs) || createdMs < startAtMs || createdMs > endAtMs) {
      continue;
    }

    const user = usersById.get(r.userId);
    if (user?.status === 'suspended') {
      ignoredResultsCount++;
      continue;
    }

    const validity = isTestResultValidForCompetition(r);
    if (!validity.valid) {
      ignoredResultsCount++;
      continue;
    }

    let bucket = userBuckets.get(r.userId);
    if (!bucket) {
      bucket = { totalAttempts: 0, qualifyingAttempts: [], allValidAttempts: [] };
      userBuckets.set(r.userId, bucket);
    }
    bucket.totalAttempts++;
    bucket.allValidAttempts.push(r);

    if (r.accuracy >= minAcc && r.wpm >= minWpm) {
      bucket.qualifyingAttempts.push(r);
    }
  }

  const allRows: WeeklyLeaderboardRow[] = [];

  if (userBuckets.size > 0) {
    for (const [uid, bucket] of userBuckets.entries()) {
      const user = usersById.get(uid);
      const fallback = params.fallbackEntries?.find((e) => e.uid === uid);
      const displayName = user?.name || fallback?.displayName || 'HorseTyping Typist';
      const avatarUrl = sanitizeAvatarUrl(fallback?.avatarUrl);

      const candidates =
        bucket.qualifyingAttempts.length > 0 ? bucket.qualifyingAttempts : bucket.allValidAttempts;
      if (candidates.length === 0) continue;

      const sortedBest = [...candidates].sort((a, b) => {
        if (b.wpm !== a.wpm) return b.wpm - a.wpm;
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        return Date.parse(a.createdAt) - Date.parse(b.createdAt);
      });
      const best = sortedBest[0];
      const validTestsCount = bucket.qualifyingAttempts.length;

      let qualified = true;
      let disqualificationReason: string | undefined;

      if (validTestsCount === 0) {
        qualified = false;
        if (best.accuracy < minAcc) {
          disqualificationReason = `Accuracy ${best.accuracy}% is below ${minAcc}% minimum`;
        } else {
          disqualificationReason = `WPM ${best.wpm} is below ${minWpm} WPM minimum`;
        }
      } else if (validTestsCount < minTests) {
        qualified = false;
        const needed = minTests - validTestsCount;
        disqualificationReason = `Needs ${needed} more valid test${needed === 1 ? '' : 's'} (${validTestsCount}/${minTests})`;
      }

      allRows.push({
        rank: null,
        uid,
        displayName,
        avatarUrl,
        bestWpm: best.wpm,
        bestAccuracy: best.accuracy,
        bestRawWpm: best.rawWpm,
        bestConsistency: best.consistency,
        bestResultId: best.id,
        validTestsCount,
        totalAttemptsThisWeek: bucket.totalAttempts,
        achievedAt: best.createdAt,
        achievedAtMs: Date.parse(best.createdAt),
        qualified,
        disqualificationReason,
      });
    }
  } else if (params.fallbackEntries && params.fallbackEntries.length > 0) {
    // Public view fallback using zero-PII verified entries collection when raw testResults aren't visible to public users
    for (const entry of params.fallbackEntries) {
      const entryMs = Date.parse(entry.achievedAt || entry.updatedAt);
      if (Number.isFinite(entryMs) && (entryMs < startAtMs || entryMs > endAtMs)) {
        continue;
      }
      if (entry.bestWpm <= 0 || entry.bestWpm > 260) continue;

      let qualified = true;
      let disqualificationReason: string | undefined;
      if (entry.bestAccuracy < minAcc) {
        qualified = false;
        disqualificationReason = `Accuracy ${entry.bestAccuracy}% is below ${minAcc}% minimum`;
      } else if (entry.bestWpm < minWpm) {
        qualified = false;
        disqualificationReason = `WPM ${entry.bestWpm} is below ${minWpm} WPM minimum`;
      } else if (entry.validTestsCount < minTests) {
        qualified = false;
        const needed = minTests - entry.validTestsCount;
        disqualificationReason = `Needs ${needed} more valid test${needed === 1 ? '' : 's'} (${entry.validTestsCount}/${minTests})`;
      }

      allRows.push({
        rank: null,
        uid: entry.uid,
        displayName: entry.displayName || 'HorseTyping Typist',
        avatarUrl: sanitizeAvatarUrl(entry.avatarUrl),
        bestWpm: entry.bestWpm,
        bestAccuracy: entry.bestAccuracy,
        bestRawWpm: entry.bestRawWpm,
        bestConsistency: entry.bestConsistency,
        bestResultId: entry.bestResultId,
        validTestsCount: entry.validTestsCount,
        totalAttemptsThisWeek: entry.validTestsCount,
        achievedAt: entry.achievedAt || entry.updatedAt,
        achievedAtMs: Number.isFinite(entryMs) ? entryMs : endAtMs,
        qualified,
        disqualificationReason,
      });
    }
  }

  const standings = allRows
    .filter((r) => r.qualified)
    .sort(compareLeaderboardRows)
    .map((row, idx) => ({
      ...row,
      rank: idx + 1,
    }));

  const ineligible = allRows
    .filter((r) => !r.qualified)
    .sort(compareLeaderboardRows);

  return {
    weekId: params.weekId,
    totalParticipants: allRows.length,
    qualifiedParticipants: standings.length,
    highestWpm: standings.length > 0 ? standings[0].bestWpm : 0,
    leader: standings.length > 0 ? standings[0] : null,
    top3: standings.slice(0, 3),
    standings,
    ineligible,
    ignoredResultsCount,
  };
}

export function buildWinnerDraftsFromStandings(params: {
  competition: Pick<
    WeeklyCompetitionRecord,
    | 'weekId'
    | 'weekLabel'
    | 'startAt'
    | 'endAt'
    | 'prize1Title'
    | 'prize1Description'
    | 'prize2Title'
    | 'prize2Description'
    | 'prize3Title'
    | 'prize3Description'
  >;
  top3: WeeklyLeaderboardRow[];
  status: 'pending_approval' | 'approved' | 'published';
  nowIso?: string;
}): WeeklyWinnerRecord[] {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const prizeByRank: Record<1 | 2 | 3, { title: string; description: string }> = {
    1: {
      title: params.competition.prize1Title,
      description: params.competition.prize1Description,
    },
    2: {
      title: params.competition.prize2Title,
      description: params.competition.prize2Description,
    },
    3: {
      title: params.competition.prize3Title,
      description: params.competition.prize3Description,
    },
  };

  return params.top3.slice(0, 3).map((row, idx) => {
    const rank = (idx + 1) as 1 | 2 | 3;
    const prize = prizeByRank[rank];
    return {
      id: `${params.competition.weekId}_rank_${rank}`,
      weekId: params.competition.weekId,
      weekLabel: params.competition.weekLabel,
      startAt: params.competition.startAt,
      endAt: params.competition.endAt,
      rank,
      userId: row.uid,
      displayName: row.displayName,
      avatarUrl: row.avatarUrl,
      wpm: row.bestWpm,
      accuracy: row.bestAccuracy,
      totalTests: row.validTestsCount,
      prizeTitle: prize.title,
      prizeDescription: prize.description,
      achievedAt: row.achievedAt,
      status: params.status,
      publishedAt: params.status === 'published' ? nowIso : undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });
}

export function computeHallOfFameSummary(
  publishedWinners: WeeklyWinnerRecord[]
): HallOfFameChampionSummary[] {
  const byUser = new Map<string, HallOfFameChampionSummary>();

  const sorted = [...publishedWinners]
    .filter((w) => w.status === 'published')
    .sort((a, b) => (b.weekId > a.weekId ? 1 : b.weekId < a.weekId ? -1 : a.rank - b.rank));

  for (const w of sorted) {
    const cur = byUser.get(w.userId);
    if (!cur) {
      byUser.set(w.userId, {
        userId: w.userId,
        displayName: w.displayName,
        avatarUrl: sanitizeAvatarUrl(w.avatarUrl),
        victories: w.rank === 1 ? 1 : 0,
        firstPlaceCount: w.rank === 1 ? 1 : 0,
        podiumCount: 1,
        bestWpm: w.wpm,
        bestAccuracy: w.accuracy,
        latestWeekLabel: w.weekLabel,
      });
    } else {
      cur.podiumCount += 1;
      if (w.rank === 1) {
        cur.victories += 1;
        cur.firstPlaceCount += 1;
      }
      if (w.wpm > cur.bestWpm) {
        cur.bestWpm = w.wpm;
      }
      if (w.accuracy > cur.bestAccuracy) {
        cur.bestAccuracy = w.accuracy;
      }
      if (!cur.avatarUrl && w.avatarUrl) {
        cur.avatarUrl = sanitizeAvatarUrl(w.avatarUrl);
      }
    }
  }

  return Array.from(byUser.values()).sort(
    (a, b) =>
      b.firstPlaceCount - a.firstPlaceCount ||
      b.podiumCount - a.podiumCount ||
      b.bestWpm - a.bestWpm
  );
}

export function computeWeeklyAdminAnalytics(params: {
  activeComputation: WeeklyComputationSummary | null;
  activeCompetition: WeeklyCompetitionRecord | null;
  publishedWinners: WeeklyWinnerRecord[];
  config: WeeklyRewardsConfig;
}): WeeklyAdminAnalyticsStats {
  const compStatus: WeeklyCompetitionStatus = !params.config.enabled
    ? 'disabled'
    : params.activeCompetition?.status ?? 'active';

  const publishedList = params.publishedWinners.filter((w) => w.status === 'published');
  const latestWeekId = publishedList.length > 0
    ? [...publishedList].sort((a, b) => (b.weekId > a.weekId ? 1 : -1))[0].weekId
    : null;

  const latestWinners = latestWeekId
    ? publishedList
        .filter((w) => w.weekId === latestWeekId)
        .sort((a, b) => a.rank - b.rank)
    : [];

  const previousWinnersSummary =
    latestWinners.length > 0
      ? latestWinners.map((w) => `#${w.rank} ${w.displayName} (${w.wpm} WPM)`).join(' · ')
      : 'No published winners yet';

  return {
    totalWeeklyParticipants: params.activeComputation?.totalParticipants ?? 0,
    qualifiedParticipants: params.activeComputation?.qualifiedParticipants ?? 0,
    currentHighestWpm: params.activeComputation?.highestWpm ?? 0,
    currentFirstPlaceName: params.activeComputation?.leader?.displayName ?? 'No qualified leader yet',
    currentFirstPlaceWpm: params.activeComputation?.leader?.bestWpm ?? 0,
    totalPrizesAwardedCount: publishedList.length,
    currentWeekStatus: compStatus,
    previousWinnersSummary,
  };
}
