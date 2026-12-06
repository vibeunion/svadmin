import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import Flex from './Flex.svelte';

describe('Flex layout primitive', () => {
  it('renders horizontal and vertical flex containers using spacing tokens', () => {
    const body = createRawSnippet(() => ({
      render: () => '<div><span>Item A</span><span>Item B</span></div>',
    }));

    const { container } = render(Flex, {
      props: {
        vertical: true,
        gap: 'md',
        align: 'center',
        justify: 'between',
        wrap: true,
        inline: true,
        children: body,
      },
    });

    const el = container.querySelector('[data-slot="flex"]') as HTMLElement | null;
    expect(el).not.toBeNull();
    expect(el?.getAttribute('data-vertical')).toBe('true');
    expect(el?.getAttribute('data-inline')).toBe('true');
    expect(el?.style.display).toBe('inline-flex');
    expect(el?.style.flexDirection).toBe('column');
    expect(el?.style.flexWrap).toBe('wrap');
    expect(el?.style.justifyContent).toBe('space-between');
    expect(el?.style.alignItems).toBe('center');
    expect(el?.style.gap).toContain('--svadmin-space-3');
  });

  it('supports numeric gap and semantic element tag', () => {
    const { container } = render(Flex, {
      props: {
        as: 'section',
        gap: 14,
      },
    });

    const el = container.querySelector('section[data-slot="flex"]') as HTMLElement | null;
    expect(el).not.toBeNull();
    expect(el?.style.gap).toBe('14px');
  });
});
