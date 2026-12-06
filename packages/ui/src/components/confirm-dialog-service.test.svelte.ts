import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ConfirmDialogHost from './ConfirmDialogHost.svelte';
import { confirmDialog } from '../confirm-dialog.svelte.js';

afterEach(() => {
  confirmDialog.clear();
  cleanup();
});

describe('imperative confirmDialog service', () => {
  it('resolves true on confirm and false on cancel', async () => {
    render(ConfirmDialogHost);

    const p1 = confirmDialog({
      title: 'Delete record',
      message: 'This action cannot be undone.',
      okText: 'Delete',
      cancelText: 'Keep',
    });

    await waitFor(() => expect(screen.getByText('Delete record')).toBeTruthy());
    await fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await p1).toBe(true);

    const p2 = confirmDialog.warning({
      title: 'Discard draft',
      message: 'Unsaved edits will be lost.',
      okText: 'Discard',
      cancelText: 'Back',
    });

    await waitFor(() => expect(screen.getByText('Discard draft')).toBeTruthy());
    await fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(await p2).toBe(false);
  });

  it('queues sequential dialogs and surfaces async rejection errors inline', async () => {
    render(ConfirmDialogHost);

    const onConfirmFail = vi.fn().mockRejectedValueOnce(new Error('Permission denied'));
    const p1 = confirmDialog.danger({
      title: 'First confirm',
      message: 'Will fail once',
      okText: 'Run',
      cancelText: 'Abort',
      onConfirm: onConfirmFail,
    });
    const p2 = confirmDialog.info({
      title: 'Second confirm',
      message: 'Queued next',
      okText: 'OK',
    });

    await waitFor(() => expect(screen.getByText('First confirm')).toBeTruthy());
    await fireEvent.click(screen.getByRole('button', { name: 'Run' }));

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Permission denied'));
    expect(screen.getByText('First confirm')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Abort' }));
    expect(await p1).toBe(false);

    await waitFor(() => expect(screen.getByText('Second confirm')).toBeTruthy());
    await fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(await p2).toBe(true);
  });
});
