<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import { resolveSizeToken, useComponentConfig } from "../component-config.js";
  import { cn } from "../../utils.js";
  import { joinInlineStyles, resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from "../../semantic-anatomy.js";
  import {
    initialDescriptionDraftValue,
    isDescriptionItemEditable,
    parseDescriptionInlineValue,
    resolveDescriptionCellKey,
    type DescriptionEditableProp,
    type DescriptionInlineOption,
    type DescriptionInlineValueType,
  } from "../../descriptions-inline-edit.js";

  export interface DescriptionItem {
    key?: string;
    label: string;
    value: unknown | Snippet;
    description?: string;
    href?: string;
    span?: number;
    editable?: boolean | undefined;
    valueType?: DescriptionInlineValueType | undefined;
    options?: readonly DescriptionInlineOption[] | undefined;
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
    editable?: DescriptionEditableProp | undefined;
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
    editable,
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
  const editableConfig = $derived(typeof editable === "object" && editable !== null ? editable : undefined);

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
    props: { layout, size, bordered, colon, columns: resolvedColumns, editable: Boolean(editable) },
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

  type EditingState = {
    cellId: string;
    index: number;
    cellKey: string;
    draft: string;
    valueType: DescriptionInlineValueType | undefined;
    previousValue: unknown;
  };
  let editing = $state<EditingState | null>(null);
  let savingCellId = $state<string | null>(null);
  let valueOverrides = $state<Record<string, unknown>>({});
  let cellErrors = $state<Record<string, string>>({});

  function cellIdFor(item: DescriptionItem, idx: number): string {
    return `${resolveDescriptionCellKey(item, idx)}:${idx}`;
  }

  function effectiveValue(item: DescriptionItem, cellId: string): unknown {
    if (Object.prototype.hasOwnProperty.call(valueOverrides, cellId)) return valueOverrides[cellId];
    return item.value;
  }

  function canEditCell(item: DescriptionItem, idx: number): boolean {
    if (typeof item.value === "function") return false;
    const cellKey = resolveDescriptionCellKey(item, idx);
    return isDescriptionItemEditable({ editable, item, cellKey });
  }

  function startEdit(item: DescriptionItem, idx: number): void {
    if (typeof item.value === "function" || !canEditCell(item, idx)) return;
    const cellId = cellIdFor(item, idx);
    const cellKey = resolveDescriptionCellKey(item, idx);
    const previousValue = effectiveValue(item, cellId);
    editing = {
      cellId,
      index: idx,
      cellKey,
      draft: initialDescriptionDraftValue(previousValue, item.valueType),
      valueType: item.valueType,
      previousValue,
    };
    if (cellErrors[cellId]) {
      const { [cellId]: _drop, ...rest } = cellErrors;
      cellErrors = rest;
    }
  }

  function cancelEdit(): void {
    editing = null;
  }

  async function commitEdit(): Promise<void> {
    const snapshot = editing;
    if (!snapshot) return;
    const item = resolvedItems[snapshot.index];
    if (!item) {
      editing = null;
      return;
    }
    const parsed = parseDescriptionInlineValue(snapshot.draft, snapshot.valueType);
    if (!parsed.ok) {
      cellErrors = { ...cellErrors, [snapshot.cellId]: parsed.error };
      return;
    }
    const nextValue = parsed.value;
    valueOverrides = { ...valueOverrides, [snapshot.cellId]: nextValue };
    const { [snapshot.cellId]: _cleared, ...remainingErrors } = cellErrors;
    cellErrors = remainingErrors;
    editing = null;
    savingCellId = snapshot.cellId;
    const onSave = editableConfig?.onSave;
    if (!onSave) {
      savingCellId = null;
      return;
    }
    try {
      const result = await onSave(snapshot.cellKey, nextValue, item as unknown as Record<string, unknown>);
      if (result === false) {
        throw new Error("Save failed");
      }
    } catch (error) {
      const message = error instanceof Error && error.message ? error.message : "Save failed";
      valueOverrides = { ...valueOverrides, [snapshot.cellId]: snapshot.previousValue };
      cellErrors = { ...cellErrors, [snapshot.cellId]: message };
    } finally {
      savingCellId = null;
    }
  }

  function handleEditorKeydown(event: KeyboardEvent): void {
    if (event.key === "Enter") {
      event.preventDefault();
      void commitEdit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelEdit();
    }
  }
</script>

{#snippet valueCellContent(item: DescriptionItem, idx: number)}
  {@const cellId = cellIdFor(item, idx)}
  {@const currentEditing = editing?.cellId === cellId ? editing : null}
  {@const currentValue = effectiveValue(item, cellId)}
  {#if currentEditing}
    <div class="svadmin-description-list__editor flex flex-wrap items-center gap-1" data-slot="descriptions-inline-editor">
      {#if item.valueType === 'select' && item.options && item.options.length > 0}
        <select
          data-slot="descriptions-inline-input"
          class="h-7 rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 text-xs text-foreground outline-none transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))] focus-visible:border-[var(--ring)] focus-visible:bg-card"
          aria-label={item.label}
          bind:value={currentEditing.draft}
          onkeydown={handleEditorKeydown}
        >
          {#each item.options as option (option.value)}
            <option value={option.value}>{option.label}</option>
          {/each}
        </select>
      {:else}
        <input
          data-slot="descriptions-inline-input"
          class="h-7 min-w-24 rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 text-xs text-foreground outline-none transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))] focus-visible:border-[var(--ring)] focus-visible:bg-card"
          type={item.valueType === 'date' ? 'date' : item.valueType === 'number' ? 'number' : 'text'}
          aria-label={item.label}
          value={currentEditing.draft}
          oninput={(event) => { if (editing) editing.draft = event.currentTarget.value; }}
          onkeydown={handleEditorKeydown}
        />
      {/if}
      <button
        type="button"
        data-slot="descriptions-inline-save"
        class="inline-flex h-7 items-center rounded-[2px] bg-primary px-2 text-xs text-primary-foreground hover:opacity-90"
        disabled={savingCellId === cellId}
        onclick={() => void commitEdit()}
      >Save</button>
      <button
        type="button"
        data-slot="descriptions-inline-cancel"
        class="inline-flex h-7 items-center rounded-[2px] border border-border bg-card px-2 text-xs text-muted-foreground hover:text-foreground"
        onclick={cancelEdit}
      >Cancel</button>
    </div>
  {:else}
    <span class="inline-flex max-w-full items-center gap-1.5">
      {#if typeof item.value === "function"}
        {@render (item.value as Snippet)()}
      {:else if item.href && !Object.prototype.hasOwnProperty.call(valueOverrides, cellId)}
        <a class="text-primary underline-offset-4 hover:underline" href={item.href}>{String(currentValue ?? "—")}</a>
      {:else}
        <span data-slot="descriptions-inline-value">{currentValue != null ? String(currentValue) : "—"}</span>
      {/if}
      {#if canEditCell(item, idx)}
        <button
          type="button"
          data-slot="descriptions-edit-trigger"
          aria-label={`Edit ${item.label}`}
          class="inline-flex size-5 shrink-0 items-center justify-center rounded-[2px] text-muted-foreground hover:bg-muted hover:text-foreground"
          onclick={(event) => { event.stopPropagation(); startEdit(item, idx); }}
        >
          <svg viewBox="0 0 16 16" class="size-3" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M11.3 2.7l2 2L5.5 12.5 3 13l.5-2.5 7.8-7.8z" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      {/if}
    </span>
  {/if}
  {#if cellErrors[cellId]}
    <p data-slot="descriptions-inline-error" role="alert" class="mt-1 text-xs text-destructive">{cellErrors[cellId]}</p>
  {/if}
{/snippet}

<div class={cn("svadmin-description-list-wrapper w-full", anatomy.classes.root, className)} style={anatomy.styles.root} data-layout={layout} data-columns={resolvedColumns} data-size={size}>
  {#if title || extra}
    <div class={cn("flex items-center justify-between pb-2 mb-2", anatomy.classes.header)} style={anatomy.styles.header} data-slot="description-list-header">
      {#if title}<h3 class={cn("text-sm font-semibold text-foreground m-0", anatomy.classes.title)} style={anatomy.styles.title}>{title}</h3>{/if}
      {#if extra}<div class={cn("text-xs text-muted-foreground", anatomy.classes.extra)} style={anatomy.styles.extra}>{@render extra()}</div>{/if}
    </div>
  {/if}
  {#if bordered}
    <div class={cn("overflow-hidden rounded-[4px] border border-[var(--svadmin-descriptions-border-color,var(--border))] bg-card text-foreground [&_dt]:bg-[var(--svadmin-descriptions-header-bg,color-mix(in_oklch,var(--muted)_40%,transparent))] [&_dt]:border-[var(--svadmin-descriptions-border-color,var(--border))]", anatomy.classes.table)} style={anatomy.styles.table} data-slot="description-list-bordered">
      <dl
        class="grid divide-y divide-border/60 sm:divide-y-0"
        style={`grid-template-columns: repeat(${resolvedColumns}, minmax(0, 1fr));`}
      >
        {#each resolvedItems as item, idx (item.key ?? (item.label ? `${item.label}-${idx}` : idx))}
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
                "svadmin-description-list__label flex-none min-w-20 shrink-0 border-b border-border/30 bg-[var(--svadmin-fill-1,var(--muted))] text-[length:var(--svadmin-text-body)] leading-[1.5715] font-medium text-[var(--svadmin-descriptions-label-color,var(--muted-foreground))]",
                sizePadding,
                isHorizontal ? "sm:w-1/3 sm:border-b-0 sm:border-e" : "",
                anatomy.classes.label,
              )}
              style={joinInlineStyles(labelStyle, anatomy.styles.label)}
            >
              {item.label}{#if colon}<span class="svadmin-description-list__colon ms-0.5 me-1 text-muted-foreground">:</span>{/if}
            </dt>
            <dd class={cn("svadmin-description-list__value min-w-0 flex-1 bg-card text-[length:var(--svadmin-text-body)] leading-[1.5715] font-normal text-[var(--svadmin-descriptions-content-color,var(--foreground))] [overflow-wrap:anywhere]", sizePadding, anatomy.classes.content)} style={joinInlineStyles(resolvedValueStyle, anatomy.styles.content)}>
              {@render valueCellContent(item, idx)}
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
      {#each resolvedItems as item, idx (item.key ?? (item.label ? `${item.label}-${idx}` : idx))}
        <div
          class={cn(
            "min-w-0",
            isHorizontal ? "flex items-baseline gap-2" : isInline ? "inline-flex flex-col" : "",
            anatomy.classes.row,
            !isInline ? spanClass(item.span) : "",
          )}
          style={joinInlineStyles(!isInline ? spanStyle(item.span) : undefined, anatomy.styles.row)}
        >
          <dt class={cn("svadmin-description-list__label text-[length:var(--svadmin-text-body)] leading-[1.5715] font-medium text-[var(--svadmin-descriptions-label-color,var(--muted-foreground))]", isHorizontal ? "flex-none min-w-20" : "", anatomy.classes.label)} style={joinInlineStyles(labelStyle, anatomy.styles.label)}>
            {item.label}{#if colon}<span class="svadmin-description-list__colon ms-0.5 me-1 text-muted-foreground">:</span>{/if}
          </dt>
          <dd class={cn("svadmin-description-list__value min-w-0 flex-1 text-[length:var(--svadmin-text-body)] leading-[1.5715] font-normal text-[var(--svadmin-descriptions-content-color,var(--foreground))] [overflow-wrap:anywhere]", !isHorizontal && !isInline ? "mt-1" : "", anatomy.classes.content)} style={joinInlineStyles(resolvedValueStyle, anatomy.styles.content)}>
            {@render valueCellContent(item, idx)}
            {#if item.description}
              <p class="mt-1 text-xs font-normal text-muted-foreground">{item.description}</p>
            {/if}
          </dd>
        </div>
      {/each}
    </dl>
  {/if}
</div>
