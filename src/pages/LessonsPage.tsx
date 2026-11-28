import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { PracticeRunner } from '../components/PracticeRunner';
import {
  FINGER_LEGEND,
  KEYBOARD_ROWS,
  TYPING_LESSONS,
  type KeyboardKeySpec,
} from '../data/lessonsData';

export function LessonsPage() {
  const [selectedLessonId, setSelectedLessonId] = useState(TYPING_LESSONS[0].id);
  const [highlightedFinger, setHighlightedFinger] = useState<KeyboardKeySpec['finger'] | null>(null);

  const activeLesson =
    TYPING_LESSONS.find((l) => l.id === selectedLessonId) ?? TYPING_LESSONS[0];

  const currentIdx = TYPING_LESSONS.findIndex((l) => l.id === activeLesson.id);
  const goToNextLesson = () => {
    const next = TYPING_LESSONS[(currentIdx + 1) % TYPING_LESSONS.length];
    setSelectedLessonId(next.id);
  };

  const getFingerStyle = (finger: KeyboardKeySpec['finger']) => {
    const match = FINGER_LEGEND.find((f) => f.finger === finger);
    return match?.colorClass ?? 'border-[#3d4044] text-[#d1d0c5]';
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Touch Typing Lessons & Finger Placement Guide – HorseTyping"
        description="Learn touch typing step by step with HorseTyping's 8 progressive keyboard lessons and interactive QWERTY finger placement map."
        canonicalPath="/lessons"
      />

      <Breadcrumbs items={[{ label: 'Lessons' }]} />

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#d1d0c5] sm:text-3xl">
          Touch Typing Curriculum
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#9ea0a6]">
          Work through each lesson sequentially from the home row to full-keyboard fluency. Use the interactive finger map below to verify which finger owns each key before typing.
        </p>
      </div>

      {/* Interactive Finger-Placement Keyboard Map */}
      <section
        aria-labelledby="keyboard-map-heading"
        className="mb-8 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="keyboard-map-heading" className="text-base font-semibold text-[#d1d0c5]">
              Interactive Finger-Zone Keyboard Map
            </h2>
            <p className="mt-0.5 text-xs text-[#9ea0a6]">
              Select any finger below to highlight its assigned QWERTY keys. F and J carry tactile home-row bumps.
            </p>
          </div>
          {highlightedFinger && (
            <button
              type="button"
              onClick={() => setHighlightedFinger(null)}
              className="text-xs font-medium text-[#e2b714] hover:underline"
            >
              Show all fingers
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {FINGER_LEGEND.map((item) => {
            const active = highlightedFinger === item.finger;
            return (
              <button
                key={item.finger}
                type="button"
                onClick={() =>
                  setHighlightedFinger((prev) => (prev === item.finger ? null : item.finger))
                }
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors ${
                  active
                    ? 'border-[#e2b714] bg-[#323437] text-[#e2b714]'
                    : 'border-[#3d4044] bg-[#26282b] text-[#9ea0a6] hover:text-[#d1d0c5]'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-xs ${item.dotClass}`} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 overflow-x-auto pb-1">
          <div className="min-w-[640px] space-y-1.5 font-mono">
            {KEYBOARD_ROWS.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className="flex gap-1.5"
                style={{ paddingLeft: `${rowIdx * 16}px` }}
              >
                {row.map((keySpec) => {
                  const dimmed =
                    highlightedFinger !== null && highlightedFinger !== keySpec.finger;
                  const fingerStyle = getFingerStyle(keySpec.finger);
                  return (
                    <div
                      key={keySpec.label}
                      className={`relative flex h-11 w-11 flex-col items-center justify-center rounded-md border bg-[#26282b] text-xs font-semibold transition-opacity ${fingerStyle} ${
                        dimmed ? 'opacity-25' : 'opacity-100'
                      }`}
                    >
                      {keySpec.secondary && (
                        <span className="text-[9px] text-[#9ea0a6] leading-none">
                          {keySpec.secondary}
                        </span>
                      )}
                      <span>{keySpec.label}</span>
                      {keySpec.isHomeBump && (
                        <span
                          aria-label="Home row tactile bump"
                          className="absolute bottom-1 h-0.5 w-3 rounded-full bg-[#e2b714]"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
            <div className="flex justify-center pt-1">
              <div
                className={`flex h-10 w-64 items-center justify-center rounded-md border border-[#9ea0a6]/50 bg-[#26282b] text-xs text-[#9ea0a6] transition-opacity ${
                  highlightedFinger !== null && highlightedFinger !== 'thumb'
                    ? 'opacity-25'
                    : 'opacity-100'
                }`}
              >
                Spacebar (Thumbs)
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curriculum List + Interactive Lesson Stage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-4 space-y-2" aria-label="Lesson curriculum">
          {TYPING_LESSONS.map((lesson) => {
            const active = lesson.id === activeLesson.id;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setSelectedLessonId(lesson.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#e2b714] bg-[#2c2e31]'
                    : 'border-[#3d4044] bg-[#2c2e31]/50 hover:border-[#646669]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-[#9ea0a6]">
                  <span>{lesson.number}</span>
                  <span>
                    {lesson.level} · {lesson.durationMinutes} min
                  </span>
                </div>
                <div
                  className={`mt-1 text-sm font-semibold ${
                    active ? 'text-[#e2b714]' : 'text-[#d1d0c5]'
                  }`}
                >
                  {lesson.title}
                </div>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <PracticeRunner
            title={`${activeLesson.number}: ${activeLesson.title}`}
            subtitle={activeLesson.objective}
            focusKeys={activeLesson.keysIntroduced.join(' ')}
            instructions={activeLesson.coachingNote}
            targetWpm={30 + currentIdx * 4}
            targetAccuracy={96}
            text={activeLesson.drillText}
            onNextExercise={goToNextLesson}
            nextLabel="Next Lesson"
          />

          <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31]/60 p-5 text-xs text-[#9ea0a6]">
            Want deeper explanation on posture and finger reach? Read{' '}
            <Link to="/articles/finger-placement" className="text-[#e2b714] underline">
              Correct Finger Placement on a Keyboard
            </Link>{' '}
            and{' '}
            <Link to="/articles/learn-touch-typing" className="text-[#e2b714] underline">
              How to Learn Touch Typing for Beginners
            </Link>
            .
          </div>
        </div>
      </div>
    </div>
  );
}
