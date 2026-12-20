import { createTV } from "tailwind-variants/config";
import { SVADMIN_TW_MERGE_CONFIG } from "./classnames.js";

const tv = createTV({
  twMergeConfig: SVADMIN_TW_MERGE_CONFIG,
});

type SlotFn = (props?: { class?: string | undefined }) => string;

export type SlotClassNames<T extends Record<string, SlotFn>> = Partial<
  Record<Exclude<keyof T, "base">, string | undefined>
>;

type SlotResult<T extends Record<string, SlotFn>> = {
  [K in Exclude<keyof T, "base">]: string;
};

type WithSlotClassNames<TStyles extends (...args: never[]) => Record<string, SlotFn>> =
  NonNullable<Parameters<TStyles>[0]> & {
    classNames?: SlotClassNames<ReturnType<TStyles>> | undefined;
  };

function resolveSlots<T extends Record<string, SlotFn>>(
  slots: T,
  classNames?: SlotClassNames<T>,
): SlotResult<T> {
  // Synthetic `base` in `tv` is not a component anatomy slot; emit real slot strings with semantic classNames overrides.
  return Object.fromEntries(
    Object.entries(slots)
      .filter(([key]) => key !== "base")
      .map(([key, value]) => {
        const override = classNames?.[key as Exclude<keyof T, "base">];
        return [key, override ? value({ class: override }) : value()];
      }),
  ) as SlotResult<T>;
}

const semantic = {
  page: "mx-auto w-full",
  muted: "text-muted-foreground",
  body: "text-foreground text-sm leading-6",
  group: "flex min-w-0 flex-wrap items-center gap-sv-2",
};

const buttonRecipeStyles = tv({
  base: "svadmin-button inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-(--svadmin-button-radius,var(--radius-sm)) border border-transparent font-medium shadow-control outline-none transition-[background-color,border-color,color,box-shadow,transform] duration-(--svadmin-duration-1,100ms) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-(--svadmin-focus-offset,2px) disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  variants: {
    variant: {
      default: "svadmin-button--default bg-primary text-primary-foreground hover:bg-(--primary-5,var(--primary)) active:bg-(--primary-7,var(--primary))",
      outline: "svadmin-button--outline border-primary bg-transparent text-primary hover:border-(--primary-5,var(--primary)) hover:bg-transparent hover:text-(--primary-5,var(--primary)) active:border-(--primary-7,var(--primary)) active:text-(--primary-7,var(--primary))",
      secondary: "svadmin-button--secondary bg-secondary text-muted-foreground hover:bg-(--svadmin-fill-3,var(--border)) active:bg-(--svadmin-fill-4,var(--border))",
      ghost: "svadmin-button--ghost bg-transparent text-foreground shadow-none hover:bg-muted hover:text-foreground",
      destructive: "svadmin-button--destructive bg-(--danger-7,var(--destructive)) text-destructive-foreground dark:text-[#1D2129] hover:bg-(--danger-7,var(--destructive)) active:bg-(--danger-7,var(--destructive))",
      link: "svadmin-button--link bg-transparent text-(--link-6,var(--primary)) shadow-none underline-offset-4 hover:underline",
      dashed: "svadmin-button--dashed border-dashed border-border bg-card text-foreground hover:border-primary hover:text-primary",
      text: "svadmin-button--text bg-transparent text-foreground shadow-none hover:bg-muted",
    },
    size: {
      default: "svadmin-button-size--default h-(--svadmin-button-height-md,var(--svadmin-control-h,2rem)) px-(--svadmin-button-px-md,0.9375rem) text-sm",
      xs: "svadmin-button-size--xs h-(--svadmin-button-height-xs,var(--svadmin-control-h-mini,1.5rem)) px-(--svadmin-button-px-xs,0.5rem) text-xs",
      sm: "svadmin-button-size--sm h-(--svadmin-button-height-sm,var(--svadmin-control-h-sm,1.75rem)) px-(--svadmin-button-px-sm,0.75rem) text-xs",
      lg: "svadmin-button-size--lg h-(--svadmin-button-height-lg,var(--svadmin-control-h-lg,2.25rem)) px-(--svadmin-button-px-lg,1.1875rem) text-sm",
      icon: "svadmin-button-size--icon size-(--svadmin-button-height-md,var(--svadmin-control-h,2rem)) p-0",
      "icon-xs": "svadmin-button-size--icon-xs size-(--svadmin-button-height-xs,var(--svadmin-control-h-mini,1.5rem)) p-0",
      "icon-sm": "svadmin-button-size--icon-sm size-(--svadmin-button-height-sm,var(--svadmin-control-h-sm,1.75rem)) p-0",
      "icon-lg": "svadmin-button-size--icon-lg size-(--svadmin-button-height-lg,var(--svadmin-control-h-lg,2.25rem)) p-0",
    },
  },
});

const badgeRecipeStyles = tv({
  base: "svadmin-badge inline-flex w-fit shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-sm border border-transparent px-2 py-0.5 text-xs font-medium leading-tight transition-colors",
  variants: {
    variant: {
      default: "svadmin-badge--default bg-primary text-primary-foreground",
      secondary: "svadmin-badge--secondary bg-secondary text-secondary-foreground",
      destructive: "svadmin-badge--destructive bg-destructive text-destructive-foreground",
      subtle: "svadmin-badge--subtle border-border bg-muted text-foreground",
      "subtle-success": "svadmin-badge--subtle-success border-success/25 bg-success/12 text-success",
      "subtle-warning": "svadmin-badge--subtle-warning border-warning/30 bg-warning/15 text-foreground",
      "subtle-destructive": "svadmin-badge--subtle-destructive border-destructive/25 bg-destructive/12 text-destructive",
      "subtle-pill": "svadmin-badge--subtle-pill rounded-full border-border bg-muted px-2.5 text-foreground",
      outline: "svadmin-badge--outline border-border bg-transparent text-foreground",
      ghost: "svadmin-badge--ghost bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
      link: "svadmin-badge--link bg-transparent text-primary underline-offset-4 hover:underline",
    },
  },
});

const buttonRecipeDefaults = { variant: "default", size: "default" } as const;
const badgeRecipeDefaults = { variant: "default" } as const;
const alertRecipeDefaults = { variant: "default", banner: false } as const;

type OmitVariantProps<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type ButtonRecipeProps = OmitVariantProps<NonNullable<Parameters<typeof buttonRecipeStyles>[0]>, "variant" | "size"> & {
  variant?: keyof typeof buttonRecipeStyles.variants.variant | null | undefined;
  size?: keyof typeof buttonRecipeStyles.variants.size | null | undefined;
};

export type BadgeRecipeProps = OmitVariantProps<NonNullable<Parameters<typeof badgeRecipeStyles>[0]>, "variant"> & {
  variant?: keyof typeof badgeRecipeStyles.variants.variant | null | undefined;
};

const textareaRecipeStyles = tv({
  base: "svadmin-textarea w-full min-h-20 resize-y rounded-sm border border-border bg-card px-3 py-2 text-sm text-foreground shadow-control outline-none transition-[border-color,box-shadow,background-color] duration-(--svadmin-duration-1,100ms) placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
});

const cardRecipeStyles = tv({
  slots: {
    root: "svadmin-card flex flex-col gap-4 overflow-hidden rounded-md border border-border bg-card py-(--svadmin-card-padding,1rem) text-sm text-card-foreground shadow-surface",
    cover: "svadmin-card__cover overflow-hidden",
    header: "flex flex-row items-center justify-between px-(--svadmin-card-padding,1rem) pb-2",
    title: "svadmin-card-title text-base font-semibold leading-snug text-foreground",
    action: "svadmin-card-action shrink-0",
    body: "svadmin-card-content px-(--svadmin-card-padding,1rem)",
    loading: "space-y-3 p-6",
  },
  variants: {
    size: {
      default: {},
      sm: { root: "svadmin-card--small gap-3 py-3" },
    },
    hoverable: {
      true: { root: "svadmin-card--hoverable cursor-pointer transition-shadow duration-(--svadmin-motion-fast,150ms) hover:shadow-surface-hover" },
      false: {},
    },
    bordered: {
      true: {},
      false: { root: "border-0 shadow-none" },
    },
    hasCover: {
      true: { root: "svadmin-card--has-cover pt-0" },
      false: {},
    },
    hasActions: {
      true: { root: "svadmin-card--has-actions pb-0" },
      false: {},
    },
  },
  defaultVariants: { size: "default", hoverable: false, bordered: true, hasCover: false, hasActions: false },
});

const alertRecipeStyles = tv({
  slots: {
    root: "svadmin-alert relative flex w-full items-start gap-3 rounded-md border border-border bg-card px-4 py-3 text-sm text-foreground",
    icon: "svadmin-alert__icon mt-0.5 shrink-0",
    title: "svadmin-alert-title font-medium leading-snug text-foreground",
    description: "svadmin-alert-description text-sm text-muted-foreground",
    action: "svadmin-alert__action ms-auto shrink-0 justify-self-end",
  },
  variants: {
    variant: {
      default: { root: "svadmin-alert--default border-info/30 bg-info/8" },
      destructive: { root: "svadmin-alert--destructive border-destructive/35 bg-destructive/8" },
      warning: { root: "svadmin-alert--warning border-warning/35 bg-warning/10" },
      success: { root: "svadmin-alert--success border-success/35 bg-success/10" },
    },
    banner: {
      true: { root: "svadmin-alert--banner rounded-none border-x-0 border-t-0 border-b border-border" },
      false: {},
    },
  },
});

const tabsRecipeStyles = tv({
  slots: {
    root: "svadmin-tabs flex min-w-0",
    bar: "svadmin-tabs-bar relative flex items-center gap-sv-2",
    list: "svadmin-tabs-list inline-flex items-center gap-1 border-b border-border text-muted-foreground",
    trigger: "svadmin-tabs-trigger inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-primary",
    content: "svadmin-tabs-content min-w-0 flex-1 outline-none",
  },
  variants: {
    position: {
      top: { root: "flex-col" },
      bottom: { root: "flex-col-reverse" },
      left: { root: "flex-row items-start gap-sv-4" },
      right: { root: "flex-row-reverse items-start gap-sv-4" },
    },
    orientation: {
      horizontal: {},
      vertical: { bar: "flex-col items-stretch", list: "flex-col items-stretch border-b-0 border-e" },
    },
    hasExtra: {
      true: { bar: "justify-between" },
      false: {},
    },
  },
  defaultVariants: { position: "top", orientation: "horizontal", hasExtra: false },
});

const dialogRecipeStyles = tv({
  slots: {
    overlay: "svadmin-dialog-overlay fixed inset-0 z-(--svadmin-z-index-base,1000) bg-(--svadmin-mask,rgb(0_0_0/0.45))",
    content: "svadmin-dialog-content fixed top-1/2 left-1/2 z-(--svadmin-z-index-popup,1001) flex max-h-dvh w-full max-w-[min(32rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-md border border-border bg-(--color-bg-modal,var(--card)) p-0 text-foreground shadow-overlay outline-none",
    loading: "svadmin-dialog-loading absolute inset-0 z-10 flex items-center justify-center bg-background/70",
    fullscreen: "svadmin-dialog-fullscreen max-w-none w-screen h-dvh rounded-none",
    close: "svadmin-dialog-dismiss absolute top-2 end-2 inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
  },
});

const sheetRecipeStyles = tv({
  slots: {
    overlay: "svadmin-sheet-overlay fixed inset-0 z-(--svadmin-z-index-base,1000) bg-(--svadmin-mask,rgb(0_0_0/0.45))",
    panel: "svadmin-sheet-panel fixed z-(--svadmin-z-index-popup,1001) flex h-full w-3/4 max-w-sm flex-col bg-card p-0 text-foreground shadow-overlay outline-none",
    content: "svadmin-sheet-content flex min-h-0 flex-1 flex-col",
    resizeHandle: "svadmin-sheet-resize-handle absolute inset-y-0 w-1.5 cursor-col-resize",
    loading: "absolute inset-0 z-20 flex items-center justify-center bg-background/70",
    close: "svadmin-sheet-close inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
  },
});

const inputRecipeStyles = tv({
  slots: {
    wrapper: "svadmin-input-wrapper flex h-(--svadmin-control-h,2rem) w-full min-w-0 items-center rounded-sm border border-border bg-card text-sm text-foreground shadow-control transition-[border-color,box-shadow,background-color] duration-(--svadmin-duration-1,100ms) focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/20",
    input: "svadmin-input h-(--svadmin-control-h,2rem) w-full min-w-0 rounded-sm border border-border bg-card px-3 text-sm text-foreground shadow-control outline-none transition-[border-color,box-shadow,background-color] duration-(--svadmin-duration-1,100ms) placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
    prefix: "svadmin-input-prefix inline-flex shrink-0 items-center ps-2.5 text-muted-foreground",
    suffix: "svadmin-input-suffix inline-flex shrink-0 items-center pe-2.5 text-muted-foreground",
    addonBefore: "svadmin-input-addon-before inline-flex h-full shrink-0 items-center border-e border-border bg-muted px-2.5 text-xs text-muted-foreground",
    addonAfter: "svadmin-input-addon-after inline-flex h-full shrink-0 items-center border-s border-border bg-muted px-2.5 text-xs text-muted-foreground",
    count: "svadmin-input-count px-2 text-[11px] tabular-nums text-muted-foreground",
  },
  variants: {
    wrapped: {
      true: { input: "h-full border-0 bg-transparent px-2.5 shadow-none focus-visible:ring-0" },
      false: {},
    },
  },
  defaultVariants: { wrapped: false },
});

const selectRecipeStyles = tv({
  slots: {
    root: "svadmin-select h-(--svadmin-control-h,2rem) w-full appearance-none rounded-sm border border-border bg-card py-1 ps-3 pe-8 text-sm leading-tight text-foreground shadow-control outline-none transition-[border-color,background-color,box-shadow] duration-(--svadmin-duration-1,100ms) focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
  },
});

const contentPageRecipeStyles = tv({
  slots: { root: `${semantic.page} svadmin-content-page min-w-0 space-y-sv-5` },
  variants: {
    width: {
      narrow: { root: "max-w-3xl" },
      default: { root: "max-w-[74rem]" },
      wide: { root: "max-w-[92rem]" },
      full: { root: "max-w-none" },
    },
    density: {
      compact: { root: "space-y-sv-4" },
      comfortable: {},
    },
  },
  defaultVariants: { width: "default", density: "comfortable" },
});

const contentHeaderRecipeStyles = tv({
  slots: {
    root: "svadmin-content-header space-y-sv-3",
    breadcrumbs: `${semantic.group} text-sv-caption text-muted-foreground`,
    currentCrumb: "text-foreground",
    row: "flex flex-col gap-sv-5 sm:flex-row sm:items-start sm:justify-between",
    heading: "min-w-0 space-y-sv-1",
    eyebrow: "text-sv-caption font-medium text-muted-foreground",
    title: "text-sv-title font-semibold leading-sv-tight text-foreground",
    description: "max-w-sv-measure text-sv-body leading-sv-body text-muted-foreground",
    actions: "flex shrink-0 flex-wrap items-center gap-sv-2",
  },
  variants: {
    density: {
      compact: {
        root: "space-y-sv-2",
        row: "gap-sv-3",
        heading: "space-y-sv-1",
        title: "text-sv-section leading-sv-tight",
        description: "text-sv-label leading-sv-body",
        actions: "gap-sv-1",
      },
      comfortable: {},
    },
  },
  defaultVariants: { density: "comfortable" },
});

const metricBlockRecipeStyles = tv({
  slots: {
    root: "svadmin-metric-block min-w-0 rounded-lg border border-border bg-card p-4 shadow-sm",
    header: "flex items-start justify-between gap-3",
    label: "text-sm text-muted-foreground",
    icon: "text-muted-foreground",
    skeleton: "mt-3 h-8 w-24",
    value: "mt-2 overflow-hidden text-ellipsis whitespace-nowrap text-2xl font-semibold tabular-nums text-foreground",
    meta: "mt-2 flex flex-wrap gap-2 text-xs",
    trend: "font-medium tabular-nums",
    detail: "text-muted-foreground",
  },
  variants: {
    trendTone: {
      positive: { trend: "text-success" },
      negative: { trend: "text-destructive" },
      warning: { trend: "text-warning-foreground" },
      neutral: { trend: "text-muted-foreground" },
    },
  },
  defaultVariants: { trendTone: "neutral" },
});

const productSectionRecipeStyles = tv({
  slots: {
    root: "flex flex-wrap items-start justify-between gap-sv-3",
    heading: "min-w-0 flex-[1_1_var(--svadmin-chrome-basis)]",
    title: "m-0 text-sv-section font-semibold text-foreground [overflow-wrap:anywhere]",
    description: "mt-sv-1 max-w-sv-measure text-sv-label leading-sv-body text-muted-foreground",
    actions: "flex shrink-0 flex-wrap items-center gap-sv-2",
  },
});

const productToolbarRecipeStyles = tv({
  slots: {
    root: "flex flex-wrap items-center justify-between gap-sv-3 border-b border-border py-sv-3",
    leading: "flex min-w-0 flex-[1_1_var(--svadmin-chrome-basis)] flex-wrap items-center gap-sv-2",
    trailing: "ms-auto flex min-w-0 flex-wrap items-center gap-sv-2",
  },
});

const productWorkspaceRecipeStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-4",
    summary: "min-w-0",
    columns: "grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,var(--workspace-secondary-width,22rem))]",
    primary: "min-w-0 lg:order-1",
    secondary: "flex min-w-0 flex-col gap-4 lg:order-2",
  },
  variants: { hasSecondary: { true: {}, false: { columns: "lg:grid-cols-1" } } },
  defaultVariants: { hasSecondary: false },
});

const productSettingsRecipeStyles = tv({
  slots: {
    root: `${semantic.body} min-w-0`,
    header: "flex flex-wrap items-start justify-between gap-sv-3 border-b border-border py-sv-4",
    heading: "min-w-0 flex-[1_1_var(--svadmin-chrome-basis)]",
    title: "m-0 text-sv-section font-semibold text-foreground [overflow-wrap:anywhere]",
    description: "mt-sv-1 max-w-sv-measure text-sv-label leading-sv-body text-muted-foreground",
    actions: "flex shrink-0 flex-wrap items-center gap-sv-2",
    body: "min-w-0 py-sv-1",
  },
});

const productSettingsRowRecipeStyles = tv({
  slots: {
    root: "grid min-w-0 grid-cols-1 items-start gap-3 py-5 md:grid-cols-2 md:gap-x-6",
    heading: "min-w-0",
    label: "m-0 font-medium text-foreground [overflow-wrap:anywhere]",
    description: "mt-1 max-w-[52ch] text-[0.8125rem] leading-6 text-muted-foreground [overflow-wrap:anywhere]",
    control: "min-w-0 max-w-full",
  },
  variants: { separated: { true: { root: "border-t border-border" }, false: {} } },
  defaultVariants: { separated: false },
});

const productStatusRecipeStyles = tv({
  slots: { root: "svadmin-product-status" },
  variants: {
    status: {
      success: { root: "[--svadmin-status-color:var(--success)]" },
      warning: { root: "[--svadmin-status-color:var(--warning)]" },
      danger: { root: "[--svadmin-status-color:var(--destructive)]" },
      info: { root: "[--svadmin-status-color:var(--info)]" },
      neutral: { root: "[--svadmin-status-color:var(--muted-foreground)]" },
    },
  },
  defaultVariants: { status: "neutral" },
});

const surfaceMetricRecipeStyles = tv({
  slots: {
    root: "surface-metric__root min-w-0",
    card: "surface-metric__card border-s-[3px] border-solid p-5",
    description: "surface-metric__description text-muted-foreground",
    state: "surface-metric__state [--svadmin-metric-state-border-width:3px] [--svadmin-metric-state-padding:1.25rem] [--svadmin-metric-state-height:6rem]",
  },
  variants: {
    tone: {
      neutral: { card: "border-s-border", state: "[--svadmin-metric-state-accent:var(--border)]" },
      success: { card: "border-s-success", state: "[--svadmin-metric-state-accent:var(--success)]" },
      warning: { card: "border-s-warning", state: "[--svadmin-metric-state-accent:var(--warning)]" },
      danger: { card: "border-s-destructive", state: "[--svadmin-metric-state-accent:var(--destructive)]" },
      info: { card: "border-s-info", state: "[--svadmin-metric-state-accent:var(--info)]" },
    },
    density: {
      compact: {
        card: "p-3",
        state: "[--svadmin-metric-state-padding:var(--svadmin-space-3)] [--svadmin-metric-state-height:4.5rem]",
      },
      comfortable: {},
    },
  },
  defaultVariants: { tone: "neutral", density: "comfortable" },
});

const surfaceTableRecipeStyles = tv({
  slots: {
    root: "surface-table__root min-w-0",
    header: "surface-table__header px-sv-4",
    content: "surface-table__content px-sv-4",
    head: "surface-table__head [&[data-slot=table-head]]:py-sv-2 [&[data-slot=table-head]]:text-sv-body",
    cell: "surface-table__cell [&[data-slot=table-cell]]:py-sv-2 [&[data-slot=table-cell]]:text-sv-body",
    state: "surface-table__state text-muted-foreground [--svadmin-table-state-height:var(--svadmin-table-state-min-h)]",
  },
  variants: {
    density: {
      compact: {
        header: "px-sv-3",
        content: "px-sv-3",
        head: "[&[data-slot=table-head]]:py-sv-1 [&[data-slot=table-head]]:text-sv-caption",
        cell: "[&[data-slot=table-cell]]:py-sv-1 [&[data-slot=table-cell]]:text-sv-caption",
        state: "[--svadmin-table-state-height:var(--svadmin-table-state-min-h-compact)]",
      },
      comfortable: {},
    },
  },
  defaultVariants: { density: "comfortable" },
});

const stepsRecipeStyles = tv({
  slots: {
    root: "svadmin-steps flex w-full items-start gap-4",
    item: "svadmin-steps__item relative flex min-w-0 flex-1 items-start gap-2.5",
    action: "svadmin-steps__action inline-flex items-start gap-2.5 text-start outline-none",
    indicator: "svadmin-steps__indicator inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border text-xs font-medium",
    title: "svadmin-steps__title text-sm font-medium leading-6 text-foreground",
    description: "svadmin-steps__description text-xs text-muted-foreground",
    connector: "svadmin-steps__connector h-px flex-1 bg-border",
  },
  variants: {
    lineless: { true: { root: "svadmin-steps--lineless", connector: "hidden" }, false: {} },
  },
  defaultVariants: { lineless: false },
});

const collapseRecipeStyles = tv({
  slots: {
    root: "svadmin-collapse divide-y divide-border rounded-md border border-border bg-card text-sm",
    item: "svadmin-collapse__item",
    header: "svadmin-collapse-item__header flex items-center justify-between",
    trigger: "svadmin-collapse__trigger flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-start font-medium text-foreground outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring",
    icon: "svadmin-collapse__icon shrink-0 text-muted-foreground transition-transform",
    content: "svadmin-collapse__content overflow-hidden text-sm text-foreground",
    body: "svadmin-collapse__content-inner px-4 pb-3 pt-1",
  },
  variants: {
    bordered: { true: {}, false: { root: "svadmin-collapse--borderless border-0" } },
    ghost: { true: { root: "svadmin-collapse--borderless svadmin-collapse--ghost divide-y-0 border-0 bg-transparent" }, false: {} },
  },
  defaultVariants: { bordered: true, ghost: false },
});

const timelineRecipeStyles = tv({
  slots: {
    root: "svadmin-timeline relative flex flex-col gap-4",
    item: "svadmin-timeline__item relative flex gap-3 pb-2",
    dot: "svadmin-timeline__marker mt-1.5 size-2.5 shrink-0 rounded-full border-2 border-primary bg-card",
    content: "svadmin-timeline__content min-w-0 flex-1 space-y-1",
    time: "svadmin-timeline__time text-xs tabular-nums text-muted-foreground",
    title: "svadmin-timeline__title text-sm font-medium text-foreground",
    description: "svadmin-timeline__description text-xs text-muted-foreground",
  },
});

const treeRecipeStyles = tv({
  slots: {
    root: "svadmin-tree flex flex-col gap-0.5 text-sm text-foreground",
    row: "svadmin-tree__row flex min-h-7 items-center rounded-sm px-1.5 transition-colors hover:bg-muted",
    indent: "svadmin-tree__indent inline-flex shrink-0",
    switcher: "svadmin-tree__switcher inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground",
    item: "svadmin-tree__item flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 py-0.5 outline-none",
    label: "svadmin-tree__label truncate",
    empty: "svadmin-tree__empty py-4 text-center text-xs text-muted-foreground",
  },
  variants: {
    showLine: { true: { root: "svadmin-tree--lines" }, false: {} },
  },
  defaultVariants: { showLine: false },
});

const datePickerRecipeStyles = tv({
  slots: {
    root: "svadmin-date-picker relative flex w-full items-center gap-1",
    trigger: "svadmin-date-picker__trigger flex h-(--svadmin-control-h,2rem) w-full cursor-pointer items-center justify-between gap-2 rounded-sm border border-border bg-card px-3 text-sm text-foreground shadow-control outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/20",
    panel: "svadmin-date-picker-panel w-auto rounded-md border border-border bg-popover p-0 text-popover-foreground shadow-overlay",
    cell: "svadmin-date-picker__cell inline-flex size-8 cursor-pointer items-center justify-center rounded-sm text-sm tabular-nums transition-colors hover:bg-muted",
    footer: "svadmin-date-picker__footer flex items-center justify-between border-t border-border px-3 py-2 text-xs",
  },
});

const cascaderRecipeStyles = tv({
  slots: {
    root: "svadmin-cascader relative w-full",
    trigger: "cascader-control svadmin-cascader-trigger flex min-h-(--svadmin-control-h,2rem) w-full cursor-pointer items-center justify-between gap-1.5 rounded-sm border border-border bg-card px-3 text-sm text-foreground shadow-control outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/20",
    display: "cascader-display flex min-w-0 flex-1 items-center gap-1 overflow-hidden",
    tag: "svadmin-cascader-tag inline-flex items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-foreground",
    panel: "svadmin-cascader-panel w-auto min-w-[180px] rounded-md border border-border bg-popover p-0 text-popover-foreground shadow-lg",
  },
});

export interface CardClassNames { root?: string | undefined; cover?: string | undefined; header?: string | undefined; title?: string | undefined; action?: string | undefined; body?: string | undefined; loading?: string | undefined; }
export interface AlertClassNames { root?: string | undefined; icon?: string | undefined; title?: string | undefined; description?: string | undefined; action?: string | undefined; }
export interface TabsClassNames { root?: string | undefined; bar?: string | undefined; list?: string | undefined; trigger?: string | undefined; content?: string | undefined; }
export interface DialogClassNames { overlay?: string | undefined; content?: string | undefined; loading?: string | undefined; fullscreen?: string | undefined; close?: string | undefined; }
export interface SheetClassNames { overlay?: string | undefined; panel?: string | undefined; content?: string | undefined; resizeHandle?: string | undefined; loading?: string | undefined; close?: string | undefined; }
export interface InputClassNames { wrapper?: string | undefined; input?: string | undefined; prefix?: string | undefined; suffix?: string | undefined; addonBefore?: string | undefined; addonAfter?: string | undefined; count?: string | undefined; }
export interface SelectClassNames { root?: string | undefined; }
export interface StepsClassNames { root?: string | undefined; item?: string | undefined; action?: string | undefined; indicator?: string | undefined; title?: string | undefined; description?: string | undefined; connector?: string | undefined; }
export interface CollapseClassNames { root?: string | undefined; item?: string | undefined; header?: string | undefined; trigger?: string | undefined; icon?: string | undefined; content?: string | undefined; body?: string | undefined; }
export interface TimelineClassNames { root?: string | undefined; item?: string | undefined; dot?: string | undefined; content?: string | undefined; time?: string | undefined; title?: string | undefined; description?: string | undefined; }
export interface TreeClassNames { root?: string | undefined; row?: string | undefined; indent?: string | undefined; switcher?: string | undefined; item?: string | undefined; label?: string | undefined; empty?: string | undefined; }
export interface DatePickerClassNames { root?: string | undefined; trigger?: string | undefined; panel?: string | undefined; cell?: string | undefined; footer?: string | undefined; }
export interface CascaderClassNames { root?: string | undefined; trigger?: string | undefined; display?: string | undefined; tag?: string | undefined; panel?: string | undefined; }
export interface ContentPageClassNames { root?: string | undefined; }
export interface ContentHeaderClassNames { root?: string | undefined; breadcrumbs?: string | undefined; currentCrumb?: string | undefined; row?: string | undefined; heading?: string | undefined; eyebrow?: string | undefined; title?: string | undefined; description?: string | undefined; actions?: string | undefined; }
export interface MetricBlockClassNames { root?: string | undefined; header?: string | undefined; label?: string | undefined; icon?: string | undefined; skeleton?: string | undefined; value?: string | undefined; meta?: string | undefined; trend?: string | undefined; detail?: string | undefined; }
export interface ProductSectionClassNames { root?: string | undefined; heading?: string | undefined; title?: string | undefined; description?: string | undefined; actions?: string | undefined; }
export interface ProductToolbarClassNames { root?: string | undefined; leading?: string | undefined; trailing?: string | undefined; }
export interface ProductWorkspaceClassNames { root?: string | undefined; summary?: string | undefined; columns?: string | undefined; primary?: string | undefined; secondary?: string | undefined; }
export interface ProductSettingsClassNames { root?: string | undefined; header?: string | undefined; heading?: string | undefined; title?: string | undefined; description?: string | undefined; actions?: string | undefined; body?: string | undefined; }
export interface ProductSettingsRowClassNames { root?: string | undefined; heading?: string | undefined; label?: string | undefined; description?: string | undefined; control?: string | undefined; }
export interface ProductStatusClassNames { root?: string | undefined; }
export interface SurfaceMetricClassNames { root?: string | undefined; card?: string | undefined; description?: string | undefined; state?: string | undefined; }
export interface SurfaceTableClassNames { root?: string | undefined; header?: string | undefined; content?: string | undefined; head?: string | undefined; cell?: string | undefined; state?: string | undefined; }

export type AlertRecipeVariant = keyof typeof alertRecipeStyles.variants.variant;
export type AlertRecipeProps = {
  variant?: AlertRecipeVariant | null | undefined;
  banner?: boolean | undefined;
  classNames?: AlertClassNames | undefined;
};

// `undefined` resolves public defaults; `null` explicitly suppresses that variant without fallback.
export const buttonRecipe = ({
  variant = buttonRecipeDefaults.variant,
  size = buttonRecipeDefaults.size,
  ...props
}: ButtonRecipeProps = {}) => ({
  root: buttonRecipeStyles({
    ...props,
    ...(variant === null ? {} : { variant }),
    ...(size === null ? {} : { size }),
  }),
});
export const badgeRecipe = ({
  variant = badgeRecipeDefaults.variant,
  ...props
}: BadgeRecipeProps = {}) => ({
  root: badgeRecipeStyles({ ...props, ...(variant === null ? {} : { variant }) }),
});
export const textareaRecipe = (props: Parameters<typeof textareaRecipeStyles>[0] = {}) => ({ root: textareaRecipeStyles(props) });
export const cardRecipe = (props: WithSlotClassNames<typeof cardRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(cardRecipeStyles(variantProps), classNames);
};
export const alertRecipe = ({
  variant = alertRecipeDefaults.variant,
  banner = alertRecipeDefaults.banner,
  classNames,
}: AlertRecipeProps = {}) =>
  resolveSlots(
    alertRecipeStyles({
      banner,
      ...(variant === null ? {} : { variant }),
    }),
    classNames,
  );
export const tabsRecipe = (props: WithSlotClassNames<typeof tabsRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(tabsRecipeStyles(variantProps), classNames);
};
export const dialogRecipe = (props: WithSlotClassNames<typeof dialogRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(dialogRecipeStyles(variantProps), classNames);
};
export const sheetRecipe = (props: WithSlotClassNames<typeof sheetRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(sheetRecipeStyles(variantProps), classNames);
};
export const inputRecipe = (props: WithSlotClassNames<typeof inputRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(inputRecipeStyles(variantProps), classNames);
};
export const selectRecipe = (props: WithSlotClassNames<typeof selectRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(selectRecipeStyles(variantProps), classNames);
};
export const stepsRecipe = (props: WithSlotClassNames<typeof stepsRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(stepsRecipeStyles(variantProps), classNames);
};
export const collapseRecipe = (props: WithSlotClassNames<typeof collapseRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(collapseRecipeStyles(variantProps), classNames);
};
export const timelineRecipe = (props: WithSlotClassNames<typeof timelineRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(timelineRecipeStyles(variantProps), classNames);
};
export const treeRecipe = (props: WithSlotClassNames<typeof treeRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(treeRecipeStyles(variantProps), classNames);
};
export const datePickerRecipe = (props: WithSlotClassNames<typeof datePickerRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(datePickerRecipeStyles(variantProps), classNames);
};
export const cascaderRecipe = (props: WithSlotClassNames<typeof cascaderRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(cascaderRecipeStyles(variantProps), classNames);
};
export const contentPageRecipe = (props: WithSlotClassNames<typeof contentPageRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(contentPageRecipeStyles(variantProps), classNames);
};
export const contentHeaderRecipe = (props: WithSlotClassNames<typeof contentHeaderRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(contentHeaderRecipeStyles(variantProps), classNames);
};
export const metricBlockRecipe = (props: WithSlotClassNames<typeof metricBlockRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(metricBlockRecipeStyles(variantProps), classNames);
};
export const productSectionRecipe = (props: WithSlotClassNames<typeof productSectionRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(productSectionRecipeStyles(variantProps), classNames);
};
export const productToolbarRecipe = (props: WithSlotClassNames<typeof productToolbarRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(productToolbarRecipeStyles(variantProps), classNames);
};
export const productWorkspaceRecipe = (props: WithSlotClassNames<typeof productWorkspaceRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(productWorkspaceRecipeStyles(variantProps), classNames);
};
export const productSettingsRecipe = (props: WithSlotClassNames<typeof productSettingsRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(productSettingsRecipeStyles(variantProps), classNames);
};
export const productSettingsRowRecipe = (props: WithSlotClassNames<typeof productSettingsRowRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(productSettingsRowRecipeStyles(variantProps), classNames);
};
export const productStatusRecipe = (props: WithSlotClassNames<typeof productStatusRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(productStatusRecipeStyles(variantProps), classNames);
};
export const surfaceMetricRecipe = (props: WithSlotClassNames<typeof surfaceMetricRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(surfaceMetricRecipeStyles(variantProps), classNames);
};
export const surfaceTableRecipe = (props: WithSlotClassNames<typeof surfaceTableRecipeStyles> = {}) => {
  const { classNames, ...variantProps } = props;
  return resolveSlots(surfaceTableRecipeStyles(variantProps), classNames);
};

export const allRecipes = {
  buttonRecipe,
  badgeRecipe,
  textareaRecipe,
  cardRecipe,
  alertRecipe,
  tabsRecipe,
  dialogRecipe,
  sheetRecipe,
  inputRecipe,
  selectRecipe,
  stepsRecipe,
  collapseRecipe,
  timelineRecipe,
  treeRecipe,
  datePickerRecipe,
  cascaderRecipe,
  contentPageRecipe,
  contentHeaderRecipe,
  metricBlockRecipe,
  productSectionRecipe,
  productToolbarRecipe,
  productWorkspaceRecipe,
  productSettingsRecipe,
  productSettingsRowRecipe,
  productStatusRecipe,
  surfaceMetricRecipe,
  surfaceTableRecipe,
};

// Derive metadata from the identical variant maps so prompt enumerations never drift from runtime recipes.
const recipeStyles = {
  buttonRecipe: buttonRecipeStyles, badgeRecipe: badgeRecipeStyles, textareaRecipe: textareaRecipeStyles,
  cardRecipe: cardRecipeStyles, alertRecipe: alertRecipeStyles, tabsRecipe: tabsRecipeStyles,
  dialogRecipe: dialogRecipeStyles, sheetRecipe: sheetRecipeStyles, inputRecipe: inputRecipeStyles,
  selectRecipe: selectRecipeStyles, stepsRecipe: stepsRecipeStyles, collapseRecipe: collapseRecipeStyles,
  timelineRecipe: timelineRecipeStyles, treeRecipe: treeRecipeStyles, datePickerRecipe: datePickerRecipeStyles,
  cascaderRecipe: cascaderRecipeStyles,
  contentPageRecipe: contentPageRecipeStyles, contentHeaderRecipe: contentHeaderRecipeStyles,
  metricBlockRecipe: metricBlockRecipeStyles, productSectionRecipe: productSectionRecipeStyles,
  productToolbarRecipe: productToolbarRecipeStyles, productWorkspaceRecipe: productWorkspaceRecipeStyles,
  productSettingsRecipe: productSettingsRecipeStyles, productSettingsRowRecipe: productSettingsRowRecipeStyles,
  productStatusRecipe: productStatusRecipeStyles, surfaceMetricRecipe: surfaceMetricRecipeStyles,
  surfaceTableRecipe: surfaceTableRecipeStyles,
} satisfies Record<keyof typeof allRecipes, unknown>;

export interface RecipeDescription {
  readonly slots: string[];
  readonly variants: Record<string, string[]>;
  readonly defaults: Record<string, string | boolean | undefined>;
}

// Explicit return type keeps .d.ts emission bounded across all 27 slot/variant schemas.
export function describeRecipe(name: keyof typeof allRecipes): RecipeDescription {
  const styles = recipeStyles[name];
  const slots = Object.keys(styles.slots ?? {}).filter(slot => slot !== "base");
  return {
    slots: slots.length > 0 ? slots : ["root"],
    variants: Object.fromEntries(Object.entries(styles.variants ?? {}).map(([key, values]) => [key, Object.keys(values)])),
    defaults: {
      ...(name === "buttonRecipe" ? buttonRecipeDefaults
        : name === "badgeRecipe" ? badgeRecipeDefaults
        : name === "alertRecipe" ? alertRecipeDefaults : styles.defaultVariants),
    },
  };
}
