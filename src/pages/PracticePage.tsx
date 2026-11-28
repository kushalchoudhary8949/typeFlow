import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { PracticeRunner } from '../components/PracticeRunner';
import { AdUnit } from '../components/AdUnit';
import {
  PRACTICE_CATEGORIES,
  PRACTICE_EXERCISES,
  type PracticeCategorySlug,
} from '../data/practiceExercises';

const VALID_SLUGS: PracticeCategorySlug[] = [
  'beginner',
  'intermediate',
  'advanced',
  'programming',
];

export function PracticePage() {
  const { category } = useParams<{ category?: string }>();
  const navigate = useNavigate();

  const activeCategory: PracticeCategorySlug = VALID_SLUGS.includes(
    category as PracticeCategorySlug
  )
    ? (category as PracticeCategorySlug)
    : 'beginner';

  const categoryMeta =
    PRACTICE_CATEGORIES.find((c) => c.slug === activeCategory) ?? PRACTICE_CATEGORIES[0];

  const categoryExercises = useMemo(
    () => PRACTICE_EXERCISES.filter((ex) => ex.category === activeCategory),
    [activeCategory]
  );

  const [selectedId, setSelectedId] = useState<string>(categoryExercises[0]?.id ?? '');

  useEffect(() => {
    if (!categoryExercises.some((ex) => ex.id === selectedId)) {
      setSelectedId(categoryExercises[0]?.id ?? '');
    }
  }, [categoryExercises, selectedId]);

  const activeExercise =
    categoryExercises.find((ex) => ex.id === selectedId) ?? categoryExercises[0];

  const currentIdx = categoryExercises.findIndex((ex) => ex.id === activeExercise?.id);
  const handleNext = () => {
    if (categoryExercises.length === 0) return;
    const nextIdx = (currentIdx + 1) % categoryExercises.length;
    setSelectedId(categoryExercises[nextIdx].id);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <SeoHead
        title={`${categoryMeta.title} – HorseTyping Practice`}
        description={categoryMeta.description}
        canonicalPath={category ? `/practice/${activeCategory}` : '/practice'}
      />

      <Breadcrumbs
        items={
          category
            ? [{ label: 'Practice', to: '/practice' }, { label: categoryMeta.title }]
            : [{ label: 'Practice' }]
        }
      />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#d1d0c5] sm:text-3xl">{categoryMeta.title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#9ea0a6]">
          {categoryMeta.description}
        </p>
      </div>

      {/* Category Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Practice categories"
        className="mb-6 flex flex-wrap gap-2 rounded-lg border border-[#3d4044] bg-[#2c2e31] p-1.5"
      >
        {PRACTICE_CATEGORIES.map((cat) => {
          const isActive = cat.slug === activeCategory;
          return (
            <button
              key={cat.slug}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => navigate(`/practice/${cat.slug}`)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#323437] text-[#e2b714]'
                  : 'text-[#9ea0a6] hover:text-[#d1d0c5]'
              }`}
            >
              {cat.title}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Exercise Picker */}
        <aside className="lg:col-span-4 space-y-2" aria-label="Exercises in this category">
          {categoryExercises.map((ex) => {
            const selected = ex.id === activeExercise?.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedId(ex.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  selected
                    ? 'border-[#e2b714] bg-[#2c2e31]'
                    : 'border-[#3d4044] bg-[#2c2e31]/50 hover:border-[#646669]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      selected ? 'text-[#e2b714]' : 'text-[#d1d0c5]'
                    }`}
                  >
                    {ex.title}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#9ea0a6]">
                    {ex.targetWpm} WPM
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#9ea0a6]">{ex.subtitle}</p>
              </button>
            );
          })}
        </aside>

        {/* Active Practice Runner */}
        <div className="lg:col-span-8">
          {activeExercise && (
            <PracticeRunner
              title={activeExercise.title}
              subtitle={activeExercise.subtitle}
              focusKeys={activeExercise.focusKeys}
              instructions={activeExercise.instructions}
              targetWpm={activeExercise.targetWpm}
              targetAccuracy={activeExercise.targetAccuracy}
              text={activeExercise.text}
              onNextExercise={handleNext}
            />
          )}
        </div>
      </div>

      {/* AdSense placement cleanly between interactive exercises and educational overview */}
      <AdUnit placement="practice-mid-section" />

      <section className="mt-8 rounded-xl border border-[#3d4044] bg-[#2c2e31]/60 p-6">
        <h2 className="text-lg font-bold text-[#d1d0c5]">How to Get the Most Out of {categoryMeta.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#9ea0a6]">
          <strong className="text-[#d1d0c5]">Best suited for:</strong> {categoryMeta.recommendedFor}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#9ea0a6]">
          Focus on hitting the accuracy target before pushing for speed. Once an exercise feels steady across three runs, switch to the next drill or benchmark yourself in the{' '}
          <Link to="/test" className="text-[#e2b714] underline underline-offset-2">
            timed typing test
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
