import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import ConfirmDialog from './ConfirmDialog.svelte';

describe('ConfirmDialog', () => {
  it('invokes oncancel once when an async confirm keeps the dialog open and the user cancels', async () => {
    const onconfirm = vi.fn();
    const oncancel = vi.fn();

    render(ConfirmDialog, {
      open: true,
      title: 'Delete item',
      message: 'This cannot be undone.',
      confirmText: 'Confirm',
      cancelText: 'Cancel',
      onconfirm,
      oncancel,
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(onconfirm).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('alertdialog')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(oncancel).toHaveBeenCalledTimes(1));
  });

  it('ignores Escape while loading and does not call oncancel', async () => {
    const oncancel = vi.fn();

    render(ConfirmDialog, {
      open: true,
      title: 'Delete item',
      message: 'This cannot be undone.',
      confirmText: 'Confirm',
      cancelText: 'Cancel',
      loading: true,
      onconfirm: vi.fn(),
      oncancel,
    });

    await fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await new Promise((resolve) => setTimeout(resolve, 30));

    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(oncancel).not.toHaveBeenCalled();
  });

  it('honors confirmDisabled, renders error alerts, and renders children outside the description paragraph', () => {
    const children = createRawSnippet(() => ({
      render: () => '<div data-testid="confirm-body"><strong>Extra content</strong></div>',
    }));

    render(ConfirmDialog, {
      open: true,
      title: 'Delete item',
      message: 'This cannot be undone.',
      confirmText: 'Confirm',
      cancelText: 'Cancel',
      confirmDisabled: true,
      error: 'The request failed.',
      children,
      onconfirm: vi.fn(),
      oncancel: vi.fn(),
    });

    expect((screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('alert').textContent).toBe('The request failed.');

    const body = document.querySelector('.svadmin-confirm-dialog__body');
    expect(body).toBeTruthy();
    expect(body?.querySelector('[data-testid="confirm-body"]')).toBeTruthy();
    expect(body?.closest('p')).toBeNull();
  });
});