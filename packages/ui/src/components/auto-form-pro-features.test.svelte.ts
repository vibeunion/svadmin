import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetToast } from '@svadmin/core';
import AutoFormProHarness from '../../test/fixtures/AutoFormProHarness.svelte';

describe('AutoForm & JsonSchemaForm pro features', () => {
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
    resetToast();
    localStorage.clear();
  });

  it('applies horizontal layout attributes, custom labelWidth/labelAlign, and scrollToFirstError on AutoForm', async () => {
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    const { container } = render(AutoFormProHarness, {
      props: {
        layout: 'horizontal',
        labelWidth: 180,
        labelAlign: 'right',
        scrollToFirstError: true,
      },
    });

    await waitFor(() => {
      expect(container.querySelector('form[data-form-layout="horizontal"]')).toBeTruthy();
    });

    const form = container.querySelector<HTMLFormElement>('form[data-form-layout="horizontal"]');
    if (!form) throw new Error('Expected horizontal form');
    expect(form.getAttribute('data-label-align')).toBe('right');
    expect(form.getAttribute('style')).toMatch(/--svadmin-form-label-width:\s*180px/);

    // Submit empty required fields -> cross-field & required errors trigger scrollIntoView
    await fireEvent.submit(form);
    await waitFor(() => {
      expect(container.querySelectorAll('[data-svadmin-field-error]').length).toBeGreaterThan(0);
      expect(scrollSpy).toHaveBeenCalled();
    });
  });

  it('renders readonly descriptions grid when mode="show" and readonlyMode="descriptions"', async () => {
    const { container } = render(AutoFormProHarness, {
      props: {
        mode: 'show',
        id: '1',
        readonlyMode: 'descriptions',
      },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-readonly-mode="descriptions"]')).toBeTruthy();
    });

    const readonlyBox = container.querySelector('[data-svadmin-readonly-mode="descriptions"]');
    if (!readonlyBox) throw new Error('Expected readonly descriptions');
    expect(readonlyBox.querySelector('dl')).toBeTruthy();
    expect(readonlyBox.textContent).toContain('Alice');
  });

  it('runs cross-field validate(value, values) + form-level validate and convertValues/transformValues', async () => {
    const onUpdate = vi.fn();
    const { container, findByLabelText } = render(AutoFormProHarness, {
      props: {
        mode: 'edit',
        id: '1',
        initialRecord: { id: '1', name: 'Alice', password: 'pw1', confirmPassword: 'pw1', tags: '  alpha  ' },
        convertValues: (vals) => ({ ...vals, name: String(vals['name'] ?? '').toUpperCase() }),
        transformValues: (vals) => ({ ...vals, tags: `${String(vals['tags'] ?? '')}:submitted` }),
        validate: (vals) => (vals['name'] === 'FORBIDDEN' ? { name: 'Name is reserved' } : null),
        onUpdate,
      },
    });

    const nameInput = await findByLabelText(/Name/i) as HTMLInputElement;
    await waitFor(() => {
      expect(nameInput.value).toBe('ALICE');
    });

    const confirmInput = await findByLabelText(/Confirm Password/i) as HTMLInputElement;
    await fireEvent.input(confirmInput, { target: { value: 'mismatch' } });
    const form = container.querySelector<HTMLFormElement>('form');
    if (!form) throw new Error('Expected form element');
    await fireEvent.submit(form);

    await waitFor(() => {
      expect(container.textContent).toContain('Passwords do not match');
    });
    expect(onUpdate).not.toHaveBeenCalled();

    // Test form-level validate
    await fireEvent.input(confirmInput, { target: { value: 'pw1' } });
    await fireEvent.input(nameInput, { target: { value: 'FORBIDDEN' } });
    await fireEvent.submit(form);

    await waitFor(() => {
      expect(container.textContent).toContain('Name is reserved');
    });
    expect(onUpdate).not.toHaveBeenCalled();

    // Fix inputs and submit -> verify field transform + form transformValues applied
    await fireEvent.input(nameInput, { target: { value: 'Bob' } });
    await fireEvent.submit(form);

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Bob',
        tags: 'alpha:submitted',
      }));
    });
  });

  it('supports horizontal layout and scrollToFirstError on JsonSchemaForm', async () => {
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    const { container } = render(AutoFormProHarness, {
      props: {
        target: 'jsonschema',
        layout: 'horizontal',
        labelWidth: '9rem',
        labelAlign: 'right',
        scrollToFirstError: true,
        onJsonSubmit: () => {},
      },
    });

    const form = container.querySelector<HTMLFormElement>('[data-testid="json-schema-form"]');
    if (!form) throw new Error('Expected json-schema-form element');
    expect(form.getAttribute('data-form-layout')).toBe('horizontal');
    expect(form.getAttribute('data-label-align')).toBe('right');
    expect(form.getAttribute('style')).toMatch(/--svadmin-form-label-width:\s*9rem/);

    await fireEvent.submit(form);
    await waitFor(() => {
      expect(scrollSpy).toHaveBeenCalled();
    });
  });
});
