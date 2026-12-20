import { describe, expect, it } from 'vitest';
import {
  badgeRecipe,
  buttonRecipe,
  contentHeaderRecipe,
  contentPageRecipe,
  describeRecipe,
  surfaceMetricRecipe,
  surfaceTableRecipe,
} from './recipes';
import { badgeVariants } from './components/ui/badge/badge-variants';
import { buttonVariants } from './components/ui/button/button-variants';

describe('primitive recipe defaults', () => {
  it.each([{}, { variant: undefined, size: undefined }])('defaults only absent button variants: %j', (props) => {
    const classes = buttonRecipe(props).root;
    expect(buttonVariants(props)).toBe(classes);
    expect(classes).toContain('svadmin-button');
    expect(classes).toContain('inline-flex');
    expect(classes).toContain('svadmin-button--default');
    expect(classes).toContain('bg-primary');
    expect(classes).toContain('svadmin-button-size--default');
  });

  it.each([
    [{ variant: null, size: null }, ['svadmin-button', 'inline-flex'], ['svadmin-button--', 'svadmin-button-size--', 'bg-primary']],
    [{ variant: null }, ['svadmin-button', 'svadmin-button-size--default'], ['svadmin-button--']],
    [{ size: null }, ['svadmin-button', 'svadmin-button--default', 'bg-primary'], ['svadmin-button-size--']],
    [{ variant: 'outline', size: null }, ['svadmin-button', 'svadmin-button--outline', 'border-primary'], ['svadmin-button-size--', 'bg-primary']],
    [{ variant: null, size: 'sm' }, ['svadmin-button', 'svadmin-button-size--sm', 'text-xs'], ['svadmin-button--']],
  ] as const)('preserves independent null overrides: %j', (props, present, absent) => {
    const classes = buttonRecipe(props).root;
    expect(buttonVariants(props)).toBe(classes);
    for (const token of present) expect(classes).toContain(token);
    for (const token of absent) expect(classes).not.toContain(token);
  });

  it.each([
    [{}, ['svadmin-badge', 'svadmin-badge--default', 'bg-primary'], []],
    [{ variant: undefined }, ['svadmin-badge', 'svadmin-badge--default', 'bg-primary'], []],
    [{ variant: null }, ['svadmin-badge', 'inline-flex'], ['svadmin-badge--', 'bg-primary']],
    [{ variant: 'subtle-success' }, ['svadmin-badge', 'svadmin-badge--subtle-success'], ['svadmin-badge--default']],
  ] as const)('preserves badge defaults and null: %j', (props, present, absent) => {
    const classes = badgeRecipe(props).root;
    expect(badgeVariants(props)).toBe(classes);
    for (const token of present) expect(classes).toContain(token);
    for (const token of absent) expect(classes).not.toContain(token);
  });

  it('keeps caller classes and resolves Tailwind utility conflicts cleanly', () => {
    const btnNull = buttonRecipe({ variant: null, size: null, className: 'host' }).root;
    expect(btnNull).toContain('svadmin-button');
    expect(btnNull.endsWith(' host')).toBe(true);

    const badgeNull = badgeRecipe({ variant: null, class: 'host' }).root;
    expect(badgeNull).toContain('svadmin-badge');
    expect(badgeNull.endsWith(' host')).toBe(true);

    const btnMerged = buttonVariants({ variant: 'default', class: 'bg-destructive', className: 'extra' });
    expect(btnMerged).toContain('bg-destructive');
    expect(btnMerged).not.toContain('bg-primary ');
    expect(btnMerged).toContain('extra');

    const badgeMerged = badgeVariants({ variant: null, class: 'host', className: 'extra' });
    expect(badgeMerged).toContain('host');
    expect(badgeMerged).toContain('extra');
  });

  it('retains public metadata defaults and anatomy', () => {
    expect(describeRecipe('buttonRecipe').defaults).toEqual({ variant: 'default', size: 'default' });
    expect(describeRecipe('badgeRecipe').defaults).toEqual({ variant: 'default' });
    expect(describeRecipe('buttonRecipe').slots).toEqual(['root']);
    expect(describeRecipe('badgeRecipe').slots).toEqual(['root']);
    expect(describeRecipe('textareaRecipe').slots).toEqual(['root']);
    expect(describeRecipe('contentHeaderRecipe').slots).toContain('heading');
    expect(describeRecipe('contentPageRecipe').defaults).toEqual({ width: 'default', density: 'comfortable' });
    expect(describeRecipe('contentHeaderRecipe').defaults).toEqual({ density: 'comfortable' });
    expect(describeRecipe('contentPageRecipe').variants['density']).toEqual(['compact', 'comfortable']);
    expect(describeRecipe('contentHeaderRecipe').variants['density']).toEqual(['compact', 'comfortable']);
    expect(describeRecipe('surfaceMetricRecipe').variants['density']).toEqual(['compact', 'comfortable']);
    expect(describeRecipe('surfaceTableRecipe').variants['density']).toEqual(['compact', 'comfortable']);
    expect(describeRecipe('badgeRecipe').variants['variant']).toContain('subtle-success');
    expect(describeRecipe('productWorkspaceRecipe').defaults).toEqual({ hasSecondary: false });
  });

  it('keeps compact recipe calls source-compatible', () => {
    expect(contentPageRecipe({ density: 'compact' }).root).toContain('space-y-sv-4');
    expect(contentHeaderRecipe({ density: 'compact' }).title).toContain('text-sv-section');
    expect(surfaceMetricRecipe({ density: 'compact' }).card).toContain('p-3');
    expect(surfaceTableRecipe({ density: 'compact' }).state).toContain('var(--svadmin-table-state-min-h-compact)');
  });
});
