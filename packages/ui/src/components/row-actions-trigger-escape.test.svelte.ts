import { fireEvent, render, waitFor, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { renderWithI18n } from '../../test/fixtures/render-with-i18n.js';
import RowActions from './RowActions.svelte';

describe('RowActions trigger Escape', () => {
  // A disabled-only menu keeps focus on its trigger, so Escape must be handled
  // by RowActions rather than relying on a menu item to receive the event.
  it('closes a menu that contains only disabled actions', async () => {
    const view = render(RowActions, {
      actions: [{ label: 'Approve', disabled: true, disabledReason: '缺少签名' }],
      maxVisible: 0,
      moreLabel: 'More actions',
    });
    const trigger = within(view.container).getByRole('button', { name: 'More actions' });

    trigger.focus();
    await fireEvent.click(trigger);
    expect(within(document.body).getByRole('menu', { name: 'More actions' })).toBeTruthy();
    expect(document.activeElement).toBe(trigger);

    await fireEvent.keyDown(trigger, { key: 'Escape' });

    await waitFor(() => {
      expect(within(document.body).queryByRole('menu', { name: 'More actions' })).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
  });

  it('does not open a closed menu when Escape is pressed on the trigger', async () => {
    const view = render(RowActions, {
      actions: [{ label: 'Approve', disabled: true }],
      maxVisible: 0,
      moreLabel: 'More actions',
    });
    const trigger = within(view.container).getByRole('button', { name: 'More actions' });

    trigger.focus();
    await fireEvent.keyDown(trigger, { key: 'Escape' });

    expect(within(document.body).queryByRole('menu', { name: 'More actions' })).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('localizes default moreLabel via i18n when omitted and honors explicit override', () => {
    const zhView = renderWithI18n(
      RowActions,
      {
        actions: [{ label: '审批' }],
        maxVisible: 0,
      },
      'zh-CN',
    );
    expect(within(zhView.container).getByRole('button', { name: '更多操作' })).toBeTruthy();

    const customView = renderWithI18n(
      RowActions,
      {
        actions: [{ label: '审批' }],
        maxVisible: 0,
        moreLabel: '自定义更多',
      },
      'zh-CN',
    );
    expect(within(customView.container).getByRole('button', { name: '自定义更多' })).toBeTruthy();
  });

  it('does not close DropdownMenu on Escape when event was already defaultPrevented', async () => {
    const view = render(RowActions, {
      actions: [{ label: 'Approve', disabled: true }],
      maxVisible: 0,
    });
    const trigger = within(view.container).getByRole('button', { name: 'More actions' });

    trigger.focus();
    await fireEvent.click(trigger);
    expect(within(document.body).getByRole('menu', { name: 'More actions' })).toBeTruthy();

    const prevented = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    prevented.preventDefault();
    trigger.dispatchEvent(prevented);

    expect(within(document.body).getByRole('menu', { name: 'More actions' })).toBeTruthy();
  });
});
