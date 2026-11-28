import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { TypingTestStudio } from '../components/TypingTestStudio';
import { AdUnit } from '../components/AdUnit';
import {
  calculateAccuracy,
  calculateGoalPlan,
  calculateRawWpm,
  calculateWpm,
  getSpeedPercentileTier,
} from '../utils/typingEngine';

type ToolSlug =
  | 'wpm-calculator'
  | 'accuracy-calculator'
  | 'speed-comparison'
  | 'goal-calculator'
  | 'student-test'
  | 'paragraph-test'
  | 'custom-text';

const TOOLS_META: Array<{
  slug: ToolSlug;
  title: string;
  shortLabel: string;
  description: string;
}> = [
  {
    slug: 'wpm-calculator',
    title: 'WPM Calculator',
    shortLabel: 'WPM Calculator',
    description:
      'Convert total typed characters, errors, and elapsed time into Gross WPM, Net WPM, and Characters Per Minute (CPM).',
  },
  {
    slug: 'accuracy-calculator',
    title: 'Typing Accuracy Calculator',
    shortLabel: 'Accuracy Calculator',
    description:
      'Calculate exact keystroke accuracy percentage and error rate from total keystrokes and mistakes.',
  },
  {
    slug: 'speed-comparison',
    title: 'Typing Speed Comparison',
    shortLabel: 'Speed Comparison',
    description:
      'See where any WPM score sits across beginner, everyday, workplace, and competitive tiers plus real-world time savings.',
  },
  {
    slug: 'goal-calculator',
    title: 'Daily Typing Goal Calculator',
    shortLabel: 'Goal Calculator',
    description:
      'Estimate how many weeks and daily sessions it takes to progress from your current WPM to your target speed.',
  },
  {
    slug: 'student-test',
    title: 'Typing Test for Students',
    shortLabel: 'Student Test',
    description:
      'Clean 60-second classroom-friendly typing test using clear academic sentences and accurate WPM grading.',
  },
  {
    slug: 'paragraph-test',
    title: 'Paragraph Typing Test',
    shortLabel: 'Paragraph Test',
    description:
      'Practice sustained multi-sentence prose to measure endurance, consistency, and real-world writing flow.',
  },
  {
    slug: 'custom-text',
    title: 'Custom Text Typing Test',
    shortLabel: 'Custom Text Test',
    description:
      'Paste any passage—study notes, speech drafts, or code—and measure your WPM and accuracy on your own content.',
  },
];

export function TypingToolsPage() {
  const { tool } = useParams<{ tool?: string }>();
  const navigate = useNavigate();

  const activeTool: ToolSlug = TOOLS_META.some((t) => t.slug === tool)
    ? (tool as ToolSlug)
    : 'wpm-calculator';
  const meta = TOOLS_META.find((t) => t.slug === activeTool) ?? TOOLS_META[0];

  // 1. WPM Calculator state
  const [totalCharsInput, setTotalCharsInput] = useState(320);
  const [errorCharsInput, setErrorCharsInput] = useState(10);
  const [secondsInput, setSecondsInput] = useState(60);

  const wpmCalc = useMemo(() => {
    const safeTotal = Math.max(0, totalCharsInput);
    const safeErrors = Math.max(0, Math.min(safeTotal, errorCharsInput));
    const safeSec = Math.max(1, secondsInput);
    const correctChars = safeTotal - safeErrors;
    const netWpm = calculateWpm(correctChars, safeSec);
    const grossWpm = calculateRawWpm(safeTotal, safeSec);
    const cpm = Math.round((correctChars / safeSec) * 60);
    const acc = calculateAccuracy(correctChars, safeTotal);
    return { netWpm, grossWpm, cpm, acc, correctChars };
  }, [totalCharsInput, errorCharsInput, secondsInput]);

  // 2. Accuracy Calculator state
  const [totalKeystrokes, setTotalKeystrokes] = useState(400);
  const [mistakeKeystrokes, setMistakeKeystrokes] = useState(12);

  const accCalc = useMemo(() => {
    const safeTotal = Math.max(1, totalKeystrokes);
    const safeErrors = Math.max(0, Math.min(safeTotal, mistakeKeystrokes));
    const correct = safeTotal - safeErrors;
    const accuracy = calculateAccuracy(correct, safeTotal);
    const errorRate = Math.round((100 - accuracy) * 10) / 10;
    return { correct, accuracy, errorRate };
  }, [totalKeystrokes, mistakeKeystrokes]);

  // 3. Speed Comparison state
  const [compareWpm, setCompareWpm] = useState(62);
  const speedTier = useMemo(() => getSpeedPercentileTier(compareWpm), [compareWpm]);

  // 4. Daily Goal Calculator state
  const [currentGoalWpm, setCurrentGoalWpm] = useState(35);
  const [targetGoalWpm, setTargetGoalWpm] = useState(65);
  const [dailyPracticeMins, setDailyPracticeMins] = useState(15);
  const goalPlan = useMemo(
    () => calculateGoalPlan(currentGoalWpm, targetGoalWpm, dailyPracticeMins),
    [currentGoalWpm, targetGoalWpm, dailyPracticeMins]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <SeoHead
        title={`${meta.title} – HorseTyping Typing Tools`}
        description={meta.description}
        canonicalPath={tool ? `/typing-tools/${activeTool}` : '/typing-tools'}
      />

      <Breadcrumbs
        items={
          tool
            ? [{ label: 'Typing Tools', to: '/typing-tools' }, { label: meta.title }]
            : [{ label: 'Typing Tools' }]
        }
      />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#d1d0c5] sm:text-3xl">{meta.title}</h1>
        <p className="mt-2 max-w-3xl text-sm text-[#9ea0a6]">{meta.description}</p>
      </div>

      {/* Tool Selector */}
      <div
        role="tablist"
        aria-label="Typing tools"
        className="mb-8 flex flex-wrap gap-1.5 rounded-lg border border-[#3d4044] bg-[#2c2e31] p-1.5"
      >
        {TOOLS_META.map((item) => {
          const active = item.slug === activeTool;
          return (
            <button
              key={item.slug}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => navigate(`/typing-tools/${item.slug}`)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#323437] text-[#e2b714]'
                  : 'text-[#9ea0a6] hover:text-[#d1d0c5]'
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Tool View */}
      {activeTool === 'wpm-calculator' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#d1d0c5]">Enter Session Numbers</h2>
            <div>
              <label htmlFor="wpm-total-chars" className="block text-xs font-medium text-[#d1d0c5]">
                Total Characters Typed (including spaces)
              </label>
              <input
                id="wpm-total-chars"
                type="number"
                min={0}
                max={50000}
                value={totalCharsInput}
                onChange={(e) => setTotalCharsInput(Number(e.target.value) || 0)}
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 font-mono text-sm text-[#d1d0c5]"
              />
            </div>
            <div>
              <label htmlFor="wpm-error-chars" className="block text-xs font-medium text-[#d1d0c5]">
                Uncorrected / Incorrect Characters
              </label>
              <input
                id="wpm-error-chars"
                type="number"
                min={0}
                max={totalCharsInput}
                value={errorCharsInput}
                onChange={(e) => setErrorCharsInput(Number(e.target.value) || 0)}
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 font-mono text-sm text-[#d1d0c5]"
              />
            </div>
            <div>
              <label htmlFor="wpm-seconds" className="block text-xs font-medium text-[#d1d0c5]">
                Duration (seconds)
              </label>
              <input
                id="wpm-seconds"
                type="number"
                min={1}
                max={7200}
                value={secondsInput}
                onChange={(e) => setSecondsInput(Number(e.target.value) || 1)}
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 font-mono text-sm text-[#d1d0c5]"
              />
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
            <h2 className="text-base font-semibold text-[#d1d0c5]">Calculated Typing Speed</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 font-mono tabular-nums">
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="font-sans text-xs text-[#9ea0a6]">Net WPM</span>
                <div data-testid="calc-net-wpm" className="mt-1 text-3xl font-bold text-[#e2b714]">
                  {wpmCalc.netWpm}
                </div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="font-sans text-xs text-[#9ea0a6]">Gross (Raw) WPM</span>
                <div className="mt-1 text-3xl font-bold text-[#d1d0c5]">{wpmCalc.grossWpm}</div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="font-sans text-xs text-[#9ea0a6]">Net CPM</span>
                <div className="mt-1 text-2xl font-semibold text-[#d1d0c5]">{wpmCalc.cpm}</div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="font-sans text-xs text-[#9ea0a6]">Accuracy</span>
                <div className="mt-1 text-2xl font-semibold text-[#7ec699]">{wpmCalc.acc}%</div>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#9ea0a6]">
              Formula: Standard typing benchmarks define 1 word as 5 characters. Net WPM divides{' '}
              <span className="font-mono text-[#d1d0c5]">(Correct Chars ÷ 5)</span> by elapsed minutes.
            </p>
          </div>
        </div>
      )}

      {activeTool === 'accuracy-calculator' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#d1d0c5]">Keystroke Counts</h2>
            <div>
              <label htmlFor="acc-total" className="block text-xs font-medium text-[#d1d0c5]">
                Total Keystrokes Pressed
              </label>
              <input
                id="acc-total"
                type="number"
                min={1}
                max={100000}
                value={totalKeystrokes}
                onChange={(e) => setTotalKeystrokes(Number(e.target.value) || 1)}
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 font-mono text-sm text-[#d1d0c5]"
              />
            </div>
            <div>
              <label htmlFor="acc-errors" className="block text-xs font-medium text-[#d1d0c5]">
                Incorrect Keystrokes
              </label>
              <input
                id="acc-errors"
                type="number"
                min={0}
                max={totalKeystrokes}
                value={mistakeKeystrokes}
                onChange={(e) => setMistakeKeystrokes(Number(e.target.value) || 0)}
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 font-mono text-sm text-[#d1d0c5]"
              />
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
            <h2 className="text-base font-semibold text-[#d1d0c5]">Accuracy Breakdown</h2>
            <div className="mt-4 grid grid-cols-3 gap-3 font-mono tabular-nums">
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="font-sans text-xs text-[#9ea0a6]">Accuracy</span>
                <div data-testid="calc-accuracy" className="mt-1 text-2xl font-bold text-[#e2b714]">
                  {accCalc.accuracy}%
                </div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="font-sans text-xs text-[#9ea0a6]">Error Rate</span>
                <div className="mt-1 text-2xl font-bold text-[#ca4754]">{accCalc.errorRate}%</div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="font-sans text-xs text-[#9ea0a6]">Clean Keys</span>
                <div className="mt-1 text-2xl font-bold text-[#7ec699]">{accCalc.correct}</div>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#9ea0a6]">
              Aim for 96% or higher during regular practice. Dropping below 93% usually means your fingers are rushing faster than visual lookahead can track.
            </p>
          </div>
        </div>
      )}

      {activeTool === 'speed-comparison' && (
        <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <label htmlFor="compare-wpm-range" className="text-sm font-semibold text-[#d1d0c5]">
                Your Typing Speed:{' '}
                <span className="font-mono text-lg text-[#e2b714]">{compareWpm} WPM</span>
              </label>
              <p className="text-xs text-[#9ea0a6]">
                Adjust the slider or enter your WPM to inspect benchmark tiers and time spent on a 500-word essay or email.
              </p>
            </div>
            <input
              id="compare-wpm-range"
              type="range"
              min={15}
              max={140}
              value={compareWpm}
              onChange={(e) => setCompareWpm(Number(e.target.value))}
              className="w-full max-w-xs accent-[#e2b714]"
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
              <span className="text-xs text-[#9ea0a6]">Speed Tier</span>
              <div className="mt-1 text-xl font-bold text-[#e2b714]">{speedTier.tier}</div>
              <p className="mt-1 text-xs text-[#9ea0a6]">{speedTier.percentileLabel}</p>
            </div>
            <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
              <span className="text-xs text-[#9ea0a6]">Time for 500 Words</span>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#d1d0c5]">
                {speedTier.timeFor500WordsMinutes} min
              </div>
              <p className="mt-1 text-xs text-[#9ea0a6]">Continuous typing time</p>
            </div>
            <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
              <span className="text-xs text-[#9ea0a6]">Recommended Next Focus</span>
              <p className="mt-1 text-xs leading-relaxed text-[#d1d0c5]">{speedTier.summary}</p>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#3d4044] text-[#9ea0a6]">
                  <th className="py-2 pr-4">WPM Range</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2">Typical Context</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3d4044]/60 text-[#d1d0c5]">
                <tr>
                  <td className="py-2.5 pr-4 font-mono">10 – 24 WPM</td>
                  <td className="py-2.5 pr-4">Beginner</td>
                  <td className="py-2.5 text-[#9ea0a6]">Visual key searching; learning home row</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono">25 – 44 WPM</td>
                  <td className="py-2.5 pr-4">Everyday Average</td>
                  <td className="py-2.5 text-[#9ea0a6]">Casual messaging and basic office tasks</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono">45 – 64 WPM</td>
                  <td className="py-2.5 pr-4">Proficient</td>
                  <td className="py-2.5 text-[#9ea0a6]">University coursework, reports, customer support</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono">65 – 84 WPM</td>
                  <td className="py-2.5 pr-4">Fast Professional</td>
                  <td className="py-2.5 text-[#9ea0a6]">Software engineering, technical writing, transcription</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono">85+ WPM</td>
                  <td className="py-2.5 pr-4">Advanced / Elite</td>
                  <td className="py-2.5 text-[#9ea0a6]">Near-instant thought-to-text fluency</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTool === 'goal-calculator' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#d1d0c5]">Set Your Target</h2>
            <div>
              <label htmlFor="goal-current" className="block text-xs font-medium text-[#d1d0c5]">
                Current Speed (WPM)
              </label>
              <input
                id="goal-current"
                type="number"
                min={5}
                max={200}
                value={currentGoalWpm}
                onChange={(e) => setCurrentGoalWpm(Number(e.target.value) || 5)}
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 font-mono text-sm text-[#d1d0c5]"
              />
            </div>
            <div>
              <label htmlFor="goal-target" className="block text-xs font-medium text-[#d1d0c5]">
                Target Speed (WPM)
              </label>
              <input
                id="goal-target"
                type="number"
                min={currentGoalWpm}
                max={240}
                value={targetGoalWpm}
                onChange={(e) => setTargetGoalWpm(Number(e.target.value) || currentGoalWpm)}
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 font-mono text-sm text-[#d1d0c5]"
              />
            </div>
            <div>
              <label htmlFor="goal-minutes" className="block text-xs font-medium text-[#d1d0c5]">
                Daily Practice Time (minutes)
              </label>
              <input
                id="goal-minutes"
                type="number"
                min={5}
                max={120}
                value={dailyPracticeMins}
                onChange={(e) => setDailyPracticeMins(Number(e.target.value) || 10)}
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 font-mono text-sm text-[#d1d0c5]"
              />
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
            <h2 className="text-base font-semibold text-[#d1d0c5]">Estimated Training Roadmap</h2>
            <div className="mt-4 grid grid-cols-3 gap-3 font-mono tabular-nums">
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-3.5">
                <span className="font-sans text-xs text-[#9ea0a6]">Timeline</span>
                <div className="mt-1 text-xl font-bold text-[#e2b714]">
                  ~{goalPlan.estimatedWeeks} wks
                </div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-3.5">
                <span className="font-sans text-xs text-[#9ea0a6]">Daily Volume</span>
                <div className="mt-1 text-xl font-bold text-[#d1d0c5]">
                  {goalPlan.recommendedDailyWords} wds
                </div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-3.5">
                <span className="font-sans text-xs text-[#9ea0a6]">Accuracy Floor</span>
                <div className="mt-1 text-xl font-bold text-[#7ec699]">
                  {goalPlan.accuracyTarget}%
                </div>
              </div>
            </div>

            {goalPlan.milestones.length > 0 ? (
              <ul className="mt-5 space-y-2 text-xs">
                {goalPlan.milestones.map((m) => (
                  <li
                    key={m.week}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#3d4044] bg-[#26282b] px-3.5 py-2.5"
                  >
                    <span className="font-mono font-semibold text-[#e2b714]">
                      Week {m.week} · {m.targetWpm} WPM
                    </span>
                    <span className="text-[#9ea0a6]">{m.focus}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-xs text-[#9ea0a6]">
                Your target WPM matches your current WPM—increase your target above {currentGoalWpm} WPM to generate milestones.
              </p>
            )}
          </div>
        </div>
      )}

      {activeTool === 'student-test' && (
        <TypingTestStudio
          initialMode="sentences"
          initialDifficulty="beginner"
          initialDuration={60}
          lockMode
        />
      )}

      {activeTool === 'paragraph-test' && (
        <TypingTestStudio
          initialMode="paragraphs"
          initialDifficulty="intermediate"
          initialDuration={60}
          lockMode
        />
      )}

      {activeTool === 'custom-text' && (
        <TypingTestStudio
          initialMode="custom"
          initialDifficulty="intermediate"
          initialDuration={60}
          lockMode
        />
      )}

      <AdUnit placement="tools-below-calculator" />
    </div>
  );
}
