import { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';

export type AdPlacement =
  | 'homepage-below-test'
  | 'practice-mid-section'
  | 'article-in-content'
  | 'article-end'
  | 'tools-below-calculator';

interface AdUnitProps {
  placement: AdPlacement;
  slotId?: string;
  format?: 'auto' | 'horizontal' | 'rectangle';
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

const PUBLISHER_ID = (import.meta.env.VITE_ADSENSE_PUBLISHER_ID as string | undefined) || '';

const PLACEMENT_DESCRIPTIONS: Record<AdPlacement, string> = {
  'homepage-below-test': 'Responsive display placement below the typing studio',
  'practice-mid-section': 'Responsive display placement between practice sections',
  'article-in-content': 'In-article responsive placement',
  'article-end': 'Post-article responsive placement',
  'tools-below-calculator': 'Responsive placement below the calculator tool',
};

export function AdUnit({
  placement,
  slotId,
  format = 'auto',
  className = '',
}: AdUnitProps) {
  const { cookiePrefs, openCookieModal } = useApp();
  const pushedRef = useRef(false);

  const hasPublisherId = Boolean(PUBLISHER_ID && PUBLISHER_ID.startsWith('ca-pub-'));
  const canRenderAdScript = hasPublisherId && cookiePrefs.decided && cookiePrefs.advertising;

  useEffect(() => {
    if (!canRenderAdScript) return;

    const scriptId = 'horsetyping-adsense-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(PUBLISHER_ID)}`;
      document.head.appendChild(script);
    }

    if (!pushedRef.current && slotId) {
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushedRef.current = true;
      } catch {
        // Ignore initialization errors when AdSense script has not yet finished loading
      }
    }
  }, [canRenderAdScript, slotId]);

  if (canRenderAdScript && slotId) {
    return (
      <aside
        aria-label="Advertisement"
        data-ad-placement={placement}
        className={`my-8 w-full rounded-lg border border-[#3d4044] bg-[#2c2e31]/60 p-4 text-center ${className}`}
      >
        <p className="mb-2 text-[11px] tracking-wide text-[#646669]">Advertisement</p>
        <ins
          className="adsbygoogle block min-h-[90px] w-full"
          data-ad-client={PUBLISHER_ID}
          data-ad-slot={slotId}
          data-ad-format={format}
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  return (
    <aside
      aria-label="Advertisement placement"
      data-ad-placement={placement}
      className={`my-8 w-full rounded-lg border border-dashed border-[#3d4044] bg-[#2c2e31]/40 px-5 py-4 text-center ${className}`}
    >
      <div className="flex flex-col items-center justify-center gap-1.5 min-h-[72px]">
        <span className="text-xs font-medium text-[#9ea0a6]">
          Advertisement Slot · {PLACEMENT_DESCRIPTIONS[placement]}
        </span>
        {!hasPublisherId ? (
          <p className="text-xs text-[#646669]">
            Google AdSense placeholder — configure{' '}
            <code className="font-mono text-[#d1d0c5]">VITE_ADSENSE_PUBLISHER_ID</code> and{' '}
            <code className="font-mono text-[#d1d0c5]">ADSENSE_PUBLISHER_ID</code> once approved.
          </p>
        ) : (
          <p className="text-xs text-[#646669]">
            Advertising scripts remain paused until advertising cookies are accepted.{' '}
            <button
              type="button"
              onClick={openCookieModal}
              className="text-[#e2b714] underline underline-offset-2 hover:text-[#d1d0c5]"
            >
              Manage cookie preferences
            </button>
          </p>
        )}
      </div>
    </aside>
  );
}
