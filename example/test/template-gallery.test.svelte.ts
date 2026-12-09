import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { setLocale } from '@svadmin/core/i18n';
import TemplateGalleryPage from '../src/features/templates/TemplateGalleryPage.svelte';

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

afterEach(() => {
  cleanup();
  setLocale('en');
  window.location.hash = '';
});

async function waitForDemoReady(): Promise<void> {
  await waitFor(
    () => {
      expect(document.querySelector('[data-slot="skeleton"]')).toBeNull();
    },
    { timeout: 15_000 },
  );
}

async function openTemplate(name: string): Promise<void> {
  const buttons = screen.getAllByRole('button', { name });
  await fireEvent.click(buttons[0] as HTMLElement);
  await waitForDemoReady();
}

describe('template gallery interactions', () => {
  it('defaults search table to AutoTable and applies query filters on submit in flat mode', async () => {
    render(TemplateGalleryPage);
    await openTemplate('Search table');

    // Default view renders Pro AutoTable
    expect(document.querySelector('[data-svadmin-component="AutoTable"]')).toBeTruthy();

    // Switch to Flat mode to test client-side QueryFilter submit & pagination
    await fireEvent.click(screen.getByRole('radio', { name: 'Flat' }));
    expect(screen.getByRole('status').textContent).toContain('5 matching records');
    expect(screen.getByRole('cell', { name: 'Northwind Q4 Cloud Renewal' })).toBeTruthy();

    // Typing alone does not filter until Query submit button is clicked
    await fireEvent.input(screen.getByRole('textbox', { name: 'Search records' }), { target: { value: 'Harbor' } });
    expect(screen.getByRole('cell', { name: 'Northwind Q4 Cloud Renewal' })).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Query' }));
    expect(screen.getByRole('cell', { name: 'Harbor Enterprise Onboarding' })).toBeTruthy();
    expect(screen.queryByRole('cell', { name: 'Northwind Q4 Cloud Renewal' })).toBeNull();
    expect(screen.getByRole('status').textContent).toContain('1 matching records');

    await fireEvent.input(screen.getByRole('textbox', { name: 'Filter owner' }), { target: { value: 'Nobody' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Query' }));
    expect(screen.getByRole('status').textContent).toContain('No matching records');
    expect(screen.queryByRole('cell', { name: 'Harbor Enterprise Onboarding' })).toBeNull();

    await fireEvent.input(screen.getByRole('textbox', { name: 'Filter owner' }), { target: { value: '' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Query' }));
    expect(screen.getByRole('cell', { name: 'Harbor Enterprise Onboarding' })).toBeTruthy();
  });

  it('creates, saves a draft, and retries after a rejected publish', async () => {
    render(TemplateGalleryPage);
    await openTemplate('Search table');
    await fireEvent.click(screen.getByRole('radio', { name: 'Flat' }));
    await fireEvent.input(screen.getByRole('textbox', { name: 'Search records' }), { target: { value: 'Northwind lab' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    await waitForDemoReady();

    const name = (await screen.findByRole('textbox', { name: 'Workspace name' })) as HTMLInputElement;
    expect(name.value).toBe('Northwind lab');
    expect(screen.getByRole('status').textContent).toContain('Started a new workspace draft');

    await fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(screen.getByRole('status').textContent).toContain('Draft saved for "Northwind lab"');

    await fireEvent.input(name, { target: { value: '   ' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(screen.getByRole('status').textContent).toContain('name is required');
    expect(screen.getByRole('button', { name: 'Retry publish' })).toBeTruthy();
    expect((screen.getByRole('textbox', { name: 'Workspace name' }) as HTMLInputElement).value).toBe('   ');

    await fireEvent.input(screen.getByRole('textbox', { name: 'Workspace name' }), { target: { value: 'Northwind lab' } });
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Simulate publish failure' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Retry publish' }));
    expect(screen.getByRole('status').textContent).toContain('Simulated API rejection');
    expect((screen.getByRole('textbox', { name: 'Workspace name' }) as HTMLInputElement).value).toBe('Northwind lab');

    await fireEvent.click(screen.getByRole('checkbox', { name: 'Simulate publish failure' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Retry publish' }));
    await waitForDemoReady();
    expect(await screen.findByRole('heading', { name: 'Workspace Published' })).toBeTruthy();

    await openTemplate('Search table');
    await fireEvent.click(screen.getByRole('radio', { name: 'Flat' }));
    await fireEvent.input(screen.getByRole('textbox', { name: 'Search records' }), { target: { value: 'Northwind lab' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Query' }));
    expect(screen.getByRole('cell', { name: 'Northwind lab' })).toBeTruthy();
  });

  it('pages the local search records in flat mode', async () => {
    render(TemplateGalleryPage);
    await openTemplate('Search table');
    await fireEvent.click(screen.getByRole('radio', { name: 'Flat' }));
    expect(screen.getByRole('cell', { name: 'Northwind Q4 Cloud Renewal' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Harbor Enterprise Onboarding' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Atlas Multi-Region Expansion' })).toBeTruthy();
    expect(screen.queryByRole('cell', { name: 'Cobalt Security Audit Compliance' })).toBeNull();

    await fireEvent.click(screen.getByRole('button', { name: 'Records next page' }));
    expect(screen.getByRole('cell', { name: 'Cobalt Security Audit Compliance' })).toBeTruthy();
    expect(screen.queryByRole('cell', { name: 'Northwind Q4 Cloud Renewal' })).toBeNull();

    await fireEvent.click(screen.getByRole('button', { name: 'Records previous page' }));
    expect(screen.getByRole('cell', { name: 'Northwind Q4 Cloud Renewal' })).toBeTruthy();
  });

  it('switches between composed table surfaces', async () => {
    render(TemplateGalleryPage);
    await openTemplate('Search table');
    expect(document.querySelector('[data-svadmin-component="AutoTable"]')).toBeTruthy();

    await fireEvent.click(screen.getByRole('radio', { name: 'Flat' }));
    expect(screen.getByRole('table', { name: 'Records' })).toBeTruthy();

    await fireEvent.click(screen.getByRole('radio', { name: 'Grouped' }));
    expect(screen.getByRole('table', { name: 'Operational ledger' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Operational Summary' })).toBeTruthy();

    await fireEvent.click(screen.getByRole('radio', { name: 'Tree' }));
    expect(screen.getByRole('treegrid', { name: 'Record tree' })).toBeTruthy();

    await fireEvent.click(screen.getByRole('radio', { name: 'Virtual' }));
    expect(screen.getByRole('table', { name: 'Virtual ledger' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Virtual ledger' })).toBeTruthy();
  });

  it('adds a card from the inline grid tile in card list', async () => {
    render(TemplateGalleryPage);
    await openTemplate('Card list');
    expect(screen.queryByText('Playbook Module #5')).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: '+ Add card' }));
    await fireEvent.input(await screen.findByRole('textbox', { name: 'Card title' }), {
      target: { value: 'Playbook Module #5' },
    });
    await fireEvent.input(screen.getByRole('textbox', { name: 'Card description' }), {
      target: { value: 'Added interactively from the card list template modal.' },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Create card' }));
    expect(await screen.findByText('Playbook Module #5')).toBeTruthy();
    expect(screen.getByText('Added interactively from the card list template modal.')).toBeTruthy();
  });

  it('blocks step-form advancing when required name is missing, then publishes after filling', async () => {
    render(TemplateGalleryPage);
    await openTemplate('Step form');
    await fireEvent.click(screen.getByRole('button', { name: /next step/i }));
    expect(screen.getByRole('status').textContent).toContain('name is required');
    expect(screen.getByRole('textbox', { name: 'Step workspace name' })).toBeTruthy();

    await fireEvent.input(screen.getByRole('textbox', { name: 'Step workspace name' }), { target: { value: 'Atlas lab' } });
    await fireEvent.input(screen.getByRole('textbox', { name: 'Step workspace owner' }), { target: { value: 'Mina Park' } });
    await fireEvent.click(screen.getByRole('button', { name: /next step/i }));
    await fireEvent.input(await screen.findByRole('textbox', { name: 'Step team' }), { target: { value: 'Operations' } });
    await fireEvent.click(screen.getByRole('radio', { name: 'Private' }));
    await fireEvent.click(screen.getByRole('button', { name: /next step/i }));
    const publishButton = await screen.findByRole('button', { name: 'Publish' });
    expect(screen.getByText('Atlas lab')).toBeTruthy();
    expect(screen.getAllByText('Private').some((element) => !element.closest('[hidden]'))).toBe(true);
    await fireEvent.click(publishButton);
    await waitForDemoReady();
    expect(await screen.findByRole('heading', { name: 'Workspace Published' })).toBeTruthy();
    expect(screen.getByText(/Atlas lab/)).toBeTruthy();

    await openTemplate('Search table');
    await fireEvent.click(screen.getByRole('radio', { name: 'Flat' }));
    await fireEvent.input(screen.getByRole('textbox', { name: 'Search records' }), { target: { value: 'Atlas lab' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Query' }));
    expect(screen.getByRole('cell', { name: 'Atlas lab' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Mina Park' })).toBeTruthy();
  });

  it('switches SearchList modes, AccountCenter, Login -> Register -> RegisterResult, and standalone/zh-CN mode', async () => {
    render(TemplateGalleryPage);
    await openTemplate('Search list');
    expect(screen.getByRole('tab', { name: 'Articles' })).toBeTruthy();
    await fireEvent.click(screen.getByRole('tab', { name: 'Projects' }));
    expect(screen.getByRole('tab', { name: 'Projects' }).getAttribute('aria-selected')).toBe('true');
    await fireEvent.click(screen.getByRole('tab', { name: 'Applications' }));
    expect(screen.getByRole('tab', { name: 'Applications' }).getAttribute('aria-selected')).toBe('true');

    await openTemplate('Account center');
    expect(await screen.findByRole('heading', { name: 'Account Center' })).toBeTruthy();
    await fireEvent.click(screen.getByRole('tab', { name: /Projects/i }));
    expect(screen.getByText('Multi-Region KeepAlive Shell')).toBeTruthy();

    await openTemplate('Login');
    await fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitForDemoReady();
    expect(await screen.findByRole('heading', { name: 'Create Account', level: 1 })).toBeTruthy();

    await openTemplate('Register result');
    expect(await screen.findByText('jordan.lee@example.com')).toBeTruthy();

    // Standalone hides the horizontal 29-pill switcher and zh-CN switches all template labels
    cleanup();
    setLocale('zh-CN');
    const standaloneView = render(TemplateGalleryPage, { props: { route: '/templates/workplace', standalone: true } });
    await waitForDemoReady();
    expect(standaloneView.container.querySelector('.svadmin-template-gallery__switcher')).toBeNull();
    expect(await screen.findByRole('heading', { name: '运营工作台' })).toBeTruthy();
  });
}, 30_000);
