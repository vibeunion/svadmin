import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { requireValue } from '../../../../scripts/test-assertions';
import Batch4Host from './batch4-pro-components.test-host.svelte';
import LightFilter from './LightFilter.svelte';
import ProCard from './ProCard.svelte';
import ProDescriptions from './ProDescriptions.svelte';
import ItemList from './ItemList.svelte';
import StepsForm from './StepsForm.svelte';
import ModalForm from './ModalForm.svelte';
import JsonSchemaForm from './JsonSchemaForm.svelte';

beforeEach(() => {
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: () => ({ cancel: () => {}, finished: Promise.resolve() }),
  });
});

afterEach(() => {
  cleanup();
});

const textSnippet = (text: string) =>
  createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('Batch 4 ProComponents & ProForm suite', () => {
  it('submits ProForm with required validation, dependency tracking, and StatisticCard chartPlacement', async () => {
    const submitted: Record<string, unknown>[] = [];
    const { container } = render(Batch4Host, {
      props: {
        onSubmitted: (vals) => submitted.push(vals),
      },
    });

    expect(screen.getByTestId('dep-mode').textContent).toBe('pro');
    expect(container.querySelector('[data-svadmin-component="StatisticCard"]')?.getAttribute('data-chart-placement')).toBe('right');

    const titleInput = container.querySelector<HTMLInputElement>('input[name="title"]');
    expect(titleInput).toBeTruthy();
    if (titleInput) {
      await fireEvent.input(titleInput, { target: { value: '' } });
    }
    const form = requireValue(container.querySelector('form'));
    await fireEvent.submit(form);
    await waitFor(() => {
      expect(container.querySelector('[data-pro-form-error]')?.textContent).toContain('Title');
    });
    expect(submitted).toHaveLength(0);

    if (titleInput) {
      await fireEvent.input(titleInput, { target: { value: 'Updated Title' } });
    }
    await fireEvent.submit(form);
    await waitFor(() => {
      expect(submitted).toHaveLength(1);
    });
    expect(submitted[0]?.['title']).toBe('Updated Title');
  });

  it('supports ProForm readonly mode, ProCard headerBordered, and StatisticCard export from pro barrel', () => {
    const { container } = render(Batch4Host, { props: { readonlyMode: true } });
    expect(container.querySelectorAll('[data-pro-form-readonly]').length).toBeGreaterThanOrEqual(4);

    const card = render(ProCard, {
      props: {
        title: 'Headerless Border Check',
        headerBordered: false,
        children: textSnippet('Card Body'),
      },
    });
    const headerDiv = card.container.querySelector('[data-svadmin-component="ProCard"] > div:first-child');
    expect(headerDiv?.className).not.toContain('border-b ');
  });

  it('fixes LightFilter valueEnum overflow bug and supports rich filter types', async () => {
    const changes: Record<string, unknown>[] = [];
    render(LightFilter, {
      props: {
        maxDisplayCount: 1,
        items: [
          { key: 'kw', label: 'Keyword', type: 'input' },
          {
            key: 'status',
            label: 'Status',
            valueEnum: { ok: { text: 'Healthy', status: 'Success' } },
          },
          { key: 'num', label: 'Score', type: 'number' },
        ],
        onchange: (vals) => changes.push(vals),
      },
    });

    const moreBtn = screen.getByRole('button', { name: /2/ });
    await fireEvent.click(moreBtn);
    await waitFor(() => {
      const rich = document.body.querySelector('[data-svadmin-component="RichSelect"]');
      expect(rich).toBeTruthy();
    });
    const statusTrigger = requireValue(
      document.body.querySelector<HTMLElement>('[data-svadmin-component="RichSelect"] [aria-label="Status"]'),
    );
    await fireEvent.click(statusTrigger);
    await waitFor(() => {
      expect(screen.getByText('Healthy')).toBeTruthy();
    });
  });

  it('supports ProDescriptions validation and ItemList request error fallback', async () => {
    const onedit = vi.fn();
    const { container } = render(ProDescriptions, {
      props: {
        editable: true,
        validateEdit: (_k, val) => (String(val).trim() === '' ? 'Cannot be empty' : undefined),
        items: [{ key: 'owner', label: 'Owner', value: 'Alice' }],
        onedit,
      },
    });

    const editBtn = requireValue(container.querySelector('button[aria-label="Edit Owner"]'));
    await fireEvent.click(editBtn);
    const input = requireValue(container.querySelector<HTMLInputElement>('[data-svadmin-component="ProDescriptions"] input:not([type="hidden"])'));
    await fireEvent.input(input, { target: { value: '   ' } });
    await fireEvent.click(requireValue(container.querySelector('button[aria-label="Save"]')));
    await waitFor(() => {
      expect(screen.getByText('Cannot be empty')).toBeTruthy();
    });
    expect(onedit).not.toHaveBeenCalled();

    render(ItemList, {
      props: {
        request: async () => {
          throw new Error('Network unavailable');
        },
      },
    });
    await waitFor(() => {
      expect(screen.getByText('Network unavailable')).toBeTruthy();
    });
  });

  it('supports standalone StepsForm without resourceName and ModalForm auto-close guard', async () => {
    let finished: Record<string, unknown> | undefined;
    render(StepsForm, {
      props: {
        steps: [
          {
            title: 'Step 1',
            fields: ['project'],
            fieldDefinitions: [{ key: 'project', label: 'Project', type: 'text' }],
          },
          {
            title: 'Step 2',
            fields: ['budget'],
            fieldDefinitions: [{ key: 'budget', label: 'Budget', type: 'number' }],
          },
        ],
        initialValues: { project: 'SVAdmin', budget: 500 },
        onFinish: (vals) => {
          finished = vals;
        },
      },
    });

    const nextBtn = screen.getByRole('button', { name: /Next/i });
    await fireEvent.click(nextBtn);
    const saveBtn = await screen.findByRole('button', { name: /Save/i });
    await fireEvent.click(saveBtn);
    await waitFor(() => expect(finished?.['project']).toBe('SVAdmin'));

    const open = true;
    render(ModalForm, {
      props: {
        title: 'Guarded Modal',
        open,
        triggerText: 'Open Guarded',
        onFinish: async () => false,
        children: textSnippet('Modal Body'),
      },
    });
    const submitBtn = await screen.findByRole('button', { name: /Confirm/i });
    await fireEvent.click(submitBtn);
    expect(screen.getByText('Modal Body')).toBeTruthy();
  });

  it('renders JsonSchemaForm valueType rich controls', async () => {
    const schema = {
      type: 'object',
      properties: {
        budget: { type: 'number', title: 'Budget', valueType: 'money' },
        score: { type: 'number', title: 'Score', valueType: 'rate' },
      },
    };
    const { container } = render(JsonSchemaForm, {
      props: {
        schema: schema as never,
        value: { budget: 42, score: 3 },
      },
    });
    expect(container.querySelector('[data-svadmin-component="Rate"]') || container.querySelector('[role="radiogroup"]')).toBeTruthy();
  });
});
