import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw, ArrowRight } from 'lucide-react';
import {
  calculateAccuracy,
  calculateWpm,
  countTypingStats,
  updateTypingStatsIncremental,
} from '../utils/typingEngine';
import { useApp } from '../context/AppContext';
import { SmoothTypingStage } from './SmoothTypingStage';

interface PracticeRunnerProps {
  title: string;
  subtitle: string;
  focusKeys: string;
  instructions: string;
  targetWpm: number;
  targetAccuracy: number;
  text: string;
  onNextExercise?: () => void;
  nextLabel?: string;
}

interface PracticeTelemetry {
  wpm: number;
  accuracy: number;
  correctChars: number;
  typedLength: number;
  elapsedSeconds: number;
}

interface PracticeTelemetryBarProps {
  status: 'idle' | 'running' | 'finished';
  resetNonce: number;
  targetLength: number;
  getTelemetry: () => PracticeTelemetry;
  onRestart: () => void;
}

const PracticeTelemetryBar = React.memo(function PracticeTelemetryBar({
  status,
  resetNonce,
  targetLength,
  getTelemetry,
  onRestart,
}: PracticeTelemetryBarProps) {
  const [snap, setSnap] = useState<PracticeTelemetry>(() => getTelemetry());

  useEffect(() => {
    setSnap(getTelemetry());
  }, [resetNonce, status, targetLength, getTelemetry]);

  useEffect(() => {
    if (status !== 'running') return;
    setSnap(getTelemetry());
    const id = window.setInterval(() => {
      setSnap(getTelemetry());
    }, 250);
    return () => window.clearInterval(id);
  }, [status, getTelemetry]);

  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 font-mono text-xs tabular-nums">
      <div className="flex items-center gap-5">
        <span>
          WPM: <strong className="text-base text-[#e2b714]">{snap.wpm}</strong>
        </span>
        <span>
          Accuracy: <strong className="text-base text-[#d1d0c5]">{snap.accuracy}%</strong>
        </span>
        <span className="text-[#9ea0a6]">
          {snap.typedLength} / {targetLength} chars
        </span>
      </div>
      <button
        type="button"
        onClick={onRestart}
        className="inline-flex items-center gap-1.5 rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-1.5 font-sans text-xs text-[#d1d0c5] hover:border-[#646669] hover:text-[#e2b714]"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Reset
      </button>
    </div>
  );
});

export function PracticeRunner({
  title,
  subtitle,
  focusKeys,
  instructions,
  targetWpm,
  targetAccuracy,
  text,
  onNextExercise,
  nextLabel = 'Next Exercise',
}: PracticeRunnerProps) {
  const { recordCompletedTest } = useApp();
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [resetNonce, setResetNonce] = useState(0);
  const [finalResult, setFinalResult] = useState<PracticeTelemetry>({
    wpm: 0,
    accuracy: 100,
    correctChars: 0,
    typedLength: 0,
    elapsedSeconds: 0,
  });
  const keystrokesRef = useRef({ correct: 0, total: 0 });
  const prevLenRef = useRef(0);
  const typedTextRef = useRef('');
  const progressRef = useRef({ correctChars: 0, incorrectChars: 0 });
  const statusRef = useRef(status);
  const startMsRef = useRef<number | null>(null);
  const textRef = useRef(text);
  const resetTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  statusRef.current = status;
  textRef.current = text;

  const getTelemetry = useCallback((): PracticeTelemetry => {
    const activeStart = startMsRef.current;
    const elapsedSeconds =
      statusRef.current === 'idle' || activeStart === null
        ? 0
        : Math.max(0.5, (Date.now() - activeStart) / 1000);
    return {
      wpm: calculateWpm(progressRef.current.correctChars, elapsedSeconds),
      accuracy: calculateAccuracy(
        keystrokesRef.current.correct,
        keystrokesRef.current.total
      ),
      correctChars: progressRef.current.correctChars,
      typedLength: typedTextRef.current.length,
      elapsedSeconds,
    };
  }, []);

  useEffect(() => {
    typedTextRef.current = '';
    progressRef.current = { correctChars: 0, incorrectChars: 0 };
    statusRef.current = 'idle';
    startMsRef.current = null;
    keystrokesRef.current = { correct: 0, total: 0 };
    prevLenRef.current = 0;
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    setStatus('idle');
    setResetNonce((n) => n + 1);
    setFinalResult({
      wpm: 0,
      accuracy: 100,
      correctChars: 0,
      typedLength: 0,
      elapsedSeconds: 0,
    });
  }, [text, title]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const restart = useCallback(() => {
    typedTextRef.current = '';
    progressRef.current = { correctChars: 0, incorrectChars: 0 };
    statusRef.current = 'idle';
    startMsRef.current = null;
    keystrokesRef.current = { correct: 0, total: 0 };
    prevLenRef.current = 0;
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    setStatus('idle');
    setResetNonce((n) => n + 1);
    setFinalResult({
      wpm: 0,
      accuracy: 100,
      correctChars: 0,
      typedLength: 0,
      elapsedSeconds: 0,
    });
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      resetTimerRef.current = null;
      inputRef.current?.focus({ preventScroll: true });
    }, 20);
  }, []);

  const handleTypedChange = useCallback(
    (incomingRaw: string): string => {
      if (statusRef.current === 'finished') return typedTextRef.current;
      const currentText = textRef.current;
      const normalized =
        incomingRaw.indexOf('\n') === -1 && incomingRaw.indexOf('\r') === -1
          ? incomingRaw
          : incomingRaw.replace(/\r?\n/g, ' ');
      const val =
        normalized.length <= currentText.length
          ? normalized
          : normalized.slice(0, currentText.length);

      let activeStart = startMsRef.current;
      const wasIdle = statusRef.current === 'idle' && val.length > 0;
      if (wasIdle) {
        const now = Date.now();
        activeStart = now;
        statusRef.current = 'running';
        startMsRef.current = now;
      }

      if (val.length > prevLenRef.current) {
        for (let i = prevLenRef.current; i < val.length; i++) {
          keystrokesRef.current.total += 1;
          if (val[i] === currentText[i]) {
            keystrokesRef.current.correct += 1;
          }
        }
      }
      prevLenRef.current = val.length;

      const nextProgress = updateTypingStatsIncremental(
        currentText,
        typedTextRef.current,
        val,
        progressRef.current
      );
      progressRef.current = nextProgress;
      typedTextRef.current = val;

      if (wasIdle) {
        setStatus('running');
      }

      if (val.length >= currentText.length) {
        const endMs = Date.now();
        statusRef.current = 'finished';
        const finalElapsed = Math.max(1, (endMs - (activeStart ?? endMs - 1000)) / 1000);
        const evalDone = countTypingStats(currentText, val);
        const finalWpm = calculateWpm(evalDone.correctChars, finalElapsed);
        const finalAcc = calculateAccuracy(
          keystrokesRef.current.correct,
          keystrokesRef.current.total
        );
        setFinalResult({
          wpm: finalWpm,
          accuracy: finalAcc,
          correctChars: evalDone.correctChars,
          typedLength: val.length,
          elapsedSeconds: finalElapsed,
        });
        setStatus('finished');
        void recordCompletedTest({
          id: `practice-${Date.now()}`,
          mode: 'custom',
          difficulty: 'intermediate',
          sessionType: 'practice',
          exerciseTitle: title.slice(0, 120),
          durationSeconds: Math.max(1, Math.round(finalElapsed)),
          elapsedSeconds: Math.round(finalElapsed * 10) / 10,
          wpm: finalWpm,
          rawWpm: finalWpm,
          accuracy: finalAcc,
          correctChars: evalDone.correctChars,
          incorrectChars: evalDone.incorrectChars,
          totalChars: val.length,
          consistency: 100,
          samples: [
            {
              second: Math.round(finalElapsed),
              wpm: finalWpm,
              rawWpm: finalWpm,
              errors: evalDone.incorrectChars,
            },
          ],
          createdAt: new Date().toISOString(),
        });
      }

      return val;
    },
    [recordCompletedTest, title]
  );

  const metGoal = finalResult.wpm >= targetWpm && finalResult.accuracy >= targetAccuracy;

  return (
    <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#3d4044] pb-4">
        <div>
          <h2 className="text-xl font-bold text-[#d1d0c5]">{title}</h2>
          <p className="mt-1 text-sm text-[#9ea0a6]">{subtitle}</p>
        </div>
        <div className="text-xs text-[#9ea0a6] font-mono tabular-nums">
          <span>Target: {targetWpm} WPM</span>
          <span className="mx-2 text-[#646669]">·</span>
          <span>{targetAccuracy}% accuracy</span>
        </div>
      </div>

      <div className="mt-4 grid gap-4 rounded-lg border border-[#3d4044] bg-[#26282b] p-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <div className="text-xs font-semibold text-[#d1d0c5]">Instructions</div>
          <p className="mt-1 text-xs leading-relaxed text-[#9ea0a6]">{instructions}</p>
        </div>
        <div>
          <div className="text-xs font-semibold text-[#d1d0c5]">Focus Keys</div>
          <p className="mt-1 font-mono text-xs text-[#e2b714]">{focusKeys}</p>
        </div>
      </div>

      {status !== 'finished' ? (
        <div className="mt-5">
          <PracticeTelemetryBar
            status={status}
            resetNonce={resetNonce}
            targetLength={text.length}
            getTelemetry={getTelemetry}
            onRestart={restart}
          />

          <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-5">
            <SmoothTypingStage
              targetText={text}
              status={status}
              resetNonce={resetNonce}
              onTypedChange={handleTypedChange}
              inputRef={inputRef}
              inputId="practice-runner-input"
              inputLabel="Practice exercise typing input"
              inputAriaLabel="Practice exercise typing input"
              promptTestId="practice-prompt"
              fontClassName="text-[22px] leading-[1.75] tracking-[0.02em] sm:text-[26px] sm:leading-[1.75] lg:text-[29px] lg:leading-[1.72]"
              maxHeightClassName="max-h-64"
              boxClassName="relative cursor-text"
            />
            <p className="mt-3 text-xs text-[#646669]">
              Click inside the box and type the practice line above.
            </p>
          </div>
        </div>
      ) : (
        <div
          data-testid="practice-summary"
          className="mt-5 rounded-lg border border-[#3d4044] bg-[#26282b] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className={`h-5 w-5 ${metGoal ? 'text-[#7ec699]' : 'text-[#e2b714]'}`}
                aria-hidden="true"
              />
              <div>
                <h3 className="text-base font-semibold text-[#d1d0c5]">
                  {metGoal ? 'Exercise Target Met' : 'Exercise Completed'}
                </h3>
                <p className="text-xs text-[#9ea0a6]">
                  {metGoal
                    ? `Great precision—you cleared ${targetWpm} WPM and ${targetAccuracy}% accuracy.`
                    : `Keep practicing for ${targetWpm} WPM at ${targetAccuracy}% accuracy.`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={restart}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#3d4044] px-3.5 py-2 text-xs font-medium text-[#d1d0c5] hover:border-[#646669]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Practice Again
              </button>
              {onNextExercise && (
                <button
                  type="button"
                  onClick={onNextExercise}
                  className="btn-yellow-pulse inline-flex items-center gap-1.5 rounded-md bg-[#e2b714] px-3.5 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
                >
                  <span>{nextLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono tabular-nums">
            <div className="rounded-md border border-[#3d4044] bg-[#2c2e31] p-3">
              <span className="font-sans text-xs text-[#9ea0a6]">Speed</span>
              <div className="mt-0.5 text-2xl font-bold text-[#e2b714]">{finalResult.wpm} WPM</div>
            </div>
            <div className="rounded-md border border-[#3d4044] bg-[#2c2e31] p-3">
              <span className="font-sans text-xs text-[#9ea0a6]">Accuracy</span>
              <div className="mt-0.5 text-2xl font-bold text-[#d1d0c5]">{finalResult.accuracy}%</div>
            </div>
            <div className="rounded-md border border-[#3d4044] bg-[#2c2e31] p-3">
              <span className="font-sans text-xs text-[#9ea0a6]">Correct</span>
              <div className="mt-0.5 text-xl font-semibold text-[#7ec699]">
                {finalResult.correctChars}
              </div>
            </div>
            <div className="rounded-md border border-[#3d4044] bg-[#2c2e31] p-3">
              <span className="font-sans text-xs text-[#9ea0a6]">Time</span>
              <div className="mt-0.5 text-xl font-semibold text-[#d1d0c5]">
                {Math.round(finalResult.elapsedSeconds * 10) / 10}s
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
