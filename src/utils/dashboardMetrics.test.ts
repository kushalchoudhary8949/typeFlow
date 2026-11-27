import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardMetrics,
  computeStreakDays,
  type StoredTestRecord,
} from './dashboardMetrics';

function makeRecord(overrides: Partial<StoredTestRecord>): StoredTestRecord {
  return {
    id: 'r1',
    userId: 'u1',
    mode: 'words',
    difficulty: 'intermediate',
    durationSeconds: 30,
    elapsedSeconds: 30,
    wpm: 60,
    rawWpm: 62,
    accuracy: 96,
    correctChars: 150,
    incorrectChars: 4,
    totalChars: 154,
    consistency: 90,
    createdAt: '2026-11-23T12:00:00.000Z',
    ...overrides,
  };
}

test('computeStreakDays counts consecutive days including yesterday if today has no test yet', () => {
  const ref = new Date('2026-11-23T12:00:00.000Z');
  const streak = computeStreakDays(
    [
      { createdAt: '2026-11-22T10:00:00.000Z' },
      { createdAt: '2026-11-21T10:00:00.000Z' },
      { createdAt: '2026-11-19T10:00:00.000Z' },
    ],
    ref
  );
  assert.equal(streak, 2);
});

test('computeDashboardMetrics calculates personal best, averages, and 7-day breakdown', () => {
  const ref = new Date('2026-11-23T12:00:00.000Z');
  const records: StoredTestRecord[] = [
    makeRecord({ id: '1', wpm: 72, accuracy: 98, elapsedSeconds: 60, createdAt: '2026-11-23T09:00:00.000Z' }),
    makeRecord({ id: '2', wpm: 58, accuracy: 94, elapsedSeconds: 60, createdAt: '2026-11-22T09:00:00.000Z' }),
  ];
  const { stats, weeklyPerformance } = computeDashboardMetrics(records, ref);
  assert.equal(stats.totalTests, 2);
  assert.equal(stats.bestWpm, 72);
  assert.equal(stats.avgWpm, 65);
  assert.equal(stats.avgAccuracy, 96);
  assert.equal(stats.dailyTestsCount, 1);
  assert.equal(stats.dailyMinutesPracticed, 1);
  assert.equal(weeklyPerformance.length, 7);
  assert.equal(weeklyPerformance[6].avgWpm, 72);
});
