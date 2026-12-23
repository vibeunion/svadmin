import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Anchor from './Anchor.svelte';
import Countdown from './Countdown.svelte';
import Horizon19UIHost from './horizon19-ui.test-host.svelte';
import Rate from './Rate.svelte';
import Statistic from './Statistic.svelte';
import Timeline from './Timeline.svelte';
import { resolveTimelineDotClass, resolveTimelineLineBorderStyle } from './timeline-styles.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

function mustQuery<E extends Element>(root: ParentNode, selector: string): E {
  const found = root.querySelector<E>(selector);
  if (!found) throw new Error(`Expected element matching ${selector}`);
  return found;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Horizon-19 Lane 1: Pure-Tailwind 0-<style> Display, Navigation & Micro-Interaction Controls', () => {
  it('enforces zero <style> blocks across all 10 refactored Horizon-19 @svadmin/ui components', () => {
    for (const rel of [
      './Timeline.svelte',
      './TimelineItem.svelte',
      './Anchor.svelte',
      './AnchorLink.svelte',
      './Statistic.svelte',
      './Countdown.svelte',
      './Rate.svelte',
      './InputGroup.svelte',
      './FloatButton.svelte',
      './FloatButtonGroup.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }
  });

  it('renders Timeline default hollow micro-pixel ring dots, solid dot mode, dashed/dotted connectors, and relative labels (h19-1)', () => {
    expect(resolveTimelineDotClass({ tone: 'success', dotType: 'hollow' })).toContain('bg-card');
    expect(resolveTimelineDotClass({ tone: 'success', dotType: 'hollow' })).toContain('border-emerald-500');
    expect(resolveTimelineDotClass({ tone: 'danger', dotType: 'solid' })).toContain('bg-destructive');
    expect(resolveTimelineLineBorderStyle('dashed')).toBe('border-dashed');
    expect(resolveTimelineLineBorderStyle('dotted')).toBe('border-dotted');

    const view = render(Timeline, {
      labelPosition: 'relative',
      lineType: 'dashed',
      items: [
        { id: 't1', title: 'Schema Check', time: '09:00', tone: 'success' },
        { id: 't2', title: 'Canary Traffic', time: '09:15', tone: 'info', active: true },
      ],
    });

    const root = mustQuery<HTMLOListElement>(view.container, 'ol');
    expect(root.getAttribute('data-dot-type')).toBe('hollow');
    expect(root.getAttribute('data-label-position')).toBe('relative');

    const dots = view.container.querySelectorAll<HTMLElement>('span[data-dot-type="hollow"]');
    expect(dots).toHaveLength(2);
    expect(dots[0]?.className).toContain('bg-card');
    expect(dots[1]?.className).toContain('ring-3');
    expect(view.container.querySelector('.border-dashed')).not.toBeNull();
  });

  it('renders Anchor vertical sliding active rail indicator, lineless mode, and horizontal underline mode (h19-2)', async () => {
    const onChange = vi.fn();
    const items = [
      { id: 'sec-overview', title: 'Overview' },
      { id: 'sec-metrics', title: 'Metrics', level: 2 },
    ];

    const verticalView = render(Anchor, {
      items,
      onChange,
    });

    const ink = mustQuery<HTMLElement>(verticalView.container, '[data-svadmin-anchor-ink]');
    expect(ink.className).toContain('bg-primary');

    const secondLink = mustQuery<HTMLAnchorElement>(
      verticalView.container,
      'a[data-anchor-target="sec-metrics"]',
    );
    await fireEvent.click(secondLink);
    await tick();
    expect(onChange).toHaveBeenCalledWith('sec-metrics');
    expect(secondLink.getAttribute('aria-current')).toBe('location');
    expect(secondLink.className).toContain('bg-[var(--svadmin-fill-2)]');

    cleanup();

    const horizView = render(Anchor, {
      items,
      direction: 'horizontal',
    });
    expect(horizView.container.querySelector('[data-svadmin-anchor-ink]')).toBeNull();
    const firstHorizLink = mustQuery<HTMLAnchorElement>(
      horizView.container,
      'a[data-anchor-target="sec-overview"]',
    );
    expect(firstHorizLink.className).toContain('border-b-2');
    expect(firstHorizLink.className).toContain('border-primary');
  });

  it('renders Statistic tabular-nums skeleton/value and Countdown millisecond SSS token with tick & finish callbacks (h19-3)', async () => {
    const statLoading = render(Statistic, {
      title: 'Throughput',
      value: 12840,
      loading: true,
    });
    expect(statLoading.container.querySelector('.animate-pulse')).not.toBeNull();
    cleanup();

    const statReady = render(Statistic, {
      title: 'Throughput',
      value: 12840,
      suffix: 'req/s',
    });
    expect(statReady.container.textContent).toContain('12,840');
    expect(statReady.container.textContent).toContain('req/s');
    cleanup();

    vi.useFakeTimers();
    const now = new Date('2026-12-23T00:00:00.000Z').getTime();
    vi.setSystemTime(now);
    const onChange = vi.fn();
    const onFinish = vi.fn();

    const cdView = render(Countdown, {
      props: {
        title: 'Flash Window',
        target: now + 1500,
        now,
        format: 'ss:SSS',
        onChange,
        onFinish,
      },
    });

    const valNode = mustQuery<HTMLElement>(cdView.container, '[data-slot="countdown-value"]');
    expect(valNode.className).toContain('tabular-nums');
    expect(valNode.textContent?.trim()).toBe('01:500');

    await vi.advanceTimersByTimeAsync(100);
    expect(onChange).toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1600);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(cdView.container.querySelector('[data-finished="true"]')).not.toBeNull();
  });

  it('supports Rate half-star keyboard stepping, hover scale micro-interaction, and 3-tier grading colors (h19-4)', async () => {
    const onChange = vi.fn();
    const rateView = render(Rate, {
      value: 2.5,
      allowHalf: true,
      onChange,
    });

    const halfOverlay = mustQuery<HTMLElement>(rateView.container, '.svadmin-rate__half');
    expect(halfOverlay.className).toContain('w-1/2');
    expect(halfOverlay.className).toContain('overflow-hidden');

    const thirdRadio = rateView.getAllByRole('radio')[2];
    if (!thirdRadio) throw new Error('Expected third star button');
    expect(thirdRadio.getAttribute('aria-checked')).toBe('mixed');
    expect(thirdRadio.className).toContain('hover:scale-110');

    await fireEvent.keyDown(thirdRadio, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith(3);

    cleanup();

    const gradedLow = render(Rate, { value: 1, grading: true });
    const lowRoot = mustQuery<HTMLElement>(gradedLow.container, '.svadmin-rate');
    expect(lowRoot.getAttribute('data-grade')).toBe('low');
    cleanup();

    const gradedHigh = render(Rate, { value: 5, grading: true });
    const highRoot = mustQuery<HTMLElement>(gradedHigh.container, '.svadmin-rate');
    expect(highRoot.getAttribute('data-grade')).toBe('high');
  });

  it('renders pure-Tailwind InputGroup flat fill-2 addons & compact border merging plus FloatButtonGroup click/Escape toggle (h19-5)', async () => {
    const onFloatOpenChange = vi.fn();
    const onChildFloatClick = vi.fn();

    const view = render(Horizon19UIHost, {
      addBefore: 'TCP',
      addAfter: ':9000',
      onFloatOpenChange,
      onChildFloatClick,
    });

    const beforeAddon = mustQuery<HTMLElement>(view.container, '.svadmin-input-group__addon--before');
    expect(beforeAddon.className).toContain('rounded-s-[2px]');
    expect(beforeAddon.className).toContain('bg-[var(--svadmin-fill-2)]');
    expect(beforeAddon.textContent).toBe('TCP');

    const groupRoot = mustQuery<HTMLElement>(
      view.container,
      '[data-svadmin-component="FloatButtonGroup"]',
    );
    expect(groupRoot.getAttribute('data-open')).toBe('false');

    const trigger = mustQuery<HTMLButtonElement>(
      view.container,
      '.svadmin-float-button-group__trigger',
    );
    await fireEvent.click(trigger);
    expect(onFloatOpenChange).toHaveBeenLastCalledWith(true);
    expect(groupRoot.getAttribute('data-open')).toBe('true');

    const childFloat = view.getByRole('button', { name: 'Create ticket' });
    await fireEvent.click(childFloat);
    expect(onChildFloatClick).toHaveBeenCalledTimes(1);

    await fireEvent.keyDown(document, { key: 'Escape' });
    expect(onFloatOpenChange).toHaveBeenLastCalledWith(false);
    expect(groupRoot.getAttribute('data-open')).toBe('false');

    cleanup();

    const compactView = render(Horizon19UIHost, { compact: true });
    const compactRoot = mustQuery<HTMLElement>(compactView.container, '.svadmin-input-group');
    expect(compactRoot.getAttribute('data-compact')).toBe('true');
    const controlSpan = mustQuery<HTMLElement>(
      compactView.container,
      '.svadmin-input-group__control',
    );
    expect(controlSpan.className).toContain('[&>*:not(:first-child)]:-ms-px');
  });
});
