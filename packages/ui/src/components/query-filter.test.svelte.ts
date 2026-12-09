import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import QueryFilter from './QueryFilter.svelte';

describe('QueryFilter', () => {
  it('renders search and reset buttons with the default text', () => {
    render(QueryFilter, {
      locale: 'zh-CN',
      children: createRawSnippet(() => ({
        render: () => '<div><input /><input /><input /></div>',
      })),
    });

    expect(screen.getByRole('search')).toBeTruthy();
    expect(screen.getByRole('button', { name: '查询' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '重置' })).toBeTruthy();
    expect(screen.getByText('展开')).toBeTruthy();
  });

  it('triggers onsubmit when form is submitted', async () => {
    const onsubmit = vi.fn();
    render(QueryFilter, { locale: 'zh-CN', onsubmit });

    const searchBtn = screen.getByRole('button', { name: '查询' });
    await fireEvent.click(searchBtn);

    expect(onsubmit).toHaveBeenCalled();
  });

  it('triggers onreset when reset button is clicked', async () => {
    const onreset = vi.fn();
    render(QueryFilter, { locale: 'zh-CN', onreset });

    const resetBtn = screen.getByRole('button', { name: '重置' });
    await fireEvent.click(resetBtn);

    expect(onreset).toHaveBeenCalled();
  });

  it('toggles collapse state and invokes oncollapse callback', async () => {
    const oncollapse = vi.fn();
    render(QueryFilter, {
      locale: 'zh-CN',
      defaultCollapsed: true,
      oncollapse,
      children: createRawSnippet(() => ({
        render: () => '<div><input /><input /><input /></div>',
      })),
    });

    const toggleBtn = screen.getByRole('button', { name: '展开筛选' });
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');

    await fireEvent.click(toggleBtn);

    expect(oncollapse).toHaveBeenCalledWith(false);
    expect(screen.getByText('收起')).toBeTruthy();
  });

  it('preserves first-row filter content while collapsing overflow items via CSS and reveals all when expanded', async () => {
    const { container } = render(QueryFilter, {
      locale: 'zh-CN',
      cols: 3,
      defaultCollapsed: true,
      children: createRawSnippet(() => ({
        render: () => '<div><label>First<input value="keep-1" /></label><label>Second<input value="keep-2" /></label><label>Third<input value="keep-3" /></label></div>',
      })),
    });
    const host = container.querySelector('.svadmin-query-filter-items');
    expect(host?.children.length).toBeGreaterThanOrEqual(1);
    const hiddenItems = container.querySelectorAll('[data-qf-hidden="true"]');
    expect(hiddenItems.length).toBeGreaterThan(0);
    await fireEvent.click(screen.getByRole('button', { name: '展开筛选' }));
    expect(container.querySelectorAll('[data-qf-hidden="true"]').length).toBe(0);
    expect((container.querySelector('input[value="keep-3"]') as HTMLInputElement)?.value).toBe('keep-3');
  });

  it('honors showResetButton and custom button labels', () => {
    render(QueryFilter, {
      showResetButton: false,
      searchBtnText: 'Filter Now',
    });

    expect(screen.queryByRole('button', { name: '重置' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Filter Now' })).toBeTruthy();
  });
});
