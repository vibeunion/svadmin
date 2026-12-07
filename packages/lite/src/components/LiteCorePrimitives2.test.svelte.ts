import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import LitePageToolbar from './LitePageToolbar.svelte';
import LiteStatisticCardGroup from './LiteStatisticCardGroup.svelte';
import LiteTypography from './LiteTypography.svelte';
import LiteRibbon from './LiteRibbon.svelte';
import LiteInputGroup from './LiteInputGroup.svelte';
import LiteMarquee from './LiteMarquee.svelte';
import LiteTableToolbar from './LiteTableToolbar.svelte';
import LiteFilterTagBar from './LiteFilterTagBar.svelte';
import LiteTooltipButton from './LiteTooltipButton.svelte';
import LiteCopyableText from './LiteCopyableText.svelte';
import LiteDropdownButton from './LiteDropdownButton.svelte';
import LiteDirectoryTree from './LiteDirectoryTree.svelte';

describe('Lite core primitives part 2', () => {
  it('LitePageToolbar renders the page-toolbar primitive', () => {
    const view = render(LitePageToolbar, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="page-toolbar"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('page-toolbar');
  });

  it('LiteStatisticCardGroup renders the statistic-card-group primitive', () => {
    const view = render(LiteStatisticCardGroup, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="statistic-card-group"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('statistic-card-group');
  });

  it('LiteTypography renders the typography primitive', () => {
    const view = render(LiteTypography, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="typography"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('typography');
  });

  it('LiteRibbon renders the ribbon primitive', () => {
    const view = render(LiteRibbon, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="ribbon"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('ribbon');
  });

  it('LiteInputGroup renders the input-group primitive', () => {
    const view = render(LiteInputGroup, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="input-group"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('input-group');
  });

  it('LiteMarquee renders the marquee primitive', () => {
    const view = render(LiteMarquee, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="marquee"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('marquee');
  });

  it('LiteTableToolbar renders the table-toolbar primitive', () => {
    const view = render(LiteTableToolbar, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="table-toolbar"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('table-toolbar');
  });

  it('LiteFilterTagBar renders the filter-tag-bar primitive', () => {
    const view = render(LiteFilterTagBar, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="filter-tag-bar"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('filter-tag-bar');
  });

  it('LiteTooltipButton renders the tooltip-button primitive', () => {
    const view = render(LiteTooltipButton, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="tooltip-button"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('tooltip-button');
  });

  it('LiteCopyableText renders the copyable-text primitive', () => {
    const view = render(LiteCopyableText, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="copyable-text"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('copyable-text');
  });

  it('LiteDropdownButton renders the dropdown-button primitive', () => {
    const view = render(LiteDropdownButton, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="dropdown-button"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('dropdown-button');
  });

  it('LiteDirectoryTree renders the directory-tree primitive', () => {
    const view = render(LiteDirectoryTree, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="directory-tree"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('directory-tree');
  });
});
