import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { buttonVariants } from './button-variants';
import ButtonRefHarness from '../../../../test/fixtures/ButtonRefHarness.svelte';
import ButtonDisabledReasonHarness from '../../../../test/fixtures/ButtonDisabledReasonHarness.svelte';

describe('buttonVariants', () => {
	it('returns stable semantic @layer components markers and merges caller Tailwind v4 utilities', () => {
		const classes = buttonVariants({ variant: 'default' });

		expect(classes).toContain('svadmin-button');
		expect(classes).toContain('svadmin-button--default');
		expect(classes).toContain('svadmin-button-size--default');

		const overridden = buttonVariants({ variant: 'default', class: 'px-2 px-6' });
		expect(overridden).toContain('svadmin-button--default');
		expect(overridden).toContain('px-6');
		expect(overridden).not.toContain('px-2');
	});

	it('emits semantic variant markers for every public variant', () => {
		for (const variant of ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link', 'dashed', 'text'] as const) {
			expect(buttonVariants({ variant })).toContain(`svadmin-button--${variant}`);
		}
	});

	it('preserves sizes, null suppression, and additional classes for composition', () => {
		const composed = buttonVariants({ variant: 'outline', size: 'sm', class: 'custom', className: 'extra' });
		expect(composed).toContain('svadmin-button');
		expect(composed).toContain('svadmin-button--outline');
		expect(composed).toContain('svadmin-button-size--sm');
		expect(composed.endsWith(' custom extra')).toBe(true);

		const suppressed = buttonVariants({ variant: null, size: null });
		expect(suppressed).toContain('svadmin-button');
		expect(suppressed).not.toContain('svadmin-button--');
		expect(suppressed).not.toContain('svadmin-button-size--');
	});

	it('binds the actual element when switching between button and link', async () => {
		const { rerender } = render(ButtonRefHarness);
		await waitFor(() => expect(screen.getByTestId('bound-button-tag').textContent).toBe('BUTTON'));
		expect(screen.getByRole('button', { name: 'Reference action' })).not.toBeNull();
		await rerender({ href: '/destination' });
		await waitFor(() => expect(screen.getByTestId('bound-button-tag').textContent).toBe('A'));
		expect(screen.getByRole('link', { name: 'Reference action' }).getAttribute('href')).toBe('/destination');
		await rerender({ href: '' });
		await waitFor(() => expect(screen.getByTestId('bound-button-tag').textContent).toBe('BUTTON'));
	});
});

describe('disabledReason', () => {
	it('renders critical reasons inline without requiring hover or duplicating a tooltip', async () => {
		render(ButtonDisabledReasonHarness, {
			props: {
				disabledReason: 'Choose a future deadline before claiming',
				disabledReasonDisplay: 'inline',
				ariaLabel: 'Claim task',
				restrictionClass: 'parent-layout',
				restrictionStyle: 'grid-column: span 2;',
			},
		});
		const button = screen.getByRole('button', { name: 'Claim task' });
		const wrapper = screen.getByRole('group', { name: 'Claim task' });
		const description = document.getElementById(button.getAttribute('aria-describedby') ?? '');
		expect(description?.textContent).toBe('Choose a future deadline before claiming');
		expect(description?.getAttribute('data-slot')).toBe('button-restriction-description');
		expect(description?.classList.contains('svadmin-sr-only')).toBe(false);
		expect(button.hasAttribute('disabled')).toBe(true);
		expect(button.getAttribute('disabledreasondisplay')).toBeNull();
		expect(wrapper.classList.contains('parent-layout')).toBe(true);
		expect(wrapper.style.gridColumn).toBe('span 2');
		expect(wrapper.tabIndex).toBe(-1);
		await fireEvent.pointerEnter(wrapper, { pointerType: 'mouse' });
		expect(screen.queryByRole('tooltip')).toBeNull();
	});

	it('keeps inline restricted links inert and removes the notice when resolved', async () => {
		const onclick = vi.fn();
		const { rerender } = render(ButtonDisabledReasonHarness, {
			props: { href: '#submit', disabledReason: 'Approval required', disabledReasonDisplay: 'inline', onclick },
		});
		const link = screen.getByRole('link', { name: 'Command action' });
		expect(link.hasAttribute('href')).toBe(false);
		await fireEvent.click(link);
		expect(onclick).not.toHaveBeenCalled();
		await rerender({ href: '#submit', disabledReason: '', disabledReasonDisplay: 'inline', onclick });
		expect(screen.queryByText('Approval required')).toBeNull();
		expect(screen.queryByRole('group')).toBeNull();
		const enabled = screen.getByRole('link', { name: 'Command action' });
		expect(enabled.getAttribute('href')).toBe('#submit');
		await fireEvent.click(enabled);
		expect(onclick).toHaveBeenCalledOnce();
	});

	it('switches reason presentation without changing the disabled control', async () => {
		const { rerender } = render(ButtonDisabledReasonHarness, {
			props: { disabledReason: 'Required field', disabledReasonDisplay: 'inline' },
		});
		expect(document.querySelector('[data-slot="button-restriction-description"]')).not.toBeNull();
		await rerender({ disabledReason: 'Required field', disabledReasonDisplay: 'tooltip' });
		expect(document.querySelector('[data-slot="button-restriction-description"]')).toBeNull();
		expect(screen.getByRole('button').hasAttribute('disabled')).toBe(true);
		const wrapper = screen.getByRole('group');
		wrapper.focus();
		expect((await screen.findByRole('tooltip')).textContent?.trim()).toBe('Required field');
	});

	it('names the focusable restriction and accepts parent layout attributes', () => {
		render(ButtonDisabledReasonHarness, {
			props: {
				disabledReason: 'Frozen', ariaLabel: 'Submit order',
				restrictionClass: 'flex-1', restrictionStyle: 'grid-column: span 2;',
			},
		});
		const wrapper = screen.getByRole('group', { name: 'Submit order' });
		expect(wrapper.classList.contains('flex-1')).toBe(true);
		expect(wrapper.style.gridColumn).toBe('span 2');
		expect(wrapper.tabIndex).toBe(0);
	});

	it('blocks link callbacks until the restriction is removed', async () => {
		const onclick = vi.fn();
		const { rerender } = render(ButtonDisabledReasonHarness, {
			props: { href: '#submit', disabledReason: 'Frozen', onclick },
		});
		const link = screen.getByRole('link', { name: 'Command action' });
		expect(link.hasAttribute('href')).toBe(false);
		await fireEvent.click(link);
		expect(onclick).not.toHaveBeenCalled();
		await rerender({ href: '#submit', disabledReason: '', onclick });
		const enabled = screen.getByRole('link', { name: 'Command action' });
		expect(enabled.getAttribute('href')).toBe('#submit');
		await fireEvent.click(enabled);
		expect(onclick).toHaveBeenCalledOnce();
	});

	it('keeps explicitly disabled links blocked without a reason', async () => {
		const onclick = vi.fn();
		render(ButtonDisabledReasonHarness, { props: { href: '#submit', disabled: true, onclick } });
		await fireEvent.click(screen.getByRole('link', { name: 'Command action' }));
		expect(onclick).not.toHaveBeenCalled();
	});

	it('exposes the restriction on keyboard focus', async () => {
		render(ButtonDisabledReasonHarness, { props: { disabledReason: 'Frozen' } });
		const wrapper = screen.getByRole('button', { name: 'Command action' })
			.closest<HTMLElement>('[data-slot="button-restriction"]');
		expect(wrapper?.tabIndex).toBe(0);
		wrapper?.focus();
		expect((await screen.findByRole('tooltip')).textContent?.trim()).toBe('Frozen');
	});

	it('leaves an empty reason enabled and does not wrap or leak the prop', () => {
		render(ButtonDisabledReasonHarness, { props: { disabledReason: '   ' } });
		const button = screen.getByRole('button', { name: 'Command action' });
		expect(button.hasAttribute('disabled')).toBe(false);
		expect(button.getAttribute('disabledreason')).toBeNull();
		expect(button.getAttribute('disabledReason')).toBeNull();
		expect(button.closest('[data-slot="button-restriction"]')).toBeNull();
		expect(screen.queryByRole('tooltip')).toBeNull();
	});

	it('disables a blocked command and exposes the reason on hover', async () => {
		const reason = 'Order is frozen；unfreeze it before submitting';
		render(ButtonDisabledReasonHarness, { props: { disabledReason: reason } });
		const button = screen.getByRole('button', { name: 'Command action' });
		expect(button.hasAttribute('disabled')).toBe(true);
		expect(button.getAttribute('disabledreason')).toBeNull();
		const wrapper = button.closest('[data-slot="button-restriction"]');
		expect(wrapper).not.toBeNull();
		expect(wrapper?.getAttribute('data-disabled-reason')).toBe(reason);
		expect(document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent).toBe(reason);
		await fireEvent.pointerEnter(wrapper as HTMLElement, { pointerType: 'mouse' });
		expect((await screen.findByRole('tooltip')).textContent?.trim()).toBe(reason);
	});
});
