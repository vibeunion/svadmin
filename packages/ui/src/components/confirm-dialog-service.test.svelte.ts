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

  it('collects prompt input, validates required values, and resolves trimmed text', async () => {
    render(ConfirmDialogHost);

    const pending = confirmDialog.prompt({
      title: 'Rename view',
      label: 'View name',
      requiredMessage: 'Name is required',
      okText: 'Save',
      cancelText: 'Cancel',
    });

    await waitFor(() => expect(screen.getByLabelText('View name')).toBeTruthy());
    const input = screen.getByLabelText('View name') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: '   ' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Name is required'));

    await fireEvent.input(input, { target: { value: '  Default view  ' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await pending).toBe('Default view');
  });

  it('resolves prompt cancellation and supports Ctrl+Enter submit for multiline input', async () => {
    render(ConfirmDialogHost);

    const cancelled = confirmDialog.prompt({
      title: 'Add note',
      label: 'Note',
      required: false,
      cancelText: 'Skip',
    });
    await waitFor(() => expect(screen.getByLabelText('Note')).toBeTruthy());
    await fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(await cancelled).toBeNull();

    const multi = confirmDialog.prompt({
      title: 'Reason',
      label: 'Reason details',
      multiline: true,
      required: false,
      confirmText: 'Send',
    });
    await waitFor(() => expect(screen.getByLabelText('Reason details')).toBeTruthy());
    const textarea = screen.getByLabelText('Reason details') as HTMLTextAreaElement;
    await fireEvent.input(textarea, { target: { value: 'line one\nline two' } });
    await fireEvent.keyDown(textarea, { key: 'Enter', ctrlKey: true });
    expect(await multi).toBe('line one\nline two');
  });

  it('keeps a prompt open and shows inline errors when onConfirm rejects', async () => {
    render(ConfirmDialogHost);

    const onConfirm = vi
      .fn()
      .mockRejectedValueOnce(new Error('Already exists'))
      .mockResolvedValueOnce(undefined);
    const pending = confirmDialog.prompt({
      title: 'Create tag',
      label: 'Tag name',
      okText: 'Create',
      onConfirm,
    });

    await waitFor(() => expect(screen.getByLabelText('Tag name')).toBeTruthy());
    const input = screen.getByLabelText('Tag name') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'release' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Already exists'));
    expect(screen.getByLabelText('Tag name')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(await pending).toBe('release');
    expect(onConfirm).toHaveBeenCalledTimes(2);
    expect(onConfirm).toHaveBeenLastCalledWith('release');
  });

  it('resolves choice dialogs for confirm, alternate, and cancel', async () => {
    render(ConfirmDialogHost);

    const confirmed = confirmDialog.choice({
      title: 'Publish changes',
      message: 'Publish now?',
      okText: 'Publish',
      alternateText: 'Schedule',
      cancelText: 'Cancel',
    });
    await waitFor(() => expect(screen.getByText('Publish changes')).toBeTruthy());
    await fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(await confirmed).toBe('confirm');

    const alternate = confirmDialog.choice({
      title: 'Publish changes',
      message: 'Publish now?',
      okText: 'Publish',
      alternateText: 'Schedule',
      cancelText: 'Cancel',
    });
    await waitFor(() => expect(screen.getByText('Publish changes')).toBeTruthy());
    await fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    expect(await alternate).toBe('alternate');

    const cancelled = confirmDialog.choice({
      title: 'Publish changes',
      message: 'Publish now?',
      okText: 'Publish',
      alternateText: 'Schedule',
      cancelText: 'Cancel',
    });
    await waitFor(() => expect(screen.getByText('Publish changes')).toBeTruthy());
    await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await cancelled).toBe('cancel');
  });

  it('surfaces async onAlternate rejection without closing the choice dialog', async () => {
    render(ConfirmDialogHost);

    const onAlternate = vi
      .fn()
      .mockRejectedValueOnce(new Error('Schedule unavailable'))
      .mockResolvedValueOnce(undefined);
    const pending = confirmDialog.choice({
      title: 'Publish changes',
      message: 'Publish now?',
      okText: 'Publish',
      alternateText: 'Schedule',
      cancelText: 'Cancel',
      onAlternate,
    });

    await waitFor(() => expect(screen.getByText('Publish changes')).toBeTruthy());
    await fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Schedule unavailable'));

    await fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    expect(await pending).toBe('alternate');
    expect(onAlternate).toHaveBeenCalledTimes(2);
  });
});
