/**
 * CSP-Safe, Reduced-Motion-Aware Click Wave Feedback Action (`@svadmin/ui` — Horizon-12 `h12-9`).
 *
 * Uses static CSS keyframes (`[data-svadmin-wave="active"]` in `component-tokens.css`)
 * rather than runtime `<style>` injection so strict Content-Security-Policy headers never block,
 * and skips immediately when `prefers-reduced-motion: reduce` or `motion={false}` is active.
 */

export type WaveConfigOption = boolean | { readonly disabled?: boolean };

export interface WaveFeedbackOptions {
  readonly enabled?: WaveConfigOption | undefined;
  readonly disabled?: boolean | undefined;
  readonly motion?: boolean | undefined;
  readonly durationMs?: number | undefined;
}

export function resolveWaveEnabled(option: WaveConfigOption | undefined): boolean {
  if (option === undefined || option === false) return false;
  if (option === true) return true;
  return option.disabled !== true;
}

export function isReducedMotionActive(node?: HTMLElement | null, motionProp?: boolean): boolean {
  if (motionProp === false) return true;
  if (typeof document !== 'undefined') {
    if (document.documentElement?.dataset['motion'] === 'reduced') return true;
    if (node?.closest?.('[data-motion="reduced"]')) return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    } catch {
      // ignore non-standard matchMedia mocks
    }
  }
  return false;
}

export function waveFeedback(node: HTMLElement, initialOptions: WaveFeedbackOptions = {}) {
  let opts = initialOptions;
  let clearTimer: ReturnType<typeof setTimeout> | null = null;

  function cleanupWave(): void {
    if (clearTimer !== null) {
      clearTimeout(clearTimer);
      clearTimer = null;
    }
    node.removeAttribute('data-svadmin-wave');
  }

  function handleClick(): void {
    if (opts.disabled || !resolveWaveEnabled(opts.enabled)) return;
    if (isReducedMotionActive(node, opts.motion)) return;

    cleanupWave();
    // Restart CSS keyframe cleanly without forced layout thrash when not already active
    node.setAttribute('data-svadmin-wave', 'active');
    const ms = Math.max(120, opts.durationMs ?? 360);
    clearTimer = setTimeout(cleanupWave, ms);
  }

  function handleAnimationEnd(event: AnimationEvent): void {
    if (event.target === node) cleanupWave();
  }

  node.addEventListener('click', handleClick);
  node.addEventListener('animationend', handleAnimationEnd);

  return {
    update(nextOptions: WaveFeedbackOptions) {
      opts = nextOptions;
      if (opts.disabled || !resolveWaveEnabled(opts.enabled) || isReducedMotionActive(node, opts.motion)) {
        cleanupWave();
      }
    },
    destroy() {
      cleanupWave();
      node.removeEventListener('click', handleClick);
      node.removeEventListener('animationend', handleAnimationEnd);
    },
  };
}
