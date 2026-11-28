import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

const FAQ_ITEMS = [
  {
    q: 'How does HorseTyping calculate WPM (Words Per Minute)?',
    a: 'HorseTyping follows the universal typing standard where one word equals five characters, including spaces and punctuation. Net WPM divides your correctly typed characters by 5, then divides by elapsed minutes. Raw WPM counts all typed characters regardless of errors.',
  },
  {
    q: 'How is typing accuracy calculated?',
    a: 'Accuracy tracks the percentage of keystrokes pressed correctly on entry out of total keystrokes typed during the test. Pressing Backspace to fix an error corrects the displayed text, while total keystrokes still reflect that a correction was required.',
  },
  {
    q: 'Do I need an account to practice on HorseTyping?',
    a: 'No. Every typing test, practice track, touch typing lesson, calculator, and article works immediately without registration. Guest scores are stored locally in your browser.',
  },
  {
    q: 'What is typing consistency?',
    a: 'Consistency measures how steady your speed remains across each second of a test. A high consistency percentage means you maintained an even cadence rather than sprinting on simple words and pausing heavily on harder ones.',
  },
  {
    q: 'Can I practice programming languages and code symbols?',
    a: 'Yes. Visit the Developer Practice section to train on realistic HTML, CSS, JavaScript/TypeScript, Python, Java, and SQL snippets with braces, brackets, colons, underscores, and operators.',
  },
  {
    q: 'Does HorseTyping work on phones and tablets?',
    a: 'Yes. The typing canvas adapts to mobile and tablet viewports and focuses a standard text input so Android and iOS soft keyboards work smoothly.',
  },
];

export function FaqPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Frequently Asked Questions (FAQ) – HorseTyping"
        description="Answers to common questions about WPM calculation, typing accuracy, developer practice, guest history, and HorseTyping accounts."
        canonicalPath="/faq"
        jsonLd={jsonLd}
      />

      <Breadcrumbs items={[{ label: 'FAQ' }]} />

      <h1 className="text-3xl font-bold text-[#d1d0c5]">Frequently Asked Questions</h1>
      <p className="mt-2 text-sm text-[#9ea0a6]">
        Clear answers about how HorseTyping works, how metrics are measured, and how your preferences are handled.
      </p>

      <div className="mt-8 space-y-4">
        {FAQ_ITEMS.map((item) => (
          <section
            key={item.q}
            className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5"
          >
            <h2 className="text-base font-semibold text-[#d1d0c5]">{item.q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#9ea0a6]">{item.a}</p>
          </section>
        ))}
      </div>

      <p className="mt-8 text-xs text-[#9ea0a6]">
        Still have questions? Visit our{' '}
        <Link to="/support" className="text-[#e2b714] underline">
          Support page
        </Link>{' '}
        or{' '}
        <Link to="/contact" className="text-[#e2b714] underline">
          Contact Us
        </Link>
        .
      </p>
    </div>
  );
}
