import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWinnerDraftsFromStandings,
  computeHallOfFameSummary,
  computeWeeklyAdminAnalytics,
  computeWeeklyStandings,
  DEFAULT_WEEKLY_REWARDS_CONFIG,
  getWeekWindowForDate,
  getWeekWindowFromWeekId,
  sanitizeAvatarUrl,
  validateAndScoreTypingSubmission,
} from './weeklyChampions';
import type { AdminUserRecord } from './adminMetrics';
import type { StoredTestRecord } from './dashboardMetrics';

test('getWeekWindowForDate aligns strictly Monday 00:00:00 to Sunday 23:59:59.999 in timezone', () => {
  // Thursday, Nov 26, 2026 in UTC / IST
  const thursdayUtc = new Date('2026-11-26T12:00:00.000Z');
  const istWin = getWeekWindowForDate(thursdayUtc, 'Asia/Kolkata');

  assert.equal(istWin.weekId, '2026-W48');
  assert.equal(istWin.previousWeekId, '2026-W47');
  // Monday Nov 23 00:00 IST == Nov 22 18:30:00.000Z
  assert.equal(istWin.startAtIso, '2026-11-22T18:30:00.000Z');
  // Sunday Nov 29 23:59:59.999 IST == Nov 29 18:29:59.999Z
  assert.equal(istWin.endAtIso, '2026-11-29T18:29:59.999Z');

  // Verify weekId round-trip reconstruction
  const reconstructed = getWeekWindowFromWeekId('2026-W48', 'Asia/Kolkata');
  assert.ok(reconstructed);
  assert.equal(reconstructed.startAtIso, istWin.startAtIso);
  assert.equal(reconstructed.endAtIso, istWin.endAtIso);

  // One millisecond after Sunday close rolls cleanly into next week
  const nextWeekMoment = new Date(istWin.endAtMs + 2);
  const nextWin = getWeekWindowForDate(nextWeekMoment, 'Asia/Kolkata');
  assert.equal(nextWin.weekId, '2026-W49');
  assert.equal(nextWin.previousWeekId, '2026-W48');
});

test('validateAndScoreTypingSubmission computes server metrics and blocks anti-cheat anomalies', () => {
  const target = 'typing speed improves steadily when accuracy comes first every day';
  const validResult = validateAndScoreTypingSubmission({
    mode: 'words',
    difficulty: 'intermediate',
    sessionType: 'test',
    durationSeconds: 30,
    elapsedSeconds: 30,
    targetText: target,
    typedText: target,
    keystrokeCorrect: target.length,
    keystrokeTotal: target.length,
    samples: [
      { second: 10, wpm: 26, rawWpm: 26, errors: 0 },
      { second: 20, wpm: 27, rawWpm: 27, errors: 0 },
      { second: 30, wpm: 26, rawWpm: 26, errors: 0 },
    ],
  });

  assert.equal(validResult.validForWeekly, true);
  assert.equal(validResult.correctChars, target.length);
  assert.equal(validResult.incorrectChars, 0);
  assert.equal(validResult.accuracy, 100);
  assert.equal(validResult.wpm, Math.round(target.length / 5 / 0.5));

  // Reject practice sessions
  const practiceRes = validateAndScoreTypingSubmission({
    mode: 'custom',
    difficulty: 'beginner',
    sessionType: 'practice',
    durationSeconds: 30,
    elapsedSeconds: 30,
    targetText: target,
    typedText: target,
    keystrokeCorrect: target.length,
    keystrokeTotal: target.length,
  });
  assert.equal(practiceRes.validForWeekly, false);

  // Reject impossible superhuman burst (>28 chars/sec)
  const longText = 'word '.repeat(200);
  const cheatRes = validateAndScoreTypingSubmission({
    mode: 'words',
    difficulty: 'expert',
    sessionType: 'test',
    durationSeconds: 15,
    elapsedSeconds: 10,
    targetText: longText,
    typedText: longText,
    keystrokeCorrect: longText.length,
    keystrokeTotal: longText.length,
  });
  assert.equal(cheatRes.validForWeekly, false);
  assert.ok(cheatRes.rejectionReason?.includes('validation bounds'));

  // Reject incomplete short test (<10s)
  const shortRes = validateAndScoreTypingSubmission({
    mode: 'words',
    difficulty: 'beginner',
    sessionType: 'test',
    durationSeconds: 15,
    elapsedSeconds: 4,
    targetText: target,
    typedText: target.slice(0, 30),
    keystrokeCorrect: 30,
    keystrokeTotal: 30,
  });
  assert.equal(shortRes.validForWeekly, false);
});

const TEST_USERS: AdminUserRecord[] = [
  {
    uid: 'u_alice',
    name: 'Alice',
    email: 'alice@example.com',
    dailyGoalWpm: 60,
    dailyGoalMinutes: 15,
    role: 'user',
    status: 'active',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-25T10:00:00.000Z',
    lastLoginAt: '2026-11-25T10:00:00.000Z',
    lastActiveAt: '2026-11-25T10:00:00.000Z',
    totalTests: 3,
    totalPracticeSessions: 0,
    totalPracticeSeconds: 90,
    avgWpm: 100,
    bestWpm: 100,
    avgAccuracy: 95,
  },
  {
    uid: 'u_bob',
    name: 'Bob',
    email: 'bob@example.com',
    dailyGoalWpm: 60,
    dailyGoalMinutes: 15,
    role: 'user',
    status: 'active',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-25T10:00:00.000Z',
    lastLoginAt: '2026-11-25T10:00:00.000Z',
    lastActiveAt: '2026-11-25T10:00:00.000Z',
    totalTests: 3,
    totalPracticeSessions: 0,
    totalPracticeSeconds: 90,
    avgWpm: 100,
    bestWpm: 100,
    avgAccuracy: 98,
  },
  {
    uid: 'u_carol',
    name: 'Carol',
    email: 'carol@example.com',
    dailyGoalWpm: 60,
    dailyGoalMinutes: 15,
    role: 'user',
    status: 'active',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-25T10:00:00.000Z',
    lastLoginAt: '2026-11-25T10:00:00.000Z',
    lastActiveAt: '2026-11-25T10:00:00.000Z',
    totalTests: 3,
    totalPracticeSessions: 0,
    totalPracticeSeconds: 90,
    avgWpm: 100,
    bestWpm: 100,
    avgAccuracy: 98,
  },
  {
    uid: 'u_dave_low_acc',
    name: 'Dave LowAcc',
    email: 'dave@example.com',
    dailyGoalWpm: 60,
    dailyGoalMinutes: 15,
    role: 'user',
    status: 'active',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-25T10:00:00.000Z',
    lastLoginAt: '2026-11-25T10:00:00.000Z',
    lastActiveAt: '2026-11-25T10:00:00.000Z',
    totalTests: 3,
    totalPracticeSessions: 0,
    totalPracticeSeconds: 90,
    avgWpm: 130,
    bestWpm: 130,
    avgAccuracy: 85,
  },
  {
    uid: 'u_eve_few_tests',
    name: 'Eve FewTests',
    email: 'eve@example.com',
    dailyGoalWpm: 60,
    dailyGoalMinutes: 15,
    role: 'user',
    status: 'active',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-25T10:00:00.000Z',
    lastLoginAt: '2026-11-25T10:00:00.000Z',
    lastActiveAt: '2026-11-25T10:00:00.000Z',
    totalTests: 2,
    totalPracticeSessions: 0,
    totalPracticeSeconds: 60,
    avgWpm: 140,
    bestWpm: 140,
    avgAccuracy: 99,
  },
  {
    uid: 'u_suspended',
    name: 'Suspended User',
    email: 'susp@example.com',
    dailyGoalWpm: 60,
    dailyGoalMinutes: 15,
    role: 'user',
    status: 'suspended',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-25T10:00:00.000Z',
    lastLoginAt: '2026-11-25T10:00:00.000Z',
    lastActiveAt: '2026-11-25T10:00:00.000Z',
    totalTests: 3,
    totalPracticeSessions: 0,
    totalPracticeSeconds: 90,
    avgWpm: 150,
    bestWpm: 150,
    avgAccuracy: 99,
  },
];

function makeRes(
  id: string,
  userId: string,
  wpm: number,
  accuracy: number,
  createdAt: string,
  sessionType: 'test' | 'practice' = 'test'
): StoredTestRecord {
  return {
    id,
    userId,
    mode: 'words',
    difficulty: 'intermediate',
    sessionType,
    durationSeconds: 30,
    elapsedSeconds: 30,
    wpm,
    rawWpm: wpm + 2,
    accuracy,
    correctChars: wpm * 2,
    incorrectChars: 2,
    totalChars: wpm * 2 + 2,
    consistency: 92,
    createdAt,
  };
}

test('computeWeeklyStandings applies tie-breakers, accuracy gate, minTests gate, duplicate filtering, and suspension exclusion', () => {
  const win = getWeekWindowFromWeekId('2026-W48', 'UTC')!;
  const results: StoredTestRecord[] = [
    // Carol hits 100 WPM @ 98% EARLIEST -> #1
    makeRes('c1', 'u_carol', 90, 96, '2026-11-24T09:00:00.000Z'),
    makeRes('c2', 'u_carol', 100, 98, '2026-11-24T10:00:00.000Z'),
    makeRes('c3', 'u_carol', 95, 97, '2026-11-24T11:00:00.000Z'),
    // Duplicate ID c2 should be ignored
    makeRes('c2', 'u_carol', 100, 98, '2026-11-24T10:00:00.000Z'),

    // Bob hits 100 WPM @ 98% LATER than Carol -> #2
    makeRes('b1', 'u_bob', 92, 95, '2026-11-24T09:00:00.000Z'),
    makeRes('b2', 'u_bob', 100, 98, '2026-11-25T10:00:00.000Z'),
    makeRes('b3', 'u_bob', 94, 96, '2026-11-25T11:00:00.000Z'),

    // Alice hits 100 WPM @ 95% (lower accuracy) -> #3
    makeRes('a1', 'u_alice', 100, 95, '2026-11-23T08:00:00.000Z'),
    makeRes('a2', 'u_alice', 96, 94, '2026-11-23T09:00:00.000Z'),
    makeRes('a3', 'u_alice', 91, 93, '2026-11-23T10:00:00.000Z'),

    // Dave hits 130 WPM but 85% accuracy (<90% min) -> disqualified
    makeRes('d1', 'u_dave_low_acc', 130, 85, '2026-11-24T10:00:00.000Z'),
    makeRes('d2', 'u_dave_low_acc', 120, 88, '2026-11-24T11:00:00.000Z'),
    makeRes('d3', 'u_dave_low_acc', 110, 89, '2026-11-24T12:00:00.000Z'),

    // Eve hits 140 WPM @ 99% but only 2 tests (needs 3) + 1 practice session (ignored) -> disqualified
    makeRes('e1', 'u_eve_few_tests', 140, 99, '2026-11-24T10:00:00.000Z'),
    makeRes('e2', 'u_eve_few_tests', 135, 98, '2026-11-24T11:00:00.000Z'),
    makeRes('practice-e3', 'u_eve_few_tests', 145, 99, '2026-11-24T12:00:00.000Z', 'practice'),

    // Suspended user -> completely excluded
    makeRes('s1', 'u_suspended', 150, 99, '2026-11-24T10:00:00.000Z'),
    makeRes('s2', 'u_suspended', 150, 99, '2026-11-24T11:00:00.000Z'),
    makeRes('s3', 'u_suspended', 150, 99, '2026-11-24T12:00:00.000Z'),

    // Out-of-week test (previous week) -> excluded
    makeRes('old1', 'u_alice', 190, 100, '2026-11-20T12:00:00.000Z'),
  ];

  const summary = computeWeeklyStandings({
    weekId: win.weekId,
    startAtIso: win.startAtIso,
    endAtIso: win.endAtIso,
    config: { minAccuracy: 90, minTests: 3, minWpm: 20 },
    users: TEST_USERS,
    results,
  });

  assert.equal(summary.qualifiedParticipants, 3);
  assert.deepEqual(
    summary.top3.map((r) => [r.rank, r.uid, r.bestWpm, r.bestAccuracy]),
    [
      [1, 'u_carol', 100, 98],
      [2, 'u_bob', 100, 98],
      [3, 'u_alice', 100, 95],
    ]
  );

  // Dave and Eve appear in ineligible list with clear reasons
  assert.equal(summary.ineligible.length, 2);
  assert.ok(summary.ineligible.some((r) => r.uid === 'u_dave_low_acc' && r.disqualificationReason?.includes('90%')));
  assert.ok(summary.ineligible.some((r) => r.uid === 'u_eve_few_tests' && r.disqualificationReason?.includes('Needs 1 more')));
});

test('Hall of Fame, deterministic winner IDs, and URL sanitization work accurately', () => {
  const win = getWeekWindowFromWeekId('2026-W47', 'Asia/Kolkata')!;
  const comp = {
    weekId: win.weekId,
    weekLabel: win.weekLabel,
    startAt: win.startAtIso,
    endAt: win.endAtIso,
    prize1Title: DEFAULT_WEEKLY_REWARDS_CONFIG.prize1Title,
    prize1Description: DEFAULT_WEEKLY_REWARDS_CONFIG.prize1Description,
    prize2Title: DEFAULT_WEEKLY_REWARDS_CONFIG.prize2Title,
    prize2Description: DEFAULT_WEEKLY_REWARDS_CONFIG.prize2Description,
    prize3Title: DEFAULT_WEEKLY_REWARDS_CONFIG.prize3Title,
    prize3Description: DEFAULT_WEEKLY_REWARDS_CONFIG.prize3Description,
  };

  const drafts = buildWinnerDraftsFromStandings({
    competition: comp,
    status: 'published',
    top3: [
      {
        rank: 1,
        uid: 'u1',
        displayName: 'Carol',
        bestWpm: 112,
        bestAccuracy: 98.5,
        bestRawWpm: 114,
        bestConsistency: 92,
        bestResultId: 'r1',
        validTestsCount: 5,
        totalAttemptsThisWeek: 5,
        achievedAt: '2026-11-20T10:00:00.000Z',
        achievedAtMs: 1,
        qualified: true,
      },
      {
        rank: 2,
        uid: 'u2',
        displayName: 'Bob',
        bestWpm: 105,
        bestAccuracy: 97,
        bestRawWpm: 107,
        bestConsistency: 90,
        bestResultId: 'r2',
        validTestsCount: 4,
        totalAttemptsThisWeek: 4,
        achievedAt: '2026-11-20T11:00:00.000Z',
        achievedAtMs: 2,
        qualified: true,
      },
    ],
  });

  assert.equal(drafts.length, 2);
  assert.equal(drafts[0].id, '2026-W47_rank_1');
  assert.equal(drafts[0].prizeTitle, '₹500 Cash Reward');

  const hof = computeHallOfFameSummary([
    ...drafts,
    { ...drafts[0], id: '2026-W46_rank_1', weekId: '2026-W46', wpm: 118 },
  ]);
  assert.equal(hof[0].userId, 'u1');
  assert.equal(hof[0].victories, 2);
  assert.equal(hof[0].bestWpm, 118);

  const stats = computeWeeklyAdminAnalytics({
    activeComputation: null,
    activeCompetition: null,
    publishedWinners: drafts,
    config: DEFAULT_WEEKLY_REWARDS_CONFIG,
  });
  assert.equal(stats.totalPrizesAwardedCount, 2);
  assert.ok(stats.previousWinnersSummary.includes('#1 Carol (112 WPM)'));

  assert.equal(sanitizeAvatarUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeAvatarUrl('http://insecure.example/a.png'), undefined);
  assert.equal(
    sanitizeAvatarUrl('https://lh3.googleusercontent.com/a/photo'),
    'https://lh3.googleusercontent.com/a/photo'
  );
});
