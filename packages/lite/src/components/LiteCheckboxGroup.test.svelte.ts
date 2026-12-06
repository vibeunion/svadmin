import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteCheckboxGroup from './LiteCheckboxGroup.svelte';

afterEach(cleanup);

describe('LiteCheckboxGroup', () => {
  it('renders progressive SSR native checkboxes with checked state and direction', () => {
    const view = render(LiteCheckboxGroup, {
      name: 'channels',
      legend: 'Notification Channels',
      direction: 'vertical',
      value: ['email'],
      options: [
        { value: 'email', label: 'Email', description: 'Instant delivery' },
        { value: 'sms', label: 'SMS', disabled: true },
        { value: 'webhook', label: 'Webhook' },
      ],
    });

    const fieldset = view.container.querySelector('[data-svadmin-component="LiteCheckboxGroup"]');
    expect(fieldset?.getAttribute('data-direction')).toBe('vertical');
    expect(view.getByText('Notification Channels')).toBeTruthy();

    const checkboxes = view.getAllByRole('checkbox') as HTMLInputElement[];
    expect(checkboxes).toHaveLength(3);
    expect(checkboxes[0]?.checked).toBe(true);
    expect(checkboxes[0]?.name).toBe('channels');
    expect(checkboxes[1]?.disabled).toBe(true);
    expect(checkboxes[2]?.checked).toBe(false);
  });
});
