import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetI18n } from '@svadmin/core';
import { registerAllLocalePacks } from '../../../core/src/locales/index.js';
import Wave15P0Harness from '../../test/fixtures/Wave15P0Harness.svelte';

describe('Wave 15 P0 closures', () => {
  let animateSpy: ReturnType<typeof vi.spyOn> | undefined;

  beforeAll(() => {
    animateSpy = vi.spyOn(Element.prototype, 'animate').mockImplementation(() => ({
      finished: Promise.resolve({} as Animation),
      cancel: () => {},
      finish: () => {},
      play: () => {},
      pause: () => {},
      reverse: () => {},
      persist: () => {},
      commitStyles: () => {},
      updatePlaybackRate: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
      onfinish: null,
      oncancel: null,
      onremove: null,
      effect: null,
      id: '',
      pending: false,
      playState: 'finished',
      replaceState: 'active',
      startTime: 0,
      currentTime: 0,
      playbackRate: 1,
      timeline: null,
    }) as unknown as Animation);
  });

  afterAll(() => {
    animateSpy?.mockRestore();
  });

  beforeEach(() => {
    localStorage.clear();
    resetI18n();
    if (typeof document !== 'undefined') {
      document.documentElement.dir = '';
      document.documentElement.lang = '';
    }
  });

  it('Sidebar displays 7-locale names and syncs html dir=rtl when switching to ar-EG', async () => {
    registerAllLocalePacks();
    const { container } = render(Wave15P0Harness, {
      props: { mode: 'sidebar-rtl', locale: 'en' },
    });

    const langSelect = await waitFor(() => {
      const sel = container.querySelector<HTMLSelectElement>('select[aria-label]');
      if (!sel) throw new Error('Expected language selector');
      return sel;
    });
    const optionTexts = Array.from(langSelect.options).map((o) => o.textContent);
    expect(optionTexts).toContain('العربية');
    expect(optionTexts).toContain('Deutsch');

    await fireEvent.change(langSelect, { target: { value: 'ar-EG' } });

    await waitFor(() => {
      expect(document.documentElement.dir).toBe('rtl');
      expect(document.documentElement.lang).toBe('ar-EG');
    });

    await fireEvent.change(langSelect, { target: { value: 'en' } });
    await waitFor(() => {
      expect(document.documentElement.dir).toBe('ltr');
    });
  });

  it('Popconfirm localizes default button labels and keeps open with error on rejected async confirm', async () => {
    let rejectConfirm!: (reason?: unknown) => void;
    const onAsyncConfirm = vi.fn(
      () => new Promise<void>((_, reject) => {
        rejectConfirm = reject;
      }),
    );

    const { container } = render(Wave15P0Harness, {
      props: { mode: 'popconfirm', locale: 'en', onAsyncConfirm },
    });

    const trigger = container.querySelector<HTMLButtonElement>('[data-pop-trigger]');
    if (!trigger) throw new Error('Expected Popconfirm trigger');
    await fireEvent.click(trigger);

    const confirmBtn = await waitFor(() => {
      const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-confirm-weight="light"] button'));
      const btn = buttons.find((b) => b.textContent?.trim() === 'Confirm' || b.textContent?.trim() === 'OK');
      if (!btn) throw new Error('Expected localized Confirm button');
      return btn;
    });
    const cancelBtn = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-confirm-weight="light"] button')).find(
      (b) => b.textContent?.trim() === 'Cancel',
    );
    expect(cancelBtn).toBeTruthy();

    await fireEvent.click(confirmBtn);
    expect(onAsyncConfirm).toHaveBeenCalledTimes(1);
    expect(confirmBtn.disabled).toBe(true);

    rejectConfirm(new Error('Permission denied'));
    await waitFor(() => {
      const alertEl = document.querySelector<HTMLElement>('[data-confirm-weight="light"] [role="alert"]');
      expect(alertEl?.textContent).toContain('Permission denied');
      expect(confirmBtn.disabled).toBe(false);
    });
  });

  it('Image preview launches standalone lightbox and ImagePreviewGroup opens gallery at clicked index', async () => {
    const { container } = render(Wave15P0Harness, {
      props: { mode: 'image-lightbox' },
    });

    const soloBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Preview Solo Image"]');
    if (!soloBtn) throw new Error('Expected Solo Image preview button');
    await fireEvent.click(soloBtn);

    await waitFor(() => {
      const stageImg = document.querySelector<HTMLImageElement>('.svadmin-image-preview__stage img');
      expect(stageImg?.getAttribute('src')).toBe('https://example.test/solo.png');
    });

    const closeBtn = document.querySelector<HTMLButtonElement>('.svadmin-image-preview__close');
    if (closeBtn) await fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(document.querySelector('.svadmin-image-preview')).toBeNull();
    });

    const secondBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Preview Second Photo"]');
    if (!secondBtn) throw new Error('Expected Second Photo preview button');
    await fireEvent.click(secondBtn);

    await waitFor(() => {
      const stageImg = document.querySelector<HTMLImageElement>('.svadmin-image-preview__stage img');
      expect(stageImg?.getAttribute('src')).toBe('https://example.test/second.png');
    });
  });

  it('Sheet supports top/bottom side, resizable handle, and nested same-side push depth', async () => {
    render(Wave15P0Harness, {
      props: { mode: 'sheets', sheetOpenOne: true, sheetOpenTwo: true, sheetBottomOpen: true },
    });

    await waitFor(() => {
      const panels = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="sheet"]'));
      expect(panels.length).toBe(3);
      const firstRight = panels.find((el) => el.querySelector('[data-sheet-one]'));
      expect(firstRight?.getAttribute('data-push-depth')).toBe('1');
      expect(firstRight?.querySelector('[data-sheet-resize-handle="right"]')).toBeTruthy();

      const bottomSheet = panels.find((el) => el.querySelector('[data-sheet-bottom]'));
      expect(bottomSheet?.getAttribute('data-side')).toBe('bottom');
      expect(bottomSheet?.querySelector('[data-sheet-resize-handle="bottom"]')).toBeTruthy();
    });
  });

  it('Dialog and ModalForm support draggable header offset and fullscreen toggle', async () => {
    render(Wave15P0Harness, {
      props: { mode: 'dialog-features', dialogOpen: true },
    });

    const content = await waitFor(() => {
      const el = document.querySelector<HTMLElement>('[data-slot="dialog-content"]');
      if (!el) throw new Error('Expected dialog content');
      return el;
    });
    expect(content.getAttribute('data-draggable')).toBe('true');

    const header = content.querySelector<HTMLElement>('[data-slot="dialog-header"]');
    if (!header) throw new Error('Expected dialog header');
    await fireEvent.pointerDown(header, { clientX: 100, clientY: 100, button: 0 });
    await fireEvent.pointerMove(window, { clientX: 140, clientY: 125 });
    await fireEvent.pointerUp(window);
    expect(content.getAttribute('style')).toContain('40px');
    expect(content.getAttribute('style')).toContain('25px');

    const fsBtn = content.querySelector<HTMLButtonElement>('[data-dialog-fullscreen-toggle]');
    if (!fsBtn) throw new Error('Expected fullscreen toggle button');
    await fireEvent.click(fsBtn);
    expect(content.getAttribute('data-fullscreen')).toBe('true');
  });
});
