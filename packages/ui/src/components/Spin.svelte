<script lang="ts">
  import type { Snippet } from "svelte";
  import PopupPortal from "./ui/popup-portal.svelte";
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from "../semantic-anatomy.js";
  import { resolveSizeToken, useComponentConfig } from "./component-config.js";
  import { cn } from "../utils.js";

  type SpinSize = "mini" | "small" | "default" | "large" | number;

  interface Props {
    loading?: boolean;
    spinning?: boolean;
    fullscreen?: boolean;
    percent?: number | "auto";
    tip?: string | Snippet;
    size?: SpinSize;
    dot?: boolean;
    icon?: Snippet;
    element?: Snippet;
    delay?: number;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<"Spin">> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<"Spin">> | undefined;
    style?: string;
    class?: string;
    children?: Snippet;
  }

  let {
    loading = true,
    spinning,
    fullscreen = false,
    percent,
    tip = "",
    size: sizeProp,
    dot = false,
    icon,
    element,
    delay = 0,
    classNames,
    styles,
    style,
    class: className = "",
    children,
  }: Props = $props();

  const config = useComponentConfig();
  const size = $derived<SpinSize>(sizeProp ?? resolveSizeToken(undefined, config));
  const resolvedIcon = $derived(element ?? icon);

  const isSpinning = $derived(spinning !== undefined ? spinning : loading);
  const slotMap = $derived(resolveSemanticAnatomy({ component: "Spin", props: { loading: isSpinning, fullscreen, dot, size }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
  // svelte-ignore state_referenced_locally
  let visibleLoading = $state((spinning !== undefined ? spinning : loading) && delay <= 0);
  let autoPercent = $state(0);

  $effect(() => {
    if (!isSpinning) {
      visibleLoading = false;
      return;
    }
    if (delay <= 0) {
      visibleLoading = true;
      return;
    }
    const timer = setTimeout(() => {
      visibleLoading = true;
    }, delay);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    if (!visibleLoading || percent !== "auto") {
      autoPercent = 0;
      return;
    }
    autoPercent = 12;
    const timer = setInterval(() => {
      autoPercent = autoPercent >= 90 ? 90 : Math.min(90, autoPercent + Math.max(2, Math.round((90 - autoPercent) * 0.12)));
    }, 250);
    return () => clearInterval(timer);
  });

  const numericPercent = $derived.by(() => {
    if (percent === undefined) return null;
    if (percent === "auto") return autoPercent;
    return Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  });

  const ringPx = $derived.by(() => {
    if (typeof size === "number") return size;
    switch (size) {
      case "mini": return 14;
      case "small": return 16;
      case "large": return 28;
      case "default":
      default: return 20;
    }
  });
  const ringCircumference = $derived(2 * Math.PI * 8);
  const ringOffset = $derived(
    numericPercent === null ? ringCircumference * 0.75 : ringCircumference * (1 - numericPercent / 100),
  );

  const isNumericSize = $derived(typeof size === "number");
  const sizeStyle = $derived(isNumericSize ? `width: ${size}px; height: ${size}px;` : undefined);

  const iconSizeClass = $derived.by(() => {
    if (isNumericSize) return "";
    switch (size) {
      case "mini":
        return "size-3 border-[1.5px]";
      case "small":
        return "size-3.5 border-[1.5px]";
      case "large":
        return "size-6 border-2";
      case "default":
      default:
        return "size-5 border-2";
    }
  });

  const dotContainerSizeClass = $derived.by(() => {
    if (isNumericSize) return "";
    switch (size) {
      case "mini":
        return "size-3";
      case "small":
        return "size-3.5";
      case "large":
        return "size-6";
      case "default":
      default:
        return "size-5";
    }
  });
</script>

{#snippet spinIndicator()}
  {#if resolvedIcon}
    <span class="svadmin-spin__custom-icon" style={sizeStyle} aria-hidden="true">
      {@render resolvedIcon()}
    </span>
  {:else if numericPercent !== null}
    <svg
      class="svadmin-spin__progress-ring"
      width={ringPx}
      height={ringPx}
      viewBox="0 0 20 20"
      aria-hidden="true"
      data-percent={Math.round(numericPercent)}
    >
      <circle class="svadmin-spin__ring-track" cx="10" cy="10" r="8" fill="none" stroke-width="2" />
      <circle
        class="svadmin-spin__ring-indicator"
        cx="10"
        cy="10"
        r="8"
        fill="none"
        stroke-width="2"
        stroke-linecap="round"
        stroke-dasharray={`${ringCircumference} ${ringCircumference}`}
        stroke-dashoffset={ringOffset}
      />
    </svg>
  {:else if dot}
    <span
      class={cn("svadmin-spin__dots", dotContainerSizeClass)}
      style={sizeStyle}
      aria-hidden="true"
    >
      <i class="svadmin-spin__dot-item"></i>
      <i class="svadmin-spin__dot-item"></i>
      <i class="svadmin-spin__dot-item"></i>
      <i class="svadmin-spin__dot-item"></i>
    </span>
  {:else}
    <span
      class={cn("svadmin-spin__icon", iconSizeClass)}
      style={sizeStyle}
      aria-hidden="true"
    ></span>
  {/if}
{/snippet}

{#if fullscreen && visibleLoading}
  <PopupPortal>
    <div
      class={cn("svadmin-spin svadmin-spin--fullscreen fixed inset-0 flex flex-col items-center justify-center gap-2 backdrop-blur-[1px]", slotMap.classes.root, className)}
      style={["background-color: var(--color-spin-layer-bg, var(--background)); z-index: calc(var(--svadmin-z-index-popup, 1050) + 50);", slotMap.styles.root].filter(Boolean).join("; ")}
      data-fullscreen="true"
      data-percent={percent}
      role="status"
      aria-live="polite"
    >
      {@render spinIndicator()}
      {#if tip}
        <span class="svadmin-spin__tip text-sm font-medium">
          {#if typeof tip === "string"}
            {tip}
          {:else}
            {@render tip()}
          {/if}
        </span>
      {/if}
    </div>
  </PopupPortal>
{/if}
{#if children}
  <div class={cn("svadmin-spin-container relative", slotMap.classes.root, className)} style={slotMap.styles.root} data-percent={percent}>
    <div
      class={cn("svadmin-spin-children transition-opacity duration-200", visibleLoading && "opacity-40 pointer-events-none select-none", slotMap.classes.content)}
      style={slotMap.styles.content}
      inert={visibleLoading || undefined}
    >
      {@render children()}
    </div>
    {#if visibleLoading && !fullscreen}
      <div
        class="absolute inset-0 flex flex-col items-center justify-center gap-2 z-10"
        style="background-color: var(--color-spin-layer-bg, transparent);"
        role="status"
        aria-live="polite"
      >
        {@render spinIndicator()}
        {#if tip}
          <span class="svadmin-spin__tip text-sm font-medium">
            {#if typeof tip === "string"}
              {tip}
            {:else}
              {@render tip()}
            {/if}
          </span>
        {/if}
      </div>
    {/if}
  </div>
{:else if !fullscreen && visibleLoading}
  <div class={cn("svadmin-spin inline-flex items-center gap-2", slotMap.classes.root, className)} style={slotMap.styles.root} data-percent={percent} role="status" aria-live="polite">
    <span class={slotMap.classes.indicator} style={slotMap.styles.indicator}>{@render spinIndicator()}</span>
    {#if tip}
      <span class={cn("svadmin-spin__tip text-sm", slotMap.classes.tip)} style={slotMap.styles.tip}>
        {#if typeof tip === "string"}
          {tip}
        {:else}
          {@render tip()}
        {/if}
      </span>
    {/if}
  </div>
{/if}

<style>
  .svadmin-spin__progress-ring {
    transform: rotate(-90deg);
    color: var(--primary);
  }
  .svadmin-spin__ring-track {
    stroke: var(--svadmin-fill-3, var(--border));
  }
  .svadmin-spin__ring-indicator {
    stroke: currentColor;
    transition: stroke-dashoffset 0.25s var(--svadmin-motion-easing, ease);
  }
  .svadmin-spin__dots {
    display: inline-grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 2px;
    animation: svadmin-spin-dots-rotate 1.2s linear infinite;
  }
  .svadmin-spin__dot-item {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 9999px;
    background-color: currentColor;
    animation: svadmin-spin-dot-pulse 1.2s ease-in-out infinite alternate;
  }
  .svadmin-spin__dot-item:nth-child(1) { animation-delay: 0s; }
  .svadmin-spin__dot-item:nth-child(2) { animation-delay: 0.3s; }
  .svadmin-spin__dot-item:nth-child(3) { animation-delay: 0.9s; }
  .svadmin-spin__dot-item:nth-child(4) { animation-delay: 0.6s; }

  @keyframes svadmin-spin-dots-rotate {
    to { transform: rotate(360deg); }
  }
  @keyframes svadmin-spin-dot-pulse {
    0% { opacity: 0.3; transform: scale(0.75); }
    100% { opacity: 1; transform: scale(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    .svadmin-spin__icon,
    .svadmin-spin__dots,
    .svadmin-spin__dot-item {
      animation: none;
    }
    .svadmin-spin__ring-indicator,
    .svadmin-spin-children {
      transition: none;
    }
  }
</style>
