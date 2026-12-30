import { createTV } from "tailwind-variants/config";
import { SVADMIN_TW_MERGE_CONFIG } from "./classnames.js";
import { PALETTE_DATA_COLOR_VARS } from "./palette-color-classes.js";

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
  base: "svadmin-button inline-flex shrink-0 forced-colors:border forced-colors:border-[ButtonText] forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText] forced-colors:aria-disabled:border-[GrayText] forced-colors:aria-disabled:text-[GrayText] forced-colors:focus-visible:outline-[Highlight] cursor-pointer select-none items-center justify-center gap-2 rounded-[var(--svadmin-button-radius,var(--border-radius-small,2px))] border border-transparent bg-transparent text-[length:var(--svadmin-text-body)] leading-[1.5715] font-normal whitespace-nowrap text-foreground outline-none [box-shadow:none] transition-[color,background-color,border-color,box-shadow] duration-[var(--svadmin-duration-1,100ms)] ease-[var(--svadmin-easing-standard,ease)] focus-visible:border-ring focus-visible:[outline-style:solid] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring supports-[color:color-mix(in_oklch,black,white)]:focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] [&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)] max-md:[.layout-clean-flat_[data-svadmin-list-actions]_&]:max-w-full max-md:[.layout-clean-flat_[data-svadmin-list-actions]_&]:min-w-0 max-md:[.layout-clean-flat_[data-svadmin-table-toolbar]_&]:max-w-full max-md:[.layout-clean-flat_[data-svadmin-table-toolbar]_&]:min-w-0 disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:[box-shadow:none] disabled:opacity-100 aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed aria-disabled:border-transparent aria-disabled:bg-[var(--svadmin-fill-2,var(--muted))] aria-disabled:text-[var(--svadmin-text-4)] aria-disabled:[box-shadow:none] aria-disabled:opacity-100 data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed data-[disabled]:border-transparent data-[disabled]:bg-[var(--svadmin-fill-2,var(--muted))] data-[disabled]:text-[var(--svadmin-text-4)] data-[disabled]:[box-shadow:none] data-[disabled]:opacity-100 touch-manipulation [-webkit-tap-highlight-color:transparent] enabled:not-aria-disabled:not-data-[disabled]:active:translate-y-px motion-reduce:enabled:not-aria-disabled:not-data-[disabled]:active:translate-y-0 [.layout-clean-flat[data-theme=default]_&]:enabled:not-aria-disabled:not-data-[disabled]:active:transform-none [.layout-clean-flat_&]:not-data-[shape=round]:not-data-[shape=circle]:rounded-[var(--radius-sm)] [.layout-clean-flat_[data-svadmin-list-actions]_&]:h-[var(--svadmin-control-h)] [.layout-clean-flat_[data-svadmin-list-actions]_&]:shrink-0 [.layout-clean-flat_[data-svadmin-table-toolbar]_&]:h-[var(--svadmin-control-h)] [.layout-clean-flat_[data-svadmin-table-toolbar]_&]:shrink-0 [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:min-h-[var(--svadmin-control-h-sm)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:min-h-[calc(var(--svadmin-control-h)+0.25rem)] [&>svg]:pointer-events-none [&>svg]:size-4 [&>svg]:shrink-0 data-[loading=true]:cursor-progress data-[loading=true]:data-[status=danger]:not-data-[variant=outline]:not-data-[variant=secondary]:not-data-[variant=dashed]:not-data-[variant=text]:not-data-[variant=ghost]:not-data-[variant=link]:border-transparent data-[loading=true]:data-[status=danger]:not-data-[variant=outline]:not-data-[variant=secondary]:not-data-[variant=dashed]:not-data-[variant=text]:not-data-[variant=ghost]:not-data-[variant=link]:bg-[var(--danger-5,var(--destructive))] data-[loading=true]:data-[status=danger]:not-data-[variant=outline]:not-data-[variant=secondary]:not-data-[variant=dashed]:not-data-[variant=text]:not-data-[variant=ghost]:not-data-[variant=link]:text-destructive-foreground data-[loading=true]:data-[status=warning]:not-data-[variant=outline]:not-data-[variant=secondary]:not-data-[variant=dashed]:not-data-[variant=text]:not-data-[variant=ghost]:not-data-[variant=link]:border-transparent data-[loading=true]:data-[status=warning]:not-data-[variant=outline]:not-data-[variant=secondary]:not-data-[variant=dashed]:not-data-[variant=text]:not-data-[variant=ghost]:not-data-[variant=link]:bg-[var(--warning-5,var(--warning))] data-[loading=true]:data-[status=warning]:not-data-[variant=outline]:not-data-[variant=secondary]:not-data-[variant=dashed]:not-data-[variant=text]:not-data-[variant=ghost]:not-data-[variant=link]:text-warning-foreground data-[loading=true]:data-[status=success]:not-data-[variant=outline]:not-data-[variant=secondary]:not-data-[variant=dashed]:not-data-[variant=text]:not-data-[variant=ghost]:not-data-[variant=link]:border-transparent data-[loading=true]:data-[status=success]:not-data-[variant=outline]:not-data-[variant=secondary]:not-data-[variant=dashed]:not-data-[variant=text]:not-data-[variant=ghost]:not-data-[variant=link]:bg-[var(--success-5,var(--success))] data-[loading=true]:data-[status=success]:not-data-[variant=outline]:not-data-[variant=secondary]:not-data-[variant=dashed]:not-data-[variant=text]:not-data-[variant=ghost]:not-data-[variant=link]:text-success-foreground data-[shape=round]:rounded-full data-[shape=circle]:rounded-full data-[auto-space=true]:tracking-[0.3em] data-[auto-space=true]:pe-[calc(15px-0.3em)] [:root[data-svadmin-radius=compact]_&]:rounded-[var(--radius-sm)] max-sm:[@media(pointer:coarse)]:relative max-sm:[@media(pointer:coarse)]:after:absolute max-sm:[@media(pointer:coarse)]:after:top-1/2 max-sm:[@media(pointer:coarse)]:after:start-1/2 max-sm:[@media(pointer:coarse)]:after:z-1 max-sm:[@media(pointer:coarse)]:after:size-full max-sm:[@media(pointer:coarse)]:after:min-h-11 max-sm:[@media(pointer:coarse)]:after:min-w-11 max-sm:[@media(pointer:coarse)]:after:-translate-x-1/2 max-sm:[@media(pointer:coarse)]:after:rtl:translate-x-1/2 max-sm:[@media(pointer:coarse)]:after:-translate-y-1/2 max-sm:[@media(pointer:coarse)]:after:content-['']",
  variants: {
    variant: {
      default: "svadmin-button--default bg-primary text-primary-foreground [.layout-clean-flat[data-theme=default]_&]:enabled:not-aria-disabled:not-data-[disabled]:hover:not-active:transform-none [.layout-clean-flat[data-theme=default]_&]:enabled:not-aria-disabled:not-data-[disabled]:active:shadow-[var(--svadmin-control-shadow)] disabled:bg-[var(--primary-3,var(--svadmin-fill-3))] disabled:text-primary-foreground aria-disabled:bg-[var(--primary-3,var(--svadmin-fill-3))] aria-disabled:text-primary-foreground data-[disabled]:bg-[var(--primary-3,var(--svadmin-fill-3))] data-[disabled]:text-primary-foreground data-[status=danger]:disabled:bg-[var(--danger-3,var(--svadmin-fill-3))] data-[status=danger]:disabled:text-destructive-foreground data-[status=danger]:aria-disabled:bg-[var(--danger-3,var(--svadmin-fill-3))] data-[status=danger]:aria-disabled:text-destructive-foreground data-[status=danger]:data-[disabled]:bg-[var(--danger-3,var(--svadmin-fill-3))] data-[status=danger]:data-[disabled]:text-destructive-foreground data-[status=warning]:disabled:bg-[var(--warning-3,var(--svadmin-fill-3))] data-[status=warning]:disabled:text-warning-foreground data-[status=warning]:aria-disabled:bg-[var(--warning-3,var(--svadmin-fill-3))] data-[status=warning]:aria-disabled:text-warning-foreground data-[status=warning]:data-[disabled]:bg-[var(--warning-3,var(--svadmin-fill-3))] data-[status=warning]:data-[disabled]:text-warning-foreground data-[status=success]:disabled:bg-[var(--success-3,var(--svadmin-fill-3))] data-[status=success]:disabled:text-success-foreground data-[status=success]:aria-disabled:bg-[var(--success-3,var(--svadmin-fill-3))] data-[status=success]:aria-disabled:text-success-foreground data-[status=success]:data-[disabled]:bg-[var(--success-3,var(--svadmin-fill-3))] data-[status=success]:data-[disabled]:text-success-foreground enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--primary-5,var(--primary))] enabled:not-aria-disabled:not-data-[disabled]:active:bg-[var(--primary-7,var(--primary))] data-[status=danger]:border-transparent data-[status=danger]:bg-destructive data-[status=danger]:text-destructive-foreground data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--danger-5,var(--destructive))] data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:active:bg-[var(--danger-7,var(--destructive))] data-[status=warning]:border-transparent data-[status=warning]:bg-[var(--warning)] data-[status=warning]:text-warning-foreground data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--warning-5,var(--warning))] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:active:bg-[var(--warning-7,var(--warning))] data-[status=success]:border-transparent data-[status=success]:bg-[var(--success)] data-[status=success]:text-success-foreground data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--success-5,var(--success))] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:active:bg-[var(--success-7,var(--success))] data-[loading=true]:border-transparent data-[loading=true]:bg-[var(--primary-5,var(--primary))] data-[loading=true]:text-primary-foreground [.layout-clean-flat_&]:bg-[var(--svadmin-button-primary-bg,var(--primary))] [.layout-clean-flat_&]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--svadmin-button-primary-hover-bg,var(--primary-5,var(--primary)))] [.layout-clean-flat_&]:enabled:not-aria-disabled:not-data-[disabled]:active:bg-[var(--svadmin-button-primary-active-bg,var(--primary-7,var(--primary)))]",
      outline: "svadmin-button--outline border-primary bg-transparent text-primary [.layout-clean-flat[data-theme=default]_&]:enabled:not-aria-disabled:not-data-[disabled]:hover:not-active:transform-none [.layout-clean-flat[data-theme=default]_&]:enabled:not-aria-disabled:not-data-[disabled]:active:shadow-[var(--svadmin-control-shadow)] disabled:border-border disabled:bg-transparent disabled:text-[var(--svadmin-text-4)] aria-disabled:border-border aria-disabled:bg-transparent aria-disabled:text-[var(--svadmin-text-4)] data-[disabled]:border-border data-[disabled]:bg-transparent data-[disabled]:text-[var(--svadmin-text-4)] enabled:not-aria-disabled:not-data-[disabled]:hover:border-[var(--primary-5,var(--primary))] enabled:not-aria-disabled:not-data-[disabled]:hover:bg-transparent enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--primary-5,var(--primary))] enabled:not-aria-disabled:not-data-[disabled]:active:border-[var(--primary-7,var(--primary))] enabled:not-aria-disabled:not-data-[disabled]:active:bg-transparent enabled:not-aria-disabled:not-data-[disabled]:active:text-[var(--primary-7,var(--primary))] [.layout-clean-flat[data-theme=default]_&]:enabled:not-aria-disabled:not-data-[disabled]:active:border-[var(--svadmin-border-hover,var(--border))] [.layout-clean-flat[data-theme=default]_&]:enabled:not-aria-disabled:not-data-[disabled]:active:bg-[var(--svadmin-fill-3,var(--border))] [.layout-clean-flat[data-theme=default]_&]:enabled:not-aria-disabled:not-data-[disabled]:active:text-[var(--svadmin-text,var(--foreground))] data-[status=danger]:border-destructive data-[status=danger]:bg-transparent data-[status=danger]:text-destructive data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:border-[var(--danger-5,var(--destructive))] data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-transparent data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--danger-5,var(--destructive))] data-[status=danger]:disabled:border-[var(--danger-3,var(--border))] data-[status=danger]:disabled:bg-transparent data-[status=danger]:disabled:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=danger]:aria-disabled:border-[var(--danger-3,var(--border))] data-[status=danger]:aria-disabled:bg-transparent data-[status=danger]:aria-disabled:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=danger]:data-[disabled]:border-[var(--danger-3,var(--border))] data-[status=danger]:data-[disabled]:bg-transparent data-[status=danger]:data-[disabled]:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=warning]:border-[var(--warning)] data-[status=warning]:bg-transparent data-[status=warning]:text-[var(--warning-7,var(--warning))] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:border-[var(--warning-5,var(--warning))] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-transparent data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--warning-5,var(--warning))] data-[status=warning]:disabled:border-[var(--warning-3,var(--border))] data-[status=warning]:disabled:bg-transparent data-[status=warning]:disabled:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=warning]:aria-disabled:border-[var(--warning-3,var(--border))] data-[status=warning]:aria-disabled:bg-transparent data-[status=warning]:aria-disabled:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=warning]:data-[disabled]:border-[var(--warning-3,var(--border))] data-[status=warning]:data-[disabled]:bg-transparent data-[status=warning]:data-[disabled]:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=success]:border-[var(--success)] data-[status=success]:bg-transparent data-[status=success]:text-[var(--success-7,var(--success))] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:border-[var(--success-5,var(--success))] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-transparent data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--success-5,var(--success))] data-[status=success]:disabled:border-[var(--success-3,var(--border))] data-[status=success]:disabled:bg-transparent data-[status=success]:disabled:text-[var(--success-3,var(--svadmin-text-4))] data-[status=success]:aria-disabled:border-[var(--success-3,var(--border))] data-[status=success]:aria-disabled:bg-transparent data-[status=success]:aria-disabled:text-[var(--success-3,var(--svadmin-text-4))] data-[status=success]:data-[disabled]:border-[var(--success-3,var(--border))] data-[status=success]:data-[disabled]:bg-transparent data-[status=success]:data-[disabled]:text-[var(--success-3,var(--svadmin-text-4))] data-[loading=true]:border-[var(--primary-5,var(--primary))] data-[loading=true]:bg-transparent data-[loading=true]:text-[var(--primary-5,var(--primary))]",
      secondary: "svadmin-button--secondary bg-secondary text-muted-foreground enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--svadmin-fill-3,var(--border))] enabled:not-aria-disabled:not-data-[disabled]:hover:text-muted-foreground enabled:not-aria-disabled:not-data-[disabled]:active:bg-[var(--svadmin-fill-4,var(--border))] enabled:not-aria-disabled:not-data-[disabled]:active:text-muted-foreground data-[status=danger]:bg-[var(--danger-light-1)] data-[status=danger]:text-destructive data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--danger-light-2)] data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-destructive data-[status=warning]:bg-[var(--warning-light-1)] data-[status=warning]:text-[var(--warning-7,var(--warning))] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--warning-light-2)] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--warning-7,var(--warning))] data-[status=success]:bg-[var(--success-light-1)] data-[status=success]:text-[var(--success-7,var(--success))] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--success-light-2)] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--success-7,var(--success))] data-[loading=true]:border-transparent data-[loading=true]:bg-secondary data-[loading=true]:text-muted-foreground",
      ghost: "svadmin-button--ghost enabled:not-aria-disabled:not-data-[disabled]:hover:bg-muted enabled:not-aria-disabled:not-data-[disabled]:hover:text-foreground data-[status=danger]:bg-transparent data-[status=danger]:text-destructive data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--danger-light-1)] data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--danger-5,var(--destructive))] data-[status=danger]:disabled:border-transparent data-[status=danger]:disabled:bg-transparent data-[status=danger]:disabled:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=danger]:aria-disabled:border-transparent data-[status=danger]:aria-disabled:bg-transparent data-[status=danger]:aria-disabled:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=danger]:data-[disabled]:border-transparent data-[status=danger]:data-[disabled]:bg-transparent data-[status=danger]:data-[disabled]:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=warning]:bg-transparent data-[status=warning]:text-[var(--warning-7,var(--warning))] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--warning-light-1)] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--warning-7,var(--warning))] data-[status=warning]:disabled:border-transparent data-[status=warning]:disabled:bg-transparent data-[status=warning]:disabled:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=warning]:aria-disabled:border-transparent data-[status=warning]:aria-disabled:bg-transparent data-[status=warning]:aria-disabled:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=warning]:data-[disabled]:border-transparent data-[status=warning]:data-[disabled]:bg-transparent data-[status=warning]:data-[disabled]:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=success]:bg-transparent data-[status=success]:text-[var(--success-7,var(--success))] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--success-light-1)] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--success-7,var(--success))] data-[status=success]:disabled:border-transparent data-[status=success]:disabled:bg-transparent data-[status=success]:disabled:text-[var(--success-3,var(--svadmin-text-4))] data-[status=success]:aria-disabled:border-transparent data-[status=success]:aria-disabled:bg-transparent data-[status=success]:aria-disabled:text-[var(--success-3,var(--svadmin-text-4))] data-[status=success]:data-[disabled]:border-transparent data-[status=success]:data-[disabled]:bg-transparent data-[status=success]:data-[disabled]:text-[var(--success-3,var(--svadmin-text-4))] data-[loading=true]:border-transparent data-[loading=true]:bg-transparent data-[loading=true]:text-[var(--primary-5,var(--primary))]",
      destructive: "svadmin-button--destructive border-transparent bg-[var(--danger-7,var(--destructive))] text-destructive-foreground dark:text-[var(--svadmin-color-dark-on-danger,var(--background))] enabled:not-aria-disabled:not-data-[disabled]:hover:border-transparent enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--danger-7,var(--destructive))] enabled:not-aria-disabled:not-data-[disabled]:hover:text-destructive-foreground dark:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--svadmin-color-dark-on-danger,var(--background))] enabled:not-aria-disabled:not-data-[disabled]:active:border-transparent enabled:not-aria-disabled:not-data-[disabled]:active:bg-[var(--danger-7,var(--destructive))] enabled:not-aria-disabled:not-data-[disabled]:active:text-destructive-foreground dark:enabled:not-aria-disabled:not-data-[disabled]:active:text-[var(--svadmin-color-dark-on-danger,var(--background))] data-[loading=true]:border-transparent data-[loading=true]:bg-[var(--danger-5,var(--destructive))] data-[loading=true]:text-destructive-foreground",
      link: "svadmin-button--link disabled:border-transparent disabled:bg-transparent aria-disabled:border-transparent aria-disabled:bg-transparent data-[disabled]:border-transparent data-[disabled]:bg-transparent text-[var(--link-6,var(--primary))] underline underline-offset-4 enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--link-5,var(--primary-5,var(--primary)))] enabled:not-aria-disabled:not-data-[disabled]:active:text-[var(--link-7,var(--primary-7,var(--primary)))] data-[status=danger]:bg-transparent data-[status=danger]:text-destructive data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--danger-light-1)] data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--danger-5,var(--destructive))] data-[status=danger]:disabled:border-transparent data-[status=danger]:disabled:bg-transparent data-[status=danger]:disabled:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=danger]:aria-disabled:border-transparent data-[status=danger]:aria-disabled:bg-transparent data-[status=danger]:aria-disabled:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=danger]:data-[disabled]:border-transparent data-[status=danger]:data-[disabled]:bg-transparent data-[status=danger]:data-[disabled]:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=warning]:bg-transparent data-[status=warning]:text-[var(--warning-7,var(--warning))] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--warning-light-1)] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--warning-7,var(--warning))] data-[status=warning]:disabled:border-transparent data-[status=warning]:disabled:bg-transparent data-[status=warning]:disabled:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=warning]:aria-disabled:border-transparent data-[status=warning]:aria-disabled:bg-transparent data-[status=warning]:aria-disabled:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=warning]:data-[disabled]:border-transparent data-[status=warning]:data-[disabled]:bg-transparent data-[status=warning]:data-[disabled]:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=success]:bg-transparent data-[status=success]:text-[var(--success-7,var(--success))] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--success-light-1)] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--success-7,var(--success))] data-[status=success]:disabled:border-transparent data-[status=success]:disabled:bg-transparent data-[status=success]:disabled:text-[var(--success-3,var(--svadmin-text-4))] data-[status=success]:aria-disabled:border-transparent data-[status=success]:aria-disabled:bg-transparent data-[status=success]:aria-disabled:text-[var(--success-3,var(--svadmin-text-4))] data-[status=success]:data-[disabled]:border-transparent data-[status=success]:data-[disabled]:bg-transparent data-[status=success]:data-[disabled]:text-[var(--success-3,var(--svadmin-text-4))] data-[loading=true]:border-transparent data-[loading=true]:bg-transparent data-[loading=true]:text-[var(--primary-5,var(--primary))]",
      dashed: "svadmin-button--dashed border-dashed border-border bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground enabled:not-aria-disabled:not-data-[disabled]:hover:border-[var(--svadmin-fill-4,var(--border))] enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--svadmin-fill-3,var(--muted))] enabled:not-aria-disabled:not-data-[disabled]:hover:text-muted-foreground data-[status=danger]:border-dashed data-[status=danger]:border-destructive data-[status=danger]:bg-[var(--danger-light-1)] data-[status=danger]:text-destructive data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--danger-light-2)] data-[status=warning]:border-dashed data-[status=warning]:border-[var(--warning)] data-[status=warning]:bg-[var(--warning-light-1)] data-[status=warning]:text-[var(--warning-7,var(--warning))] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--warning-light-2)] data-[status=success]:border-dashed data-[status=success]:border-[var(--success)] data-[status=success]:bg-[var(--success-light-1)] data-[status=success]:text-[var(--success-7,var(--success))] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--success-light-2)] data-[loading=true]:border-border data-[loading=true]:bg-[var(--svadmin-fill-2,var(--muted))] data-[loading=true]:text-muted-foreground",
      text: "svadmin-button--text disabled:border-transparent disabled:bg-transparent aria-disabled:border-transparent aria-disabled:bg-transparent data-[disabled]:border-transparent data-[disabled]:bg-transparent border-transparent bg-transparent text-primary [box-shadow:none] enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--svadmin-fill-2,var(--muted))] enabled:not-aria-disabled:not-data-[disabled]:hover:text-primary enabled:not-aria-disabled:not-data-[disabled]:active:bg-[var(--svadmin-fill-3,var(--border))] enabled:not-aria-disabled:not-data-[disabled]:active:text-primary data-[status=danger]:bg-transparent data-[status=danger]:text-destructive data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--danger-light-1)] data-[status=danger]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--danger-5,var(--destructive))] data-[status=danger]:disabled:border-transparent data-[status=danger]:disabled:bg-transparent data-[status=danger]:disabled:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=danger]:aria-disabled:border-transparent data-[status=danger]:aria-disabled:bg-transparent data-[status=danger]:aria-disabled:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=danger]:data-[disabled]:border-transparent data-[status=danger]:data-[disabled]:bg-transparent data-[status=danger]:data-[disabled]:text-[var(--danger-3,var(--svadmin-text-4))] data-[status=warning]:bg-transparent data-[status=warning]:text-[var(--warning-7,var(--warning))] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--warning-light-1)] data-[status=warning]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--warning-7,var(--warning))] data-[status=warning]:disabled:border-transparent data-[status=warning]:disabled:bg-transparent data-[status=warning]:disabled:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=warning]:aria-disabled:border-transparent data-[status=warning]:aria-disabled:bg-transparent data-[status=warning]:aria-disabled:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=warning]:data-[disabled]:border-transparent data-[status=warning]:data-[disabled]:bg-transparent data-[status=warning]:data-[disabled]:text-[var(--warning-3,var(--svadmin-text-4))] data-[status=success]:bg-transparent data-[status=success]:text-[var(--success-7,var(--success))] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--success-light-1)] data-[status=success]:enabled:not-aria-disabled:not-data-[disabled]:hover:text-[var(--success-7,var(--success))] data-[status=success]:disabled:border-transparent data-[status=success]:disabled:bg-transparent data-[status=success]:disabled:text-[var(--success-3,var(--svadmin-text-4))] data-[status=success]:aria-disabled:border-transparent data-[status=success]:aria-disabled:bg-transparent data-[status=success]:aria-disabled:text-[var(--success-3,var(--svadmin-text-4))] data-[status=success]:data-[disabled]:border-transparent data-[status=success]:data-[disabled]:bg-transparent data-[status=success]:data-[disabled]:text-[var(--success-3,var(--svadmin-text-4))] data-[loading=true]:border-transparent data-[loading=true]:bg-transparent data-[loading=true]:text-[var(--primary-5,var(--primary))]",
    },
    size: {
      default: "svadmin-button-size--default min-h-[var(--svadmin-control-h)] px-[15px] py-0 text-[length:var(--svadmin-text-body)] [.layout-clean-flat_&]:min-h-[var(--svadmin-button-height,var(--svadmin-control-h))] [.layout-clean-flat_&]:px-[var(--svadmin-button-padding-inline,15px)] [.layout-clean-flat_&]:font-[var(--svadmin-button-font-weight,400)]",
      xs: "svadmin-button-size--xs min-h-[var(--svadmin-control-h-mini)] px-[11px] py-0 text-[length:var(--svadmin-text-caption)]",
      sm: "svadmin-button-size--sm min-h-[var(--svadmin-control-h-sm)] px-[15px] py-0 text-[length:var(--svadmin-text-body)]",
      lg: "svadmin-button-size--lg min-h-[var(--svadmin-control-h-lg)] px-[19px] py-0 text-[length:var(--svadmin-text-body)]",
      icon: "svadmin-button-size--icon size-[var(--svadmin-control-h)]",
      "icon-xs": "svadmin-button-size--icon-xs size-[var(--svadmin-control-h-mini)]",
      "icon-sm": "svadmin-button-size--icon-sm size-7",
      "icon-lg": "svadmin-button-size--icon-lg size-9",
    },
  },
});

const badgeRecipeStyles = tv({
  base: `svadmin-badge inline-flex w-fit min-h-[var(--svadmin-badge-height,1.25rem)] shrink-0 items-center justify-center gap-1 overflow-hidden rounded-[var(--svadmin-badge-radius,var(--radius-sm))] border border-transparent px-[var(--svadmin-badge-padding-inline,0.625rem)] py-0.5 text-[length:var(--svadmin-badge-font-size,0.75rem)] leading-none font-semibold whitespace-nowrap transition-[background-color,border-color,color] duration-[var(--svadmin-motion-fast,150ms)] ease-[var(--svadmin-motion-easing,ease-out)] [.layout-clean-flat_[data-svadmin-main]_&]:min-w-0 [.layout-clean-flat_[data-svadmin-main]_&]:max-w-full [.layout-clean-flat_[data-svadmin-main]_&]:truncate [&>svg]:pointer-events-none [&>svg]:size-3 data-[size=compact]:min-h-4 data-[size=compact]:px-1.5 data-[size=compact]:text-[length:var(--svadmin-text-caption)] ${PALETTE_DATA_COLOR_VARS} data-[color]:border-[var(--_sv-bd)] data-[color]:bg-[var(--_sv-bg)] data-[color]:text-[var(--_sv-fg)] dark:data-[color]:bg-[color-mix(in_srgb,var(--_sv-dk)_20%,transparent)]`,
  variants: {
    variant: {
      default: "svadmin-badge--default border-[var(--primary)] bg-card font-medium text-primary supports-[color:color-mix(in_oklab,black,white)]:border-[color-mix(in_srgb,var(--primary)_24%,transparent)] supports-[color:color-mix(in_oklab,black,white)]:bg-[color-mix(in_srgb,var(--primary)_10%,var(--card))]",
      secondary: "svadmin-badge--secondary bg-secondary text-secondary-foreground",
      destructive: "svadmin-badge--destructive border-[var(--destructive)] bg-muted text-foreground supports-[color:color-mix(in_oklab,black,white)]:border-[color-mix(in_oklch,var(--destructive)_20%,transparent)] supports-[color:color-mix(in_oklab,black,white)]:bg-[color-mix(in_oklch,var(--destructive)_10%,transparent)]",
      subtle: "svadmin-badge--subtle border-[var(--primary)] bg-muted text-foreground supports-[color:color-mix(in_oklab,black,white)]:border-[color-mix(in_oklch,var(--primary)_20%,transparent)] supports-[color:color-mix(in_oklab,black,white)]:bg-[color-mix(in_oklch,var(--primary)_10%,transparent)]",
      "subtle-success": "svadmin-badge--subtle-success border-[var(--success)] bg-muted text-foreground supports-[color:color-mix(in_oklab,black,white)]:border-[color-mix(in_oklch,var(--success)_20%,transparent)] supports-[color:color-mix(in_oklab,black,white)]:bg-[color-mix(in_oklch,var(--success)_10%,transparent)]",
      "subtle-warning": "svadmin-badge--subtle-warning border-[var(--warning)] bg-muted text-foreground supports-[color:color-mix(in_oklab,black,white)]:border-[color-mix(in_oklch,var(--warning)_20%,transparent)] supports-[color:color-mix(in_oklab,black,white)]:bg-[color-mix(in_oklch,var(--warning)_10%,transparent)]",
      "subtle-destructive": "svadmin-badge--subtle-destructive border-[var(--destructive)] bg-muted text-foreground supports-[color:color-mix(in_oklab,black,white)]:border-[color-mix(in_oklch,var(--destructive)_20%,transparent)] supports-[color:color-mix(in_oklab,black,white)]:bg-[color-mix(in_oklch,var(--destructive)_10%,transparent)]",
      "subtle-pill": "svadmin-badge--subtle-pill rounded-full border-border bg-muted font-medium text-muted-foreground supports-[color:color-mix(in_oklab,black,white)]:border-[color-mix(in_oklch,var(--border)_80%,transparent)] supports-[color:color-mix(in_oklab,black,white)]:bg-[color-mix(in_oklch,var(--muted)_70%,transparent)]",
      outline: "svadmin-badge--outline border-border text-foreground hover:bg-muted hover:text-muted-foreground",
      ghost: "svadmin-badge--ghost hover:bg-muted hover:text-muted-foreground",
      link: "svadmin-badge--link text-primary underline underline-offset-4",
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
  base: "svadmin-textarea not-data-[variant=borderless]:not-data-[variant=underlined]:rounded-[var(--svadmin-input-radius,var(--border-radius-small,2px))] max-md:[@media(hover:none)_and_(pointer:coarse)]:text-base w-full min-h-20 resize-y rounded-[var(--border-radius-small,var(--radius-sm,2px))] border border-[var(--svadmin-input-border-color,transparent)] bg-[var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted)))] data-[variant=outlined]:border-border data-[variant=outlined]:bg-card data-[variant=outlined]:aria-invalid:border-destructive data-[variant=outlined]:aria-invalid:bg-card data-[variant=outlined]:data-[input-state=error]:border-destructive data-[variant=outlined]:data-[input-state=error]:bg-card hover:enabled:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:not-aria-invalid:not-data-[input-state=error]:not-data-[input-state=warning]:bg-[var(--svadmin-input-hover-bg,var(--svadmin-fill-3,var(--accent)))] focus-visible:not-data-[variant=borderless]:not-data-[variant=underlined]:not-aria-invalid:not-data-[input-state=error]:not-data-[input-state=warning]:bg-[var(--svadmin-input-focus-bg,var(--card))] [.layout-clean-flat_&]:rounded-[var(--radius-sm)] [.layout-clean-flat_&]:not-disabled:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:not-aria-invalid:not-data-[input-state=error]:not-data-[input-state=warning]:bg-[var(--svadmin-surface)] [.layout-clean-flat_&]:focus-visible:border-[var(--svadmin-focus-ring)] [.layout-clean-flat[data-theme=default]_&]:rounded-[var(--border-radius-small,2px)] [.layout-clean-flat[data-theme=default]_&]:bg-card [.layout-clean-flat[data-theme=default]_&]:shadow-[var(--svadmin-control-shadow)] [.layout-clean-flat[data-theme=default]_&]:focus-visible:outline-[length:var(--svadmin-focus-width)] [.layout-clean-flat[data-theme=default]_&]:focus-visible:outline-offset-[var(--svadmin-focus-offset)] [.layout-clean-flat[data-theme=default]_&]:focus-visible:outline-ring px-3 py-1 text-[length:var(--svadmin-text-body)] leading-[1.5715] text-foreground placeholder:text-muted-foreground outline-none shadow-none transition-[color,background-color,border-color,box-shadow] duration-[var(--svadmin-duration-1,100ms)] data-[variant=borderless]:border-transparent data-[variant=borderless]:bg-transparent data-[variant=borderless]:shadow-none data-[variant=underlined]:rounded-none data-[variant=underlined]:border-transparent data-[variant=underlined]:border-b-border data-[variant=underlined]:bg-transparent data-[variant=underlined]:shadow-none data-[variant=underlined]:focus-visible:border-b-ring focus-visible:border-ring data-[input-state=focus]:border-ring data-[input-state=selected]:border-ring disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 data-[input-state=disabled]:cursor-not-allowed data-[input-state=disabled]:bg-[var(--svadmin-fill-2,var(--muted))] data-[input-state=disabled]:text-[var(--svadmin-text-4)] data-[input-state=disabled]:opacity-100 aria-invalid:border-transparent aria-invalid:bg-[var(--danger-light-1)] aria-invalid:shadow-none aria-invalid:hover:border-transparent aria-invalid:hover:bg-[var(--danger-light-2)] aria-invalid:hover:shadow-none aria-invalid:focus-visible:border-destructive aria-invalid:focus-visible:bg-card aria-invalid:focus-visible:shadow-none data-[input-state=error]:hover:border-transparent data-[input-state=error]:hover:bg-[var(--danger-light-2)] data-[input-state=error]:focus-visible:border-destructive data-[input-state=error]:focus-visible:bg-card data-[input-state=error]:focus-visible:shadow-none data-[input-state=success]:border-[var(--success,var(--primary))] data-[input-state=warning]:border-transparent data-[input-state=warning]:bg-[var(--warning-light-1)] data-[input-state=warning]:shadow-none data-[input-state=warning]:hover:border-transparent data-[input-state=warning]:hover:bg-[var(--warning-light-2)] data-[input-state=warning]:focus-visible:border-[var(--warning)] data-[input-state=warning]:focus-visible:bg-card data-[input-state=warning]:focus-visible:shadow-none data-[input-state=loading]:cursor-progress data-[input-state=loading]:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--primary)_18%,transparent),transparent)] data-[input-state=loading]:bg-[length:40%_100%] data-[input-state=loading]:bg-no-repeat data-[input-state=loading]:animate-sv-input-loading motion-reduce:data-[input-state=loading]:animate-none enabled:read-only:cursor-default enabled:read-only:border-border enabled:read-only:bg-[var(--svadmin-fill-1)] enabled:read-only:text-foreground in-[.svadmin-textarea-wrapper]:focus-visible:border-transparent in-[.svadmin-textarea-wrapper]:focus-visible:outline-none",
});

const cardRecipeStyles = tv({
  slots: {
    root: "svadmin-card bg-[var(--svadmin-card-bg,var(--card))] border-[var(--svadmin-card-border-color,var(--border))] rounded-[var(--svadmin-card-radius,var(--radius))] shadow-[var(--svadmin-card-shadow,none)] print:shadow-none print:break-inside-avoid forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] flex flex-col gap-4 overflow-hidden rounded-md border border-border bg-card py-[var(--svadmin-card-padding,1rem)] px-0 text-sm text-card-foreground shadow-[var(--svadmin-shadow-surface)] data-[interactive=true]:transition-[border-color,box-shadow] data-[interactive=true]:duration-[var(--svadmin-motion-fast,150ms)] data-[interactive=true]:ease-[var(--svadmin-motion-easing,ease-out)] [.layout-clean-flat_&]:min-w-0 [.layout-clean-flat_&]:rounded-[var(--radius-md)] [.layout-clean-flat_&]:border-[var(--svadmin-border)] [.layout-clean-flat_&]:bg-[var(--svadmin-surface-elevated)] [.layout-clean-flat_&]:text-[var(--svadmin-text)] [.layout-clean-flat_&[data-interactive=true]:hover]:border-[color-mix(in_oklch,var(--primary)_24%,var(--svadmin-border))] [.layout-clean-flat_&[data-interactive=true]:hover]:shadow-[var(--svadmin-surface-hover-shadow)] [.layout-clean-flat[data-theme=default]_&]:rounded-[var(--radius)] [.layout-clean-flat[data-theme=default]_&]:border-border [.layout-clean-flat[data-theme=default]_&]:bg-card [.layout-clean-flat[data-theme=default]_&]:shadow-none [.layout-clean-flat[data-theme=default]_&[data-interactive=true]]:transition-shadow [.layout-clean-flat[data-theme=default]_&[data-interactive=true]:hover]:shadow-[var(--svadmin-surface-hover-shadow)] [.layout-clean-flat_[data-svadmin-content-page]_&]:border-[var(--svadmin-content-border)] [.layout-clean-flat_[data-svadmin-content-page]_&]:rounded-[var(--radius-md)] [.layout-clean-flat_[data-svadmin-content-page]_&]:bg-[var(--svadmin-surface)] [.layout-clean-flat_[data-svadmin-content-page]_&]:shadow-[var(--svadmin-surface-shadow)] [.layout-clean-flat_[data-svadmin-content-page]_&[data-interactive=true]:hover]:border-[color-mix(in_oklch,var(--primary)_24%,var(--svadmin-content-border))] [.layout-clean-flat_[data-svadmin-content-page]_&[data-interactive=true]:hover]:shadow-[var(--svadmin-surface-hover-shadow)] data-[interactive=true]:hover:border-[color-mix(in_oklch,var(--primary)_24%,var(--border))] data-[interactive=true]:hover:shadow-[var(--svadmin-shadow-surface-hover,var(--shadow-surface-hover))] data-[bordered=false]:border-0 data-[bordered=false]:shadow-none data-[size=sm]:gap-3 data-[size=sm]:py-3",
    cover: "svadmin-card__cover overflow-hidden",
    header: "flex flex-row items-center justify-between pb-2",
    title: "svadmin-card-title text-[length:var(--svadmin-text-section)] leading-[1.5] font-medium tracking-normal text-card-foreground in-data-[size=sm]:text-sm [.layout-clean-flat_[data-svadmin-main]_&]:max-w-full [.layout-clean-flat_[data-svadmin-main]_&]:[overflow-wrap:anywhere] [.layout-clean-flat_[data-svadmin-main]_&]:tracking-normal",
    action: "svadmin-card-action col-start-2 row-span-2 row-start-1 self-start justify-self-end",
    body: "svadmin-card-content px-4 in-data-[size=sm]:px-3 [.layout-clean-flat_[data-svadmin-metric-card]_&]:min-h-32",
    loading: "space-y-3 p-6",
  },
  variants: {
    size: {
      default: {},
      sm: { root: "svadmin-card--small gap-3 py-3" },
    },
    hoverable: {
      true: { root: "svadmin-card--hoverable cursor-pointer transition-[box-shadow,border-color] duration-150 ease-out hover:border-ring hover:shadow-[var(--svadmin-shadow-surface-hover)]" },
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
    root: "svadmin-alert relative grid w-full grid-cols-1 items-center gap-y-0.5 rounded-[2px] border border-transparent bg-[var(--primary-light-1)] px-[15px] py-2 text-sm leading-[1.5715] text-foreground has-[>svg]:grid-cols-[1rem_minmax(0,1fr)] has-[>svg]:gap-x-3 [&>svg]:col-start-1 [&>svg]:row-span-2 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-primary [&>:is(.svadmin-alert-title,.svadmin-alert-description,[data-slot=alert-title],[data-slot=alert-description])]:col-start-1 [&>:is(.svadmin-alert-title,.svadmin-alert-description,[data-slot=alert-title],[data-slot=alert-description])]:min-w-0 [&>:is(.svadmin-alert-title,.svadmin-alert-description,[data-slot=alert-title],[data-slot=alert-description])]:[overflow-wrap:anywhere] has-[>svg]:[&>:is(.svadmin-alert-title,.svadmin-alert-description,[data-slot=alert-title],[data-slot=alert-description])]:col-start-2 data-[alert-type=normal]:bg-[var(--svadmin-fill-2,var(--muted))] data-[alert-type=normal]:[&>svg]:text-muted-foreground",
    icon: "svadmin-alert__icon shrink-0",
    title: "svadmin-alert-title col-start-2 min-h-4 overflow-hidden text-ellipsis whitespace-nowrap text-[length:var(--svadmin-text-section)] leading-[1.5] font-medium tracking-normal text-foreground",
    description: "svadmin-alert-description col-start-2 text-sm leading-[1.5715] text-foreground [&_p]:leading-[1.5715]",
    action: "svadmin-alert__action shrink-0 justify-self-end",
  },
  variants: {
    variant: {
      default: { root: "svadmin-alert--default" },
      destructive: { root: "svadmin-alert--destructive border-transparent bg-[var(--danger-light-1)] text-foreground [&>svg]:text-destructive [&_[data-slot=alert-description]]:text-muted-foreground" },
      warning: { root: "svadmin-alert--warning border-transparent bg-[var(--warning-light-1)] text-foreground [&>svg]:text-[var(--warning)]" },
      success: { root: "svadmin-alert--success border-transparent bg-[var(--success-light-1)] text-foreground [&>svg]:text-[var(--success)]" },
    },
    banner: {
      true: { root: "svadmin-alert--banner rounded-none border-x-0 border-t-0 border-b border-border" },
      false: {},
    },
  },
});

const tabsRecipeStyles = tv({
  slots: {
    root: "svadmin-tabs flex gap-2",
    bar: "svadmin-tabs-bar relative flex items-center gap-sv-2",
    list: "svadmin-tabs-list inline-flex h-[var(--svadmin-control-h)] w-fit items-center justify-center gap-1 rounded-lg bg-muted p-[3px] text-muted-foreground [.layout-clean-flat_[data-svadmin-main]_&]:min-w-0 [.layout-clean-flat_[data-svadmin-main]_&]:rounded-[var(--radius-md)] data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-fit data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[variant=capsule]:gap-0 data-[variant=capsule]:rounded-[var(--border-radius-small,2px)] data-[variant=capsule]:bg-[var(--svadmin-fill-2,var(--muted))] data-[variant=capsule]:p-[3px] data-[variant=line]:h-[var(--svadmin-control-h)] data-[variant=line]:w-full data-[variant=line]:gap-0 data-[variant=line]:rounded-none data-[variant=line]:border-b data-[variant=line]:border-border data-[variant=line]:bg-transparent data-[variant=line]:p-0 data-[variant=line]:data-[tab-position=bottom]:border-b-0 data-[variant=line]:data-[tab-position=bottom]:border-t data-[variant=line]:data-[tab-position=bottom]:border-border data-[variant=line]:data-[orientation=vertical]:h-auto data-[variant=line]:data-[orientation=vertical]:w-fit data-[variant=line]:data-[orientation=vertical]:border-b-0 data-[variant=line]:data-[orientation=vertical]:border-e data-[variant=line]:data-[orientation=vertical]:border-border data-[variant=line]:data-[orientation=vertical]:data-[tab-position=right]:border-e-0 data-[variant=line]:data-[orientation=vertical]:data-[tab-position=right]:border-s data-[variant=line]:data-[orientation=vertical]:data-[tab-position=right]:border-border data-[variant=card]:h-auto data-[variant=card]:gap-0 data-[variant=card]:rounded-none data-[variant=card]:border-b data-[variant=card]:border-border data-[variant=card]:bg-transparent data-[variant=card]:p-0 data-[variant=card-gutter]:gap-sv-1 data-[variant=card-gutter]:rounded-none data-[variant=card-gutter]:border-b data-[variant=card-gutter]:border-border data-[variant=card-gutter]:bg-transparent data-[variant=card-gutter]:p-0 data-[variant=text]:gap-sv-2 data-[variant=text]:rounded-none data-[variant=text]:bg-transparent data-[variant=text]:p-0 data-[variant=rounded]:gap-sv-2 data-[variant=rounded]:rounded-full data-[variant=rounded]:bg-transparent data-[variant=rounded]:p-0",
    trigger: "svadmin-tabs-trigger in-[[data-slot=tabs-list][data-variant=line]]:text-[var(--svadmin-tabs-item-color,var(--muted-foreground))] in-[[data-slot=tabs-list][data-variant=line]]:data-[state=active]:text-[var(--svadmin-tabs-item-active-color,var(--primary))] in-[[data-slot=tabs-list][data-variant=line]]:after:bg-[var(--svadmin-tabs-ink-bar-color,var(--primary))]",
    content: "svadmin-tabs-content flex-1 outline-none",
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
      vertical: { bar: "flex-col items-stretch" },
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
    overlay: "svadmin-dialog-overlay fixed inset-0 z-[var(--svadmin-z-index-base,1000)] isolate backdrop-blur-none bg-[var(--svadmin-mask,color-mix(in_srgb,var(--foreground)_60%,transparent))] animate-sv-overlay-enter",
    content: "svadmin-dialog-content bg-[var(--svadmin-modal-bg,var(--card))] rounded-[var(--svadmin-modal-radius,var(--radius-md))] hidden:[display:none] fixed top-1/2 left-1/2 z-[var(--svadmin-z-index-popup,calc(var(--svadmin-z-index-base,1000)+1))] flex w-full -translate-x-1/2 -translate-y-1/2 flex-col gap-0 overflow-hidden rounded-md bg-card p-0 text-foreground max-w-[min(var(--svadmin-modal-width,520px),calc(100%-2rem))] shadow-[var(--svadmin-modal-shadow,var(--svadmin-shadow-overlay,var(--shadow-overlay)))] transition-[opacity,transform] duration-[var(--svadmin-duration-4,250ms)] ease-[var(--svadmin-easing-overshoot,ease)] outline-none animate-sv-dialog-enter forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] motion-reduce:animate-none starting:[&[open]]:opacity-0 starting:[&[open]]:scale-[0.97] [&>:not(form):not([data-slot=dialog-header]):not([data-slot=dialog-footer]):not(.svadmin-dialog-dismiss)]:flex-auto [&>:not(form):not([data-slot=dialog-header]):not([data-slot=dialog-footer]):not(.svadmin-dialog-dismiss)]:min-h-0 [&>:not(form):not([data-slot=dialog-header]):not([data-slot=dialog-footer]):not(.svadmin-dialog-dismiss)]:overflow-x-hidden [&>:not(form):not([data-slot=dialog-header]):not([data-slot=dialog-footer]):not(.svadmin-dialog-dismiss)]:overflow-y-auto [&>:not(form):not([data-slot=dialog-header]):not([data-slot=dialog-footer]):not(.svadmin-dialog-dismiss)]:px-5 [&>:not(form):not([data-slot=dialog-header]):not([data-slot=dialog-footer]):not(.svadmin-dialog-dismiss)]:py-6 data-[loading=true]:[&>:not(form):not([data-slot=dialog-header]):not([data-slot=dialog-footer]):not(.svadmin-dialog-dismiss)]:min-h-18 data-[dialog-size=sm]:max-w-[min(400px,calc(100%-2rem))] data-[dialog-size=md]:max-w-[min(520px,calc(100%-2rem))] data-[dialog-size=lg]:max-w-[min(720px,calc(100%-2rem))] data-[draggable=true]:[&_[data-slot=dialog-header]]:cursor-move data-[draggable=true]:[&_[data-slot=dialog-header]]:select-none data-[align-center=false]:not-data-[fullscreen=true]:top-[var(--svadmin-modal-top,100px)] data-[align-center=false]:not-data-[fullscreen=true]:-translate-x-1/2 data-[align-center=false]:not-data-[fullscreen=true]:translate-y-0 data-[state=closed]:opacity-0 data-[state=closed]:-translate-x-1/2 data-[state=closed]:-translate-y-1/2 data-[state=closed]:scale-[0.98] data-[align-center=false]:not-data-[fullscreen=true]:data-[state=closed]:translate-y-0 data-[fullscreen=true]:top-0 data-[fullscreen=true]:start-0 data-[fullscreen=true]:h-screen data-[fullscreen=true]:max-h-screen data-[fullscreen=true]:w-screen data-[fullscreen=true]:max-w-[100vw] data-[fullscreen=true]:rounded-none data-[fullscreen=true]:transform-none data-[simple=true]:max-w-[min(var(--svadmin-modal-simple-width,464px),calc(100%-2rem))] data-[simple=true]:p-[var(--svadmin-space-5)] data-[simple=true]:[&_.svadmin-dialog-header]:border-0 data-[simple=true]:[&_.svadmin-dialog-header]:px-0 data-[simple=true]:[&_.svadmin-dialog-footer]:border-0 data-[simple=true]:[&_.svadmin-dialog-footer]:px-0",
    loading: "svadmin-dialog-loading absolute inset-0 z-10 flex items-center justify-center bg-background/70",
    fullscreen: "svadmin-dialog-fullscreen absolute top-2 end-10",
    close: "svadmin-dialog-dismiss absolute top-[10px] end-[12px]",
  },
});

const sheetRecipeStyles = tv({
  slots: {
    overlay: "svadmin-sheet-overlay fixed inset-0 z-[var(--svadmin-z-index-base,1000)] isolate backdrop-blur-none in-data-[svadmin-overlay-blur=on]:backdrop-blur-[4px] bg-[var(--svadmin-mask,color-mix(in_srgb,var(--foreground)_60%,transparent))] animate-sv-overlay-enter",
    panel: "svadmin-sheet-panel bg-[var(--svadmin-drawer-bg,var(--card))] shadow-[var(--svadmin-drawer-shadow,var(--shadow-overlay))] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] hidden:[display:none] fixed z-[var(--svadmin-z-index-popup,calc(var(--svadmin-z-index-base,1000)+1))] box-border flex h-full w-3/4 max-w-sm flex-col gap-0 bg-card p-0 text-foreground data-[side=right]:inset-y-0 data-[side=right]:end-0 data-[side=right]:start-auto data-[side=right]:border-s data-[side=right]:border-border data-[side=left]:inset-y-0 data-[side=left]:start-0 data-[side=left]:end-auto data-[side=left]:border-e data-[side=left]:border-border data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:bottom-auto data-[side=top]:h-auto data-[side=top]:max-h-[85vh] data-[side=top]:w-full data-[side=top]:max-w-full data-[side=top]:border-b data-[side=top]:border-border data-[side=bottom]:inset-x-0 data-[side=bottom]:top-auto data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:max-h-[85vh] data-[side=bottom]:w-full data-[side=bottom]:max-w-full data-[side=bottom]:border-t data-[side=bottom]:border-border shadow-[var(--svadmin-shadow-overlay)] transition-[transform,opacity] duration-[var(--svadmin-motion-normal,220ms)] ease-[var(--svadmin-motion-easing,cubic-bezier(0.16,1,0.3,1))] data-[side=right]:data-[push-depth=1]:-translate-x-45 data-[side=right]:data-[push-depth=2]:-translate-x-90 data-[side=left]:data-[push-depth=1]:translate-x-45 data-[side=left]:data-[push-depth=2]:translate-x-90 data-[side=top]:data-[push-depth=1]:translate-y-24 data-[side=bottom]:data-[push-depth=1]:-translate-y-24 data-[state=open]:data-[side=right]:animate-sv-sheet-enter-right data-[state=open]:data-[side=left]:animate-sv-sheet-enter-left data-[state=open]:data-[side=top]:animate-sv-sheet-enter-top data-[state=open]:data-[side=bottom]:animate-sv-sheet-enter-bottom data-[state=closed]:opacity-0 data-[state=closed]:pointer-events-none motion-reduce:transition-none motion-reduce:animate-none",
    content: "svadmin-sheet-content flex flex-1 min-h-0 flex-col gap-0 p-0 shadow-[var(--svadmin-shadow-overlay,var(--shadow-overlay))] [&>:not(.svadmin-sheet-header):not(.svadmin-sheet-footer)]:px-[var(--svadmin-space-4)] [&>:not(.svadmin-sheet-header):not(.svadmin-sheet-footer)]:py-[var(--svadmin-space-3)]",
    resizeHandle: "svadmin-sheet-resize-handle absolute z-5 touch-none in-data-[side=right]:inset-y-0 in-data-[side=right]:start-0 in-data-[side=right]:w-1.5 in-data-[side=right]:cursor-col-resize in-data-[side=left]:inset-y-0 in-data-[side=left]:end-0 in-data-[side=left]:w-1.5 in-data-[side=left]:cursor-col-resize in-data-[side=top]:inset-x-0 in-data-[side=top]:bottom-0 in-data-[side=top]:h-1.5 in-data-[side=top]:cursor-row-resize in-data-[side=bottom]:inset-x-0 in-data-[side=bottom]:top-0 in-data-[side=bottom]:h-1.5 in-data-[side=bottom]:cursor-row-resize",
    loading: "absolute inset-0 z-20 flex items-center justify-center bg-background/70",
    close: "svadmin-sheet-close absolute top-[14px] end-4 cursor-pointer rounded-xs border-0 bg-transparent p-1 text-inherit opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)]",
  },
});

const inputRecipeStyles = tv({
  slots: {
    wrapper: "svadmin-input-wrapper group/input-wrap inline-flex h-[var(--svadmin-control-h)] [.layout-clean-flat_&]:not-data-[size=mini]:not-data-[size=compact]:not-data-[size=sm]:not-data-[size=lg]:h-[var(--svadmin-input-height,var(--svadmin-control-h))] w-full min-w-0 items-center rounded-[var(--border-radius-small,var(--radius-sm,2px))] border border-[var(--svadmin-input-border-color,transparent)] bg-[var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted)))] px-3 text-sm text-foreground outline-none shadow-none transition-[border-color,box-shadow,background-color] duration-[var(--svadmin-duration-1,100ms)] ease-[var(--svadmin-easing-standard,ease)] focus-within:border-ring focus-within:outline-none focus-within:not-data-[variant=borderless]:not-data-[variant=underlined]:not-data-[input-state=error]:not-data-[input-state=warning]:bg-[var(--svadmin-input-focus-bg,var(--card))] data-[variant=outlined]:border-border data-[variant=outlined]:bg-card data-[variant=outlined]:data-[input-state=error]:border-destructive data-[variant=outlined]:data-[input-state=error]:bg-card data-[variant=outlined]:has-[.svadmin-input[aria-invalid=true]]:border-destructive data-[variant=outlined]:has-[.svadmin-input[aria-invalid=true]]:bg-card data-[size=mini]:h-[var(--svadmin-control-h-mini)] data-[size=mini]:px-2 data-[size=mini]:text-xs data-[size=lg]:h-[var(--svadmin-control-h-lg)] data-[size=lg]:px-4 data-[size=lg]:text-sm focus-within:data-[input-state=error]:border-destructive focus-within:data-[input-state=error]:bg-background focus-within:has-[.svadmin-input[aria-invalid=true]]:border-destructive focus-within:has-[.svadmin-input[aria-invalid=true]]:bg-background focus-within:data-[input-state=warning]:border-[var(--warning)] focus-within:data-[input-state=warning]:bg-background has-[.svadmin-input:disabled]:cursor-not-allowed has-[.svadmin-input:disabled]:bg-[var(--svadmin-fill-2,var(--muted))] data-[input-state=disabled]:cursor-not-allowed data-[input-state=disabled]:bg-[var(--svadmin-fill-2,var(--muted))] data-[variant=borderless]:border-transparent data-[variant=borderless]:bg-transparent data-[variant=borderless]:shadow-none data-[variant=underlined]:rounded-none data-[variant=underlined]:border-transparent data-[variant=underlined]:border-b-border data-[variant=underlined]:bg-transparent data-[variant=underlined]:shadow-none data-[variant=underlined]:focus-within:border-b-ring data-[size=compact]:h-[var(--svadmin-control-h-sm)] data-[size=compact]:px-3 data-[size=compact]:text-sm data-[size=sm]:h-[var(--svadmin-control-h-sm)] data-[size=sm]:px-3 data-[size=sm]:text-sm [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:min-h-[var(--svadmin-control-h-sm)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:min-h-[calc(var(--svadmin-control-h)+0.25rem)] has-[.svadmin-input:not([data-input-type=file]):enabled:read-only]:border-border has-[.svadmin-input:not([data-input-type=file]):enabled:read-only]:bg-[var(--svadmin-fill-1)] has-[.svadmin-input:not([data-input-type=file]):enabled:read-only]:text-foreground [.layout-clean-flat_&]:has-[.svadmin-input:not([data-input-type=file]):enabled:read-only]:border-border [.layout-clean-flat_&]:has-[.svadmin-input:not([data-input-type=file]):enabled:read-only]:bg-[var(--svadmin-fill-1)] [.layout-clean-flat_&]:has-[.svadmin-input:not([data-input-type=file]):enabled:read-only]:text-foreground data-[has-addon-before=true]:ps-0 data-[has-addon-before=true]:overflow-hidden data-[has-addon-after=true]:pe-0 data-[has-addon-after=true]:overflow-hidden data-[input-state=error]:border-transparent data-[input-state=error]:bg-[var(--danger-light-1)] data-[input-state=error]:shadow-none data-[input-state=error]:hover:border-transparent data-[input-state=error]:hover:bg-[var(--danger-light-2)] has-[.svadmin-input[aria-invalid=true]]:border-transparent has-[.svadmin-input[aria-invalid=true]]:bg-[var(--danger-light-1)] has-[.svadmin-input[aria-invalid=true]]:shadow-none has-[.svadmin-input[aria-invalid=true]]:hover:border-transparent has-[.svadmin-input[aria-invalid=true]]:hover:bg-[var(--danger-light-2)] data-[input-state=warning]:border-transparent data-[input-state=warning]:bg-[var(--warning-light-1)] data-[input-state=warning]:shadow-none data-[input-state=warning]:hover:border-transparent data-[input-state=warning]:hover:bg-[var(--warning-light-2)] data-[input-state=success]:border-[var(--success,var(--primary))]",
    input: "svadmin-input max-md:[@media(hover:none)_and_(pointer:coarse)]:not-data-[input-type=file]:text-base not-data-[input-type=file]:max-md:[@media(hover:none)_and_(pointer:coarse)]:text-base w-full min-w-0 rounded-[var(--border-radius-small,var(--radius-sm,2px))] text-foreground placeholder:text-muted-foreground outline-none focus-visible:outline-none shadow-none transition-[border-color,box-shadow,background-color] duration-[var(--svadmin-duration-1,100ms)] ease-[var(--svadmin-easing-standard,ease)] focus-visible:border-ring hover:enabled:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:not-aria-invalid:not-data-[input-state=error]:not-data-[input-state=warning]:bg-[var(--svadmin-input-hover-bg,var(--svadmin-fill-3,var(--accent)))] focus-visible:not-data-[variant=borderless]:not-data-[variant=underlined]:not-aria-invalid:not-data-[input-state=error]:not-data-[input-state=warning]:bg-[var(--svadmin-input-focus-bg,var(--card))] data-[variant=outlined]:border-border data-[variant=outlined]:bg-card [.layout-clean-flat_&]:not-disabled:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:bg-[var(--svadmin-surface)] [.layout-clean-flat[data-theme=default]_&]:rounded-[var(--border-radius-small,2px)] [.layout-clean-flat[data-theme=default]_&]:bg-card [.layout-clean-flat[data-theme=default]_&]:shadow-[var(--svadmin-control-shadow)] [.layout-clean-flat[data-theme=default]_&]:focus-visible:outline-[length:var(--svadmin-focus-width)] [.layout-clean-flat[data-theme=default]_&]:focus-visible:outline-offset-[var(--svadmin-focus-offset)] [.layout-clean-flat[data-theme=default]_&]:focus-visible:outline-ring not-data-[input-type=file]:data-[input-state=focus]:border-ring not-data-[input-type=file]:data-[input-state=selected]:border-ring not-data-[input-type=file]:disabled:cursor-not-allowed not-data-[input-type=file]:disabled:bg-[var(--svadmin-fill-2,var(--muted))] not-data-[input-type=file]:disabled:text-[var(--svadmin-text-4)] not-data-[input-type=file]:disabled:opacity-100 not-data-[input-type=file]:data-[input-state=disabled]:cursor-not-allowed not-data-[input-type=file]:data-[input-state=disabled]:bg-[var(--svadmin-fill-2,var(--muted))] not-data-[input-type=file]:data-[input-state=disabled]:text-[var(--svadmin-text-4)] not-data-[input-type=file]:data-[input-state=disabled]:opacity-100 data-[variant=borderless]:border-transparent data-[variant=borderless]:bg-transparent data-[variant=borderless]:shadow-none data-[variant=underlined]:rounded-none data-[variant=underlined]:border-transparent data-[variant=underlined]:border-b-border data-[variant=underlined]:bg-transparent data-[variant=underlined]:shadow-none data-[variant=underlined]:focus-visible:border-b-ring not-data-[input-type=file]:px-3 not-data-[input-type=file]:text-sm not-data-[input-type=file]:data-[size=mini]:h-[var(--svadmin-control-h-mini)] not-data-[input-type=file]:data-[size=mini]:px-2 not-data-[input-type=file]:data-[size=mini]:text-xs not-data-[input-type=file]:data-[size=compact]:h-[var(--svadmin-control-h-sm)] not-data-[input-type=file]:data-[size=compact]:px-3 not-data-[input-type=file]:data-[size=compact]:text-sm not-data-[input-type=file]:data-[size=lg]:h-[var(--svadmin-control-h-lg)] not-data-[input-type=file]:data-[size=lg]:px-4 not-data-[input-type=file]:data-[size=lg]:text-sm [.layout-clean-flat_[data-svadmin-table-toolbar]_&]:h-[var(--svadmin-control-h)] [.layout-clean-flat_[data-svadmin-table-toolbar]_&]:bg-[var(--svadmin-surface-muted)] [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:min-h-[var(--svadmin-control-h-sm)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:min-h-[calc(var(--svadmin-control-h)+0.25rem)]",
    prefix: "svadmin-input-prefix me-3 inline-flex shrink-0 select-none items-center whitespace-nowrap text-muted-foreground [&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)]",
    suffix: "svadmin-input-suffix ms-3 inline-flex shrink-0 select-none items-center whitespace-nowrap text-muted-foreground [&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)]",
    addonBefore: "svadmin-input-addon-before me-0 inline-flex h-full shrink-0 items-center border-0 rounded-none bg-[var(--svadmin-fill-3,var(--muted))] px-3 text-[length:var(--svadmin-text-body)] whitespace-nowrap text-muted-foreground",
    addonAfter: "svadmin-input-addon-after ms-0 inline-flex h-full shrink-0 items-center border-0 rounded-none bg-[var(--svadmin-fill-3,var(--muted))] px-3 text-[length:var(--svadmin-text-body)] whitespace-nowrap text-muted-foreground",
    count: "svadmin-input-count px-2 text-[11px] tabular-nums text-muted-foreground data-[limit-state=error]:text-destructive",
  },
  variants: {
    wrapped: {
      true: { input: "h-full border-0 bg-transparent p-0 shadow-none focus-visible:border-transparent focus-visible:outline-none aria-invalid:border-transparent aria-invalid:bg-transparent aria-invalid:shadow-none data-[input-state=error]:border-transparent data-[input-state=error]:bg-transparent data-[input-state=error]:shadow-none data-[input-state=warning]:border-transparent data-[input-state=warning]:bg-transparent data-[input-state=warning]:shadow-none" },
      false: { input: "not-data-[variant=borderless]:not-data-[variant=underlined]:rounded-[var(--svadmin-input-radius,var(--border-radius-small,2px))] [.layout-clean-flat_&]:not-data-[size=mini]:not-data-[size=compact]:not-data-[size=sm]:not-data-[size=lg]:h-[var(--svadmin-input-height,var(--svadmin-control-h))] not-data-[input-type=file]:border not-data-[input-type=file]:border-[var(--svadmin-input-border-color,transparent)] not-data-[input-type=file]:bg-[var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted)))] not-data-[input-type=file]:aria-invalid:border-transparent not-data-[input-type=file]:aria-invalid:bg-[var(--danger-light-1)] not-data-[input-type=file]:aria-invalid:shadow-none not-data-[input-type=file]:aria-invalid:hover:border-transparent not-data-[input-type=file]:aria-invalid:hover:bg-[var(--danger-light-2)] not-data-[input-type=file]:aria-invalid:hover:shadow-none not-data-[input-type=file]:aria-invalid:focus-visible:border-destructive not-data-[input-type=file]:aria-invalid:focus-visible:bg-card not-data-[input-type=file]:aria-invalid:focus-visible:shadow-none not-data-[input-type=file]:data-[input-state=success]:border-[var(--success,var(--primary))] not-data-[input-type=file]:data-[input-state=error]:border-transparent not-data-[input-type=file]:data-[input-state=error]:bg-[var(--danger-light-1)] not-data-[input-type=file]:data-[input-state=error]:shadow-none not-data-[input-type=file]:data-[input-state=error]:hover:border-transparent not-data-[input-type=file]:data-[input-state=error]:hover:bg-[var(--danger-light-2)] not-data-[input-type=file]:data-[input-state=error]:focus-visible:border-destructive not-data-[input-type=file]:data-[input-state=error]:focus-visible:bg-card not-data-[input-type=file]:data-[input-state=error]:focus-visible:shadow-none not-data-[input-type=file]:data-[input-state=warning]:border-transparent not-data-[input-type=file]:data-[input-state=warning]:bg-[var(--warning-light-1)] not-data-[input-type=file]:data-[input-state=warning]:shadow-none not-data-[input-type=file]:data-[input-state=warning]:hover:border-transparent not-data-[input-type=file]:data-[input-state=warning]:hover:bg-[var(--warning-light-2)] not-data-[input-type=file]:data-[input-state=warning]:focus-visible:border-[var(--warning)] not-data-[input-type=file]:data-[input-state=warning]:focus-visible:bg-card not-data-[input-type=file]:data-[input-state=warning]:focus-visible:shadow-none not-data-[input-type=file]:data-[input-state=loading]:cursor-progress not-data-[input-type=file]:data-[input-state=loading]:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--primary)_18%,transparent),transparent)] not-data-[input-type=file]:data-[input-state=loading]:bg-[length:40%_100%] not-data-[input-type=file]:data-[input-state=loading]:bg-no-repeat not-data-[input-type=file]:data-[input-state=loading]:animate-sv-input-loading not-data-[input-type=file]:motion-reduce:data-[input-state=loading]:animate-none not-data-[input-type=file]:enabled:read-only:cursor-default not-data-[input-type=file]:enabled:read-only:border-border not-data-[input-type=file]:enabled:read-only:bg-[var(--svadmin-fill-1)] not-data-[input-type=file]:enabled:read-only:text-foreground" },
    },
  },
  defaultVariants: { wrapped: false },
});

const selectRecipeStyles = tv({
  slots: {
    root: "svadmin-select [.layout-clean-flat_&]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:enabled:not-aria-disabled:hover:bg-[var(--svadmin-select-hover-bg,var(--svadmin-fill-3,var(--border)))] max-md:[@media(hover:none)_and_(pointer:coarse)]:text-base w-full appearance-none rounded-[var(--svadmin-select-radius,var(--radius-sm))] border border-[var(--svadmin-select-border-color,var(--svadmin-input-border-color,transparent))] bg-[var(--svadmin-select-bg,var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted))))] bg-[image:url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%2716%27%20height=%2716%27%20viewBox=%270%200%2024%2024%27%20fill=%27none%27%20stroke=%27%234E5969%27%20stroke-width=%272%27%20stroke-linecap=%27round%27%20stroke-linejoin=%27round%27%3E%3Cpath%20d=%27m6%209%206%206%206-6%27/%3E%3C/svg%3E)] dark:bg-[image:url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%2716%27%20height=%2716%27%20viewBox=%270%200%2024%2024%27%20fill=%27none%27%20stroke=%27%23C9CDD4%27%20stroke-width=%272%27%20stroke-linecap=%27round%27%20stroke-linejoin=%27round%27%3E%3Cpath%20d=%27m6%209%206%206%206-6%27/%3E%3C/svg%3E)] [.svadmin-theme-dark_&]:bg-[image:url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%2716%27%20height=%2716%27%20viewBox=%270%200%2024%2024%27%20fill=%27none%27%20stroke=%27%23C9CDD4%27%20stroke-width=%272%27%20stroke-linecap=%27round%27%20stroke-linejoin=%27round%27%3E%3Cpath%20d=%27m6%209%206%206%206-6%27/%3E%3C/svg%3E)] bg-no-repeat bg-[position:right_0.625rem_center] bg-[length:1rem_1rem] py-1 ps-3 pe-8 text-[length:var(--svadmin-text-body,0.875rem)] leading-tight text-foreground outline-none shadow-none transition-[border-color,background-color,box-shadow] duration-[var(--svadmin-duration-1,100ms)] ease-[var(--svadmin-easing-standard,ease)] data-[variant=outlined]:border-border data-[variant=outlined]:bg-card data-[variant=outlined]:aria-invalid:border-destructive data-[variant=outlined]:aria-invalid:bg-card data-[status=warning]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:border-transparent data-[status=warning]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:bg-[var(--warning-light-1)] data-[status=warning]:focus-visible:border-[var(--warning)] data-[status=warning]:focus-visible:bg-card [.layout-clean-flat[data-theme=default]_&]:rounded-[var(--border-radius-small,2px)] [.layout-clean-flat[data-theme=default]_&]:bg-card [.layout-clean-flat[data-theme=default]_&]:shadow-[var(--svadmin-control-shadow)] [.layout-clean-flat[data-theme=default]_&]:focus-visible:outline-[length:var(--svadmin-focus-width)] [.layout-clean-flat[data-theme=default]_&]:focus-visible:outline-offset-[var(--svadmin-focus-offset)] [.layout-clean-flat[data-theme=default]_&]:focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 data-[size=mini]:h-[var(--svadmin-control-h-mini)] data-[size=mini]:py-0 data-[size=mini]:ps-2 data-[size=mini]:pe-6 data-[size=mini]:text-xs data-[size=mini]:bg-[position:right_0.375rem_center] data-[size=mini]:bg-[length:0.75rem_0.75rem] data-[size=small]:h-[var(--svadmin-control-h-sm)] data-[size=small]:py-1 data-[size=small]:ps-2 data-[size=small]:pe-6 data-[size=small]:text-xs data-[size=small]:bg-[position:right_0.375rem_center] data-[size=small]:bg-[length:0.875rem_0.875rem] data-[size=compact]:h-[var(--svadmin-control-h-sm)] data-[size=compact]:py-1 data-[size=compact]:ps-2 data-[size=compact]:pe-6 data-[size=compact]:text-xs data-[size=compact]:bg-[position:right_0.375rem_center] data-[size=compact]:bg-[length:0.875rem_0.875rem] data-[size=large]:h-[var(--svadmin-control-h-lg)] data-[variant=borderless]:border-transparent data-[variant=borderless]:bg-transparent data-[variant=borderless]:shadow-none data-[variant=underlined]:rounded-none data-[variant=underlined]:border-transparent data-[variant=underlined]:border-b-border data-[variant=underlined]:bg-transparent data-[variant=underlined]:shadow-none data-[variant=underlined]:focus-visible:border-b-ring [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:min-h-[var(--svadmin-control-h-sm)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:min-h-[calc(var(--svadmin-control-h)+0.25rem)] focus:border-[var(--svadmin-input-active-border-color,var(--ring))] focus:bg-[var(--svadmin-input-active-bg,var(--card))] focus-visible:border-[var(--svadmin-input-active-border-color,var(--ring))] focus-visible:bg-[var(--svadmin-input-active-bg,var(--card))] rtl:bg-[position:left_0.625rem_center] rtl:data-[size=mini]:bg-[position:left_0.375rem_center] rtl:data-[size=small]:bg-[position:left_0.375rem_center] rtl:data-[size=compact]:bg-[position:left_0.375rem_center] hover:enabled:bg-[var(--svadmin-input-hover-bg,var(--svadmin-fill-3,var(--border)))] aria-invalid:border-transparent aria-invalid:bg-[var(--danger-light-1)] aria-invalid:shadow-none aria-invalid:hover:border-transparent aria-invalid:hover:bg-[var(--danger-light-2)] aria-invalid:hover:shadow-none aria-invalid:focus-visible:border-destructive aria-invalid:focus-visible:bg-card aria-invalid:focus-visible:shadow-none data-[select-type=borderless]:border-transparent data-[select-type=borderless]:bg-transparent data-[select-type=borderless]:shadow-none data-[select-type=borderless]:hover:enabled:bg-[var(--svadmin-fill-2,var(--muted))] data-[select-type=borderless]:disabled:bg-[var(--svadmin-fill-2,var(--muted))]",
  },
});

const contentPageRecipeStyles = tv({
  slots: { root: `${semantic.page} svadmin-content-page min-w-0 space-y-sv-5 max-md:[.layout-clean-flat_&]:w-full max-md:[.layout-clean-flat[data-theme=default]_&]:pt-[var(--svadmin-space-4)] max-md:[.layout-clean-flat[data-theme=default]_&]:pb-[calc(var(--svadmin-space-4)*2)] [.layout-clean-flat[data-theme=default]_&]:pt-[var(--svadmin-space-6)] [.layout-clean-flat[data-theme=default]_&]:pb-[calc(var(--svadmin-space-6)*2)] [.layout-clean-flat_&]:isolate [.layout-clean-flat_&]:[&>:is(div,.flex,.relative):first-child]:min-w-0 [.layout-clean-flat_&]:[&_:is(h1,h2)]:leading-[1.2] [.layout-clean-flat_&]:[&_:is(h1,h2)]:tracking-normal [.layout-clean-flat_&]:[&_table]:min-w-0 [.layout-clean-flat_&]:[&_:is(th,td)]:[overflow-wrap:break-word]` },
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
    root: "svadmin-content-header space-y-sv-3 [.layout-clean-flat_&]:rounded-none [.layout-clean-flat_&]:border-t-0 [.layout-clean-flat_&]:border-x-0 [.layout-clean-flat_&]:bg-transparent [.layout-clean-flat_&]:px-0",
    breadcrumbs: `${semantic.group} text-sv-caption text-muted-foreground`,
    currentCrumb: "text-foreground",
    row: "flex flex-col gap-sv-5 sm:flex-row sm:items-start sm:justify-between",
    heading: "min-w-0 space-y-sv-1",
    eyebrow: "text-sv-caption font-medium text-muted-foreground",
    title: "text-sv-title font-semibold leading-sv-tight text-foreground [.layout-clean-flat_&]:tracking-normal",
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
    root: "svadmin-metric-block min-w-0 rounded-lg border border-border bg-card p-4 shadow-sm max-md:[.layout-clean-flat[data-theme=default]_&]:min-h-[6.25rem] [.layout-clean-flat_[data-svadmin-content-page]_&]:border-(--svadmin-border) [.layout-clean-flat_[data-svadmin-content-page]_&]:bg-(--svadmin-surface) [.layout-clean-flat_[data-svadmin-content-page]_&]:[box-shadow:var(--svadmin-surface-shadow)]",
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
    root: "flex flex-wrap items-center justify-between gap-sv-3 border-b border-border py-sv-3 [.layout-clean-flat_&]:rounded-none [.layout-clean-flat_&]:border-0 [.layout-clean-flat_&]:border-b [.layout-clean-flat_&]:border-[var(--svadmin-border)] [.layout-clean-flat_&]:bg-transparent [.layout-clean-flat_&]:px-0 [.layout-clean-flat_&]:shadow-none [.layout-clean-flat[data-theme=default]_&]:border-border",
    leading: "flex min-w-0 flex-[1_1_var(--svadmin-chrome-basis)] flex-wrap items-center gap-sv-2",
    trailing: "ms-auto flex min-w-0 flex-wrap items-center gap-sv-2",
  },
});

const productWorkspaceRecipeStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-sv-4",
    summary: "min-w-0",
    columns: "grid min-w-0 grid-cols-1 items-start gap-sv-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,var(--workspace-secondary-width,22rem))]",
    primary: "min-w-0 lg:order-1",
    secondary: "flex min-w-0 flex-col gap-sv-4 lg:order-2",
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
  slots: {
    root: "svadmin-product-status [&[data-slot=badge]]:whitespace-nowrap [&[data-slot=badge]]:border-[var(--svadmin-status-color,var(--muted-foreground))] [&[data-slot=badge]]:bg-muted [&[data-slot=badge]]:text-foreground supports-[color:color-mix(in_oklab,black,white)]:[&[data-slot=badge]]:border-[color-mix(in_oklab,var(--svadmin-status-color,var(--muted-foreground))_25%,var(--card))] supports-[color:color-mix(in_oklab,black,white)]:[&[data-slot=badge]]:[background:color-mix(in_oklab,var(--svadmin-status-color,var(--muted-foreground))_10%,var(--card))] supports-[color:color-mix(in_oklab,black,white)]:[&[data-slot=badge]]:text-[color-mix(in_oklab,var(--svadmin-status-color,var(--muted-foreground))_35%,var(--foreground))]",
  },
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
    root: "svadmin-steps flex",
    item: "svadmin-steps__item min-w-0",
    action: "svadmin-steps__action min-w-0",
    indicator: "svadmin-steps__indicator shrink-0 in-[.svadmin-steps:not([data-size=small],[data-size=mini],[data-type=dot],[data-type=inline])]:size-[var(--svadmin-steps-icon-size,1.75rem)] in-[.svadmin-steps__item[data-status=process]]:bg-[var(--svadmin-steps-process-bg,var(--primary))] in-[.svadmin-steps__item[data-status=finish]]:bg-[var(--svadmin-steps-finish-bg,var(--primary-light-1,var(--accent)))]",
    title: "svadmin-steps__title text-foreground",
    description: "svadmin-steps__description text-muted-foreground",
    connector: "svadmin-steps__connector bg-[var(--svadmin-steps-connector-color,var(--border))]",
  },
  variants: {
    lineless: { true: { root: "svadmin-steps--lineless" }, false: {} },
  },
  defaultVariants: { lineless: false },
});

const collapseRecipeStyles = tv({
  slots: {
    root: "svadmin-collapse box-border [&:not(.svadmin-collapse--borderless)]:bg-[var(--svadmin-collapse-bg,var(--card))] [&:not(.svadmin-collapse--borderless)]:border-[var(--svadmin-collapse-border-color,var(--border))]",
    item: "svadmin-collapse__item box-border [&+.svadmin-collapse__item]:border-t-[var(--svadmin-collapse-border-color,var(--border))]",
    header: "svadmin-collapse-item__header box-border in-[.svadmin-collapse:not(.svadmin-collapse--borderless)]:bg-[var(--svadmin-collapse-header-bg,var(--card))]",
    trigger: "svadmin-collapse__trigger box-border enabled:hover:bg-[var(--svadmin-collapse-header-hover-bg,var(--svadmin-fill-2,var(--muted)))]",
    icon: "svadmin-collapse__icon text-muted-foreground",
    content: "svadmin-collapse__content box-border data-[state=open]:border-t-[var(--svadmin-collapse-border-color,var(--border))]",
    body: "svadmin-collapse__content-inner min-h-0",
  },
  variants: {
    bordered: { true: {}, false: { root: "svadmin-collapse--borderless" } },
    ghost: { true: { root: "svadmin-collapse--borderless svadmin-collapse--ghost" }, false: {} },
    split: { true: { root: "svadmin-collapse--split" }, false: {} },
  },
  defaultVariants: { bordered: true, ghost: false, split: false },
});

const timelineRecipeStyles = tv({
  slots: {
    root: "svadmin-timeline list-none",
    item: "svadmin-timeline__item relative not-last:before:border-[var(--timeline-item-line-color,var(--svadmin-timeline-line-color,var(--border)))]",
    dot: "svadmin-timeline__marker bg-[var(--timeline-dot-color,var(--svadmin-timeline-dot-color,var(--primary)))]",
    content: "svadmin-timeline__content min-w-0",
    time: "svadmin-timeline__time text-muted-foreground",
    title: "svadmin-timeline__title text-foreground",
    description: "svadmin-timeline__description text-muted-foreground",
  },
});

const treeRecipeStyles = tv({
  slots: {
    root: "svadmin-tree m-0 list-none p-0 text-foreground [&_.svadmin-tree]:ms-[22px]",
    row: "svadmin-tree__row relative [&:not(.is-disabled):hover]:bg-[var(--svadmin-tree-node-hover-bg,var(--svadmin-fill-2,var(--muted)))] [&.is-selected]:bg-[var(--svadmin-tree-node-selected-bg,var(--svadmin-fill-2,var(--muted)))] [&.is-selected]:text-[var(--svadmin-tree-node-selected-color,var(--primary))]",
    indent: "svadmin-tree__indent min-h-[var(--svadmin-tree-node-height,2rem)]",
    switcher: "svadmin-tree__switcher shrink-0",
    item: "svadmin-tree__item min-w-0",
    label: "svadmin-tree__label min-w-0",
    empty: "svadmin-tree__empty text-muted-foreground",
  },
  variants: {
    showLine: { true: { root: "svadmin-tree--lines" }, false: {} },
  },
  defaultVariants: { showLine: false },
});

const datePickerRecipeStyles = tv({
  slots: {
    root: "svadmin-date-picker relative flex w-full min-w-0 items-center gap-1",
    trigger: "svadmin-date-picker__trigger [.layout-clean-flat_&]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:not-data-[invalid=true]:enabled:bg-[var(--svadmin-date-picker-trigger-bg,var(--svadmin-fill-2,var(--muted)))] [.layout-clean-flat_&]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:not-data-[invalid=true]:enabled:hover:bg-[var(--svadmin-date-picker-trigger-hover-bg,var(--svadmin-fill-3,var(--border)))] [&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)] data-[variant=borderless]:border-transparent data-[variant=borderless]:bg-transparent data-[variant=borderless]:shadow-none data-[variant=underlined]:rounded-none data-[variant=underlined]:border-transparent data-[variant=underlined]:border-b-border data-[variant=underlined]:bg-transparent data-[variant=underlined]:shadow-none data-[variant=underlined]:focus-visible:border-b-ring flex w-full cursor-pointer items-center justify-between border border-[var(--svadmin-input-border-color,transparent)] rounded-[var(--svadmin-date-picker-trigger-radius,var(--border-radius-small,2px))] bg-[var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted)))] px-3 text-start text-[length:var(--svadmin-text-body)] leading-[1.5715] text-foreground min-h-[var(--svadmin-control-h)] [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:min-h-[var(--svadmin-control-h-sm)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:min-h-[calc(var(--svadmin-control-h)+0.25rem)] hover:not(:disabled):not([data-disabled=true]):not([data-variant=outlined]):not([data-variant=borderless]):not([data-variant=underlined]):bg-[var(--svadmin-input-hover-bg,var(--svadmin-fill-3,var(--border)))] data-[variant=outlined]:border-border data-[variant=outlined]:bg-card focus-visible:border-ring focus-visible:bg-[var(--svadmin-input-focus-bg,var(--card))] focus-visible:[outline:var(--svadmin-input-focus-ring-width,0px)_solid_var(--ring)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] disabled:cursor-not-allowed disabled:opacity-100 disabled:border-transparent disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-100 data-[disabled=true]:border-transparent data-[disabled=true]:bg-[var(--svadmin-fill-2,var(--muted))] data-[disabled=true]:text-[var(--svadmin-text-4)] data-[size=mini]:min-h-[var(--svadmin-control-h-mini)] data-[size=mini]:px-2 data-[size=mini]:text-[length:var(--svadmin-text-caption)] data-[size=small]:min-h-[var(--svadmin-control-h-sm)] data-[size=small]:px-2.5 data-[size=compact]:min-h-[var(--svadmin-control-h-sm)] data-[size=compact]:px-2.5 data-[size=large]:min-h-[var(--svadmin-control-h-lg)] data-[size=large]:px-3.5 data-[size=lg]:min-h-[var(--svadmin-control-h-lg)] data-[size=lg]:px-3.5 data-[status=success]:border-[var(--success)] enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=error]:border-transparent enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=error]:bg-[var(--danger-light-1)] enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=error]:hover:bg-[var(--danger-light-2)] enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:aria-invalid:border-transparent enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:aria-invalid:bg-[var(--danger-light-1)] enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:aria-invalid:hover:bg-[var(--danger-light-2)] data-[variant=outlined]:data-[status=error]:border-destructive data-[variant=outlined]:data-[status=error]:bg-card data-[variant=outlined]:aria-invalid:border-destructive data-[variant=outlined]:aria-invalid:bg-card enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=error]:focus-visible:border-destructive enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=error]:focus-visible:bg-card enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=error]:data-[state=open]:border-destructive enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=error]:data-[state=open]:bg-card enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:aria-invalid:focus-visible:border-destructive enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:aria-invalid:focus-visible:bg-card enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:aria-invalid:data-[state=open]:border-destructive enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:aria-invalid:data-[state=open]:bg-card enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=warning]:border-transparent enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=warning]:bg-[var(--warning-light-1)] enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=warning]:hover:bg-[var(--warning-light-2)] enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=warning]:focus-visible:border-[var(--warning)] enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=warning]:focus-visible:bg-card enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=warning]:data-[state=open]:border-[var(--warning)] enabled:not-data-[disabled=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[status=warning]:data-[state=open]:bg-card focus-within:border-ring focus-within:outline-none data-[state=open]:border-ring aria-expanded:border-ring",
    panel: "svadmin-date-picker-panel z-80 w-auto p-0",
    cell: "svadmin-date-picker__cell [&.is-selected:not(.svadmin-date-picker__day)]:bg-[var(--svadmin-date-picker-cell-active-bg,var(--primary))] [&.svadmin-date-picker__day.is-selected>span]:bg-[var(--svadmin-date-picker-cell-active-bg,var(--primary))] inline-flex min-h-8 cursor-pointer items-center justify-center rounded-[var(--border-radius-small,2px)] border-0 bg-transparent text-[length:var(--svadmin-text-body)] font-medium text-foreground disabled:cursor-not-allowed disabled:opacity-100 disabled:text-[var(--svadmin-text-4)]",
    footer: "svadmin-date-picker__footer border-border",
  },
});

const cascaderRecipeStyles = tv({
  slots: {
    root: "svadmin-cascader relative w-full min-w-0",
    trigger: "cascader-control svadmin-cascader-trigger rounded-[var(--svadmin-cascader-trigger-radius,var(--border-radius-small,2px))] [.layout-clean-flat_&]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:not-data-[invalid=true]:not-data-[disabled=true]:bg-[var(--svadmin-cascader-trigger-bg,var(--svadmin-fill-2,var(--muted)))] group/trigger [&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)] [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:min-h-[var(--svadmin-control-h-sm)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:min-h-[calc(var(--svadmin-control-h)+0.25rem)]",
    display: "cascader-display flex min-w-0 flex-1 flex-wrap items-center gap-1 overflow-hidden",
    tag: "svadmin-cascader-tag bg-[var(--svadmin-cascader-tag-bg,var(--muted))] inline-flex h-[22px] max-h-[22px] max-w-36 shrink-0 items-center gap-1 overflow-hidden rounded-[2px] border border-border bg-card px-1.5 py-0.5 text-xs leading-[18px] font-normal text-foreground group-focus-within/trigger:bg-[var(--svadmin-fill-2)] group-data-[state=open]/trigger:bg-[var(--svadmin-fill-2)]",
    panel: "svadmin-cascader-panel [&_[data-cascader-option]:not(:disabled):hover]:bg-[var(--svadmin-cascader-option-hover-bg,var(--muted))] w-auto min-w-[180px] max-w-[calc(100vw-32px)] rounded-[4px] border border-border py-1 px-0 shadow-lg",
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
export const svadminComponentTokenClasses = {
  sidebar: "[.layout-clean-flat_&]:border-e [.layout-clean-flat_&]:border-sidebar-border [.layout-clean-flat_&]:bg-[var(--svadmin-menu-bg,var(--sidebar))]",
  sidebarItem: "[.layout-clean-flat_&]:min-h-[var(--svadmin-menu-item-height,2.5rem)] [.layout-clean-flat_&]:rounded-[var(--svadmin-menu-item-radius,var(--border-radius-small,2px))] [.layout-clean-flat_&]:text-[var(--svadmin-menu-item-color,var(--sidebar-foreground))] [.layout-clean-flat_&]:hover:bg-[var(--svadmin-menu-item-hover-bg,var(--svadmin-fill-2,var(--muted)))]",
  sidebarItemActive: "[.layout-clean-flat_&]:bg-[var(--svadmin-menu-item-active-bg,var(--svadmin-fill-2,var(--muted)))] [.layout-clean-flat_&]:text-[var(--svadmin-menu-item-active-color,var(--primary))]",
  dropdownItem: "[.layout-clean-flat_&]:min-h-[var(--svadmin-select-option-height,2.25rem)] [.layout-clean-flat_&]:data-[selected=true]:bg-[var(--svadmin-select-option-selected-bg,var(--accent))]",
  richSelectTrigger: "[.layout-clean-flat_&]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:enabled:not-aria-disabled:hover:bg-[var(--svadmin-select-hover-bg,var(--svadmin-fill-3,var(--border)))]",
  richSelectOption: "[.layout-clean-flat_&]:aria-selected:bg-[var(--svadmin-select-option-selected-bg,var(--accent))]",
  tableHead: "h-[var(--svadmin-table-header-height,var(--svadmin-table-head-h))] bg-[var(--svadmin-table-header-bg,var(--svadmin-fill-2,var(--muted)))] text-[var(--svadmin-table-header-color,var(--foreground))] border-b-[var(--svadmin-table-border-color,var(--border))]",
  tableCell: "h-[var(--svadmin-table-row-height,var(--svadmin-row-h))] bg-[var(--svadmin-table-row-bg,var(--card))] border-b-[var(--svadmin-table-border-color,var(--border))] text-[length:var(--svadmin-table-cell-font-size,var(--svadmin-text-body))] [[data-svadmin-table-row]:hover_&]:bg-[var(--svadmin-table-row-hover-bg,var(--svadmin-fill-1,var(--background)))] [.svadmin-table-row:hover_&]:bg-[var(--svadmin-table-row-hover-bg,var(--svadmin-fill-1,var(--background)))] [[data-svadmin-table-row][data-state=selected]_&]:bg-[var(--svadmin-table-row-selected-bg,var(--accent))] [.svadmin-table-row[data-state=selected]_&]:bg-[var(--svadmin-table-row-selected-bg,var(--accent))]",
  tag: "rounded-[var(--svadmin-tag-radius,var(--border-radius-small,2px))] min-h-[var(--svadmin-tag-height,1.5rem)]",
  paginationLink: "in-[[data-svadmin-pagination]]:min-w-[var(--svadmin-pagination-item-size,var(--svadmin-control-h))] in-[[data-svadmin-pagination]]:h-[var(--svadmin-pagination-item-size,var(--svadmin-control-h))] in-[[data-svadmin-pagination]]:rounded-[var(--svadmin-pagination-item-radius,var(--border-radius-small,2px))] in-[[data-svadmin-pagination]]:aria-[current=page]:bg-[var(--svadmin-pagination-item-active-bg,var(--primary-light-1,var(--accent)))] in-[[data-svadmin-pagination]]:aria-[current=page]:text-[var(--svadmin-pagination-item-active-color,var(--primary))]",
  fieldLabel: "text-[var(--svadmin-form-label-color,var(--foreground))] text-[length:var(--svadmin-form-label-font-size,var(--svadmin-text-body))]",
  transferPanel: "bg-[var(--svadmin-transfer-panel-bg,var(--card))] border-[var(--svadmin-transfer-panel-border-color,var(--border))] h-[var(--svadmin-transfer-panel-height,18rem)]",
  transferRow: "data-[selected=true]:bg-[var(--svadmin-transfer-item-selected-bg,color-mix(in_oklch,var(--primary)_10%,transparent))]",
  tooltipContent: "not-data-[color]:bg-[var(--svadmin-tooltip-bg,var(--svadmin-ink))] not-data-[color]:rounded-[var(--svadmin-tooltip-radius,var(--border-radius-small,2px))] not-data-[color]:[&_.svadmin-tooltip-arrow]:bg-[var(--svadmin-tooltip-bg,var(--svadmin-ink))]",
} as const;
