import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import Card from './ui/card/card.svelte';
import Alert from './ui/alert/alert.svelte';
import Input from './ui/input/input.svelte';
import Select from './ui/select/select.svelte';
import ContentPageHeader from './content/ContentPageHeader.svelte';
import SettingsGroup from './content/SettingsGroup.svelte';
import Steps from './Steps.svelte';
import Collapse from './Collapse.svelte';
import Timeline from './Timeline.svelte';
import Tree from './Tree.svelte';
import DatePicker from './DatePicker.svelte';
import Cascader from './Cascader.svelte';

const textSnippet = (text: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${text}</span>`,
  }));

describe('semantic slot classNames across recipe-backed components', () => {
  it('applies Card classNames to root, header, title, and body slots', () => {
    const view = render(Card, {
      title: 'Overview',
      hoverable: true,
      classNames: {
        root: 'custom-card-root',
        header: 'pb-6',
        title: 'custom-card-title',
        body: 'custom-card-body',
      },
      children: textSnippet('Body content'),
    });

    const root = view.container.querySelector('[data-slot="card"]');
    const header = view.container.querySelector('[data-slot="card-header"]');
    const title = view.container.querySelector('[data-slot="card-title"]');
    const body = view.container.querySelector('[data-slot="card-content"]');

    expect(root?.className).toContain('svadmin-card--hoverable');
    expect(root?.className).toContain('custom-card-root');
    expect(header?.className).toContain('pb-6');
    expect(header?.className).not.toContain('pb-2');
    expect(title?.className).toContain('custom-card-title');
    expect(body?.className).toContain('custom-card-body');
  });

  it('applies Alert classNames to root, title, description, and action slots', () => {
    const view = render(Alert, {
      variant: 'warning',
      title: 'Maintenance',
      description: 'Window starts at 02:00',
      action: textSnippet('Details'),
      classNames: {
        root: 'custom-alert-root',
        title: 'custom-alert-title',
        description: 'custom-alert-desc',
        action: 'custom-alert-action',
      },
    });

    expect(view.container.querySelector('[data-slot="alert"]')?.className).toContain('custom-alert-root');
    expect(view.container.querySelector('[data-slot="alert-title"]')?.className).toContain('custom-alert-title');
    expect(view.container.querySelector('[data-slot="alert-description"]')?.className).toContain('custom-alert-desc');
    expect(view.container.querySelector('.svadmin-alert__action')?.className).toContain('custom-alert-action');
  });

  it('applies Input and Select classNames to wrapper, input, prefix, count, and select slots', () => {
    const inputView = render(Input, {
      value: 'hello',
      prefix: textSnippet('$'),
      showCount: true,
      maxLength: 20,
      classNames: {
        wrapper: 'custom-input-wrap',
        input: 'custom-input-el',
        prefix: 'custom-input-prefix',
        count: 'custom-input-count',
      },
    });

    expect(inputView.container.querySelector('[data-slot="input-wrapper"]')?.className).toContain('custom-input-wrap');
    expect(inputView.container.querySelector('[data-slot="input"]')?.className).toContain('custom-input-el');
    expect(inputView.container.querySelector('.svadmin-input-prefix')?.className).toContain('custom-input-prefix');
    expect(inputView.container.querySelector('[data-svadmin-input-count]')?.className).toContain('custom-input-count');

    const selectView = render(Select, {
      classNames: { root: 'custom-select-root' },
      children: createRawSnippet(() => ({
        render: () => '<option value="a">A</option>',
      })),
    });
    expect(selectView.container.querySelector('[data-slot="select"]')?.className).toContain('custom-select-root');
  });

  it('applies ContentPageHeader and SettingsGroup semantic classNames overrides', () => {
    const headerView = render(ContentPageHeader, {
      title: 'Orders',
      description: 'Daily operational ledger',
      classNames: {
        title: 'text-lg custom-header-title',
        description: 'custom-header-desc',
      },
    });
    const heading = headerView.container.querySelector('h1');
    expect(heading?.className).toContain('text-lg');
    expect(heading?.className).toContain('custom-header-title');
    expect(heading?.className).not.toContain('text-sv-title');
    expect(headerView.container.querySelector('p')?.className).toContain('custom-header-desc');

    const groupView = render(SettingsGroup, {
      title: 'General',
      description: 'Core workspace settings',
      classNames: {
        header: 'custom-group-header',
        body: 'custom-group-body',
      },
      children: textSnippet('Row'),
    });
    expect(groupView.container.querySelector('header')?.className).toContain('custom-group-header');
    expect(groupView.container.querySelector('section > div')?.className).toContain('custom-group-body');
  });

  it('applies Steps, Collapse, and Timeline multi-slot classNames overrides', () => {
    const stepsView = render(Steps, {
      current: 1,
      items: [
        { title: 'Plan', description: 'Define scope' },
        { title: 'Build', description: 'Implement' },
      ],
      classNames: {
        root: 'custom-steps-root',
        item: 'custom-steps-item',
        indicator: 'custom-steps-indicator',
        title: 'custom-steps-title',
        connector: 'custom-steps-connector',
      },
    });
    expect(stepsView.container.querySelector('.svadmin-steps')?.className).toContain('custom-steps-root');
    expect(stepsView.container.querySelector('.svadmin-steps__item')?.className).toContain('custom-steps-item');
    expect(stepsView.container.querySelector('.svadmin-steps__indicator')?.className).toContain('custom-steps-indicator');
    expect(stepsView.container.querySelector('.svadmin-steps__title')?.className).toContain('custom-steps-title');
    expect(stepsView.container.querySelector('.svadmin-steps__connector')?.className).toContain('custom-steps-connector');

    const collapseView = render(Collapse, {
      openIds: ['a'],
      items: [{ id: 'a', title: 'Panel A', content: textSnippet('Panel Body') }],
      classNames: {
        root: 'custom-collapse-root',
        header: 'custom-collapse-header',
        trigger: 'custom-collapse-trigger',
        body: 'custom-collapse-body',
      },
    });
    expect(collapseView.container.querySelector('.svadmin-collapse')?.className).toContain('custom-collapse-root');
    expect(collapseView.container.querySelector('.svadmin-collapse-item__header')?.className).toContain('custom-collapse-header');
    expect(collapseView.container.querySelector('.svadmin-collapse__trigger')?.className).toContain('custom-collapse-trigger');
    expect(collapseView.container.querySelector('.svadmin-collapse__content-inner')?.className).toContain('custom-collapse-body');

    const timelineView = render(Timeline, {
      items: [{ id: '1', title: 'Deployed', time: '10:00', description: 'Production rollout' }],
      classNames: {
        root: 'custom-timeline-root',
        item: 'custom-timeline-item',
        dot: 'custom-timeline-dot',
        title: 'custom-timeline-title',
      },
    });
    expect(timelineView.container.querySelector('.svadmin-timeline')?.className).toContain('custom-timeline-root');
    expect(timelineView.container.querySelector('.svadmin-timeline__item')?.className).toContain('custom-timeline-item');
    expect(timelineView.container.querySelector('.svadmin-timeline__marker')?.className).toContain('custom-timeline-dot');
    expect(timelineView.container.querySelector('.svadmin-timeline__title')?.className).toContain('custom-timeline-title');
  });

  it('applies Tree, DatePicker, and Cascader multi-slot classNames overrides', () => {
    const treeView = render(Tree, {
      nodes: [{ id: 'root', label: 'Workspace', children: [{ id: 'child', label: 'Node' }] }],
      defaultExpandAll: true,
      classNames: {
        root: 'custom-tree-root',
        row: 'custom-tree-row',
        indent: 'custom-tree-indent',
        label: 'custom-tree-label',
      },
    });
    expect(treeView.container.querySelector('.svadmin-tree')?.className).toContain('custom-tree-root');
    expect(treeView.container.querySelector('.svadmin-tree__row')?.className).toContain('custom-tree-row');
    expect(treeView.container.querySelector('.svadmin-tree__indent')?.className).toContain('custom-tree-indent');
    expect(treeView.container.querySelector('.svadmin-tree__label')?.className).toContain('custom-tree-label');

    const dpView = render(DatePicker, {
      value: '2026-10-01',
      classNames: {
        root: 'custom-dp-root',
        trigger: 'custom-dp-trigger',
      },
    });
    expect(dpView.container.querySelector('.svadmin-date-picker')?.className).toContain('custom-dp-root');
    expect(dpView.container.querySelector('.svadmin-date-picker__trigger')?.className).toContain('custom-dp-trigger');

    const cascaderView = render(Cascader, {
      multiple: true,
      options: [{ value: 'cn', label: 'China', children: [{ value: 'sh', label: 'Shanghai' }] }],
      value: [['cn', 'sh']],
      classNames: {
        root: 'custom-cascader-root',
        trigger: 'custom-cascader-trigger',
        display: 'custom-cascader-display',
        tag: 'custom-cascader-tag',
      },
    });
    expect(cascaderView.container.querySelector('.svadmin-cascader')?.className).toContain('custom-cascader-root');
    expect(cascaderView.container.querySelector('.svadmin-cascader-trigger')?.className).toContain('custom-cascader-trigger');
    expect(cascaderView.container.querySelector('.cascader-display')?.className).toContain('custom-cascader-display');
    expect(cascaderView.container.querySelector('[data-cascader-tag]')?.className).toContain('custom-cascader-tag');
  });
});
