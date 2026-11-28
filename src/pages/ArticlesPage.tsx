import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ARTICLES, type ArticleItem } from '../data/articlesData';

const CATEGORIES: Array<'All' | ArticleItem['category']> = [
  'All',
  'Speed & Technique',
  'Fundamentals',
  'Accuracy & Habits',
  'Productivity & Code',
];

export function ArticlesPage() {
  const [category, setCategory] = useState<'All' | ArticleItem['category']>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ARTICLES.filter((article) => {
      const catMatch = category === 'All' || article.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.description.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Typing Guides & Educational Articles – HorseTyping"
        description="Read practical, original guides on increasing typing speed, understanding WPM, learning touch typing, finger placement, accuracy, and coding fluency."
        canonicalPath="/articles"
      />

      <Breadcrumbs items={[{ label: 'Articles' }]} />

      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#d1d0c5] sm:text-3xl">
            Typing Guides & Learning Library
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9ea0a6]">
            Practical tutorials on touch typing, finger ergonomics, WPM scoring, accuracy habits, and programming speed.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <label htmlFor="articles-search" className="sr-only">
            Search articles
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#646669]"
            aria-hidden="true"
          />
          <input
            id="articles-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search typing guides..."
            className="w-full rounded-lg border border-[#3d4044] bg-[#2c2e31] py-2 pl-9 pr-3 text-sm text-[#d1d0c5] placeholder:text-[#646669] focus:border-[#e2b714] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="group"
        aria-label="Filter articles by category"
        className="mb-8 flex flex-wrap gap-1.5 rounded-lg border border-[#3d4044] bg-[#2c2e31] p-1.5"
      >
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#323437] text-[#e2b714]'
                  : 'text-[#9ea0a6] hover:text-[#d1d0c5]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-8 text-center">
          <p className="text-sm text-[#d1d0c5]">No guides match "{query}".</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className="mt-3 text-xs font-medium text-[#e2b714] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((article) => (
            <article
              key={article.slug}
              className="flex flex-col justify-between rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6 transition-colors hover:border-[#646669]"
            >
              <div>
                <div className="text-xs text-[#9ea0a6]">
                  <span>{article.category}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{article.readingTimeMinutes} min read</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{article.publishedAt}</span>
                </div>
                <h2 className="mt-2.5 text-lg font-semibold leading-snug text-[#d1d0c5]">
                  <Link to={`/articles/${article.slug}`} className="hover:text-[#e2b714]">
                    {article.title}
                  </Link>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#9ea0a6]">
                  {article.description}
                </p>
              </div>
              <div className="mt-5">
                <Link
                  to={`/articles/${article.slug}`}
                  className="text-xs font-semibold text-[#e2b714] hover:underline"
                >
                  Read full guide
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
