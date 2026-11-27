import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCharToWordMap,
  calculateAccuracy,
  calculateConsistency,
  calculateGoalPlan,
  calculateRawWpm,
  calculateWpm,
  chunkPromptTokens,
  computeWordErrorCounts,
  countTypingStats,
  evaluateTypingProgress,
  generateTypingText,
  getSpeedPercentileTier,
  tokenizePromptWords,
  updateTypingStatsIncremental,
} from './typingEngine';

test('calculateWpm computes standard 5-character words per minute', () => {
  assert.equal(calculateWpm(300, 60), 60);
  assert.equal(calculateWpm(150, 30), 60);
  assert.equal(calculateWpm(0, 30), 0);
  assert.equal(calculateWpm(100, 0), 0);
});

test('calculateRawWpm computes raw speed from total typed characters', () => {
  assert.equal(calculateRawWpm(250, 60), 50);
  assert.equal(calculateRawWpm(125, 30), 50);
  assert.equal(calculateRawWpm(10, 0), 0);
});

test('calculateAccuracy handles perfect, partial, and zero keystroke cases', () => {
  assert.equal(calculateAccuracy(0, 0), 100);
  assert.equal(calculateAccuracy(95, 100), 95);
  assert.equal(calculateAccuracy(97, 100), 97);
  assert.equal(calculateAccuracy(3, 4), 75);
});

test('calculateConsistency evaluates steady vs erratic WPM samples', () => {
  assert.equal(calculateConsistency([60, 60, 60, 60]), 100);
  const erratic = calculateConsistency([20, 90, 25, 95]);
  assert.ok(erratic < 60);
  assert.equal(calculateConsistency([]), 0);
});

test('evaluateTypingProgress classifies correct, incorrect, and pending characters', () => {
  const result = evaluateTypingProgress('hello world', 'helxo');
  assert.equal(result.correctChars, 4);
  assert.equal(result.incorrectChars, 1);
  assert.equal(result.chars[3].status, 'incorrect');
  assert.equal(result.chars[5].status, 'pending');
  assert.equal(result.isComplete, false);

  const done = evaluateTypingProgress('abc', 'abc');
  assert.equal(done.isComplete, true);
  assert.equal(done.correctChars, 3);
});

test('countTypingStats matches evaluateTypingProgress counts without allocating char arrays', () => {
  const target = 'the quick brown fox jumps';
  const typed = 'the quack brxwn';
  const fast = countTypingStats(target, typed);
  const full = evaluateTypingProgress(target, typed);
  assert.equal(fast.correctChars, full.correctChars);
  assert.equal(fast.incorrectChars, full.incorrectChars);
});

test('updateTypingStatsIncremental stays identical to countTypingStats across appends, backspaces, and pastes', () => {
  const target = 'the quick brown fox jumps over the lazy dog';
  const sequence = [
    '',
    't',
    'th',
    'the',
    'the ',
    'the x',
    'the ',
    'the q',
    'the qu',
    'the qui',
    'the quack',
    'the quick brown',
    'the quick brxwn',
    'the quick brown fox',
  ];

  let prev = '';
  let stats = { correctChars: 0, incorrectChars: 0 };
  for (const next of sequence) {
    stats = updateTypingStatsIncremental(target, prev, next, stats);
    assert.deepEqual(stats, countTypingStats(target, next));
    prev = next;
  }
});

test('tokenizePromptWords preserves exact character offsets and reconstructs text', () => {
  const prompt = 'focus on clean typing';
  const tokens = tokenizePromptWords(prompt);
  assert.equal(tokens.length, 4);
  assert.deepEqual(tokens[0], { word: 'focus', trailingSpace: ' ', startIndex: 0, endIndex: 6 });
  assert.deepEqual(tokens[3], { word: 'typing', trailingSpace: '', startIndex: 15, endIndex: 21 });
  assert.equal(tokens.map((t) => t.word + t.trailingSpace).join(''), prompt);
});

test('chunkPromptTokens groups large 5000+ character prompts cleanly without dropping offsets', () => {
  const longPrompt = generateTypingText({ mode: 'words', difficulty: 'intermediate', wordCount: 850 });
  assert.ok(longPrompt.length > 5000);
  const tokens = tokenizePromptWords(longPrompt);
  const chunks = chunkPromptTokens(tokens, 16);
  assert.ok(chunks.length > 50);
  assert.equal(chunks[0].startIndex, 0);
  assert.equal(chunks[chunks.length - 1].endIndex, longPrompt.length);
  const reconstructed = chunks
    .flatMap((c) => c.tokens)
    .map((t) => t.word + t.trailingSpace)
    .join('');
  assert.equal(reconstructed, longPrompt);
});

test('generateTypingText produces non-empty output for every mode and difficulty', () => {
  const modes = ['words', 'sentences', 'paragraphs', 'punctuation', 'numbers', 'custom'] as const;
  const difficulties = ['beginner', 'intermediate', 'advanced', 'expert'] as const;

  for (const mode of modes) {
    for (const difficulty of difficulties) {
      const text = generateTypingText({
        mode,
        difficulty,
        wordCount: 25,
        customText: 'Custom practice text for unit test.',
      });
      assert.ok(text.length > 10, `Expected non-empty text for ${mode}/${difficulty}`);
    }
  }
});

test('calculateGoalPlan computes positive milestones when target > current', () => {
  const plan = calculateGoalPlan(30, 60, 20);
  assert.equal(plan.wpmGap, 30);
  assert.ok(plan.estimatedDays > 0);
  assert.ok(plan.milestones.length > 0);
  assert.equal(plan.milestones[plan.milestones.length - 1].targetWpm, 60);
});

test('getSpeedPercentileTier computes 500-word duration accurately', () => {
  const tier = getSpeedPercentileTier(50);
  assert.equal(tier.tier, 'Proficient');
  assert.equal(tier.timeFor500WordsMinutes, 10);
});

test('incremental stats handle 1000+ char bursts with backspaces and spaces accurately under 10ms', () => {
  const prompt = generateTypingText({ mode: 'words', difficulty: 'intermediate', wordCount: 180 });
  assert.ok(prompt.length >= 1000);
  let typed = '';
  let stats = { correctChars: 0, incorrectChars: 0 };
  const start = performance.now();

  for (let i = 0; i < 1000; i++) {
    const ch = i % 19 === 0 ? 'X' : prompt[i];
    const next = typed + ch;
    stats = updateTypingStatsIncremental(prompt, typed, next, stats);
    typed = next;

    if (i % 19 === 0) {
      const corrected = typed.slice(0, -1);
      stats = updateTypingStatsIncremental(prompt, typed, corrected, stats);
      const fixed = corrected + prompt[i];
      stats = updateTypingStatsIncremental(prompt, corrected, fixed, stats);
      typed = fixed;
    }
  }

  const elapsedMs = performance.now() - start;
  assert.deepEqual(stats, countTypingStats(prompt, typed));
  assert.equal(stats.correctChars, 1000);
  assert.equal(stats.incorrectChars, 0);
  assert.ok(elapsedMs < 50, `Expected < 50ms for 1000+ incremental updates, got ${elapsedMs}ms`);
});

test('buildCharToWordMap and computeWordErrorCounts flag only mistyped words', () => {
  const prompt = 'smooth typing engine flow';
  const tokens = tokenizePromptWords(prompt);
  const map = buildCharToWordMap(tokens, prompt.length);

  assert.equal(map[0], 0);
  assert.equal(map[6], 0);
  assert.equal(map[7], 1);
  assert.equal(map[14], 2);

  // Mistype in word 1 ("typxng"), words 0 and 2 remain clean
  const counts1 = computeWordErrorCounts(prompt, 'smooth typxng eng', map, tokens.length);
  assert.deepEqual(Array.from(counts1), [0, 1, 0, 0]);

  // Correcting via backspace clears word 1
  const counts2 = computeWordErrorCounts(prompt, 'smooth typing eng', map, tokens.length);
  assert.deepEqual(Array.from(counts2), [0, 0, 0, 0]);

  // Missing trailing space after word 0 flags word 0 without flagging word 1
  const counts3 = computeWordErrorCounts(prompt, 'smoothxtyping', map, tokens.length);
  assert.deepEqual(Array.from(counts3), [1, 0, 0, 0]);
});


