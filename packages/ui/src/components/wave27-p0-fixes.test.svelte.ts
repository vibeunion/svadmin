import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  findMenuTrailByPrefix,
  normalizePathnameOnly,
  resolveRouteStateForPath,
} from './admin-route-helpers.js';
import ColorField from './fields/ColorField.svelte';
import QueryFilter from './QueryFilter.svelte';
import DynamicFormList from './DynamicFormList.svelte';
import Col from './Col.svelte';
import Rate from './Rate.svelte';
import Transfer from './Transfer.svelte';

afterEach(() => cleanup());

describe('Wave 27 P0 bug-fix regressions', () => {
  it('normalizes URL query strings and resolves prefix menu breadcrumb trails', () => {
    expect(normalizePathnameOnly('/users/edit/42?tab=profile#bio')).toBe('/users/edit/42');
    const trail = findMenuTrailByPrefix(
      [
        {
          name: 'system',
          label: 'System',
          children: [{ name: 'users', label: 'Users', href: '/users' }],
        },
      ],
      '/users/edit/42',
    );
    expect(trail?.trail.map((item) => item.name)).toEqual(['system', 'users']);

    const routeState = resolveRouteStateForPath('/orders/18?view=full', [
      { name: 'orders', label: 'Orders', fields: [] },
    ]);
    expect(routeState.route).toBe('/:resource/:id');
    expect(routeState.resourceName).toBe('orders');
    expect(routeState.params['id']).toBe('18');
  });

  it('renders ColorField swatch & monospace label and hides Col when span={0}', () => {
    const colorView = render(ColorField, { value: 'rgb(22, 93, 255)' });
    expect(colorView.container.textContent).toContain('rgb(22, 93, 255)');
    expect(colorView.container.querySelector('.field-color')).toBeTruthy();

    const colView = render(Col, {
      span: 0,
      children: createRawSnippet(() => ({ render: () => '<span>Hidden</span>' })),
    });
    const colEl = colView.container.querySelector('.svadmin-col');
    expect(colEl?.getAttribute('style')).toContain('--svadmin-col-display: none');
  });

  it('preserves QueryFilter DOM nodes across collapse/expand and supports Rate half stars + Transfer oneWay', async () => {
    const qf = render(QueryFilter, {
      defaultCollapsed: false,
      preserve: true,
      items: [
        { name: 'k1', label: 'Keyword', type: 'input' },
        { name: 'k2', label: 'Channel', type: 'input' },
        { name: 'k3', label: 'Region', type: 'input' },
        { name: 'k4', label: 'Status', type: 'input' },
      ],
    });
    const toggleBtn = qf.container.querySelector<HTMLButtonElement>('[data-qf-toggle]');
    if (toggleBtn) {
      await fireEvent.click(toggleBtn);
      await waitFor(() => {
        expect(qf.container.querySelector('[data-qf-hidden="true"]')).toBeTruthy();
      });
    }

    const rate = render(Rate, { value: 2.5, allowHalf: true });
    expect(rate.container.querySelector('.svadmin-rate__button--half')).toBeTruthy();

    const onChange = vi.fn();
    const transfer = render(Transfer, {
      oneWay: true,
      dataSource: [
        { key: '1', title: 'Read' },
        { key: '2', title: 'Write' },
      ],
      targetKeys: ['1'],
      onChange,
    });
    const deleteBtn = transfer.container.querySelector<HTMLButtonElement>('[data-transfer-oneway-remove="1"]');
    expect(deleteBtn).toBeTruthy();
    if (deleteBtn) {
      await fireEvent.click(deleteBtn);
      expect(onChange).toHaveBeenCalledWith([], 'left', ['1']);
    }
  });

  it('safely adds and clones rows in DynamicFormList without DataCloneError', async () => {
    const onChange = vi.fn();
    const listView = render(DynamicFormList, {
      items: [{ host: 'api.local', retries: 2 }],
      defaultItem: { host: 'worker.local', retries: 1 },
      creatorButtonProps: { creatorButtonText: 'AddEndpoint' },
      onChange: undefined,
      onchange: onChange,
      children: createRawSnippet(() => ({ render: () => '<span>Row</span>' })),
    } as never);
    const addBtn = Array.from(listView.container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('AddEndpoint'),
    );
    expect(addBtn).toBeTruthy();
    if (addBtn) {
      await fireEvent.click(addBtn);
      expect(onChange).toHaveBeenCalledWith([
        { host: 'api.local', retries: 2 },
        { host: 'worker.local', retries: 1 },
      ]);
    }
  });
});
