import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, RotateCcw, Settings2, CheckCircle2, AlertCircle, Trophy } from 'lucide-react';
import {
  calculateAccuracy,
  calculateConsistency,
  calculateRawWpm,
  calculateWpm,
  evaluateTypingProgress,
  generateTypingText,
  updateTypingStatsIncremental,
  type DifficultyLevel,
  type TestDuration,
  type TestResultSummary,
  type TextMode,
  type WpmSample,
} from '../utils/typingEngine';
import { useApp } from '../context/AppContext';
import { PerformanceChart } from './PerformanceChart';
import { SmoothTypingStage } from './SmoothTypingStage';

const DURATIONS: TestDuration[] = [15, 30, 60, 120];
const DIFFICULTIES: Array<{ value: DifficultyLevel; label: string }> = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
  { value: 'expert', label: 'Expert' },
];
const MODES: Array<{ value: TextMode; label: string }> = [
  { value: 'words', label: 'Words' },
  { value: 'sentences', label: 'Sentences' },
  { value: 'paragraphs', label: 'Paragraphs' },
  { value: 'punctuation', label: 'Punctuation' },
  { value: 'numbers', label: 'Numbers' },
  { value: 'custom', label: 'Custom' },
];

interface TypingTestStudioProps {
  initialMode?: TextMode;
  initialDifficulty?: DifficultyLevel;
  initialDuration?: TestDuration;
  initialCustomText?: string;
  lockMode?: boolean;
  heading?: string;
  subheading?: string;
}

interface LiveTelemetry {
  timeRemaining: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  typedChars: number;
}

interface StudioTelemetryRowProps {
  status: 'idle' | 'running' | 'finished';
  resetNonce: number;
  isTimedMode: boolean;
  isZenFocus: boolean;
  duration: TestDuration;
  getTelemetry: () => LiveTelemetry;
  onRestart: () => void;
  onNewText: () => void;
}

const StudioTelemetryRow = React.memo(function StudioTelemetryRow({
  status,
  resetNonce,
  isTimedMode,
  isZenFocus,
  duration,
  getTelemetry,
  onRestart,
  onNewText,
}: StudioTelemetryRowProps) {
  const [snap, setSnap] = useState<LiveTelemetry>(() => getTelemetry());

  useEffect(() => {
    setSnap(getTelemetry());
  }, [resetNonce, status, isTimedMode, duration, getTelemetry]);

  useEffect(() => {
    if (status !== 'running') return;
    setSnap(getTelemetry());
    const id = window.setInterval(() => {
      setSnap(getTelemetry());
    }, 150);
    return () => window.clearInterval(id);
  }, [status, getTelemetry]);

  // While typing (isZenFocus/running), render Monkeytype-style prominent timer counter
  if (isZenFocus) {
    return (
      <div className="mb-2 font-mono tabular-nums select-none flex items-center justify-between">
        <div className="text-3xl font-bold text-[#e2b714] transition-all duration-150">
          {snap.timeRemaining}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#3d4044]/40 pb-3 font-mono tabular-nums transition-colors duration-200">
      <div className="flex flex-wrap items-baseline gap-6">
        <div>
          <span className="block text-[11px] text-[#9ea0a6]">
            {isTimedMode ? 'Time Left' : 'Elapsed'}
          </span>
          <span className="text-2xl font-bold text-[#e2b714]">{snap.timeRemaining}s</span>
        </div>
        <div>
          <span className="block text-[11px] text-[#9ea0a6]">Live WPM</span>
          <span data-testid="live-wpm" className="text-2xl font-bold text-[#d1d0c5]">
            {snap.wpm}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[#9ea0a6]">Accuracy</span>
          <span data-testid="live-accuracy" className="text-2xl font-bold text-[#d1d0c5]">
            {snap.accuracy}%
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[#9ea0a6]">Correct / Errors</span>
          <span className="text-base font-semibold text-[#d1d0c5]">
            <span className="text-[#7ec699]">{snap.correctChars}</span>
            <span className="mx-1 text-[#646669]">/</span>
            <span className="text-[#ca4754]">{snap.incorrectChars}</span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-1.5 font-sans text-xs font-medium text-[#d1d0c5] hover:border-[#646669] hover:text-[#e2b714]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Restart
        </button>
        <button
          type="button"
          onClick={onNewText}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-1.5 font-sans text-xs font-medium text-[#d1d0c5] hover:border-[#646669] hover:text-[#e2b714]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          New Text
        </button>
      </div>
    </div>
  );
});

interface StudioStatusFooterProps {
  status: 'idle' | 'running' | 'finished';
  resetNonce: number;
  isZenFocus: boolean;
  isInputFocused: boolean;
  targetLength: number;
  getTelemetry: () => LiveTelemetry;
}

const StudioStatusFooter = React.memo(function StudioStatusFooter({
  status,
  resetNonce,
  isZenFocus,
  isInputFocused,
  targetLength,
  getTelemetry,
}: StudioStatusFooterProps) {
  const [snap, setSnap] = useState<LiveTelemetry>(() => getTelemetry());

  useEffect(() => {
    setSnap(getTelemetry());
  }, [resetNonce, status, getTelemetry]);

  useEffect(() => {
    if (status !== 'running' || isZenFocus) return;
    setSnap(getTelemetry());
    const id = window.setInterval(() => {
      setSnap(getTelemetry());
    }, 250);
    return () => window.clearInterval(id);
  }, [status, isZenFocus, getTelemetry]);

  return (
    <div
      className={`mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-[#9ea0a6] transition-opacity duration-200 ${
        isZenFocus
          ? 'border-t border-transparent opacity-0 pointer-events-none select-none'
          : 'border-t border-[#3d4044]/60 opacity-100'
      }`}
      aria-hidden={isZenFocus}
    >
      <span>
        {isInputFocused
          ? status === 'idle'
            ? 'Ready — start typing to begin the timer.'
            : `Typing active · Raw ${snap.rawWpm} WPM`
          : 'Click anywhere on the text box (or tap here on mobile) to focus the keyboard.'}
      </span>
      <span className="font-mono tabular-nums text-[#646669]">
        {snap.typedChars} / {targetLength} chars
      </span>
    </div>
  );
});

export function TypingTestStudio({
  initialMode = 'words',
  initialDifficulty = 'intermediate',
  initialDuration = 30,
  initialCustomText = '',
  lockMode = false,
  heading,
  subheading,
}: TypingTestStudioProps) {
  const {
    shortcuts,
    setShortcuts,
    recordCompletedTest,
    isAuthModalOpen,
    isCookieModalOpen,
    isSuspended,
  } = useApp();

  const [duration, setDuration] = useState<TestDuration>(initialDuration);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialDifficulty);
  const [mode, setMode] = useState<TextMode>(initialMode);
  const [customTextDraft, setCustomTextDraft] = useState<string>(
    initialCustomText ||
      'HorseTyping helps you build steady muscle memory through deliberate daily practice and clean accuracy feedback.'
  );

  const [targetText, setTargetText] = useState<string>(() =>
    generateTypingText({
      mode: initialMode,
      difficulty: initialDifficulty,
      wordCount: initialDuration >= 60 ? 110 : 75,
      customText:
        initialCustomText ||
        'HorseTyping helps you build steady muscle memory through deliberate daily practice and clean accuracy feedback.',
    })
  );
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [resetNonce, setResetNonce] = useState(0);
  const [finalResult, setFinalResult] = useState<TestResultSummary | null>(null);
  const [isShortcutMenuOpen, setIsShortcutMenuOpen] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [tabArmed, setTabArmed] = useState(false);
  const [focusSuppressedByEsc, setFocusSuppressedByEsc] = useState(false);

  const isTimedMode = mode !== 'custom' && mode !== 'paragraphs' && mode !== 'sentences';

  // Keystroke counters capture true accuracy even if user presses Backspace
  const keystrokeStatsRef = useRef({ correct: 0, total: 0 });
  const prevTypedLenRef = useRef(0);
  const lastSampleSecondRef = useRef(0);
  const sampleErrorsWindowRef = useRef(0);
  const typedTextRef = useRef('');
  const targetTextRef = useRef(targetText);
  const progressRef = useRef({ correctChars: 0, incorrectChars: 0 });
  const statusRef = useRef(status);
  const startTimeMsRef = useRef<number | null>(null);
  const samplesRef = useRef<WpmSample[]>([]);
  const isTimedModeRef = useRef(isTimedMode);
  const durationRef = useRef(duration);
  const modeRef = useRef(mode);
  const difficultyRef = useRef(difficulty);
  const tabArmedRef = useRef(tabArmed);
  const focusSuppressedRef = useRef(focusSuppressedByEsc);
  const resetTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  targetTextRef.current = targetText;
  statusRef.current = status;
  isTimedModeRef.current = isTimedMode;
  durationRef.current = duration;
  modeRef.current = mode;
  difficultyRef.current = difficulty;
  tabArmedRef.current = tabArmed;
  focusSuppressedRef.current = focusSuppressedByEsc;

  const getLiveTelemetry = useCallback((): LiveTelemetry => {
    const activeStatus = statusRef.current;
    const activeStart = startTimeMsRef.current;
    const activeTimed = isTimedModeRef.current;
    const activeDuration = durationRef.current;
    const nowMs = Date.now();

    const elapsedSeconds =
      activeStatus === 'idle' || activeStart === null
        ? 0
        : activeTimed
          ? Math.min(activeDuration, Math.max(0.1, (nowMs - activeStart) / 1000))
          : Math.max(0.1, (nowMs - activeStart) / 1000);

    const timeRemaining = activeTimed
      ? Math.max(0, Math.ceil(activeDuration - elapsedSeconds))
      : Math.floor(elapsedSeconds);

    const prog = progressRef.current;
    const typedLen = typedTextRef.current.length;
    const ks = keystrokeStatsRef.current;

    return {
      timeRemaining,
      wpm: calculateWpm(prog.correctChars, elapsedSeconds),
      rawWpm: calculateRawWpm(typedLen, elapsedSeconds),
      accuracy: calculateAccuracy(ks.correct, ks.total),
      correctChars: prog.correctChars,
      incorrectChars: prog.incorrectChars,
      typedChars: typedLen,
    };
  }, []);

  const focusTypingInput = useCallback(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  const finishTest = useCallback(
    (finalTyped: string, finalTarget: string, endedAtMs: number) => {
      if (statusRef.current === 'finished') return;
      statusRef.current = 'finished';
      const start = startTimeMsRef.current ?? endedAtMs - 1000;
      const elapsed = Math.max(1, (endedAtMs - start) / 1000);
      const activeIsTimed = isTimedModeRef.current;
      const activeDuration = durationRef.current;
      const boundedElapsed = activeIsTimed ? Math.min(activeDuration, elapsed) : elapsed;
      const evalResult = evaluateTypingProgress(finalTarget, finalTyped);

      const finalWpm = calculateWpm(evalResult.correctChars, boundedElapsed);
      const finalRawWpm = calculateRawWpm(finalTyped.length, boundedElapsed);
      const finalAcc = calculateAccuracy(
        keystrokeStatsRef.current.correct,
        keystrokeStatsRef.current.total
      );

      const currentSamples = samplesRef.current;
      const finalSamplePoint: WpmSample = {
        second: Math.max(1, Math.round(boundedElapsed)),
        wpm: finalWpm,
        rawWpm: finalRawWpm,
        errors: sampleErrorsWindowRef.current,
      };
      const mergedSamples =
        currentSamples.length > 0 &&
        currentSamples[currentSamples.length - 1].second === finalSamplePoint.second
          ? [...currentSamples.slice(0, -1), finalSamplePoint]
          : [...currentSamples, finalSamplePoint];
      const consistency = calculateConsistency(mergedSamples.map((s) => s.wpm));

      const summary: TestResultSummary = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mode: modeRef.current,
        difficulty: difficultyRef.current,
        sessionType: 'test',
        durationSeconds: activeIsTimed ? activeDuration : Math.round(boundedElapsed),
        elapsedSeconds: Math.round(boundedElapsed * 10) / 10,
        wpm: finalWpm,
        rawWpm: finalRawWpm,
        accuracy: finalAcc,
        correctChars: evalResult.correctChars,
        incorrectChars: evalResult.incorrectChars,
        totalChars: finalTyped.length,
        consistency,
        samples: mergedSamples,
        createdAt: new Date().toISOString(),
        targetText: finalTarget,
        typedText: finalTyped,
        keystrokeCorrect: keystrokeStatsRef.current.correct,
        keystrokeTotal: keystrokeStatsRef.current.total,
      };

      samplesRef.current = mergedSamples;
      setFinalResult(summary);
      setStatus('finished');
      void recordCompletedTest(summary).then((outcome) => {
        if (outcome) {
          setFinalResult((prev) =>
            prev
              ? {
                  ...prev,
                  wpm: outcome.wpm,
                  rawWpm: outcome.rawWpm,
                  accuracy: outcome.accuracy,
                  consistency: outcome.consistency,
                  validated: outcome.validForWeekly,
                  weekId: outcome.weekId,
                  weeklyRejectionReason: outcome.rejectionReason,
                }
              : prev
          );
        }
      });
    },
    [recordCompletedTest]
  );

  const resetWithPrompt = useCallback(
    (newPromptText: string, nextDuration?: TestDuration, nextMode?: TextMode) => {
      if (nextDuration !== undefined) {
        durationRef.current = nextDuration;
      }
      if (nextMode !== undefined) {
        modeRef.current = nextMode;
        isTimedModeRef.current =
          nextMode !== 'custom' && nextMode !== 'paragraphs' && nextMode !== 'sentences';
      }

      targetTextRef.current = newPromptText;
      typedTextRef.current = '';
      statusRef.current = 'idle';
      startTimeMsRef.current = null;
      samplesRef.current = [];
      progressRef.current = { correctChars: 0, incorrectChars: 0 };
      keystrokeStatsRef.current = { correct: 0, total: 0 };
      prevTypedLenRef.current = 0;
      lastSampleSecondRef.current = 0;
      sampleErrorsWindowRef.current = 0;
      tabArmedRef.current = false;
      focusSuppressedRef.current = false;

      if (inputRef.current) {
        inputRef.current.value = '';
      }

      setTargetText(newPromptText);
      setStatus('idle');
      setResetNonce((n) => n + 1);
      setFinalResult(null);
      setTabArmed(false);
      setFocusSuppressedByEsc(false);

      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = null;
        focusTypingInput();
      }, 20);
    },
    [focusTypingInput]
  );

  const isZenFocus = status === 'running' && !focusSuppressedByEsc;

  useEffect(() => {
    document.documentElement.style.overflow = isZenFocus ? 'hidden' : '';
    document.documentElement.classList.toggle('typing-focused', isZenFocus);
  }, [isZenFocus]);

  useEffect(() => {
    return () => {
      document.documentElement.style.overflow = '';
      document.documentElement.classList.remove('typing-focused');
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  // Automatically focus the typing stage on initial load / idle state
  useEffect(() => {
    if (
      status === 'idle' &&
      mode !== 'custom' &&
      !isAuthModalOpen &&
      !isCookieModalOpen &&
      !isShortcutMenuOpen
    ) {
      const timerId = window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 20);
      return () => window.clearTimeout(timerId);
    }
  }, [status, mode, isAuthModalOpen, isCookieModalOpen, isShortcutMenuOpen]);

  const handleRestartSameText = useCallback(() => {
    resetWithPrompt(targetTextRef.current);
  }, [resetWithPrompt]);

  const handleNewTest = useCallback(
    (
      nextMode: TextMode = mode,
      nextDifficulty: DifficultyLevel = difficulty,
      nextCustom: string = customTextDraft
    ) => {
      const prompt = generateTypingText({
        mode: nextMode,
        difficulty: nextDifficulty,
        wordCount: duration >= 60 ? 110 : 75,
        customText: nextCustom,
      });
      resetWithPrompt(prompt, duration, nextMode);
    },
    [mode, difficulty, customTextDraft, duration, resetWithPrompt]
  );

  const handleNewTestDefault = useCallback(() => {
    handleNewTest();
  }, [handleNewTest]);

  // Background 1-second performance sampling & timed completion (zero typing-studio React re-renders)
  useEffect(() => {
    if (status !== 'running') return;
    const interval = window.setInterval(() => {
      const activeStart = startTimeMsRef.current;
      if (activeStart === null) return;
      const now = Date.now();
      const sec = Math.floor((now - activeStart) / 1000);

      if (sec > lastSampleSecondRef.current && sec >= 1) {
        lastSampleSecondRef.current = sec;
        const point: WpmSample = {
          second: sec,
          wpm: calculateWpm(progressRef.current.correctChars, sec),
          rawWpm: calculateRawWpm(typedTextRef.current.length, sec),
          errors: sampleErrorsWindowRef.current,
        };
        sampleErrorsWindowRef.current = 0;
        samplesRef.current = [...samplesRef.current, point];
      }

      if (isTimedMode && (now - activeStart) / 1000 >= duration) {
        finishTest(typedTextRef.current, targetTextRef.current, now);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [status, isTimedMode, duration, finishTest]);

  // Global keyboard shortcuts (Tab+Enter / Alt+R / Ctrl+Enter to restart, Esc to close menus)
  useEffect(() => {
    let armTimeout: number | undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsShortcutMenuOpen(false);
        tabArmedRef.current = false;
        setTabArmed(false);
        if (statusRef.current === 'running') {
          setFocusSuppressedByEsc(true);
        }
        return;
      }

      if (shortcuts.restartCombo === 'tab-enter') {
        if (e.key === 'Tab') {
          const activeTag = document.activeElement?.tagName;
          const insideTypingStage =
            document.activeElement === inputRef.current || statusRef.current === 'finished';
          if (insideTypingStage || activeTag === 'BODY') {
            e.preventDefault();
            tabArmedRef.current = true;
            setTabArmed(true);
            window.clearTimeout(armTimeout);
            armTimeout = window.setTimeout(() => {
              tabArmedRef.current = false;
              setTabArmed(false);
            }, 1800);
          }
          return;
        }
        if (e.key === 'Enter' && tabArmedRef.current) {
          e.preventDefault();
          tabArmedRef.current = false;
          setTabArmed(false);
          handleRestartSameText();
          return;
        }
      } else if (shortcuts.restartCombo === 'alt-r') {
        if (e.altKey && e.key.toLowerCase() === 'r') {
          e.preventDefault();
          handleRestartSameText();
          return;
        }
      } else if (shortcuts.restartCombo === 'ctrl-enter') {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          handleRestartSameText();
          return;
        }
      }

      // If user starts typing any printable key outside another input/modal, focus the typing stage
      if (
        statusRef.current !== 'finished' &&
        !isAuthModalOpen &&
        !isCookieModalOpen &&
        !isShortcutMenuOpen &&
        e.key.length === 1 &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        const activeTag = document.activeElement?.tagName;
        if (
          document.activeElement !== inputRef.current &&
          activeTag !== 'INPUT' &&
          activeTag !== 'TEXTAREA' &&
          activeTag !== 'SELECT'
        ) {
          inputRef.current?.focus({ preventScroll: true });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(armTimeout);
    };
  }, [
    shortcuts.restartCombo,
    handleRestartSameText,
    isAuthModalOpen,
    isCookieModalOpen,
    isShortcutMenuOpen,
  ]);

  const handleTypingChange = useCallback(
    (incomingRaw: string): string => {
      if (statusRef.current === 'finished') return typedTextRef.current;
      const rawValue =
        incomingRaw.indexOf('\n') === -1 && incomingRaw.indexOf('\r') === -1
          ? incomingRaw
          : incomingRaw.replace(/\r?\n/g, ' ');

      if (focusSuppressedRef.current) {
        focusSuppressedRef.current = false;
        setFocusSuppressedByEsc(false);
      }

      // In timed word mode, extend text well ahead so fast typists never reach the buffer end
      let currentTarget = targetTextRef.current;
      if (
        isTimedModeRef.current &&
        modeRef.current === 'words' &&
        rawValue.length >= currentTarget.length - 80
      ) {
        const moreWords = generateTypingText({
          mode: 'words',
          difficulty: difficultyRef.current,
          wordCount: 30,
        });
        currentTarget = `${currentTarget} ${moreWords}`;
        targetTextRef.current = currentTarget;
        setTargetText(currentTarget);
      }

      const bounded =
        rawValue.length <= currentTarget.length
          ? rawValue
          : rawValue.slice(0, currentTarget.length);

      const prevLen = prevTypedLenRef.current;
      if (bounded.length > prevLen) {
        for (let idx = prevLen; idx < bounded.length; idx++) {
          keystrokeStatsRef.current.total += 1;
          if (bounded[idx] === currentTarget[idx]) {
            keystrokeStatsRef.current.correct += 1;
          } else {
            sampleErrorsWindowRef.current += 1;
          }
        }
      }
      prevTypedLenRef.current = bounded.length;

      progressRef.current = updateTypingStatsIncremental(
        currentTarget,
        typedTextRef.current,
        bounded,
        progressRef.current
      );
      typedTextRef.current = bounded;

      if (statusRef.current === 'idle' && bounded.length > 0) {
        const now = Date.now();
        statusRef.current = 'running';
        startTimeMsRef.current = now;
        setStatus('running');
      }

      if (
        bounded.length >= currentTarget.length &&
        (!isTimedModeRef.current || modeRef.current !== 'words')
      ) {
        finishTest(bounded, currentTarget, Date.now());
      }

      return bounded;
    },
    [finishTest]
  );

  const shortcutLabel =
    shortcuts.restartCombo === 'tab-enter'
      ? 'Tab + Enter'
      : shortcuts.restartCombo === 'alt-r'
        ? 'Alt + R'
        : 'Ctrl + Enter';

  return (
    <section aria-label="Typing test studio" className="w-full">
      {isSuspended && !isZenFocus && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-[#ca4754]/50 bg-[#ca4754]/10 px-4 py-2.5 text-xs text-[#f28b95]"
        >
          Your account is currently suspended. Typing results will not be synced to your cloud profile.
        </div>
      )}
      {heading && (
        <div
          className={`mb-6 transition-opacity duration-200 ${
            isZenFocus ? 'opacity-0 pointer-events-none select-none' : 'opacity-100'
          }`}
          aria-hidden={isZenFocus}
        >
          <h1 className="text-2xl font-bold tracking-tight text-[#d1d0c5] sm:text-3xl">
            {heading}
          </h1>
          {subheading && <p className="mt-2 text-sm text-[#9ea0a6]">{subheading}</p>}
        </div>
      )}

      {/* Shortcut Hint & Customizer Bar */}
      <div
        className={`mb-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9ea0a6] transition-opacity duration-200 ${
          isZenFocus
            ? 'opacity-0 pointer-events-none select-none'
            : 'opacity-100'
        }`}
        aria-hidden={isZenFocus}
      >
        <div className="flex items-center gap-2">
          <span>
            Shortcut:{' '}
            <kbd className="rounded border border-[#3d4044] bg-[#2c2e31] px-1.5 py-0.5 font-mono text-[11px] text-[#e2b714]">
              {shortcutLabel}
            </kbd>{' '}
            to restart
          </span>
          {tabArmed && (
            <span className="font-mono text-[#e2b714]">Press Enter to restart...</span>
          )}
          <span aria-hidden="true" className="hidden sm:inline text-[#646669]">
            ·
          </span>
          <span className="hidden sm:inline">
            <kbd className="rounded border border-[#3d4044] bg-[#2c2e31] px-1.5 py-0.5 font-mono text-[11px] text-[#d1d0c5]">
              Esc
            </kbd>{' '}
            to close menus
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setIsShortcutMenuOpen((prev) => !prev)}
            aria-expanded={isShortcutMenuOpen}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#3d4044] bg-[#2c2e31] px-2.5 py-1.5 text-xs text-[#9ea0a6] transition-colors hover:border-[#646669] hover:text-[#d1d0c5]"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Shortcuts</span>
          </button>

          {isShortcutMenuOpen && (
            <div
              role="region"
              aria-label="Customize keyboard shortcuts"
              className="absolute right-0 z-30 mt-2 w-64 rounded-lg border border-[#3d4044] bg-[#2c2e31] p-3 shadow-lg"
            >
              <p className="text-xs font-semibold text-[#d1d0c5]">Restart Shortcut</p>
              <p className="mt-0.5 text-[11px] text-[#9ea0a6]">
                Choose your preferred key combination to reset the active test.
              </p>
              <div className="mt-2.5 space-y-1.5">
                {[
                  { id: 'tab-enter', label: 'Tab + Enter (Recommended)' },
                  { id: 'alt-r', label: 'Alt + R' },
                  { id: 'ctrl-enter', label: 'Ctrl / Cmd + Enter' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setShortcuts({
                        restartCombo: opt.id as 'tab-enter' | 'alt-r' | 'ctrl-enter',
                      });
                      setIsShortcutMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs ${
                      shortcuts.restartCombo === opt.id
                        ? 'bg-[#323437] font-medium text-[#e2b714]'
                        : 'text-[#d1d0c5] hover:bg-[#323437]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {shortcuts.restartCombo === opt.id && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#e2b714]" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Configuration Toolbar */}
      <div
        className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#3d4044]/60 bg-[#2c2e31]/80 px-4 py-2 transition-opacity duration-200 ${
          isZenFocus
            ? 'opacity-0 pointer-events-none select-none'
            : 'opacity-100'
        }`}
        aria-hidden={isZenFocus}
      >
        {!lockMode && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Text mode">
            {MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => {
                  setMode(m.value);
                  handleNewTest(m.value, difficulty, customTextDraft);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  mode === m.value
                    ? 'text-[#e2b714] font-semibold'
                    : 'text-[#646669] hover:text-[#d1d0c5]'
                }`}
              >
                {m.value === 'punctuation' && <span className="text-[10px] opacity-70">@</span>}
                {m.value === 'numbers' && <span className="text-[10px] opacity-70">#</span>}
                {m.value === 'words' && <span className="text-[10px] opacity-70">A</span>}
                {m.value === 'paragraphs' && <span className="text-[10px] opacity-70">“</span>}
                {m.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1" role="group" aria-label="Difficulty">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => {
                  setDifficulty(d.value);
                  handleNewTest(mode, d.value, customTextDraft);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  difficulty === d.value
                    ? 'text-[#e2b714] font-semibold'
                    : 'text-[#646669] hover:text-[#d1d0c5]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          {isTimedMode && (
            <div
              className="flex items-center gap-1 sm:border-l sm:border-[#3d4044]/60 sm:pl-3"
              role="group"
              aria-label="Test duration"
            >
              {DURATIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setDuration(sec);
                    resetWithPrompt(
                      generateTypingText({
                        mode,
                        difficulty,
                        wordCount: sec >= 60 ? 110 : 75,
                        customText: customTextDraft,
                      }),
                      sec,
                      mode
                    );
                  }}
                  className={`rounded-md px-2 py-1 font-mono text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    duration === sec
                      ? 'text-[#e2b714] font-semibold'
                      : 'text-[#646669] hover:text-[#d1d0c5]'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Custom Text Editor */}
      {mode === 'custom' && status !== 'finished' && !isZenFocus && (
        <div className="mb-6 rounded-lg border border-[#3d4044] bg-[#2c2e31] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="custom-practice-input" className="text-xs font-medium text-[#d1d0c5]">
              Custom Practice Text
            </label>
            <button
              type="button"
              onClick={() => handleNewTest('custom', difficulty, customTextDraft)}
              className="btn-yellow-pulse rounded-md bg-[#e2b714] px-3 py-1 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
            >
              Load Custom Text
            </button>
          </div>
          <textarea
            id="custom-practice-input"
            rows={2}
            value={customTextDraft}
            onChange={(e) => setCustomTextDraft(e.target.value)}
            placeholder="Paste an article excerpt, study notes, or code snippet..."
            className="mt-2 w-full rounded-md border border-[#3d4044] bg-[#26282b] p-2.5 font-mono text-xs text-[#d1d0c5] placeholder:text-[#646669] focus:border-[#e2b714] focus:outline-none"
          />
        </div>
      )}

      {/* Active Typing Stage OR Results Dashboard */}
      {status !== 'finished' ? (
        <div
          className={
            isZenFocus
              ? 'fixed inset-0 z-50 flex flex-col justify-between border border-transparent bg-[#323437] px-8 py-10 sm:px-14 sm:py-12'
              : 'rounded-xl border border-[#3d4044] bg-[#2c2e31]/60 px-4 py-5 sm:px-6 sm:py-8'
          }
        >
          {/* Top subtle bar during typing: HorseTyping branding & mode info */}
          {isZenFocus ? (
            <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between text-xs text-[#646669] select-none">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#9ea0a6]">HorseTyping</span>
                <span>·</span>
                <span className="capitalize">{mode}</span>
                <span>·</span>
                <span className="capitalize">{difficulty}</span>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setFocusSuppressedByEsc(true)}
                  className="hover:text-[#d1d0c5] transition-colors"
                >
                  esc to pause / show header
                </button>
              </div>
            </div>
          ) : null}

          <div className="mx-auto w-full max-w-[1040px] my-auto">
            <StudioTelemetryRow
              status={status}
              resetNonce={resetNonce}
              isTimedMode={isTimedMode}
              isZenFocus={isZenFocus}
              duration={duration}
              getTelemetry={getLiveTelemetry}
              onRestart={handleRestartSameText}
              onNewText={handleNewTestDefault}
            />

            {/* Interactive Word Canvas */}
            <div
              className={`rounded-lg p-2 transition-colors duration-200 sm:p-4 ${
                isZenFocus ? 'bg-transparent' : 'bg-transparent'
              }`}
            >
              <SmoothTypingStage
                targetText={targetText}
                status={status}
                resetNonce={resetNonce}
                onTypedChange={handleTypingChange}
                onFocusChange={setIsInputFocused}
                inputRef={inputRef}
                scrollContainerRef={scrollContainerRef}
                inputId="typing-engine-input"
                inputLabel="Type the displayed text here"
                inputAriaLabel="Typing test input"
                promptTestId="typing-prompt"
                boxClassName="relative cursor-text"
                inputClassName="shadow-none focus:shadow-none ring-0 focus:ring-0 border-0"
                caretShadowClassName=""
              />

              {/* Monkeytype restart test icon button in zen focus */}
              {isZenFocus && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={handleRestartSameText}
                    aria-label="Restart test"
                    title="Restart test (Tab + Enter)"
                    className="p-2 text-[#646669] hover:text-[#d1d0c5] transition-colors focus:outline-none"
                  >
                    <RotateCcw className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <StudioStatusFooter
                status={status}
                resetNonce={resetNonce}
                isZenFocus={isZenFocus}
                isInputFocused={isInputFocused}
                targetLength={targetText.length}
                getTelemetry={getLiveTelemetry}
              />
            </div>
          </div>

          {/* Bottom subtle shortcut helper during typing in zen focus */}
          {isZenFocus ? (
            <div className="mx-auto flex w-full max-w-[1040px] items-center justify-center gap-4 text-xs text-[#646669] select-none">
              <span className="flex items-center gap-1.5">
                <kbd className="rounded bg-[#2c2e31] px-1.5 py-0.5 font-mono text-[11px] text-[#9ea0a6]">
                  tab
                </kbd>
                <span>+</span>
                <kbd className="rounded bg-[#2c2e31] px-1.5 py-0.5 font-mono text-[11px] text-[#9ea0a6]">
                  enter
                </kbd>
                <span className="text-[#646669]">restart test</span>
              </span>
              <span>·</span>
              <span className="flex items-center gap-1.5">
                <kbd className="rounded bg-[#2c2e31] px-1.5 py-0.5 font-mono text-[11px] text-[#9ea0a6]">
                  esc
                </kbd>
                <span className="text-[#646669]">pause / focus release</span>
              </span>
            </div>
          ) : null}
        </div>
      ) : (
        /* Detailed Results Dashboard */
        finalResult && (
          <div
            data-testid="test-results"
            className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#3d4044] pb-6">
              <div>
                <h2 className="text-xl font-bold text-[#d1d0c5]">Test Results</h2>
                <p className="mt-1 text-xs text-[#9ea0a6]">
                  {finalResult.mode} · {finalResult.difficulty} · {finalResult.elapsedSeconds}s completed
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRestartSameText}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#3d4044] bg-[#26282b] px-4 py-2 text-xs font-medium text-[#d1d0c5] hover:border-[#646669] hover:text-[#e2b714]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restart Test
                </button>
                <button
                  type="button"
                  onClick={() => handleNewTest()}
                  className="btn-yellow-pulse inline-flex items-center gap-1.5 rounded-md bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  New Test
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-4">
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="text-xs text-[#9ea0a6]">WPM</span>
                <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#e2b714]">
                  {finalResult.wpm}
                </div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="text-xs text-[#9ea0a6]">Accuracy</span>
                <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#d1d0c5]">
                  {finalResult.accuracy}%
                </div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="text-xs text-[#9ea0a6]">Raw WPM</span>
                <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#d1d0c5]">
                  {finalResult.rawWpm}
                </div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <span className="text-xs text-[#9ea0a6]">Consistency</span>
                <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#d1d0c5]">
                  {finalResult.consistency}%
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b]/60 px-4 py-3">
                <span className="text-xs text-[#9ea0a6]">Correct Keystrokes</span>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-lg font-semibold tabular-nums text-[#7ec699]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {finalResult.correctChars}
                </div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b]/60 px-4 py-3">
                <span className="text-xs text-[#9ea0a6]">Incorrect Keystrokes</span>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-lg font-semibold tabular-nums text-[#ca4754]">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  {finalResult.incorrectChars}
                </div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b]/60 px-4 py-3">
                <span className="text-xs text-[#9ea0a6]">Total Characters</span>
                <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#d1d0c5]">
                  {finalResult.totalChars}
                </div>
              </div>
              <div className="rounded-lg border border-[#3d4044] bg-[#26282b]/60 px-4 py-3">
                <span className="text-xs text-[#9ea0a6]">Time Taken</span>
                <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#d1d0c5]">
                  {finalResult.elapsedSeconds}s
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-lg border border-[#3d4044] bg-[#26282b] p-4 sm:p-5">
              <PerformanceChart samples={finalResult.samples} />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#3d4044] bg-[#26282b]/70 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-[#d1d0c5]">
                <Trophy className="h-4 w-4 shrink-0 text-[#e2b714]" aria-hidden="true" />
                <span>
                  {finalResult.validated === true
                    ? `Server-verified for Weekly Champions (${finalResult.weekId || 'Current Week'}).`
                    : finalResult.weeklyRejectionReason
                      ? `Weekly Competition: ${finalResult.weeklyRejectionReason}`
                      : 'Sign in with Google to enter server-verified Weekly Champions rankings.'}
                </span>
              </div>
              <Link to="/champions" className="font-medium text-[#e2b714] hover:underline whitespace-nowrap shrink-0">
                View Weekly Champions
              </Link>
            </div>
          </div>
        )
      )}
    </section>
  );
}
