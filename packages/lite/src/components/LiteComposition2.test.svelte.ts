import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import LiteFooterToolbar from './LiteFooterToolbar.svelte';
import LiteFormItem from './LiteFormItem.svelte';
import LiteOverflow from './LiteOverflow.svelte';
import LiteProFormFieldSet from './LiteProFormFieldSet.svelte';
import LiteSavedViewsMenu from './LiteSavedViewsMenu.svelte';
import LiteSecurityEventTable from './LiteSecurityEventTable.svelte';
import LiteSplitNavigationRail from './LiteSplitNavigationRail.svelte';

describe('Lite composition primitives part 2', () => {
  it('LiteFooterToolbar renders the footer-toolbar structure', () => {
    const view = render(LiteFooterToolbar, {});
    const root = view.container.querySelector('[data-kind="footer-toolbar"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('FORM');
  });

  it('LiteFormItem renders the form-item structure', () => {
    const view = render(LiteFormItem, {});
    const root = view.container.querySelector('[data-kind="form-item"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('DIV');
  });

  it('LiteOverflow renders the overflow structure', () => {
    const view = render(LiteOverflow, {});
    const root = view.container.querySelector('[data-kind="overflow"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('SECTION');
  });

  it('LiteProFormFieldSet renders the pro-form-fieldset structure', () => {
    const view = render(LiteProFormFieldSet, {});
    const root = view.container.querySelector('[data-kind="pro-form-fieldset"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('FIELDSET');
  });

  it('LiteSavedViewsMenu renders the saved-views-menu structure', () => {
    const view = render(LiteSavedViewsMenu, {});
    const root = view.container.querySelector('[data-kind="saved-views-menu"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('NAV');
  });

  it('LiteSecurityEventTable renders the security-event-table structure', () => {
    const view = render(LiteSecurityEventTable, {});
    const root = view.container.querySelector('[data-kind="security-event-table"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('SECTION');
  });

  it('LiteSplitNavigationRail renders the split-navigation-rail structure', () => {
    const view = render(LiteSplitNavigationRail, {});
    const root = view.container.querySelector('[data-kind="split-navigation-rail"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('NAV');
  });
});
