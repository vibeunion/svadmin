/**
 * AST-Hash Keyed Boundary Error Retention (Fixing `isStreaming -> false` Error Loss),
 * Streaming Inline `<svg viewBox>` Completion Guard, and 1.5s Throttled `aria-live="polite"`
 * Screen-Reader Announcer (`@svadmin/surface` — Horizon-10 `h10-8`).
 */

import { stableQueryStringify } from './openui-query-pushdown.js';

/**
 * Computes a fast deterministic 32-bit FNV-1a hex digest over `(widgetType, props, binding)`
 * so `<SurfaceWidgetBoundary>` distinguishes genuine AST repairs from unchanged stream-end flips.
 */
export function computeSurfaceWidgetAstHash(
  widgetType: string,
  props: unknown,
  binding?: unknown,
): string {
  const canonical = `${widgetType}::${stableQueryStringify(props)}::${stableQueryStringify(binding ?? null)}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i += 1) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export interface StreamingSvgGuardResult {
  readonly readyToRender: boolean;
  readonly safeMarkup: string;
  readonly heldBackSvgCount: number;
}

/**
 * Holds back incomplete inline `<svg ...>` fragments during live token streaming until every
 * open `<svg>` tag has both a valid `viewBox` (or explicit `width` + `height`) AND a closing `</svg>`,
 * preventing half-streamed SVG geometry warnings and flickering partial paths.
 */
export function gateStreamingInlineSvg(
  markup: string,
  isStreaming: boolean,
): StreamingSvgGuardResult {
  if (!markup.includes('<svg')) {
    return { readyToRender: true, safeMarkup: markup, heldBackSvgCount: 0 };
  }

  let heldBackSvgCount = 0;
  let cursor = 0;
  let out = '';

  while (cursor < markup.length) {
    const startIdx = markup.indexOf('<svg', cursor);
    if (startIdx < 0) {
      out += markup.slice(cursor);
      break;
    }
    out += markup.slice(cursor, startIdx);
    const endTagIdx = markup.indexOf('</svg>', startIdx);
    if (endTagIdx < 0) {
      if (isStreaming) {
        heldBackSvgCount += 1;
        out += '<div data-surface-svg-pending="true" role="status" aria-busy="true"></div>';
        break;
      }
      out += markup.slice(startIdx);
      break;
    }

    const openTagEnd = markup.indexOf('>', startIdx);
    const openTag = openTagEnd > startIdx && openTagEnd < endTagIdx ? markup.slice(startIdx, openTagEnd + 1) : '';
    const hasGeometry =
      /\bviewBox\s*=\s*["'][^"']+["']/iu.test(openTag) ||
      (/\bwidth\s*=\s*["'][^"']+["']/iu.test(openTag) && /\bheight\s*=\s*["'][^"']+["']/iu.test(openTag));

    if (isStreaming && !hasGeometry) {
      heldBackSvgCount += 1;
      out += '<div data-surface-svg-pending="true" role="status" aria-busy="true"></div>';
      cursor = endTagIdx + '</svg>'.length;
      continue;
    }

    out += markup.slice(startIdx, endTagIdx + '</svg>'.length);
    cursor = endTagIdx + '</svg>'.length;
  }

  return {
    readyToRender: heldBackSvgCount === 0,
    safeMarkup: out,
    heldBackSvgCount,
  };
}

export interface ThrottledSurfaceAriaLiveOptions {
  /** Minimum interval in ms between mid-stream `aria-live="polite"` announcements. Defaults to `1500`. */
  readonly throttleMs?: number;
  readonly now?: () => number;
  readonly onAnnounce?: (announcement: string) => void;
}

/**
 * Throttles 60 tok/s generative UI updates into calm, human-paced screen-reader summaries
 * (`>= 1500ms` minimum spacing during streaming, plus one guaranteed completion announcement).
 */
export function createThrottledSurfaceAriaLiveAnnouncer(
  options?: ThrottledSurfaceAriaLiveOptions,
) {
  const throttleMs = Math.max(250, options?.throttleMs ?? 1500);
  const now = options?.now ?? (() => Date.now());
  let lastAnnouncedAt = -Infinity;
  let latestAnnouncement = '';
  let lastAnnouncedWidgetCount = -1;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pendingSummary: string | null = null;

  function commit(text: string): void {
    latestAnnouncement = text;
    lastAnnouncedAt = now();
    pendingSummary = null;
    options?.onAnnounce?.(text);
  }

  return {
    notifyProgress(info: {
      readonly title: string;
      readonly completedWidgetCount: number;
      readonly isStreaming: boolean;
      readonly errorCount?: number;
    }): string {
      const errSuffix = info.errorCount && info.errorCount > 0 ? ` (${info.errorCount} widget issues)` : '';
      if (!info.isStreaming) {
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
        const finalMsg = `${info.title} ready with ${info.completedWidgetCount} components${errSuffix}.`;
        lastAnnouncedWidgetCount = info.completedWidgetCount;
        commit(finalMsg);
        return latestAnnouncement;
      }

      if (info.completedWidgetCount === lastAnnouncedWidgetCount) {
        return latestAnnouncement;
      }
      lastAnnouncedWidgetCount = info.completedWidgetCount;
      const candidate = `Updating ${info.title}: ${info.completedWidgetCount} components rendered${errSuffix}.`;
      const elapsed = now() - lastAnnouncedAt;

      if (elapsed >= throttleMs) {
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
        commit(candidate);
      } else {
        pendingSummary = candidate;
        if (timer === null) {
          timer = setTimeout(() => {
            timer = null;
            if (pendingSummary) commit(pendingSummary);
          }, throttleMs - elapsed);
        }
      }
      return latestAnnouncement;
    },
    getLatestAnnouncement(): string {
      return latestAnnouncement;
    },
    dispose(): void {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      pendingSummary = null;
    },
  };
}
