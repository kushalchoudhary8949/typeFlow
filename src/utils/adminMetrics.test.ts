import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTestReportCsv,
  buildUsersCsv,
  computeAdminAnalytics,
  computeAdminOverviewStats,
  DEFAULT_PLATFORM_ADMIN_SETTINGS,
  enrichAdminUsers,
  filterAndSortAdminUsers,
  type AdminActivityEvent,
  type AdminUserRecord,
} from './adminMetrics';
import type { StoredTestRecord } from './dashboardMetrics';

const REF_NOW = new Date('2026-11-26T12:00:00.000Z');

const SAMPLE_USERS: AdminUserRecord[] = [
  {
    uid: 'u1',
    name: 'Alice Chen',
    email: 'alice@example.com',
    dailyGoalWpm: 80,
    dailyGoalMinutes: 20,
    role: 'user',
    status: 'active',
    createdAt: '2026-11-26T08:00:00.000Z',
    updatedAt: '2026-11-26T11:55:00.000Z',
    lastLoginAt: '2026-11-26T11:50:00.000Z',
    lastActiveAt: '2026-11-26T11:55:00.000Z',
    totalTests: 0,
    totalPracticeSessions: 0,
    totalPracticeSeconds: 0,
    avgWpm: 0,
    bestWpm: 0,
    avgAccuracy: 0,
  },
  {
    uid: 'u2',
    name: 'Bob Patel',
    email: 'bob@example.com',
    dailyGoalWpm: 60,
    dailyGoalMinutes: 15,
    role: 'user',
    status: 'active',
    createdAt: '2026-11-22T10:00:00.000Z',
    updatedAt: '2026-11-25T10:00:00.000Z',
    lastLoginAt: '2026-11-25T10:00:00.000Z',
    lastActiveAt: '2026-11-25T10:00:00.000Z',
    totalTests: 0,
    totalPracticeSessions: 0,
    totalPracticeSeconds: 0,
    avgWpm: 0,
    bestWpm: 0,
    avgAccuracy: 0,
  },
  {
    uid: 'u3',
    name: 'Charlie Inactive',
    email: 'charlie@example.com',
    dailyGoalWpm: 50,
    dailyGoalMinutes: 10,
    role: 'user',
    status: 'active',
    createdAt: '2026-10-01T10:00:00.000Z',
    updatedAt: '2026-10-15T10:00:00.000Z',
    lastLoginAt: '2026-10-15T10:00:00.000Z',
    lastActiveAt: '2026-10-15T10:00:00.000Z',
    totalTests: 0,
    totalPracticeSessions: 0,
    totalPracticeSeconds: 0,
    avgWpm: 0,
    bestWpm: 0,
    avgAccuracy: 0,
  },
  {
    uid: 'u4',
    name: '=SuspendedAdminTest',
    email: 'dana@example.com',
    dailyGoalWpm: 70,
    dailyGoalMinutes: 15,
    role: 'user',
    status: 'suspended',
    createdAt: '2026-11-10T10:00:00.000Z',
    updatedAt: '2026-11-26T11:58:00.000Z',
    lastLoginAt: '2026-11-20T10:00:00.000Z',
    lastActiveAt: '2026-11-26T11:58:00.000Z',
    totalTests: 0,
    totalPracticeSessions: 0,
    totalPracticeSeconds: 0,
    avgWpm: 0,
    bestWpm: 0,
    avgAccuracy: 0,
  },
];

const SAMPLE_RESULTS: StoredTestRecord[] = [
  {
    id: 'res_1',
    userId: 'u1',
    mode: 'words',
    difficulty: 'intermediate',
    sessionType: 'test',
    durationSeconds: 30,
    elapsedSeconds: 30,
    wpm: 92,
    rawWpm: 95,
    accuracy: 98.5,
    correctChars: 230,
    incorrectChars: 4,
    totalChars: 234,
    consistency: 91,
    createdAt: '2026-11-26T11:55:00.000Z',
  },
  {
    id: 'practice-2',
    userId: 'u1',
    mode: 'custom',
    difficulty: 'intermediate',
    sessionType: 'practice',
    exerciseTitle: 'Home Row',
    durationSeconds: 45,
    elapsedSeconds: 45,
    wpm: 80,
    rawWpm: 80,
    accuracy: 97.5,
    correctChars: 300,
    incorrectChars: 8,
    totalChars: 308,
    consistency: 100,
    createdAt: '2026-11-26T11:40:00.000Z',
  },
  {
    id: 'res_3',
    userId: 'u2',
    mode: 'sentences',
    difficulty: 'advanced',
    sessionType: 'test',
    durationSeconds: 60,
    elapsedSeconds: 50,
    wpm: 68,
    rawWpm: 72,
    accuracy: 94.0,
    correctChars: 280,
    incorrectChars: 18,
    totalChars: 298,
    consistency: 85,
    createdAt: '2026-11-25T10:00:00.000Z',
  },
];

const SAMPLE_EVENTS: AdminActivityEvent[] = [
  {
    id: 'ev_1',
    userId: 'u1',
    userName: 'Alice Chen',
    userEmail: 'alice@example.com',
    eventType: 'register',
    createdAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'ev_2',
    userId: 'u1',
    userName: 'Alice Chen',
    userEmail: 'alice@example.com',
    eventType: 'test_completed',
    wpm: 92,
    accuracy: 98.5,
    mode: 'words',
    createdAt: '2026-11-26T11:55:00.000Z',
  },
];

test('enrichAdminUsers computes live session rollups and effective statuses', () => {
  const enriched = enrichAdminUsers(
    SAMPLE_USERS,
    SAMPLE_RESULTS,
    DEFAULT_PLATFORM_ADMIN_SETTINGS,
    REF_NOW
  );
  const alice = enriched.find((u) => u.uid === 'u1')!;
  const charlie = enriched.find((u) => u.uid === 'u3')!;
  const dana = enriched.find((u) => u.uid === 'u4')!;

  assert.equal(alice.totalTests, 1);
  assert.equal(alice.totalPracticeSessions, 1);
  assert.equal(alice.totalSessions, 2);
  assert.equal(alice.bestWpm, 92);
  assert.equal(alice.avgWpm, 86);
  assert.equal(alice.avgAccuracy, 98);
  assert.equal(alice.effectiveStatus, 'active');
  assert.equal(alice.isCurrentlyOnline, true);

  assert.equal(charlie.effectiveStatus, 'inactive');
  assert.equal(charlie.isCurrentlyOnline, false);

  assert.equal(dana.effectiveStatus, 'suspended');
  assert.equal(dana.isCurrentlyOnline, false);
});

test('computeAdminOverviewStats calculates all 8+ KPIs accurately', () => {
  const enriched = enrichAdminUsers(
    SAMPLE_USERS,
    SAMPLE_RESULTS,
    DEFAULT_PLATFORM_ADMIN_SETTINGS,
    REF_NOW
  );
  const stats = computeAdminOverviewStats(enriched, SAMPLE_RESULTS, REF_NOW);

  assert.equal(stats.totalUsers, 4);
  assert.equal(stats.activeUsers, 2);
  assert.equal(stats.currentlyOnlineUsers, 1);
  assert.equal(stats.suspendedUsers, 1);
  assert.equal(stats.newUsersToday, 1);
  assert.equal(stats.newUsersThisWeek, 2);
  assert.equal(stats.totalTypingTests, 2);
  assert.equal(stats.totalPracticeSessions, 1);
  assert.equal(stats.avgWpm, 80); // (92 + 80 + 68) / 3 = 80
  assert.equal(stats.avgAccuracy, 96.7); // (98.5 + 97.5 + 94.0) / 3 = 96.666 -> 96.7
});

test('filterAndSortAdminUsers filters by search, status, date preset, and sorts', () => {
  const enriched = enrichAdminUsers(
    SAMPLE_USERS,
    SAMPLE_RESULTS,
    DEFAULT_PLATFORM_ADMIN_SETTINGS,
    REF_NOW
  );

  const bySearch = filterAndSortAdminUsers(
    enriched,
    { search: 'patel', status: 'all', datePreset: 'all', sortBy: 'avgWpm', sortDir: 'desc' },
    REF_NOW
  );
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].uid, 'u2');

  const todayOnly = filterAndSortAdminUsers(
    enriched,
    { search: '', status: 'all', datePreset: 'today', sortBy: 'createdAt', sortDir: 'desc' },
    REF_NOW
  );
  assert.deepEqual(
    todayOnly.map((u) => u.uid),
    ['u1']
  );

  const activeSortedWpm = filterAndSortAdminUsers(
    enriched,
    { search: '', status: 'active', datePreset: 'all', sortBy: 'avgWpm', sortDir: 'desc' },
    REF_NOW
  );
  assert.deepEqual(
    activeSortedWpm.map((u) => u.uid),
    ['u1', 'u2']
  );
});

test('computeAdminAnalytics produces distributions, DAU/WAU, registrations, and retention', () => {
  const enriched = enrichAdminUsers(
    SAMPLE_USERS,
    SAMPLE_RESULTS,
    DEFAULT_PLATFORM_ADMIN_SETTINGS,
    REF_NOW
  );
  const analytics = computeAdminAnalytics(enriched, SAMPLE_RESULTS, SAMPLE_EVENTS, '7d', REF_NOW);

  assert.equal(analytics.dailyRegistrations.length, 7);
  assert.equal(analytics.dailyRegistrations[6].count, 1);
  assert.equal(analytics.wpmDistribution.reduce((s, b) => s + b.count, 0), 3);
  assert.equal(analytics.accuracyDistribution.reduce((s, b) => s + b.count, 0), 3);
  assert.equal(analytics.mostActiveUsers[0].uid, 'u1');
  assert.equal(analytics.retentionTrends.length, 3);
  assert.equal(analytics.retentionTrends[0].cohortSize, 3);
  assert.equal(analytics.retentionTrends[0].retainedUsers, 3);
  assert.equal(analytics.retentionTrends[0].rate, 100);
});

test('CSV builders escape formula prefixes and format RFC-4180 cells', () => {
  const enriched = enrichAdminUsers(
    SAMPLE_USERS,
    SAMPLE_RESULTS,
    DEFAULT_PLATFORM_ADMIN_SETTINGS,
    REF_NOW
  );
  const usersCsv = buildUsersCsv(enriched);
  assert.ok(usersCsv.includes("'=SuspendedAdminTest"));
  assert.ok(usersCsv.startsWith('User ID,Full Name,Email,'));

  const usersById = new Map(SAMPLE_USERS.map((u) => [u.uid, u]));
  const reportCsv = buildTestReportCsv(SAMPLE_RESULTS, usersById);
  assert.ok(reportCsv.includes('Alice Chen'));
  assert.ok(reportCsv.includes('practice'));
});
