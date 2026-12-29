<script lang="ts">
  import type { Snippet } from "svelte";
  import { ChevronUp } from "@lucide/svelte";
  import { useTranslation } from "@svadmin/core/i18n";
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from "../semantic-anatomy.js";
  import { hasComponentConfig, useComponentConfig } from "./component-config.js";
  import { resolveComponentLocale } from "./component-messages.js";
  import { cn } from "../utils.js";

  interface Props {
    threshold?: number;
    visibleHeight?: number;
    target?: string | HTMLElement | Window | (() => HTMLElement | Window | null | undefined) | undefined;
    label?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<"BackTop">> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<"BackTop">> | undefined;
    class?: string;
    style?: string;
    duration?: number;
    children?: Snippet;
    onclick?: () => void;
    onClick?: () => void;
  }

  let {
    threshold = 200,
    visibleHeight,
    target,
    label,
    classNames,
    styles,
    class: className = "",
    style,
    duration: durationProp,
    children,
    onclick,
    onClick,
  }: Props = $props();

  const duration = $derived(durationProp ?? 450);

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: configActive ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const resolvedLabel = $derived.by(() => {
    if (label !== undefined) return label;
    const overridden = config.localeMessages?.['common.backTop'];
    if (overridden !== undefined) return overridden;
    const translated = i18n.t('common.backTop');
    if (translated !== 'common.backTop') return translated;
    return activeLocale.toLowerCase().startsWith('zh') ? '回到顶部' : 'Back to top';
  });

  let visible = $state(false);
  const effectiveThreshold = $derived(visibleHeight ?? threshold);
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: "BackTop",
      props: { visible, threshold: effectiveThreshold, duration },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  function resolveTarget(): HTMLElement | Window | null {
    if (typeof window === "undefined") return null;
    if (!target) return window;
    if (typeof target === "function") return target() ?? null;
    if (typeof target === "string") return document.querySelector(target);
    return target;
  }

  $effect(() => {
    const el = resolveTarget();
    if (!el) return;
    const check = () => {
      const isWin = el === window || (typeof Window !== "undefined" && el instanceof Window);
      const scrollY = isWin ? (window.scrollY ?? window.pageYOffset ?? 0) : (el as HTMLElement).scrollTop;
      visible = scrollY >= effectiveThreshold;
    };
    check();
    el.addEventListener("scroll", check, { passive: true });
    return () => el.removeEventListener("scroll", check);
  });

  let rafId = 0;

  function scrollTop() {
    const el = resolveTarget();
    if (!el) return;
    const reduceMotion = typeof window !== "undefined"
      && typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    const isWin = el === window || (typeof Window !== "undefined" && el instanceof Window);
    const startTop = isWin ? (window.scrollY ?? window.pageYOffset ?? 0) : (el as HTMLElement).scrollTop;
    if (duration <= 0 || reduceMotion || startTop <= 0 || typeof requestAnimationFrame !== "function") {
      el.scrollTo({ top: 0, behavior: "auto" });
    } else if (durationProp === undefined) {
      el.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
      const step = (now: number) => {
        const elapsed = Math.max(0, now - startTime);
        const progress = Math.min(1, elapsed / duration);
        const eased = progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        const nextTop = Math.max(0, Math.round(startTop * (1 - eased)));
        el.scrollTo({ top: nextTop, behavior: "auto" });
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          rafId = 0;
        }
      };
      rafId = requestAnimationFrame(step);
    }
    onclick?.();
    onClick?.();
  }
</script>

{#if visible}
  <button
    type="button"
    class={cn(
      "svadmin-back-top print:hidden fixed end-6 bottom-6 z-[var(--svadmin-z-index-base,30)] inline-flex h-[var(--svadmin-control-h,2rem)] min-w-[var(--svadmin-control-h,2rem)] cursor-pointer items-center justify-center rounded-sm border border-border bg-card px-2 text-foreground shadow-[var(--svadmin-shadow-surface)] transition-all duration-150 ease-out hover:-translate-y-0.5 hover:border-ring hover:bg-muted hover:text-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0",
      slotMap.classes.root,
      className,
    )}
    style={slotMap.styles.root}
    onclick={scrollTop}
    aria-label={resolvedLabel}
    title={resolvedLabel}
    data-duration={duration}
    data-svadmin-component="BackTop"
  >
    {#if children}
      {@render children()}
    {:else}
      <span class={slotMap.classes.icon} style={slotMap.styles.icon}><ChevronUp size={16} aria-hidden="true" /></span>
    {/if}
  </button>
{/if}
