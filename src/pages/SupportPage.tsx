import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useApp } from '../context/AppContext';

export function SupportPage() {
  const { contactEmail, openCookieModal } = useApp();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Support & Help Center – HorseTyping"
        description="Troubleshooting tips for typing tests, keyboard shortcuts, local history, optional accounts, and Google AdSense configuration."
        canonicalPath="/support"
      />

      <Breadcrumbs items={[{ label: 'Support' }]} />

      <h1 className="text-3xl font-bold text-[#d1d0c5]">Support & Help Center</h1>
      <p className="mt-3 text-sm leading-relaxed text-[#9ea0a6]">
        Find quick answers to common technical questions about HorseTyping, keyboard input, progress tracking, and site preferences.
      </p>

      <div className="mt-8 space-y-6">
        <section className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
          <h2 className="text-lg font-semibold text-[#d1d0c5]">Typing Input Not Responding?</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#9ea0a6]">
            Click or tap directly inside the prompt box to focus the hidden keyboard receiver. On mobile devices, tapping the text box opens your soft keyboard automatically. If browser extensions intercept single-letter shortcuts (such as Vimium or quick-find), temporarily pause them on this domain.
          </p>
        </section>

        <section className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
          <h2 className="text-lg font-semibold text-[#d1d0c5]">Keyboard Shortcuts & Preferences</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#9ea0a6]">
            Press <kbd className="rounded border border-[#3d4044] bg-[#26282b] px-1.5 py-0.5 font-mono text-xs text-[#e2b714]">Tab</kbd> followed by{' '}
            <kbd className="rounded border border-[#3d4044] bg-[#26282b] px-1.5 py-0.5 font-mono text-xs text-[#e2b714]">Enter</kbd> to restart any active typing test. You can switch the restart shortcut to{' '}
            <span className="font-mono text-[#d1d0c5]">Alt + R</span> or <span className="font-mono text-[#d1d0c5]">Ctrl + Enter</span> using the Shortcuts button above the test bar.
          </p>
        </section>

        <section className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
          <h2 className="text-lg font-semibold text-[#d1d0c5]">Guest History vs. Optional Accounts</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#9ea0a6]">
            Guest results are stored in your browser&apos;s <code className="font-mono text-[#d1d0c5]">localStorage</code>. Clearing browser site data removes guest history. Creating an optional HorseTyping account lets you track streaks, personal bests, and weekly charts on the server—and delete your account anytime in{' '}
            <Link to="/dashboard" className="text-[#e2b714] underline">
              Dashboard
            </Link>
            .
          </p>
        </section>

        <section className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
          <h2 className="text-lg font-semibold text-[#d1d0c5]">Privacy & Cookie Controls</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#9ea0a6]">
            You can update analytics or advertising cookie consent at any time without affecting essential typing functionality.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={openCookieModal}
              className="rounded-md border border-[#3d4044] bg-[#26282b] px-4 py-2 text-xs font-medium text-[#d1d0c5] hover:border-[#e2b714]"
            >
              Open Cookie Settings
            </button>
            <Link
              to="/contact"
              className="btn-yellow-pulse rounded-md bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
            >
              Contact Support ({contactEmail})
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
