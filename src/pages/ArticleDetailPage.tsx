import { Fragment } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { AdUnit } from '../components/AdUnit';
import { ARTICLES, getArticleBySlug } from '../data/articlesData';
import { NotFoundPage } from './NotFoundPage';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const article = slug ? getArticleBySlug(slug) : undefined;

  if (!article) {
    return <NotFoundPage />;
  }

  const related = article.relatedSlugs
    .map((s) => ARTICLES.find((a) => a.slug === s))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    author: {
      '@type': 'Organization',
      name: 'HorseTyping',
    },
    publisher: {
      '@type': 'Organization',
      name: 'HorseTyping',
    },
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <SeoHead
        title={`${article.title} – HorseTyping`}
        description={article.description}
        canonicalPath={`/articles/${article.slug}`}
        ogType="article"
        jsonLd={jsonLd}
      />

      <Breadcrumbs
        items={[
          { label: 'Articles', to: '/articles' },
          { label: article.title },
        ]}
      />

      <article>
        <header className="border-b border-[#3d4044] pb-6">
          <div className="text-xs text-[#9ea0a6]">
            <span>{article.category}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{article.readingTimeMinutes} min read</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Updated {article.publishedAt}</span>
          </div>
          <h1 className="mt-3 text-2xl font-bold leading-tight text-[#d1d0c5] sm:text-4xl">
            {article.title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#9ea0a6]">{article.intro}</p>
        </header>

        {/* Table of Contents */}
        {article.sections.length >= 3 && (
          <nav
            aria-label="Table of contents"
            className="my-6 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5"
          >
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9ea0a6]">
              In This Guide
            </h2>
            <ol className="mt-3 space-y-1.5 text-sm">
              {article.sections.map((section, idx) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="text-[#d1d0c5] hover:text-[#e2b714] hover:underline"
                  >
                    {idx + 1}. {section.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {/* Article Sections */}
        <div className="mt-8 space-y-8">
          {article.sections.map((section, idx) => (
            <Fragment key={section.id}>
              <section id={section.id} className="scroll-mt-6">
                <h2 className="text-xl font-bold text-[#d1d0c5]">{section.heading}</h2>
                <div className="mt-3 space-y-4 text-[15px] leading-7 text-[#d1d0c5]/90">
                  {section.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}
                </div>
                {section.bullets && (
                  <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-7 text-[#d1d0c5]/90">
                    {section.bullets.map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                )}
                {section.callout && (
                  <div className="mt-5 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5">
                    <div className="text-sm font-semibold text-[#e2b714]">
                      {section.callout.title}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#d1d0c5]/90">
                      {section.callout.body}
                    </p>
                  </div>
                )}
              </section>

              {/* In-article AdSense placement cleanly positioned mid-article */}
              {idx === 1 && article.sections.length >= 3 && (
                <AdUnit placement="article-in-content" />
              )}
            </Fragment>
          ))}
        </div>

        {/* Post-article AdSense placement */}
        <AdUnit placement="article-end" />
      </article>

      {/* CTA to Practice */}
      <section className="mt-8 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#d1d0c5]">
            Apply What You Learned
          </h2>
          <p className="mt-1 text-xs text-[#9ea0a6]">
            Put these techniques into practice immediately with a timed typing test or targeted drill.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/test"
            className="btn-yellow-pulse rounded-md bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
          >
            Take Typing Test
          </Link>
          <Link
            to="/practice"
            className="rounded-md border border-[#3d4044] px-4 py-2 text-xs font-medium text-[#d1d0c5] hover:border-[#646669]"
          >
            Open Practice Drills
          </Link>
        </div>
      </section>

      {/* Related Guides */}
      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-10 border-t border-[#3d4044] pt-8">
          <h2 id="related-heading" className="text-lg font-bold text-[#d1d0c5]">
            Related Typing Guides
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.slug}
                to={`/articles/${item.slug}`}
                className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-4 transition-colors hover:border-[#e2b714]"
              >
                <div className="text-xs text-[#9ea0a6]">{item.readingTimeMinutes} min read</div>
                <div className="mt-1.5 text-sm font-semibold text-[#d1d0c5]">{item.title}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
