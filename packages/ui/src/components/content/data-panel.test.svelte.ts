import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import DataPanel from './DataPanel.svelte';

afterEach(cleanup);

const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

describe('DataPanel', () => {
  it('renders a titled region labelled by its heading', () => {
    const { container } = render(DataPanel, {
      title: '委托单明细',
      description: '审核通过后自动归档',
      children: snippet('<p>Body</p>'),
    });
    const panel = container.querySelector('[data-svadmin-data-panel]') as HTMLElement;
    const heading = screen.getByRole('heading', { level: 2, name: '委托单明细' });
    expect(panel.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(heading.id).not.toBe('');
    expect(screen.getByText('审核通过后自动归档')).toBeTruthy();
    expect(screen.getByText('Body')).toBeTruthy();
  });

  it('omits the header entirely when untitled', () => {
    const { container } = render(DataPanel, { children: snippet('<p>Body</p>') });
    expect(container.querySelector('[data-slot="data-panel-header"]')).toBeNull();
    expect(container.querySelector('[data-svadmin-data-panel]')?.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('honours the requested heading level including h4', () => {
    render(DataPanel, { title: '嵌套区块', headingLevel: 'h3', children: snippet('<p>Body</p>') });
    expect(screen.getByRole('heading', { level: 3, name: '嵌套区块' })).toBeTruthy();
    render(DataPanel, { title: '四级区块', headingLevel: 'h4', children: snippet('<p>Body 4</p>') });
    expect(screen.getByRole('heading', { level: 4, name: '四级区块' })).toBeTruthy();
  });

  it('maps padding onto the panel hook', () => {
    const { container, rerender } = render(DataPanel, { title: 'Panel', children: snippet('<p>Body</p>') });
    const panel = container.querySelector('[data-svadmin-data-panel]') as HTMLElement;
    expect(panel.getAttribute('data-padding')).toBe('default');
    rerender({ padding: 'none' });
    expect(panel.getAttribute('data-padding')).toBe('none');
    rerender({ padding: 'compact' });
    expect(panel.getAttribute('data-padding')).toBe('compact');
  });

  it('renders actions and footer slots', () => {
    render(DataPanel, {
      title: 'Panel',
      actions: snippet('<button type="button">导出</button>'),
      footer: snippet('<span>共 12 条</span>'),
      children: snippet('<p>Body</p>'),
    });
    expect(screen.getByRole('button', { name: '导出' })).toBeTruthy();
    expect(screen.getByText('共 12 条')).toBeTruthy();
  });

  it('supports collapsible disclosure with summary and defaultOpen=false', async () => {
    const { container } = render(DataPanel, {
      title: '开发者集成信息',
      collapsible: true,
      defaultOpen: false,
      summary: snippet('<span>5 个端点</span>'),
      footer: snippet('<span>底部说明</span>'),
      children: snippet('<p>OIDC Details</p>'),
    });

    const toggle = screen.getByRole('button', { name: '开发者集成信息' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('OIDC Details')).toBeNull();
    expect(screen.queryByText('底部说明')).toBeNull();
    expect(screen.getByText('5 个端点')).toBeTruthy();

    await fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('OIDC Details')).toBeTruthy();
    expect(screen.getByText('底部说明')).toBeTruthy();
    expect(screen.queryByText('5 个端点')).toBeNull();
    const panel = container.querySelector('[data-svadmin-data-panel]') as HTMLElement;
    expect(panel.getAttribute('data-open')).toBe('true');
  });

  it('supports controlled open prop on collapsible panels', async () => {
    const { rerender } = render(DataPanel, {
      title: '可控折叠区',
      collapsible: true,
      open: false,
      children: snippet('<p>Hidden Body</p>'),
    });
    expect(screen.queryByText('Hidden Body')).toBeNull();
    await rerender({
      title: '可控折叠区',
      collapsible: true,
      open: true,
      children: snippet('<p>Hidden Body</p>'),
    });
    expect(screen.getByText('Hidden Body')).toBeTruthy();
  });
});