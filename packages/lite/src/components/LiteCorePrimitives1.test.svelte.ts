import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import LiteButtonGroup from './LiteButtonGroup.svelte';
import LiteCheckCard from './LiteCheckCard.svelte';
import LiteCheckCardGroup from './LiteCheckCardGroup.svelte';
import LiteDivider from './LiteDivider.svelte';
import LiteCol from './LiteCol.svelte';
import LiteRow from './LiteRow.svelte';
import LiteFlex from './LiteFlex.svelte';
import LiteFloatButtonGroup from './LiteFloatButtonGroup.svelte';
import LiteLayoutContent from './LiteLayoutContent.svelte';
import LiteLayoutFooter from './LiteLayoutFooter.svelte';
import LiteDescriptionList from './LiteDescriptionList.svelte';
import LiteSectionHeader from './LiteSectionHeader.svelte';
import LitePageSection from './LitePageSection.svelte';

describe('Lite core primitives part 1', () => {
  it('LiteButtonGroup renders the button-group primitive', () => {
    const view = render(LiteButtonGroup, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="button-group"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('button-group');
  });

  it('LiteCheckCard renders the check-card primitive', () => {
    const view = render(LiteCheckCard, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="check-card"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('check-card');
  });

  it('LiteCheckCardGroup renders the check-card-group primitive', () => {
    const view = render(LiteCheckCardGroup, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="check-card-group"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('check-card-group');
  });

  it('LiteDivider renders the divider primitive', () => {
    const view = render(LiteDivider, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="divider"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('divider');
  });

  it('LiteCol renders the col primitive', () => {
    const view = render(LiteCol, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="col"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('col');
  });

  it('LiteRow renders the row primitive', () => {
    const view = render(LiteRow, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="row"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('row');
  });

  it('LiteFlex renders the flex primitive', () => {
    const view = render(LiteFlex, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="flex"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('flex');
  });

  it('LiteFloatButtonGroup renders the float-button-group primitive', () => {
    const view = render(LiteFloatButtonGroup, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="float-button-group"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('float-button-group');
  });

  it('LiteLayoutContent renders the layout-content primitive', () => {
    const view = render(LiteLayoutContent, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="layout-content"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('layout-content');
  });

  it('LiteLayoutFooter renders the layout-footer primitive', () => {
    const view = render(LiteLayoutFooter, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="layout-footer"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('layout-footer');
  });

  it('LiteDescriptionList renders the description-list primitive', () => {
    const view = render(LiteDescriptionList, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="description-list"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('description-list');
  });

  it('LiteSectionHeader renders the section-header primitive', () => {
    const view = render(LiteSectionHeader, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="section-header"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('section-header');
  });

  it('LitePageSection renders the page-section primitive', () => {
    const view = render(LitePageSection, { title: 'Primitive' });
    const node = view.container.querySelector('[data-kind="page-section"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('page-section');
  });
});
