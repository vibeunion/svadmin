<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import { resolveSizeToken, useComponentConfig } from "../component-config.js";
  import { cn } from "../../utils.js";
  import { joinInlineStyles, resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from "../../semantic-anatomy.js";

  export interface DescriptionItem {
    label: string;
    value: unknown | Snippet;
    description?: string;
    href?: string;
    span?: number;
  }

  type BreakpointKey = "xs" | "sm" | "md" | "lg" | "xl" | "xxl";
  type ResponsiveColumn = number | Partial<Record<BreakpointKey, number>>;

  interface Props {
    title?: string;
    extra?: Snippet;
    items?: DescriptionItem[];
    data?: DescriptionItem[];
    columns?: ResponsiveColumn;
    column?: ResponsiveColumn;
    layout?: "vertical" | "horizontal" | "inline-horizontal" | "inline-vertical";
    size?: "small" | "default" | "large";
    bordered?: boolean;
    colon?: boolean;
    labelStyle?: string;
    valueStyle?: string;
    contentStyle?: string;
    class?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Descriptions'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Descriptions'>> | undefined;
  }

  let {
    title,
    extra,
    items,
    data,
    columns = 1,
    column,
    layout = "vertical",
    size: sizeProp,
    bordered = false,
    colon = false,
    labelStyle,
    valueStyle,
    contentStyle,
    class: className = "",
    classNames,
    styles: slotStyles,
  }: Props = $props();

  const config = useComponentConfig();
  const size = $derived.by((): "small" | "default" | "large" => {
    const token = resolveSizeToken(sizeProp, config);
    return token === "mini" ? "small" : token;
  });
  const resolvedItems = $derived(data ?? items ?? []);
  const rawColumns = $derived(column ?? columns);
  const resolvedValueStyle = $derived(contentStyle ?? valueStyle);
  const isHorizontal = $derived(layout === "horizontal" || layout === "inline-horizontal");
  const isInline = $derived(layout === "inline-horizontal" || layout === "inline-vertical");

  let bp = $state<BreakpointKey>("lg");
  onMount(() => {
    const sync = () => {
      const w = window.innerWidth;
      bp = w >= 1536 ? "xxl" : w >= 1280 ? "xl" : w >= 1024 ? "lg" : w >= 768 ? "md" : w >= 640 ? "sm" : "xs";
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  });

  const resolvedColumns = $derived.by(() => {
    if (typeof rawColumns === "number") return Math.max(1, rawColumns);
    const order: BreakpointKey[] = ["xs", "sm", "md", "lg", "xl", "xxl"];
    const idx = order.indexOf(bp);
    for (let i = idx; i >= 0; i -= 1) {
      const key = order[i];
      if (key && rawColumns[key] !== undefined) return Math.max(1, rawColumns[key] as number);
    }
    return Math.max(1, rawColumns.xs ?? 1);
  });

  const anatomy = $derived(resolveSemanticAnatomy({
    component: 'Descriptions',
    props: { layout, size, bordered, colon, columns: resolvedColumns },
    configClassNames: config.semanticClassNames,
    configStyles: config.semanticStyles,
    classNames,
    styles: slotStyles,
  }));

  const spanClasses: Record<number, string> = {
    2: "sm:col-span-2",
    3: "sm:col-span-3",
    4: "sm:col-span-4",
    5: "sm:col-span-5",
    6: "sm:col-span-6",
  };

  function spanClass(span: number | undefined): string {
    if (!span || span <= 1) return "";
    const clamped = Math.min(span, resolvedColumns);
    return spanClasses[clamped] ?? "";
  }

  function spanStyle(span: number | undefined): string | undefined {
    if (!span || span <= 1) return undefined;
    const clamped = Math.min(span, resolvedColumns);
    return clamped > 1 ? `grid-column: span ${clamped} / span ${clamped};` : undefined;
  }

  const sizePadding = $derived.by(() => {
    switch (size) {
      case "small":
        return "px-3 py-1.5 text-xs";
      case "large":
        return "px-5 py-3.5 text-sm sm:text-base";
      case "default":
      default:
        return "px-4 py-2.5 text-xs sm:text-sm";
    }
  });
</script>

<div class={cn("svadmin-description-list-wrapper w-full", anatomy.classes.root, className)} style={anatomy.styles.root} data-layout={layout} data-columns={resolvedColumns} data-size={size}>
  {#if title || extra}
    <div class={cn("flex items-center justify-between pb-2 mb-2", anatomy.classes.header)} style={anatomy.styles.header} data-slot="description-list-header">
      {#if title}<h3 class={cn("text-sm font-semibold text-foreground m-0", anatomy.classes.title)} style={anatomy.styles.title}>{title}</h3>{/if}
      {#if extra}<div class={cn("text-xs text-muted-foreground", anatomy.classes.extra)} style={anatomy.styles.extra}>{@render extra()}</div>{/if}
    </div>
  {/if}
  {#if bordered}
    <div class={cn("overflow-hidden rounded-lg border border-border bg-card text-foreground", anatomy.classes.table)} style={anatomy.styles.table} data-slot="description-list-bordered">
      <dl
        class="grid divide-y divide-border/60 sm:divide-y-0"
        style={`grid-template-columns: repeat(${resolvedColumns}, minmax(0, 1fr));`}
      >
        {#each resolvedItems as item, idx (item.label ? `${item.label}-${idx}` : idx)}
          <div
            class={cn(
              "flex flex-col border-b border-e border-border/40 last:border-b-0",
              isHorizontal ? "sm:flex-row" : "",
              anatomy.classes.row,
              spanClass(item.span),
            )}
            style={joinInlineStyles(spanStyle(item.span), anatomy.styles.row)}
          >
            <dt
              class={cn(
                "svadmin-description-list__label shrink-0 border-b border-border/30 bg-muted/30",
                sizePadding,
                isHorizontal ? "sm:w-1/3 sm:border-b-0 sm:border-e" : "",
                anatomy.classes.label,
              )}
              style={joinInlineStyles(labelStyle, anatomy.styles.label)}
            >
              {item.label}{#if colon}<span class="svadmin-description-list__colon">:</span>{/if}
            </dt>
            <dd class={cn("svadmin-description-list__value bg-card", sizePadding, anatomy.classes.content)} style={joinInlineStyles(resolvedValueStyle, anatomy.styles.content)}>
              {#if typeof item.value === "function"}
                {@render (item.value as Snippet)()}
              {:else if item.href}
                <a class="text-primary underline-offset-4 hover:underline" href={item.href}>{String(item.value ?? "—")}</a>
              {:else}
                {item.value != null ? String(item.value) : "—"}
              {/if}
              {#if item.description}
                <p class="mt-0.5 text-xs font-normal text-muted-foreground">{item.description}</p>
              {/if}
            </dd>
          </div>
        {/each}
      </dl>
    </div>
  {:else}
    <dl
      class={cn(
        isInline ? "flex flex-wrap items-start" : "grid",
        size === "small" ? "gap-x-4 gap-y-3" : size === "large" ? "gap-x-8 gap-y-6" : "gap-x-6 gap-y-5",
        anatomy.classes.table,
      )}
      style={joinInlineStyles(!isInline ? `grid-template-columns: repeat(${resolvedColumns}, minmax(0, 1fr));` : undefined, anatomy.styles.table)}
    >
      {#each resolvedItems as item, idx (item.label ? `${item.label}-${idx}` : idx)}
        <div
          class={cn(
            "min-w-0",
            isHorizontal ? "flex items-baseline gap-2" : isInline ? "inline-flex flex-col" : "",
            anatomy.classes.row,
            !isInline ? spanClass(item.span) : "",
          )}
          style={joinInlineStyles(!isInline ? spanStyle(item.span) : undefined, anatomy.styles.row)}
        >
          <dt class={cn("svadmin-description-list__label", anatomy.classes.label)} style={joinInlineStyles(labelStyle, anatomy.styles.label)}>
            {item.label}{#if colon}<span class="svadmin-description-list__colon">:</span>{/if}
          </dt>
          <dd class={cn("svadmin-description-list__value", anatomy.classes.content)} style={joinInlineStyles(resolvedValueStyle, anatomy.styles.content)}>
            {#if typeof item.value === "function"}
              {@render (item.value as Snippet)()}
            {:else if item.href}
              <a class="text-primary underline-offset-4 hover:underline" href={item.href}>{String(item.value ?? "—")}</a>
            {:else}
              {item.value != null ? String(item.value) : "—"}
            {/if}
            {#if item.description}
              <p class="mt-1 text-xs font-normal text-muted-foreground">{item.description}</p>
            {/if}
          </dd>
        </div>
      {/each}
    </dl>
  {/if}
</div>

<style>
  .svadmin-description-list__label {
    color: var(--svadmin-descriptions-label-color, var(--muted-foreground));
    font-size: var(--svadmin-text-body);
    font-weight: 500;
    line-height: 1.5715;
  }
  .svadmin-description-list__value {
    min-width: 0;
    flex: 1;
    color: var(--svadmin-descriptions-content-color, var(--foreground));
    font-size: var(--svadmin-text-body);
    font-weight: 400;
    line-height: 1.5715;
    overflow-wrap: anywhere;
  }
  .svadmin-description-list__colon {
    margin-inline: 2px 4px;
    color: var(--muted-foreground);
  }
  div.flex > .svadmin-description-list__label { flex: none; min-width: 5rem; }
  div:not(.flex) > .svadmin-description-list__value { margin-top: 4px; }
</style>
