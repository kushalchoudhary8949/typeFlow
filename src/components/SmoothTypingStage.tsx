import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  buildCharToWordMap,
  chunkPromptTokens,
  computeWordErrorCounts,
  tokenizePromptWords,
  type PromptTokenChunk,
  type PromptWordToken,
} from '../utils/typingEngine';

interface CharCoord {
  left: number;
  top: number;
  height: number;
}

interface WordTokenProps {
  word: string;
  trailingSpace: string;
}

const WordToken = React.memo(function WordToken({
  word,
  trailingSpace,
}: WordTokenProps) {
  const wordChars = useMemo(() => word.split(''), [word]);
  const spaceChars = useMemo(
    () => (trailingSpace.length > 0 ? trailingSpace.split('') : []),
    [trailingSpace]
  );

  const wordWrapperClass =
    word.length <= 24 ? 'inline-block' : 'inline break-words';

  return (
    <span className="inline">
      <span data-word="1" className={wordWrapperClass}>
        {wordChars.map((ch, idx) => (
          <span key={idx} data-ch="1" className="ch-token">
            {ch}
          </span>
        ))}
      </span>
      {spaceChars.map((sp, sIdx) => (
        <span key={`sp-${sIdx}`} data-ch="1" className="ch-token">
          {sp}
        </span>
      ))}
    </span>
  );
});

interface WordChunkProps {
  chunk: PromptTokenChunk;
}

const WordChunk = React.memo(
  function WordChunk({ chunk }: WordChunkProps) {
    return (
      <>
        {chunk.tokens.map((tok) => (
          <WordToken
            key={tok.startIndex}
            word={tok.word}
            trailingSpace={tok.trailingSpace}
          />
        ))}
      </>
    );
  },
  (prev, next) =>
    prev.chunk.startIndex === next.chunk.startIndex &&
    prev.chunk.endIndex === next.chunk.endIndex &&
    prev.chunk.tokens.length === next.chunk.tokens.length &&
    prev.chunk.tokens[prev.chunk.tokens.length - 1]?.trailingSpace ===
      next.chunk.tokens[next.chunk.tokens.length - 1]?.trailingSpace
);

interface PromptPassageProps {
  targetText: string;
  endSentinelRef: React.RefObject<HTMLSpanElement | null>;
}

const PromptPassage = React.memo(function PromptPassage({
  targetText,
  endSentinelRef,
}: PromptPassageProps) {
  const chunks = useMemo(() => {
    const tokens = tokenizePromptWords(targetText);
    return chunkPromptTokens(tokens, 16);
  }, [targetText]);

  return (
    <>
      {chunks.map((chunk) => (
        <WordChunk key={chunk.startIndex} chunk={chunk} />
      ))}
      <span
        ref={endSentinelRef}
        aria-hidden="true"
        className="inline-block w-0 select-none"
      >
        &#8203;
      </span>
    </>
  );
});

export interface SmoothTypingStageProps {
  targetText: string;
  status: 'idle' | 'running' | 'finished';
  resetNonce: number;
  onTypedChange: (rawValue: string) => string | void;
  onFocusChange?: (focused: boolean) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  inputId: string;
  inputLabel: string;
  inputAriaLabel: string;
  promptTestId?: string;
  fontClassName?: string;
  maxHeightClassName?: string;
  boxClassName?: string;
  inputClassName?: string;
  caretShadowClassName?: string;
  footerContent?: React.ReactNode;
}

export const SmoothTypingStage = React.memo(function SmoothTypingStage({
  targetText,
  status,
  resetNonce,
  onTypedChange,
  onFocusChange,
  inputRef,
  scrollContainerRef: externalScrollRef,
  inputId,
  inputLabel,
  inputAriaLabel,
  promptTestId,
  fontClassName = 'text-[24px] leading-[1.8] tracking-[0.02em] sm:text-[28px] sm:leading-[1.8] lg:text-[32px] lg:leading-[1.8]',
  maxHeightClassName = 'h-[130px] sm:h-[155px] lg:h-[175px]',
  boxClassName = 'relative cursor-text p-2 sm:p-4',
  inputClassName = '',
  caretShadowClassName = '',
  footerContent,
}: SmoothTypingStageProps) {
  const internalScrollRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = externalScrollRef ?? internalScrollRef;
  const promptInnerRef = useRef<HTMLDivElement | null>(null);
  const endSentinelRef = useRef<HTMLSpanElement | null>(null);
  const caretRef = useRef<HTMLSpanElement | null>(null);

  const onTypedChangeRef = useRef(onTypedChange);
  onTypedChangeRef.current = onTypedChange;
  const targetTextRef = useRef(targetText);
  targetTextRef.current = targetText;

  const charNodesRef = useRef<HTMLSpanElement[]>([]);
  const wordNodesRef = useRef<HTMLSpanElement[]>([]);
  const tokensRef = useRef<PromptWordToken[]>([]);
  const charToWordMapRef = useRef<Int32Array>(new Int32Array(0));
  const wordErrorCountsRef = useRef<Int32Array>(new Int32Array(0));
  const charCoordsRef = useRef<CharCoord[]>([]);
  const lastMeasuredWidthRef = useRef<number>(-1);
  const clientHeightRef = useRef<number>(0);
  const scrollOffsetRef = useRef<number>(0);
  const lastLineTopRef = useRef<number>(-1);
  const lastHeightRef = useRef<number>(0);
  const prevCaretIndexRef = useRef<number>(0);
  const prevTypedRef = useRef<string>('');
  const lastResetNonceRef = useRef<number>(resetNonce);
  const transitionRafRef = useRef<number | null>(null);

  const measureCharPositions = useCallback(() => {
    const innerEl = promptInnerRef.current;
    const container = scrollContainerRef.current;
    if (!innerEl) return;

    lastMeasuredWidthRef.current = innerEl.clientWidth;
    const nodes = Array.from(innerEl.querySelectorAll<HTMLSpanElement>('[data-ch]'));
    charNodesRef.current = nodes;
    const wordNodes = Array.from(innerEl.querySelectorAll<HTMLSpanElement>('[data-word]'));
    wordNodesRef.current = wordNodes;
    const currentTarget = targetTextRef.current;
    const tokens = tokenizePromptWords(currentTarget);
    tokensRef.current = tokens;
    charToWordMapRef.current = buildCharToWordMap(tokens, currentTarget.length);

    const innerRect = innerEl.getBoundingClientRect();
    const coords: CharCoord[] = new Array(nodes.length + 1);
    let fallbackHeight = 32;

    for (let i = 0; i < nodes.length; i++) {
      const rect = nodes[i].getBoundingClientRect();
      const h = rect.height || fallbackHeight;
      if (i === 0 && h > 0) fallbackHeight = h;
      coords[i] = {
        left: rect.left - innerRect.left,
        top: rect.top - innerRect.top,
        height: h,
      };
    }

    const sentinel = endSentinelRef.current;
    if (sentinel) {
      const sRect = sentinel.getBoundingClientRect();
      coords[nodes.length] = {
        left: sRect.left - innerRect.left,
        top: sRect.top - innerRect.top,
        height: sRect.height || fallbackHeight,
      };
    } else if (nodes.length > 0) {
      const last = coords[nodes.length - 1];
      coords[nodes.length] = {
        left: last.left + 14,
        top: last.top,
        height: last.height,
      };
    } else {
      coords[0] = { left: 0, top: 0, height: fallbackHeight };
    }

    charCoordsRef.current = coords;
    if (container) {
      clientHeightRef.current = container.clientHeight;
    }
  }, [scrollContainerRef]);

  const syncLitRange = useCallback((prevIdx: number, nextIdx: number) => {
    const nodes = charNodesRef.current;
    const target = targetTextRef.current;
    if (nodes.length === 0) return;

    if (nextIdx > prevIdx) {
      const end = Math.min(nextIdx, nodes.length);
      for (let i = Math.max(0, prevIdx); i < end; i++) {
        nodes[i].classList.add('ch-lit');
        // Per-character error highlighting
        const typedChar = prevTypedRef.current[i];
        if (typedChar !== undefined && i < target.length && typedChar !== target[i]) {
          nodes[i].classList.add('ch-err');
        } else {
          nodes[i].classList.remove('ch-err');
        }
      }
    } else if (nextIdx < prevIdx) {
      const start = Math.max(0, nextIdx);
      const end = Math.min(prevIdx, nodes.length);
      for (let i = start; i < end; i++) {
        nodes[i].classList.remove('ch-lit');
        nodes[i].classList.remove('ch-err');
      }
    }
  }, []);

  const applyWordErrorCounts = useCallback((counts: Int32Array) => {
    wordErrorCountsRef.current = counts;
    const wordNodes = wordNodesRef.current;
    for (let w = 0; w < wordNodes.length; w++) {
      if (counts[w] > 0) {
        wordNodes[w].classList.add('word-wrong');
      } else {
        wordNodes[w].classList.remove('word-wrong');
        wordNodes[w].classList.remove('word-passed');
      }
    }
  }, []);

  // Mark words the user has moved past (cursor is beyond word end) as "passed"
  // so they get the red underline if they still have errors
  const applyWordPassedState = useCallback((typedLength: number) => {
    const wordNodes = wordNodesRef.current;
    const tokens = tokensRef.current;
    for (let w = 0; w < wordNodes.length && w < tokens.length; w++) {
      if (typedLength > tokens[w].endIndex - tokens[w].trailingSpace.length) {
        // User has typed past this word
        if (wordNodes[w].classList.contains('word-wrong')) {
          wordNodes[w].classList.add('word-passed');
        }
      } else {
        wordNodes[w].classList.remove('word-passed');
      }
    }
  }, []);

  const syncWordErrors = useCallback(
    (prevVal: string, nextVal: string) => {
      if (prevVal === nextVal) return;
      const target = targetTextRef.current;
      const wordNodes = wordNodesRef.current;
      const map = charToWordMapRef.current;
      const counts = wordErrorCountsRef.current;

      if (wordNodes.length === 0 || counts.length !== wordNodes.length) {
        applyWordErrorCounts(
          computeWordErrorCounts(target, nextVal, map, wordNodes.length)
        );
        applyWordPassedState(nextVal.length);
        return;
      }

      if (nextVal.length === prevVal.length + 1 && nextVal.startsWith(prevVal)) {
        const idx = prevVal.length;
        if (idx < target.length && nextVal[idx] !== target[idx]) {
          const w = idx < map.length ? map[idx] : -1;
          if (w >= 0) {
            const prevErr = counts[w];
            counts[w] = prevErr + 1;
            if (prevErr === 0) {
              wordNodes[w].classList.add('word-wrong');
            }
          }
        }
        applyWordPassedState(nextVal.length);
        return;
      }

      if (nextVal.length === prevVal.length - 1 && prevVal.startsWith(nextVal)) {
        const idx = nextVal.length;
        if (idx < target.length && prevVal[idx] !== target[idx]) {
          const w = idx < map.length ? map[idx] : -1;
          if (w >= 0) {
            const nextErr = Math.max(0, counts[w] - 1);
            counts[w] = nextErr;
            if (nextErr === 0) {
              wordNodes[w].classList.remove('word-wrong');
              wordNodes[w].classList.remove('word-passed');
            }
          }
        }
        applyWordPassedState(nextVal.length);
        return;
      }

      applyWordErrorCounts(
        computeWordErrorCounts(target, nextVal, map, wordNodes.length)
      );
      applyWordPassedState(nextVal.length);
    },
    [applyWordErrorCounts, applyWordPassedState]
  );

  const applyFullVisualState = useCallback(
    (typedVal: string) => {
      const nodes = charNodesRef.current;
      const target = targetTextRef.current;
      const clamped = Math.max(0, Math.min(typedVal.length, nodes.length));
      for (let i = 0; i < nodes.length; i++) {
        if (i < clamped) {
          nodes[i].classList.add('ch-lit');
          // Per-character error highlighting
          if (i < target.length && typedVal[i] !== target[i]) {
            nodes[i].classList.add('ch-err');
          } else {
            nodes[i].classList.remove('ch-err');
          }
        } else {
          nodes[i].classList.remove('ch-lit');
          nodes[i].classList.remove('ch-err');
        }
      }
      const wordNodes = wordNodesRef.current;
      const counts = computeWordErrorCounts(
        target,
        typedVal,
        charToWordMapRef.current,
        wordNodes.length
      );
      applyWordErrorCounts(counts);
      applyWordPassedState(typedVal.length);
    },
    [applyWordErrorCounts]
  );

  const syncCaretAndScroll = useCallback((cursorIndex: number, instantCaret: boolean) => {
    const caretEl = caretRef.current;
    const innerEl = promptInnerRef.current;
    const coords = charCoordsRef.current;
    if (!caretEl || coords.length === 0) return;

    const clampedIdx = Math.max(0, Math.min(cursorIndex, coords.length - 1));
    const coord = coords[clampedIdx];
    if (!coord) return;

    const caretLeft = Math.max(0, coord.left - 1);
    const caretTop = coord.top + 3;
    const caretHeight = Math.max(22, coord.height - 6);

    if (instantCaret) {
      if (transitionRafRef.current !== null) {
        cancelAnimationFrame(transitionRafRef.current);
      }
      caretEl.style.transition = 'none';
      if (innerEl) innerEl.style.transition = 'none';
    }

    if (lastHeightRef.current !== caretHeight) {
      lastHeightRef.current = caretHeight;
      caretEl.style.height = `${caretHeight}px`;
    }
    caretEl.style.transform = `translate3d(${caretLeft}px, ${caretTop}px, 0)`;

    if (innerEl) {
      if (cursorIndex === 0) {
        lastLineTopRef.current = coord.top;
        if (scrollOffsetRef.current !== 0) {
          scrollOffsetRef.current = 0;
          innerEl.style.transform = 'translate3d(0, 0, 0)';
        }
      } else if (Math.abs(coord.top - lastLineTopRef.current) > 2) {
        lastLineTopRef.current = coord.top;
        const clientHeight = clientHeightRef.current;
        if (clientHeight > 0) {
          const currentScroll = scrollOffsetRef.current;
          const visibleBottom = currentScroll + clientHeight;

          if (coord.top + coord.height > visibleBottom - coord.height * 0.85) {
            const nextScroll = Math.max(0, Math.round(coord.top - coord.height));
            if (nextScroll !== currentScroll) {
              scrollOffsetRef.current = nextScroll;
              innerEl.style.transform = `translate3d(0, -${nextScroll}px, 0)`;
            }
          } else if (coord.top < currentScroll + 2) {
            const nextScroll = Math.max(0, Math.round(coord.top - 4));
            if (nextScroll !== currentScroll) {
              scrollOffsetRef.current = nextScroll;
              innerEl.style.transform = `translate3d(0, -${nextScroll}px, 0)`;
            }
          }
        }
      }
    }

    if (instantCaret) {
      transitionRafRef.current = requestAnimationFrame(() => {
        transitionRafRef.current = null;
        if (caretRef.current) {
          caretRef.current.style.transition = '';
        }
        if (promptInnerRef.current) {
          promptInnerRef.current.style.transition = '';
        }
      });
    }
  }, []);

  useLayoutEffect(() => {
    const isReset = lastResetNonceRef.current !== resetNonce;
    if (isReset) {
      lastResetNonceRef.current = resetNonce;
      if (inputRef.current && inputRef.current.value !== '') {
        inputRef.current.value = '';
      }
      prevCaretIndexRef.current = 0;
      prevTypedRef.current = '';
      lastLineTopRef.current = -1;
      scrollOffsetRef.current = 0;
      if (promptInnerRef.current) {
        promptInnerRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }

    measureCharPositions();
    applyFullVisualState(prevTypedRef.current);
    syncCaretAndScroll(prevCaretIndexRef.current, true);
  }, [
    resetNonce,
    targetText,
    fontClassName,
    inputRef,
    scrollContainerRef,
    measureCharPositions,
    applyFullVisualState,
    syncCaretAndScroll,
  ]);

  useEffect(() => {
    const el = promptInnerRef.current;
    const container = scrollContainerRef.current;
    let cancelled = false;

    const handleGeometryRefresh = () => {
      if (cancelled) return;
      const innerEl = promptInnerRef.current;
      if (
        innerEl &&
        innerEl.clientWidth === lastMeasuredWidthRef.current &&
        charCoordsRef.current.length > 0
      ) {
        if (container) {
          clientHeightRef.current = container.clientHeight;
        }
        return;
      }
      measureCharPositions();
      syncCaretAndScroll(prevCaretIndexRef.current, true);
    };

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(handleGeometryRefresh)
        : null;

    if (observer && el) observer.observe(el);
    if (observer && container) observer.observe(container);

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (cancelled) return;
        measureCharPositions();
        syncCaretAndScroll(prevCaretIndexRef.current, true);
      });
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (transitionRafRef.current !== null) {
        cancelAnimationFrame(transitionRafRef.current);
        transitionRafRef.current = null;
      }
    };
  }, [measureCharPositions, syncCaretAndScroll, scrollContainerRef]);

  // Direct native input listener bypasses React synthetic event pooling/delegation for zero-latency response
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;

    const handleNativeInput = () => {
      const raw = el.value;
      const result = onTypedChangeRef.current(raw);
      const nextVal = typeof result === 'string' ? result : raw;

      if (nextVal !== raw && el.value !== nextVal) {
        el.value = nextVal;
      }

      const nextIdx = nextVal.length;
      const prevIdx = prevCaretIndexRef.current;
      const prevVal = prevTypedRef.current;
      const delta = Math.abs(nextIdx - prevIdx);
      prevCaretIndexRef.current = nextIdx;
      prevTypedRef.current = nextVal;

      syncLitRange(prevIdx, nextIdx);
      syncWordErrors(prevVal, nextVal);

      if (nextIdx < charCoordsRef.current.length) {
        const coords = charCoordsRef.current;
        const prevCoord = coords[prevIdx];
        const nextCoord = coords[nextIdx];
        const isLineJump = Boolean(
          prevCoord && nextCoord && Math.abs(nextCoord.top - prevCoord.top) > 5
        );
        syncCaretAndScroll(nextIdx, nextIdx === 0 || delta > 2 || isLineJump);
      }
    };

    el.addEventListener('input', handleNativeInput);
    return () => el.removeEventListener('input', handleNativeInput);
  }, [inputRef, syncLitRange, syncWordErrors, syncCaretAndScroll]);

  const handleStageClick = useCallback(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, [inputRef]);

  const handleFocus = useCallback(() => {
    onFocusChange?.(true);
  }, [onFocusChange]);

  const handleBlur = useCallback(() => {
    onFocusChange?.(false);
  }, [onFocusChange]);

  return (
    <div onClick={handleStageClick} className={boxClassName}>
      <label htmlFor={inputId} className="sr-only">
        {inputLabel}
      </label>
      <input
        id={inputId}
        type="text"
        ref={inputRef}
        defaultValue=""
        readOnly={status === 'finished'}
        onFocus={handleFocus}
        onBlur={handleBlur}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label={inputAriaLabel}
        className={`absolute inset-0 h-full w-full opacity-0 cursor-text focus:outline-none ${inputClassName}`}
      />

      <div
        ref={scrollContainerRef}
        data-testid={promptTestId}
        style={{ contain: 'layout style' }}
        className={`relative z-10 pointer-events-none ${maxHeightClassName} overflow-hidden font-mono ${fontClassName} text-[#646669] select-none`}
      >
        <div
          ref={promptInnerRef}
          style={{ contain: 'layout style' }}
          className="prompt-scroll-smooth relative"
        >
          <span
            ref={caretRef}
            aria-hidden="true"
            className={`caret-smooth pointer-events-none absolute left-0 top-0 z-20 w-[3px] rounded-full bg-[#e2b714] ${caretShadowClassName} ${
              status === 'idle' ? 'caret-blink' : ''
            }`}
          />
          <PromptPassage
            targetText={targetText}
            endSentinelRef={endSentinelRef}
          />
        </div>
      </div>

      {footerContent}
    </div>
  );
});
