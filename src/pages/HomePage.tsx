import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Calculator, Code2, GraduationCap } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { TypingTestStudio } from '../components/TypingTestStudio';
import { AdUnit } from '../components/AdUnit';
import { WeeklyChampionsBanner } from '../components/WeeklyChampionsBanner';
import { ARTICLES } from '../data/articlesData';
import { useApp } from '../context/AppContext';

export function HomePage({ isDedicatedTestRoute = false }: { isDedicatedTestRoute?: boolean }) {
  const { guestHistory, dashboard } = useApp();
  const recentTests = dashboard ? dashboard.history.slice(0, 3) : guestHistory.slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <SeoHead
        title={
          isDedicatedTestRoute
            ? 'Typing Speed Test (WPM & Accuracy) – HorseTyping'
            : 'HorseTyping – Free Online Typing Practice & WPM Speed Test'
        }
        description="Measure your typing speed in WPM and accuracy with HorseTyping. Practice with words, sentences, paragraphs, punctuation, numbers, and developer exercises."
        canonicalPath={isDedicatedTestRoute ? '/test' : '/'}
      />

      <TypingTestStudio
        heading={isDedicatedTestRoute ? 'Typing Speed Test' : 'Master Your Typing. Unlock Your Speed.'}
        subheading="A distraction-free typing studio with genuine WPM calculation, real-time accuracy tracking, and customizable practice modes."
      />

      <div className="zen-fade-out">
        <WeeklyChampionsBanner />

        {recentTests.length > 0 && (
        <section aria-label="Recent sessions" className="mt-8 rounded-xl border border-[#3d4044] bg-[#2c2e31]/60 p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-[#d1d0c5]">Recent Session Results</h2>
            <Link to="/dashboard" className="text-xs font-medium text-[#e2b714] hover:underline">
              View Full History
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 font-mono tabular-nums">
            {recentTests.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-[#3d4044] bg-[#26282b] px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#e2b714] text-base">{item.wpm} WPM</span>
                  <span className="block font-sans text-[#9ea0a6] capitalize">
                    {item.mode} · {item.difficulty}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-semibold text-[#d1d0c5]">{item.accuracy}%</span>
                  <span className="block text-[#646669]">{item.elapsedSeconds}s</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Single responsive ad placement cleanly separated below the primary typing experience */}
      <AdUnit placement="homepage-below-test" />

      {/* Explore Platform Sections */}
      <section aria-labelledby="explore-heading" className="mt-10">
        <div className="mb-6">
          <h2 id="explore-heading" className="text-xl font-bold text-[#d1d0c5]">
            Structured Ways to Improve
          </h2>
          <p className="mt-1 text-sm text-[#9ea0a6]">
            Combine timed speed benchmarks with targeted finger drills, developer syntax practice, and technique guides.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/practice"
            className="group flex flex-col justify-between rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5 transition-colors hover:border-[#e2b714]"
          >
            <div>
              <Code2 className="h-5 w-5 text-[#e2b714]" aria-hidden="true" />
              <h3 className="mt-3 text-base font-semibold text-[#d1d0c5] group-hover:text-[#e2b714]">
                Targeted Practice
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9ea0a6]">
                Home-row basics, punctuation drills, difficult words, and HTML, CSS, JavaScript, Python, Java, and SQL tracks.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#e2b714]">
              Open Practice <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/lessons"
            className="group flex flex-col justify-between rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5 transition-colors hover:border-[#e2b714]"
          >
            <div>
              <GraduationCap className="h-5 w-5 text-[#e2b714]" aria-hidden="true" />
              <h3 className="mt-3 text-base font-semibold text-[#d1d0c5] group-hover:text-[#e2b714]">
                Touch Typing Lessons
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9ea0a6]">
                Eight progressive lessons paired with a finger-zone QWERTY keyboard guide to eliminate looking down.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#e2b714]">
              Start Lessons <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/typing-tools"
            className="group flex flex-col justify-between rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5 transition-colors hover:border-[#e2b714]"
          >
            <div>
              <Calculator className="h-5 w-5 text-[#e2b714]" aria-hidden="true" />
              <h3 className="mt-3 text-base font-semibold text-[#d1d0c5] group-hover:text-[#e2b714]">
                Typing Calculators
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9ea0a6]">
                WPM & accuracy calculators, speed tier comparisons, daily goal estimator, student test, and custom drills.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#e2b714]">
              Explore Tools <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/articles"
            className="group flex flex-col justify-between rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5 transition-colors hover:border-[#e2b714]"
          >
            <div>
              <BookOpen className="h-5 w-5 text-[#e2b714]" aria-hidden="true" />
              <h3 className="mt-3 text-base font-semibold text-[#d1d0c5] group-hover:text-[#e2b714]">
                Learning Library
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9ea0a6]">
                In-depth guides covering WPM math, finger placement, fixing bad habits, and daily practice routines.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#e2b714]">
              Read Articles <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>

      {/* Featured Educational Guides */}
      <section aria-labelledby="guides-heading" className="mt-12 border-t border-[#3d4044] pt-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="guides-heading" className="text-xl font-bold text-[#d1d0c5]">
              Featured Typing Guides
            </h2>
            <p className="mt-1 text-sm text-[#9ea0a6]">
              Evidence-based typing instruction written for beginners, students, and software developers.
            </p>
          </div>
          <Link to="/articles" className="text-xs font-medium text-[#e2b714] hover:underline">
            Browse all 10 guides
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {ARTICLES.slice(0, 3).map((article) => (
            <Link
              key={article.slug}
              to={`/articles/${article.slug}`}
              className="flex flex-col justify-between rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5 transition-colors hover:border-[#646669]"
            >
              <div>
                <div className="text-xs text-[#9ea0a6]">
                  <span>{article.category}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{article.readingTimeMinutes} min read</span>
                </div>
                <h3 className="mt-2 text-base font-semibold leading-snug text-[#d1d0c5]">
                  {article.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#9ea0a6]">
                  {article.description}
                </p>
              </div>
              <span className="mt-4 text-xs font-medium text-[#e2b714]">Read guide</span>
            </Link>
          ))}
        </div>
      </section>
      </div>
    </div>
  );
}
