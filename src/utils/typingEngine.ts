export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type TextMode = 'words' | 'sentences' | 'paragraphs' | 'punctuation' | 'numbers' | 'custom';
export type TestDuration = 15 | 30 | 60 | 120;

export interface CharEvaluation {
  char: string;
  typed: string | undefined;
  status: 'correct' | 'incorrect' | 'pending';
}

export interface TypingProgress {
  chars: CharEvaluation[];
  correctChars: number;
  incorrectChars: number;
  typedLength: number;
  completedWords: number;
  isComplete: boolean;
}

export interface WpmSample {
  second: number;
  wpm: number;
  rawWpm: number;
  errors: number;
}

export interface TestResultSummary {
  id: string;
  mode: TextMode;
  difficulty: DifficultyLevel;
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
  samples: WpmSample[];
  createdAt: string;
  targetText?: string;
  typedText?: string;
  keystrokeCorrect?: number;
  keystrokeTotal?: number;
  weekId?: string;
  validated?: boolean;
  weeklyRejectionReason?: string;
}

export function calculateWpm(correctChars: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || correctChars <= 0) return 0;
  const minutes = elapsedSeconds / 60;
  return Math.max(0, Math.round(correctChars / 5 / minutes));
}

export function calculateRawWpm(totalTypedChars: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || totalTypedChars <= 0) return 0;
  const minutes = elapsedSeconds / 60;
  return Math.max(0, Math.round(totalTypedChars / 5 / minutes));
}

export function calculateAccuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 100;
  const ratio = (Math.max(0, correctKeystrokes) / totalKeystrokes) * 100;
  return Math.min(100, Math.max(0, Math.round(ratio * 10) / 10));
}

export function calculateConsistency(wpmSamples: number[]): number {
  const valid = wpmSamples.filter((v) => Number.isFinite(v) && v >= 0);
  if (valid.length < 2) return valid.length === 1 && valid[0] > 0 ? 100 : 0;
  const mean = valid.reduce((sum, v) => sum + v, 0) / valid.length;
  if (mean <= 0) return 0;
  const variance = valid.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / valid.length;
  const stdDev = Math.sqrt(variance);
  const cv = (stdDev / mean) * 100;
  return Math.max(0, Math.min(100, Math.round(100 - cv)));
}

export function evaluateTypingProgress(targetText: string, typedText: string): TypingProgress {
  let correctChars = 0;
  let incorrectChars = 0;

  const chars: CharEvaluation[] = new Array(targetText.length);
  for (let i = 0; i < targetText.length; i++) {
    const targetChar = targetText[i];
    if (i < typedText.length) {
      const typedChar = typedText[i];
      if (typedChar === targetChar) {
        correctChars++;
        chars[i] = { char: targetChar, typed: typedChar, status: 'correct' };
      } else {
        incorrectChars++;
        chars[i] = { char: targetChar, typed: typedChar, status: 'incorrect' };
      }
    } else {
      chars[i] = { char: targetChar, typed: undefined, status: 'pending' };
    }
  }

  const completedWords = typedText
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;

  return {
    chars,
    correctChars,
    incorrectChars,
    typedLength: typedText.length,
    completedWords,
    isComplete: targetText.length > 0 && typedText.length >= targetText.length,
  };
}

export function countTypingStats(
  targetText: string,
  typedText: string
): { correctChars: number; incorrectChars: number } {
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
  return { correctChars, incorrectChars };
}

export interface PromptWordToken {
  word: string;
  trailingSpace: string;
  startIndex: number;
  endIndex: number;
}

export function tokenizePromptWords(targetText: string): PromptWordToken[] {
  const tokens: PromptWordToken[] = [];
  let i = 0;
  const len = targetText.length;

  while (i < len) {
    const start = i;
    while (i < len && targetText[i] !== ' ') {
      i++;
    }
    const word = targetText.slice(start, i);
    const spaceStart = i;
    while (i < len && targetText[i] === ' ') {
      i++;
    }
    const trailingSpace = targetText.slice(spaceStart, i);
    tokens.push({
      word,
      trailingSpace,
      startIndex: start,
      endIndex: i,
    });
  }

  return tokens;
}

export function buildCharToWordMap(
  tokens: PromptWordToken[],
  targetLength: number
): Int32Array {
  const map = new Int32Array(targetLength);
  map.fill(-1);
  for (let w = 0; w < tokens.length; w++) {
    const tok = tokens[w];
    const end = Math.min(targetLength, tok.endIndex);
    for (let i = tok.startIndex; i < end; i++) {
      map[i] = w;
    }
  }
  return map;
}

export function computeWordErrorCounts(
  targetText: string,
  typedText: string,
  charToWordMap: Int32Array,
  wordCount: number
): Int32Array {
  const counts = new Int32Array(wordCount);
  const limit = Math.min(targetText.length, typedText.length, charToWordMap.length);
  for (let i = 0; i < limit; i++) {
    if (typedText[i] !== targetText[i]) {
      const w = charToWordMap[i];
      if (w >= 0) {
        counts[w] += 1;
      }
    }
  }
  return counts;
}

export function updateTypingStatsIncremental(
  targetText: string,
  prevTyped: string,
  nextTyped: string,
  prevStats: { correctChars: number; incorrectChars: number }
): { correctChars: number; incorrectChars: number } {
  const prevLen = prevTyped.length;
  const nextLen = nextTyped.length;

  // O(1) fast path: single-character append at the end
  if (nextLen === prevLen + 1 && nextTyped.startsWith(prevTyped)) {
    const idx = prevLen;
    if (idx < targetText.length) {
      if (nextTyped[idx] === targetText[idx]) {
        return {
          correctChars: prevStats.correctChars + 1,
          incorrectChars: prevStats.incorrectChars,
        };
      }
      return {
        correctChars: prevStats.correctChars,
        incorrectChars: prevStats.incorrectChars + 1,
      };
    }
    return prevStats;
  }

  // O(1) fast path: single-character backspace at the end
  if (nextLen === prevLen - 1 && prevTyped.startsWith(nextTyped)) {
    const idx = nextLen;
    if (idx < targetText.length) {
      if (prevTyped[idx] === targetText[idx]) {
        return {
          correctChars: Math.max(0, prevStats.correctChars - 1),
          incorrectChars: prevStats.incorrectChars,
        };
      }
      return {
        correctChars: prevStats.correctChars,
        incorrectChars: Math.max(0, prevStats.incorrectChars - 1),
      };
    }
    return prevStats;
  }

  // Fallback for multi-character paste or mid-string edits
  return countTypingStats(targetText, nextTyped);
}

export interface PromptTokenChunk {
  tokens: PromptWordToken[];
  startIndex: number;
  endIndex: number;
}

export function chunkPromptTokens(
  tokens: PromptWordToken[],
  chunkSize = 16
): PromptTokenChunk[] {
  if (tokens.length === 0) return [];
  const safeSize = Math.max(1, chunkSize);
  const chunks: PromptTokenChunk[] = [];
  for (let i = 0; i < tokens.length; i += safeSize) {
    const slice = tokens.slice(i, i + safeSize);
    chunks.push({
      tokens: slice,
      startIndex: slice[0].startIndex,
      endIndex: slice[slice.length - 1].endIndex,
    });
  }
  return chunks;
}

const BEGINNER_WORDS = [
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had',
  'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his',
  'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy',
  'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'ask', 'big',
  'end', 'far', 'few', 'got', 'hot', 'job', 'key', 'low', 'map', 'men',
  'run', 'set', 'sit', 'top', 'try', 'win', 'yes', 'red', 'box', 'car',
  'home', 'hand', 'time', 'work', 'word', 'read', 'book', 'desk', 'lamp',
  'fast', 'slow', 'calm', 'kind', 'mind', 'move', 'play', 'open', 'turn',
];

const INTERMEDIATE_WORDS = [
  'always', 'answer', 'around', 'because', 'become', 'before', 'better',
  'between', 'bridge', 'bright', 'building', 'button', 'career', 'center',
  'change', 'charge', 'choice', 'clear', 'client', 'coffee', 'column',
  'common', 'control', 'create', 'credit', 'custom', 'decade', 'define',
  'design', 'detail', 'direct', 'double', 'driver', 'editor', 'effort',
  'energy', 'engine', 'enough', 'ensure', 'expert', 'factor', 'family',
  'famous', 'filter', 'finger', 'finish', 'flight', 'focus', 'follow',
  'format', 'future', 'garden', 'global', 'ground', 'growth', 'handle',
  'health', 'helper', 'history', 'honest', 'impact', 'income', 'inform',
  'inside', 'intent', 'invest', 'island', 'jacket', 'launch', 'layout',
];

const ADVANCED_WORDS = [
  'algorithm', 'architecture', 'benchmark', 'calibration', 'chronology',
  'collaboration', 'complexity', 'comprehensive', 'consistency', 'continuous',
  'coordination', 'cryptography', 'deliberate', 'deterministic', 'distribution',
  'efficiency', 'ergonomic', 'evaluation', 'foundation', 'framework',
  'frequency', 'functionality', 'implementation', 'infrastructure', 'integration',
  'keyboard', 'knowledge', 'maintenance', 'measurement', 'methodology',
  'observation', 'optimization', 'organization', 'performance', 'persistence',
  'precision', 'productivity', 'reliability', 'repetition', 'resilience',
  'responsive', 'rhythmically', 'specification', 'sustainability', 'systematic',
  'throughput', 'typography', 'understanding', 'utilization', 'verification',
];

const EXPERT_WORDS = [
  'acknowledgment', 'asymmetrical', 'authentication', 'bibliography',
  'characteristic', 'classification', 'compartmentalize', 'comprehension',
  'confidentiality', 'conscientious', 'counterintuitive', 'decentralization',
  'disproportionate', 'electromagnetic', 'entrepreneurship', 'extraterrestrial',
  'heterogeneous', 'hyperparameter', 'idiosyncratic', 'incomprehensible',
  'indistinguishable', 'infrastructure', 'interdisciplinary', 'juxtaposition',
  'knowledgeable', 'lexicographical', 'metamorphosis', 'misinterpretation',
  'multidimensional', 'neuroplasticity', 'nonetheless', 'oversimplification',
  'parallelization', 'philosophical', 'preconception', 'reconciliation',
  'representation', 'retrospective', 'standardization', 'troubleshooting',
];

const SENTENCES_BY_DIFFICULTY: Record<DifficultyLevel, string[]> = {
  beginner: [
    'Keep your eyes on the screen and let your fingers rest on the home row.',
    'Small daily practice sessions build steady speed over time.',
    'Good posture helps your hands move smoothly across the keys.',
    'Focus on hitting the right key first and speed will follow naturally.',
    'Take a short breath and keep an even pace on every word.',
    'Read one word ahead so your fingers stay ready for the next letter.',
  ],
  intermediate: [
    'Consistent accuracy creates the foundation for effortless high-speed typing.',
    'Most typing errors happen when your hands rush through unfamiliar letter pairs.',
    'Learning the exact reach for each finger reduces unnecessary wrist movement.',
    'Track your weak keys after each session and practice them slowly for two minutes.',
    'A calm rhythm allows your muscle memory to work without conscious hesitation.',
    'Developing clean typing habits early saves hundreds of hours over a career.',
  ],
  advanced: [
    'Deliberate practice emphasizes immediate error correction rather than mindless repetition across long sessions.',
    'When programmers transition between prose and syntax, muscle memory must adapt seamlessly to brackets and operators.',
    'Ergonomic keyboard alignment minimizes lateral ulnar deviation and keeps tendons relaxed during extended sprints.',
    'Sustained typing throughput depends less on peak burst velocity and more on eliminating micro-pauses between syllables.',
    'Benchmarking raw speed alongside net accuracy reveals whether hesitation or misstrokes limit your progress.',
  ],
  expert: [
    'Psychomotor synchronization between visual saccades and finger flexors determines upper-bound typist consistency under cognitive load.',
    'Asymmetrical key-travel distributions across staggered QWERTY columns impose subtle biomechanical trade-offs on ring and pinky digits.',
    'Quantifying inter-keystroke intervals exposes latency spikes caused by awkward same-finger bigrams and rapid hand-alternation shifts.',
    'High-reliability transcription demands disciplined error awareness so typographical anomalies never compound across consecutive clauses.',
  ],
};

const PARAGRAPHS_BY_DIFFICULTY: Record<DifficultyLevel, string[]> = {
  beginner: [
    'Typing without looking down is a skill anyone can learn with patient practice. Start by placing your left fingers on A, S, D, and F, and your right fingers on J, K, L, and the semicolon key. Your thumbs rest lightly on the spacebar. Every time you press a letter, return your finger gently back to its home key.',
    'Short sessions every day work much better than one long session once a week. When you practice for ten minutes in the morning, your brain remembers the finger paths while you sleep. Stay relaxed, keep your wrists level, and aim for clean words before trying to go faster.',
  ],
  intermediate: [
    'Touch typing transforms the keyboard from an obstacle into a direct extension of your thoughts. When you no longer hunt for letters, your working memory stays completely focused on writing clearly, solving problems, or communicating with colleagues. Progress begins with honest measurement: watch your accuracy percentage climb above ninety-six percent before pushing your pace.',
    'Every keyboard has small raised bumps on the F and J keys so you can center your hands by touch alone. Whenever you pause or switch away from the mouse, use those tactile ridges to reset your hand position immediately. Over a few weeks, reaching for upper and lower rows becomes completely automatic.',
  ],
  advanced: [
    'Modern knowledge work requires fluid transitions between natural language, structured formatting, and technical notation. Whether you are drafting project specifications, querying relational tables, or refactoring TypeScript modules, reducing friction at the keyboard preserves deep mental momentum. Instead of chasing peak five-second bursts, cultivate an unhurried cadence where every keystroke lands deliberately.',
    'Understanding how typing speed is measured clarifies why accuracy always outranks raw speed. Standard words per minute treats every five characters, including spaces and punctuation, as one standardized word. Because uncorrected errors penalize your net rate, a typist maintaining ninety-eight percent accuracy at sixty-five words per minute consistently outperforms a frantic typist hitting eighty raw words with frequent backspaces.',
  ],
  expert: [
    'Empirical studies of expert typists demonstrate that visual lookahead precedes physical execution by roughly three to eight characters, forming an overlapping motor pipeline. As familiarity with common morphological chunks increases, the nervous system ceases processing individual letters and instead dispatches pre-compiled finger chords for suffixes like -tion, -ment, and -ing. Optimizing this pipeline requires targeted drills on rare consonant clusters, balanced hand alternation, and calm composure whenever a misstroke disrupts rhythm.',
  ],
};

const PUNCTUATION_SNIPPETS = [
  '"Wait," she asked, "did you save the file—or is it still unsaved?"',
  'Check the schedule: Monday (9:00 AM), Wednesday (2:30 PM), and Friday (4:15 PM).',
  'Note: use semi-colons carefully; they link closely related clauses, don\'t they?',
  'Wait! Can you verify the total—$148.50—before we finalize the invoice?',
  'First, open Settings; second, select "Keyboard Layout"; third, click Apply.',
  'Actually, it\'s faster to type cleanly (98% accuracy) than to spam Backspace!',
  'Who said, "Practice doesn\'t make perfect; permanent practice makes permanent"?',
];

const NUMBER_SNIPPETS = [
  'Order #4821 shipped on 2026-11-18 with 14 units totaling $392.40.',
  'Server ports 3000, 5432, 8080, and 443 responded in 12ms, 18ms, 9ms, and 24ms.',
  'Coordinates 37.7749 N, 122.4194 W recorded 68.5 F and 1013.25 hPa pressure.',
  'Invoice 904-17: 25 licenses x $19.99 = $499.75 (discount 15% applied).',
  'Pin codes 7391, 4058, 8216, and 6490 rotated every 90 days across 12 teams.',
  'Benchmark run 04/09: 74 WPM, 97.8% accuracy, 370 chars in 60.0 seconds.',
];

function pickRandom<T>(items: T[], count: number): T[] {
  const result: T[] = [];
  for (let i = 0; i < count; i++) {
    result.push(items[Math.floor(Math.random() * items.length)]);
  }
  return result;
}

export function generateTypingText(options: {
  mode: TextMode;
  difficulty: DifficultyLevel;
  wordCount?: number;
  customText?: string;
}): string {
  const { mode, difficulty, wordCount = 45, customText } = options;

  if (mode === 'custom') {
    const cleaned = (customText || '').replace(/\s+/g, ' ').trim();
    if (cleaned.length > 0) return cleaned;
    return 'Paste or write your own custom paragraph in the box above to practice any material you want.';
  }

  if (mode === 'sentences') {
    const pool = SENTENCES_BY_DIFFICULTY[difficulty];
    const targetSentences = difficulty === 'beginner' ? 3 : 4;
    const picked: string[] = [];
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    for (let i = 0; i < targetSentences; i++) {
      picked.push(shuffled[i % shuffled.length]);
    }
    return picked.join(' ');
  }

  if (mode === 'paragraphs') {
    const pool = PARAGRAPHS_BY_DIFFICULTY[difficulty];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  if (mode === 'punctuation') {
    const shuffled = [...PUNCTUATION_SNIPPETS].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3).join(' ');
  }

  if (mode === 'numbers') {
    const shuffled = [...NUMBER_SNIPPETS].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3).join(' ');
  }

  const wordBankMap: Record<DifficultyLevel, string[]> = {
    beginner: BEGINNER_WORDS,
    intermediate: [...BEGINNER_WORDS.slice(0, 20), ...INTERMEDIATE_WORDS],
    advanced: [...INTERMEDIATE_WORDS.slice(0, 25), ...ADVANCED_WORDS],
    expert: [...ADVANCED_WORDS.slice(0, 20), ...EXPERT_WORDS],
  };

  const bank = wordBankMap[difficulty];
  return pickRandom(bank, wordCount).join(' ');
}

export interface GoalPlanEstimate {
  wpmGap: number;
  estimatedDays: number;
  estimatedWeeks: number;
  recommendedDailyWords: number;
  accuracyTarget: number;
  milestones: Array<{ week: number; targetWpm: number; focus: string }>;
}

export function calculateGoalPlan(
  currentWpm: number,
  targetWpm: number,
  dailyMinutes: number
): GoalPlanEstimate {
  const safeCurrent = Math.max(5, Math.min(220, currentWpm));
  const safeTarget = Math.max(safeCurrent, Math.min(250, targetWpm));
  const safeMinutes = Math.max(5, Math.min(180, dailyMinutes));

  const wpmGap = safeTarget - safeCurrent;
  if (wpmGap === 0) {
    return {
      wpmGap: 0,
      estimatedDays: 0,
      estimatedWeeks: 0,
      recommendedDailyWords: Math.round(safeCurrent * safeMinutes * 0.7),
      accuracyTarget: 97,
      milestones: [],
    };
  }

  // Realistic improvement rate scales with available daily practice minutes
  // and diminishes slightly at higher speeds.
  const speedDifficultyFactor = safeCurrent >= 80 ? 0.45 : safeCurrent >= 55 ? 0.65 : 0.85;
  const dailyGainWpm = Math.min(1.4, (safeMinutes / 15) * 0.45 * speedDifficultyFactor);
  const estimatedDays = Math.max(3, Math.ceil(wpmGap / Math.max(0.15, dailyGainWpm)));
  const estimatedWeeks = Math.max(1, Math.ceil(estimatedDays / 7));

  const milestones: Array<{ week: number; targetWpm: number; focus: string }> = [];
  const stepCount = Math.min(6, estimatedWeeks);
  for (let i = 1; i <= stepCount; i++) {
    const progress = i / stepCount;
    const milestoneWpm = Math.round(safeCurrent + wpmGap * progress);
    const focus =
      progress <= 0.35
        ? 'Accuracy above 96% and eliminating look-downs'
        : progress <= 0.7
          ? 'Smooth bigram transitions and steady cadence'
          : 'Sustained rhythm at target pace with minimal backspacing';
    milestones.push({
      week: Math.ceil((estimatedWeeks * i) / stepCount),
      targetWpm: milestoneWpm,
      focus,
    });
  }

  return {
    wpmGap,
    estimatedDays,
    estimatedWeeks,
    recommendedDailyWords: Math.round(safeCurrent * safeMinutes * 0.7),
    accuracyTarget: safeTarget >= 80 ? 98 : 96,
    milestones,
  };
}

export interface SpeedTierInfo {
  tier: string;
  percentileLabel: string;
  summary: string;
  timeFor500WordsMinutes: number;
}

export function getSpeedPercentileTier(wpm: number): SpeedTierInfo {
  const safeWpm = Math.max(1, wpm);
  const timeFor500WordsMinutes = Math.round((500 / safeWpm) * 10) / 10;

  if (safeWpm < 25) {
    return {
      tier: 'Beginner',
      percentileLabel: 'Developing foundational key locations',
      summary: 'Focus on home-row anchoring and avoiding looking at the keyboard.',
      timeFor500WordsMinutes,
    };
  }
  if (safeWpm < 45) {
    return {
      tier: 'Everyday Average',
      percentileLabel: 'Typical casual computer user pace',
      summary: 'Comfortable for short messages; structured touch typing can double your output.',
      timeFor500WordsMinutes,
    };
  }
  if (safeWpm < 65) {
    return {
      tier: 'Proficient',
      percentileLabel: 'Above average workplace fluency',
      summary: 'Strong pace for daily writing, email, note-taking, and university coursework.',
      timeFor500WordsMinutes,
    };
  }
  if (safeWpm < 85) {
    return {
      tier: 'Fast Professional',
      percentileLabel: 'High-efficiency writing & coding pace',
      summary: 'Your fingers keep pace with real-time composition and technical workflows.',
      timeFor500WordsMinutes,
    };
  }
  if (safeWpm < 110) {
    return {
      tier: 'Advanced Typist',
      percentileLabel: 'Top-tier productivity speed',
      summary: 'Minimal motor friction; focus on consistency across punctuation and code.',
      timeFor500WordsMinutes,
    };
  }
  return {
    tier: 'Elite Speed',
    percentileLabel: 'Competitive-grade velocity',
    summary: 'Exceptional muscle memory and lookahead synchronization.',
    timeFor500WordsMinutes,
  };
}
