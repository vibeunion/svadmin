<script lang="ts">
  import type { Snippet } from "svelte";
  import { ChevronUp } from "@lucide/svelte";
  import { useTranslation } from "@svadmin/core/i18n";
  import { hasComponentConfig, useComponentConfig } from "./ConfigProvider.svelte";
  import { resolveComponentLocale } from "./component-messages.js";
  import { cn } from "../utils.js";

  interface Props {
    threshold?: number;
    visibleHeight?: number;
    target?: string | HTMLElement | Window | (() => HTMLElement | Window | null | undefined) | undefined;
    label?: string;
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
    class: className = "",
    style,
    duration = 450,
    children,
    onclick,
    onClick,
  }: Props = $props();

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

  function scrollTop() {
    const el = resolveTarget();
    if (!el) return;
    // `duration` 只影响平滑滚动的节奏提示；系统减少动效时直接跳转。
    const reduceMotion = typeof window !== "undefined"
      && typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = duration <= 0 || reduceMotion ? "auto" : "smooth";
    el.scrollTo({ top: 0, behavior });
    onclick?.();
    onClick?.();
  }
</script>

{#if visible}
  <button
    type="button"
    class={cn("svadmin-back-top", className)}
    {style}
    onclick={scrollTop}
    aria-label={resolvedLabel}
    title={resolvedLabel}
    data-duration={duration}
    data-svadmin-component="BackTop"
  >
    {#if children}
      {@render children()}
    {:else}
      <ChevronUp size={16} aria-hidden="true" />
    {/if}
  </button>
{/if}
