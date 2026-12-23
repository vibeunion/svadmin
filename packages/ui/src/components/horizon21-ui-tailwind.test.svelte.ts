import { QueryClient } from '@tanstack/svelte-query';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CommentThread from './CommentThread.svelte';
import CursorListFooter from './CursorListFooter.svelte';
import InputPair from './InputPair.svelte';
import ListFooter from './ListFooter.svelte';
import PhoneInput from './PhoneInput.svelte';
import RadioItem from './RadioItem.svelte';
import TaskActionTestHost from './task-action.test-host.svelte';
import Typography from './Typography.svelte';
import TypographyEllipsis from './TypographyEllipsis.svelte';
import ViewModeToggle from './ViewModeToggle.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

function mustQuery<E extends Element>(root: ParentNode, selector: string): E {
  const found = root.querySelector<E>(selector);
  if (!found) throw new Error(`Expected element matching ${selector}`);
  return found;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-21 Lane 1: Pure-Tailwind 0-<style> Typography, Radio, Composite Inputs, ViewMode & List Footers', () => {
  it('enforces zero <style> blocks across all 11 refactored Horizon-21 @svadmin/ui components', () => {
    for (const rel of [
      './Typography.svelte',
      './TypographyEllipsis.svelte',
      './RadioItem.svelte',
      './PhoneInput.svelte',
      './InputPair.svelte',
      './CommentThread.svelte',
      './ViewModeToggle.svelte',
      './CancelTaskButton.svelte',
      './RetryTaskButton.svelte',
      './ListFooter.svelte',
      './CursorListFooter.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }
  });

  it('renders pure-Tailwind Typography headings/blockquote and TypographyEllipsis middle-ellipsis & line clamp (h21-1)', () => {
    const hView = render(Typography, {
      heading: 2,
      text: 'Cluster Control Plane',
    });
    const h2 = mustQuery<HTMLHeadingElement>(hView.container, 'h2');
    expect(h2.textContent).toContain('Cluster Control Plane');
    expect(h2.getAttribute('data-heading')).toBe('2');
    cleanup();

    const quoteView = render(Typography, {
      blockquote: true,
      text: 'Zero-eval AST enforcement active.',
    });
    const bq = mustQuery<HTMLElement>(quoteView.container, '[data-blockquote="true"]');
    expect(bq.textContent).toContain('Zero-eval AST enforcement active.');
    cleanup();

    const midView = render(TypographyEllipsis, {
      text: 'tenant-archive-snapshot-2026-12-23.tar.zst',
      maxChars: 24,
      suffixCount: 8,
    });
    expect(midView.container.textContent).toContain('.tar.zst');
  });

  it('renders pure-Tailwind peer RadioItem indicator, flat fill-2 PhoneInput E.164 sync, and InputPair status fills (h21-2 & h21-3)', async () => {
    const onRadioChange = vi.fn();
    const radioView = render(RadioItem, {
      value: 'tokyo',
      label: 'Tokyo Zone',
      checked: true,
      onchange: onRadioChange,
    });
    const radioLabel = mustQuery<HTMLLabelElement>(
      radioView.container,
      '[data-svadmin-component="RadioItem"]',
    );
    expect(radioLabel.getAttribute('data-checked')).toBe('true');
    expect(radioLabel.textContent).toContain('Tokyo Zone');
    cleanup();

    const onPhoneChange = vi.fn();
    const phoneView = render(PhoneInput, {
      country: 'SG',
      nationalNumber: '91234567',
      status: 'warning',
      onchange: onPhoneChange,
    });
    const phoneInput = mustQuery<HTMLInputElement>(phoneView.container, 'input[type="tel"]');
    await fireEvent.input(phoneInput, { target: { value: '98887777' } });
    expect(onPhoneChange).toHaveBeenCalledWith(
      expect.objectContaining({ country: 'SG', nationalNumber: '98887777' }),
    );
    cleanup();

    const onPairChange = vi.fn();
    const pairView = render(InputPair, {
      defaultValue: ['100', '500'],
      status: 'error',
      allowClear: true,
      onchange: onPairChange,
    });
    const pairInputs = pairView.container.querySelectorAll<HTMLInputElement>('input');
    expect(pairInputs).toHaveLength(2);
    const secondInput = pairInputs[1];
    if (!secondInput) throw new Error('Expected second InputPair input');
    await fireEvent.input(secondInput, { target: { value: '800' } });
    expect(onPairChange).toHaveBeenCalledWith(['100', '800']);
  });

  it('renders pure-Tailwind ViewModeToggle borderless track, CommentThread nested replies, Task buttons, and CursorListFooter (h21-4 & h21-5)', async () => {
    const onModeChange = vi.fn();
    const modeView = render(ViewModeToggle, {
      value: 'table',
      onchange: onModeChange,
    });
    const cardsBtn = modeView.getByRole('button', { name: 'Card view' });
    await fireEvent.click(cardsBtn);
    expect(onModeChange).toHaveBeenCalledWith('cards');
    cleanup();

    const onCommentSubmit = vi.fn();
    const threadView = render(CommentThread, {
      comments: [
        {
          id: 'c1',
          author: 'SRE Lead',
          content: 'Replica lag normalized.',
          replies: [{ id: 'c1-r1', author: 'Release Bot', content: 'Verified under 50ms.' }],
        },
      ],
      onsubmit: onCommentSubmit,
    });
    expect(threadView.container.textContent).toContain('Replica lag normalized.');
    expect(threadView.container.textContent).toContain('Verified under 50ms.');
    cleanup();

    const cancel = vi.fn(async (id: string) => ({ id }));
    const retry = vi.fn(async (id: string) => ({ id }));
    const taskProvider = {
      submit: async () => ({ id: 'job-9', wait: async () => ({ id: 'job-9' }) }),
      get: async (id: string) => ({ id }),
      cancel,
      retry,
    };
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const taskHost = render(TaskActionTestHost, {
      provider: taskProvider,
      queryClient,
      action: 'both',
      taskId: 'job-9',
      onSuccess: () => undefined,
      onError: undefined,
    });
    const actionButtons = taskHost.getAllByRole('button');
    const retryBtn = actionButtons[0];
    const cancelBtn = actionButtons[1];
    if (!retryBtn || !cancelBtn) throw new Error('Expected Retry and Cancel task buttons');
    await fireEvent.click(retryBtn);
    await tick();
    expect(retry).toHaveBeenCalledWith('job-9');
    await new Promise((r) => setTimeout(r, 10));
    await fireEvent.click(cancelBtn);
    await tick();
    expect(cancel).toHaveBeenCalledWith('job-9');
    queryClient.clear();
    cleanup();

    const onPageChange = vi.fn();
    const footerView = render(ListFooter, {
      label: 'Orders',
      total: 48,
      page: 1,
      totalPages: 3,
      showSummary: true,
      onPageChange,
    });
    expect(footerView.container.querySelector('[data-svadmin-list-footer]')).toBeTruthy();
    cleanup();

    const onNext = vi.fn();
    const cursorView = render(CursorListFooter, {
      label: 'Events',
      page: 2,
      loadedCount: 40,
      hasPrevious: true,
      hasNext: true,
      onPrevious: () => undefined,
      onNext,
    });
    const nextBtns = cursorView.container.querySelectorAll<HTMLButtonElement>(
      '.svadmin-cursor-list-footer__control',
    );
    const nextBtn = nextBtns[1];
    if (!nextBtn) throw new Error('Expected next cursor button');
    await fireEvent.click(nextBtn);
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
