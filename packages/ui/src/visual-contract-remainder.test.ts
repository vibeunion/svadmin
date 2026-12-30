import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../test/read-resolved-css.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const sourceDir = dirname(fileURLToPath(import.meta.url));
const css = ['styles/tokens.css', 'styles/anatomy.css', 'styles/base.css', 'styles/aliases.css']
  .map((file) => readResolvedCssFile(join(sourceDir, file)))
  .join('\n');
const readSource = (relativePath: string) => readFileSync(join(sourceDir, relativePath), 'utf8');

function rule(selector: string): string {
  const start = css.indexOf(selector);
  expect(start, selector).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf('}', start));
}

describe('Remaining visual style contract', () => {
  it('drops whole-control opacity on the disabled controls that still had it', () => {
    for (const [file, token] of [
      ['recipes.ts', 'disabled:opacity-100'],
      ['components/ui/checkbox/checkbox.svelte', 'disabled:opacity-100'],
      ['components/ui/switch/switch.svelte', 'disabled:opacity-100'],
      ['components/ui/tabs/tabs-trigger.svelte', 'disabled:opacity-100'],
      ['components/ui/command/command-input.svelte', 'disabled:opacity-100'],
      ['components/ui/command/command-item.svelte', 'data-[disabled]:opacity-100'],
      ['components/ui/dropdown-menu/dropdown-menu-item.svelte', 'data-[disabled]:opacity-100'],
      ['components/ui/label/label.svelte', 'has-[+:disabled]:opacity-100'],
    ] as const) {
      const source = readSource(file);
      expect(source, file).toContain(token);
      expect(source, file).not.toContain('disabled:opacity-50');
    }
    expect(readSource('components/ui/skeleton/skeleton.svelte')).toContain('animate-sv-skeleton-pulse');
    expect(readSource('tailwind.css')).toContain('--animate-sv-skeleton-pulse');
  });

  it('keeps button focus outline and flat input border focus, including native select', () => {
    const recipesSrc = readSource('recipes.ts');
    expect(recipesSrc).toContain('focus-visible:[outline-style:solid]');
    expect(recipesSrc).toContain('focus-visible:outline-[length:var(--svadmin-focus-width)]');
    expect(recipesSrc).toContain('focus-visible:outline-offset-[var(--svadmin-focus-offset)]');
    expect(recipesSrc).toContain('focus-visible:border-[var(--svadmin-input-active-border-color,var(--ring))]');
    expect(recipesSrc).toContain('focus-visible:border-ring');
    expect(recipesSrc).toContain('focus-visible:outline-none');
    const checkboxSrc = readSource('components/ui/checkbox/checkbox.svelte');
    const switchSrc = readSource('components/ui/switch/switch.svelte');
    expect(checkboxSrc).toContain('focus-visible:outline-[length:var(--svadmin-focus-width)]');
    expect(switchSrc).toContain('focus-visible:outline-offset-[var(--svadmin-focus-offset)]');
    expect(checkboxSrc).not.toContain('0 0 0 3px');
    expect(switchSrc).not.toContain('0 0 0 3px');
  });

  it('uses the official title steps and keeps display tokens for larger type', () => {
    const typographySrc = readSource('components/Typography.svelte');
    expect(typographySrc).toContain('[font-size:var(--svadmin-text-title-3,1.5rem)]');
    expect(typographySrc).toContain('[font-size:var(--svadmin-text-title,1.25rem)]');
    expect(typographySrc).toContain('[font-size:var(--svadmin-text-section,1rem)]');
    expect(typographySrc).toContain('data-[level=4]:text-[length:var(--svadmin-text-body)]');
    expect(css).not.toContain('.svadmin-title[data-level="2"] { font-size: 1.125rem; }');
    expect(css).not.toContain('font-size: 1.125rem;');
    expect(readSource('components/ui/dialog/dialog-title.svelte')).toContain('text-[length:var(--svadmin-text-section)]');
    expect(readSource('components/ui/sheet/sheet-title.svelte')).toContain('font-medium');
    expect(css).toContain('--svadmin-text-display-1: 2.25rem;');
  });

  it('keeps one focus width on the rings that were still hardcoded', () => {
    const recipesSrc = readSource('recipes.ts');
    const tabsTriggerSrc = readSource('components/ui/tabs/tabs-trigger.svelte');
    expect(recipesSrc).not.toContain('0 0 0 2px');
    expect(recipesSrc).not.toContain('outline: 2px');
    expect(recipesSrc).toContain('focus-visible:outline-[length:var(--svadmin-focus-width)]');
    expect(tabsTriggerSrc).toContain('focus-visible:outline-[length:var(--svadmin-focus-width)]');
    const checkboxSrc = readSource('components/ui/checkbox/checkbox.svelte');
    expect(checkboxSrc).toContain('size-[14px]');
    expect(checkboxSrc).toContain('border-2');
    const tooltipSrc = readSource('components/ui/tooltip/tooltip-content.svelte');
    expect(tooltipSrc).toContain('px-3');
    expect(tooltipSrc).toContain('size === "mini" ? "min-h-[30px] py-1" : "min-h-[38px] py-2"');
  });

  it('names official motion durations without replacing the existing easings', () => {
    expect(css).toContain('--svadmin-duration-1: 0.1s;');
    expect(css).toContain('--svadmin-duration-5: 0.5s;');
    expect(css).toContain('--svadmin-duration-loading: 1s;');
    expect(css).toContain('--svadmin-easing-linear: cubic-bezier(0, 0, 1, 1);');
    expect(css).toContain('--svadmin-easing-standard: cubic-bezier(0.34, 0.69, 0.1, 1);');
    expect(css).toContain('--svadmin-easing-overshoot: cubic-bezier(0.3, 1.3, 0.3, 1);');
    expect(css).toContain('--svadmin-easing-decelerate: cubic-bezier(0.4, 0.8, 0.74, 1);');
    expect(css).toContain('--svadmin-easing-accelerate: cubic-bezier(0.26, 0, 0.6, 0.2);');
    expect(css).toContain('--svadmin-motion-fast: 150ms;');
    expect(css).toContain('--svadmin-motion-easing: ease-out;');
  });

  it('adds text, border, background and light aliases without renaming the existing tokens', () => {
    expect(css).toContain('--color-text-1: var(--foreground);');
    expect(css).toContain('--color-text-2: var(--muted-foreground);');
    expect(css).toContain('--color-border-4: var(--svadmin-text-3);');
    expect(css).toContain('--color-bg-3: #FFFFFF;');
    expect(css).toContain('--color-primary-light-3: var(--primary-light-3);');
    expect(css).toContain('--foreground: #1D2129;');
    expect(css).toContain('--primary: #165DFF;');
    expect(css).toContain('--primary-light-1: var(--primary-1);');
    expect(css).toContain('--primary-1: #E8F3FF;');
    expect(css).toContain('--color-border-1: var(--svadmin-fill-2);');
  });

  it('matches the remaining official control, overlay, and type metrics', () => {
    const recipesSrc = readSource('recipes.ts');
    expect(recipesSrc).toContain('min-h-[var(--svadmin-control-h)] px-[15px]');
    expect(recipesSrc).toContain('min-h-[var(--svadmin-control-h-mini)] px-[11px]');
    expect(recipesSrc).toContain('min-h-[var(--svadmin-control-h-lg)] px-[19px]');
    expect(recipesSrc).toContain('font-normal');
    expect(css).toContain('background: var(--primary-5, var(--primary));');
    expect(css).not.toContain('color-mix(in oklch, var(--primary) 80%');
    expect(recipesSrc).toContain('bg-[var(--primary-light-1)]');
    expect(recipesSrc).toContain('px-[15px] py-2');
    expect(recipesSrc).toContain('[&>:not(form):not([data-slot=dialog-header]):not([data-slot=dialog-footer]):not(.svadmin-dialog-dismiss)]:px-5');
    expect(recipesSrc).toContain('[&>:not(form):not([data-slot=dialog-header]):not([data-slot=dialog-footer]):not(.svadmin-dialog-dismiss)]:py-6');
    expect(readSource('components/ui/sheet/sheet-header.svelte')).toContain('min-h-12');
    expect(readSource('components/Header.svelte')).toContain(
      'h-[var(--svadmin-shell-topbar-h)] min-h-[var(--svadmin-shell-topbar-h)]',
    );
    expect(readSource('components/AutoTableDesktopView.svelte')).toContain(
      'data-[table-size=large]:[&_[data-slot=table-cell]]:h-12 data-[table-size=large]:[&_[data-slot=table-cell]]:px-4 data-[table-size=large]:[&_[data-slot=table-cell]]:py-3',
    );
    expect(readSource('components/ui/dropdown-menu/dropdown-menu-item.svelte')).toContain('min-h-9');
    const resultSrc = readSource('components/Result.svelte');
    expect(resultSrc).toContain('text-sm font-medium');
    expect(recipesSrc).toContain('placeholder:text-muted-foreground');
    expect(css).toContain('--svadmin-leading-body: 1.5715;');
    expect(css).toContain('--svadmin-shadow-popup: 0 4px 10px rgb(0 0 0 / 0.1);');
    expect(readSource('components/ui/table/table-head.svelte')).toContain('px-4 py-[9px]');
    expect(readSource('components/Link.svelte')).toContain('px-1 py-px');
    expect(readSource('components/ui/card/card-header.svelte')).toContain('min-h-[46px]');
    expect(recipesSrc).toContain('gap-2');
  });

  it('matches the remaining official select, pagination, list, and progress metrics', () => {
    const recipesSrc = readSource('recipes.ts');
    const selectRecipeLine = recipesSrc.split('\n').find((line) => line.includes('svadmin-select ')) ?? '';
    expect(selectRecipeLine).toContain('data-[size=small]:h-[var(--svadmin-control-h-sm)]');
    expect(selectRecipeLine).toContain('data-[size=small]:text-xs');
    expect(selectRecipeLine).not.toContain('0.8125rem');
    expect(recipesSrc).toContain('data-[size=mini]:h-[var(--svadmin-control-h-mini)]');
    expect(recipesSrc).toContain('data-[size=large]:h-[var(--svadmin-control-h-lg)]');
    expect(css).toContain('--svadmin-switch-width: 2.5rem;');
    expect(css).toContain('--svadmin-switch-height: 1.5rem;');
    expect(css).toContain('--svadmin-switch-width-sm: 1.75rem;');
    expect(css).toContain('--svadmin-switch-height-sm: 1rem;');
    const paginationSrc = readSource('components/ui/pagination/pagination-link.svelte');
    expect(paginationSrc).toContain('data-[active=true]:bg-[var(--primary-light-1)]');
    expect(paginationSrc).toContain('data-[active=true]:text-primary');
    expect(paginationSrc).toContain('size-8 min-w-8');
    expect(paginationSrc).toContain('border-0');
    expect(readSource('components/ui/breadcrumb/breadcrumb-page.svelte')).toContain('font-medium');
    expect(css).not.toContain('.svadmin-breadcrumb-list {\n    gap: 0.625rem;');
    expect(readSource('components/ItemListRow.svelte')).toContain("'px-4 py-3 text-sm'");
    expect(readSource('components/ItemListRow.svelte')).toContain('text-[length:var(--svadmin-text-section)]');
    expect(readSource('components/ui/progress/progress.svelte')).toContain('h-[var(--svadmin-progress-height,4px)]');
    expect(readSource('components/Result.svelte')).toContain('mb-4');
    expect(css).toContain('--svadmin-mask: rgb(29 33 41 / 60%);');
  });

  it('publishes host aliases and the remaining shared state colors', () => {
    expect(css).toContain('--color-secondary-hover: var(--svadmin-fill-3);');
    expect(css).toContain('--color-link-light-3: var(--primary-light-3);');
    expect(css).toContain('--color-neutral-8: var(--muted-foreground);');
    expect(css).toContain('--border-radius-small: 2px;');
    expect(css).toContain('border-radius: var(--border-radius-small, 2px);');
    const checkboxSrc = readSource('components/ui/checkbox/checkbox.svelte');
    expect(checkboxSrc).toContain('enabled:not-data-[state=checked]:not-data-[state=indeterminate]:not-data-[checked]:hover:border-primary');
    expect(readSource('recipes.ts')).toContain('[&>:not(.svadmin-sheet-header):not(.svadmin-sheet-footer)]:px-[var(--svadmin-space-4)]');
    expect(readSource('recipes.ts')).toContain('[&>:not(.svadmin-sheet-header):not(.svadmin-sheet-footer)]:py-[var(--svadmin-space-3)]');
    expect(css).toContain('--color-tooltip-bg: #1D2129;');
    expect(css).toContain('--svadmin-shadow-notification: 0 4px 12px rgb(0 0 0 / 0.15);');
    const linkSrc = readSource('components/Link.svelte');
    expect(linkSrc).toContain('aria-disabled:text-[var(--primary-light-3)]');
    expect(linkSrc).toContain('data-[status=warning]:aria-disabled:text-[var(--warning-light-2,var(--warning-2))]');
    const switchSrc = readSource('components/ui/switch/switch.svelte');
    expect(switchSrc).toContain('[--svadmin-switch-dot:16px]');
    expect(switchSrc).toContain('svadmin-switch-thumb');
    expect(switchSrc).toContain('shadow-none');
    expect(switchSrc).toContain('aria-[invalid=true]:outline-[length:var(--svadmin-focus-width)]');
    expect(rule('.svadmin-switch[aria-invalid="true"]')).toContain('outline-color:var(--destructive)');
    const recipesSrc = readSource('recipes.ts');
    expect(recipesSrc).toContain('svadmin-input-wrapper group/input-wrap inline-flex h-[var(--svadmin-control-h)]');
    expect(recipesSrc).toContain('px-3 text-sm text-foreground');
    expect(recipesSrc).toContain('data-[size=mini]:h-[var(--svadmin-control-h-mini)]');
    expect(recipesSrc).toContain('data-[size=mini]:px-2');
    expect(recipesSrc).toContain('data-[size=lg]:h-[var(--svadmin-control-h-lg)]');
    expect(recipesSrc).toContain('data-[size=lg]:px-4');
    expect(recipesSrc).toContain('has-[.svadmin-input:disabled]:cursor-not-allowed');
    expect(recipesSrc).toContain('has-[.svadmin-input:disabled]:bg-[var(--svadmin-fill-2,var(--muted))]');
    expect(recipesSrc).not.toContain('has-[.svadmin-input:disabled]:opacity-50');
    expect(recipesSrc).toContain('svadmin-input-prefix me-3');
    const inputSrc = readSource('components/ui/input/input.svelte');
    expect(inputSrc).toContain('svadmin-input-clear invisible');
    expect(inputSrc).toContain('text-xs');
    const textareaSrc = readSource('components/ui/textarea/textarea.svelte');
    expect(textareaSrc).toContain('svadmin-textarea-word-limit absolute bottom-1.5 end-2.5 select-none text-xs leading-[1.5715] text-muted-foreground');
    expect(textareaSrc).toContain('data-[limit-state=error]:text-destructive');
    expect(recipesSrc).toContain('focus-within:border-ring');
    expect(recipesSrc).toContain('focus-within:outline-none');
    expect(recipesSrc).not.toContain('focus-within:shadow-[0_0_0_2px');
    const sliderSrc = readSource('components/Slider.svelte');
    expect(sliderSrc).toContain('data-slot="slider-marks"');
    expect(sliderSrc).toContain('h-5 w-full');
    expect(sliderSrc).toContain('svadmin-slider__mark');
    expect(sliderSrc).toContain('text-sm leading-none');
    expect(readSource('components/ui/dropdown-menu/dropdown-menu-item.svelte')).toContain('hover:bg-[var(--svadmin-fill-2,var(--muted))]');
    expect(css).toContain('--svadmin-tooltip-bg: var(--color-tooltip-bg, var(--popover));');
    expect(readSource('components/ui/tooltip/tooltip-content.svelte')).toContain('bg-[var(--svadmin-tooltip-bg,var(--svadmin-ink,var(--popover)))]');
    expect(recipesSrc).toContain('aria-invalid:bg-[var(--danger-light-1)]');
    expect(css).not.toContain('font-size: 0.9375rem;');
    expect(css).not.toContain('font-size: 0.6875rem;');
  });
});
