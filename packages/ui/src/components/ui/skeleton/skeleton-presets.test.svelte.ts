import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import {
  Avatar as SkeletonAvatar,
  Button as SkeletonButton,
  Input as SkeletonInput,
  Table as SkeletonTable,
  Form as SkeletonForm,
} from './index.js';

describe('Skeleton presets', () => {
  it('renders Avatar, Button, and Input skeleton presets with token attributes', () => {
    const avatar = render(SkeletonAvatar, { props: { size: 'lg', shape: 'square', active: false } });
    const avatarEl = avatar.container.querySelector('[data-slot="skeleton-avatar"]');
    expect(avatarEl?.getAttribute('data-shape')).toBe('square');
    expect(avatarEl?.getAttribute('data-animation')).toBe('false');

    const btn = render(SkeletonButton, { props: { size: 'sm', shape: 'round', block: true } });
    const btnEl = btn.container.querySelector('[data-slot="skeleton-button"]') as HTMLElement | null;
    expect(btnEl?.getAttribute('data-size')).toBe('sm');
    expect(btnEl?.style.width).toBe('100%');

    const input = render(SkeletonInput, { props: { size: 'lg', block: false } });
    const inputEl = input.container.querySelector('[data-slot="skeleton-input"]');
    expect(inputEl?.getAttribute('data-size')).toBe('lg');
    expect(inputEl?.classList.contains('w-48')).toBe(true);
  });

  it('renders Table and Form skeleton presets with expected structure', () => {
    const table = render(SkeletonTable, { props: { rows: 3, columns: 5, showHeader: true } });
    expect(table.container.querySelector('[data-slot="skeleton-table-header"]')).not.toBeNull();
    expect(table.container.querySelectorAll('[data-slot="skeleton-table-row"]').length).toBe(3);

    const form = render(SkeletonForm, { props: { fields: 4, columns: 2, showActions: true } });
    expect(form.container.querySelectorAll('[data-slot="skeleton-form-field"]').length).toBe(4);
    expect(form.container.querySelector('[data-slot="skeleton-form-actions"]')).not.toBeNull();
  });
});
