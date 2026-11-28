import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function CookieConsent() {
  const {
    cookiePrefs,
    isCookieModalOpen,
    openCookieModal,
    closeCookieModal,
    acceptAllCookies,
    rejectNonEssentialCookies,
    saveCustomCookies,
  } = useApp();

  const [analyticsDraft, setAnalyticsDraft] = useState(cookiePrefs.analytics);
  const [advertisingDraft, setAdvertisingDraft] = useState(cookiePrefs.advertising);

  useEffect(() => {
    setAnalyticsDraft(cookiePrefs.analytics);
    setAdvertisingDraft(cookiePrefs.advertising);
  }, [cookiePrefs.analytics, cookiePrefs.advertising, isCookieModalOpen]);

  useEffect(() => {
    if (!isCookieModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCookieModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCookieModalOpen, closeCookieModal]);

  return (
    <>
      {!cookiePrefs.decided && !isCookieModalOpen && (
        <section
          role="region"
          aria-label="Cookie consent"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#3d4044] bg-[#26282b]/95 px-4 py-3 backdrop-blur-sm"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-[#d1d0c5] sm:text-sm">
              HorseTyping uses essential storage for typing preferences and optional cookies for analytics and Google AdSense advertising. Read our{' '}
              <Link to="/cookie-policy" className="text-[#e2b714] underline underline-offset-2">
                Cookie Policy
              </Link>
              .
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openCookieModal}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#3d4044] px-3 py-1.5 text-xs font-medium text-[#d1d0c5] transition-colors hover:border-[#646669] hover:bg-[#323437] whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Customize
              </button>
              <button
                type="button"
                onClick={rejectNonEssentialCookies}
                className="rounded-md border border-[#3d4044] px-3 py-1.5 text-xs font-medium text-[#d1d0c5] transition-colors hover:border-[#646669] hover:bg-[#323437] whitespace-nowrap shrink-0"
              >
                Reject Non-Essential
              </button>
              <button
                type="button"
                onClick={acceptAllCookies}
                className="btn-yellow-pulse rounded-md bg-[#e2b714] px-3.5 py-1.5 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729] whitespace-nowrap shrink-0"
              >
                Accept All
              </button>
            </div>
          </div>
        </section>
      )}

      {isCookieModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6 text-[#d1d0c5]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="cookie-modal-title" className="text-lg font-semibold text-[#d1d0c5]">
                  Cookie & Privacy Preferences
                </h2>
                <p className="mt-1 text-xs text-[#9ea0a6]">
                  Non-essential analytics and Google AdSense advertising scripts remain inactive unless enabled below.
                </p>
              </div>
              <button
                type="button"
                onClick={closeCookieModal}
                aria-label="Close cookie preferences"
                className="rounded-md p-1.5 text-[#9ea0a6] hover:bg-[#323437] hover:text-[#d1d0c5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-start justify-between gap-4 rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <div>
                  <div className="text-sm font-medium text-[#d1d0c5]">Essential Storage</div>
                  <p className="mt-1 text-xs text-[#9ea0a6]">
                    Stores your keyboard shortcuts, local guest typing history, and consent choices. Always active.
                  </p>
                </div>
                <span className="text-xs font-medium text-[#7ec699] shrink-0">Always On</span>
              </div>

              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <div>
                  <div className="text-sm font-medium text-[#d1d0c5]">Analytics Cookies</div>
                  <p className="mt-1 text-xs text-[#9ea0a6]">
                    Helps measure aggregate page performance and popular typing guides.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsDraft}
                  onChange={(e) => setAnalyticsDraft(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#e2b714]"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-[#3d4044] bg-[#26282b] p-4">
                <div>
                  <div className="text-sm font-medium text-[#d1d0c5]">Advertising Cookies (Google AdSense)</div>
                  <p className="mt-1 text-xs text-[#9ea0a6]">
                    Permits Google and third-party ad partners to serve relevant advertisements.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={advertisingDraft}
                  onChange={(e) => setAdvertisingDraft(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#e2b714]"
                />
              </label>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={rejectNonEssentialCookies}
                className="rounded-md border border-[#3d4044] px-3.5 py-2 text-xs font-medium text-[#d1d0c5] hover:bg-[#323437]"
              >
                Reject Non-Essential
              </button>
              <button
                type="button"
                onClick={() => saveCustomCookies(analyticsDraft, advertisingDraft)}
                className="btn-yellow-pulse rounded-md bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
