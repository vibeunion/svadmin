import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import type { Snippet } from 'svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { requireValue } from '../../../../../scripts/test-assertions';
import { renderWithI18n } from '../../../test/fixtures/render-with-i18n';
import AdvancedDetailTemplate from './AdvancedDetailTemplate.svelte';
import AdvancedFormTemplate from './AdvancedFormTemplate.svelte';
import AnalysisTemplate from './AnalysisTemplate.svelte';
import BasicDetailTemplate from './BasicDetailTemplate.svelte';
import BasicFormTemplate from './BasicFormTemplate.svelte';
import BasicListTemplate from './BasicListTemplate.svelte';
import CardListTemplate from './CardListTemplate.svelte';
import SearchListTemplate from './SearchListTemplate.svelte';
import ExceptionTemplate from './ExceptionTemplate.svelte';
import GroupFormTemplate from './GroupFormTemplate.svelte';
import MonitorTemplate from './MonitorTemplate.svelte';
import MultiDimensionAnalysisTemplate from './MultiDimensionAnalysisTemplate.svelte';
import ProfileTemplate from './ProfileTemplate.svelte';
import ResultTemplate from './ResultTemplate.svelte';
import SearchTableTemplate from './SearchTableTemplate.svelte';
import StepFormTemplate from './StepFormTemplate.svelte';
import UserInfoTemplate from './UserInfoTemplate.svelte';
import UserSettingsTemplate from './UserSettingsTemplate.svelte';
import LoginTemplate from './LoginTemplate.svelte';
import TemplatePageShell from './TemplatePageShell.svelte';
import WorkplaceTemplate from './WorkplaceTemplate.svelte';

afterEach(() => cleanup());

const body = createRawSnippet(() => ({ render: () => '<p>Sample content</p>' }));
const stepContent = createRawSnippet(() => ({ render: () => '<p>Step</p>' })) as unknown as Snippet<[number]>;
const steps = [{ title: 'Basics' }, { title: 'Review' }];

function heading(name: string): void {
  expect(screen.getByRole('heading', { name })).toBeTruthy();
}

describe('page templates', () => {
  it('renders every composition with its primary content', () => {
    render(TemplatePageShell, { props: { title: 'Composition', primary: body } });
    heading('Composition');
    cleanup();

    render(WorkplaceTemplate, { props: { title: 'Workplace', primary: body, secondary: body } });
    heading('Workplace');
    cleanup();

    render(MonitorTemplate, { props: { title: 'Monitor', metrics: body, chart: body } });
    heading('Monitor');
    cleanup();

    render(AnalysisTemplate, { props: { title: 'Analysis', charts: body, records: body } });
    heading('Analysis');
    cleanup();

    render(MultiDimensionAnalysisTemplate, { props: { title: 'Multi-dimension analysis', chart: body, dimensions: body, breakdown: body, insights: body } });
    heading('Multi-dimension analysis');
    cleanup();

    render(SearchTableTemplate, { props: { title: 'Search table', table: body } });
    heading('Search table');
    cleanup();

    render(CardListTemplate, { props: { title: 'Card list', items: body } });
    heading('Card list');
    cleanup();

    render(BasicListTemplate, { props: { title: 'Basic list', items: body } });
    heading('Basic list');
    cleanup();

    render(SearchListTemplate, { props: { title: 'Search list', filters: body, items: body } });
    heading('Search list');
    cleanup();

    render(BasicFormTemplate, { props: { title: 'Basic form', form: body } });
    heading('Basic form');
    cleanup();

    render(GroupFormTemplate, { props: { title: 'Group form', form: body } });
    heading('Group form');
    cleanup();

    render(StepFormTemplate, { props: { title: 'Step form', steps, stepContent } });
    heading('Step form');
    cleanup();

    render(AdvancedFormTemplate, { props: { title: 'Advanced form', form: body, summary: body } });
    heading('Advanced form');
    cleanup();

    render(BasicDetailTemplate, { props: { title: 'Basic detail', details: body } });
    heading('Basic detail');
    cleanup();

    render(AdvancedDetailTemplate, { props: { title: 'Advanced detail', details: body, activity: body } });
    heading('Advanced detail');
    cleanup();

    render(ProfileTemplate, { props: { title: 'Profile', profile: body, activity: body } });
    heading('Profile');
    cleanup();

    render(ResultTemplate, { props: { status: 'success', title: 'Success' } });
    heading('Success');
    cleanup();

    render(ExceptionTemplate, { props: { status: 404 } });
    heading('Page not found');
  });

  it('renders the Pro page-depth slots', () => {
    render(WorkplaceTemplate, { props: { title: 'Workplace', primary: body, secondary: body, media: body, shortcuts: body, announcements: body, docs: body } });
    heading('Workplace');
    cleanup();

    render(MonitorTemplate, { props: { title: 'Monitor', metrics: body, chart: body, activity: body, status: body, quickOperations: body, information: body } });
    heading('Monitor');
    cleanup();

    render(SearchTableTemplate, { props: { title: 'Search table', filters: body, bulkActions: body, table: body, pagination: body, footer: body } });
    heading('Search table');
    cleanup();

    render(CardListTemplate, { props: { title: 'Card list', tabs: body, filters: body, addCard: body, items: body } });
    heading('Card list');
    cleanup();

    render(BasicDetailTemplate, { props: { title: 'Basic detail', steps: body, details: body, summary: body, history: body } });
    heading('Basic detail');
    cleanup();

    render(UserInfoTemplate, { props: { title: 'User info', header: body, projects: body, news: body, team: body } });
    heading('User info');
    cleanup();

    render(UserSettingsTemplate, { props: { title: 'User settings', basic: body, security: body, verification: body } });
    heading('User settings');
  });

  it('renders LoginTemplate with split/centered layouts, account/phone OTP tabs, demo fill, and captcha', async () => {
    const onsubmit = vi.fn();
    const { container } = render(LoginTemplate, {
      props: {
        layout: 'split',
        brandTitle: 'SVAdmin Pro',
        brandDescription: 'Enterprise workspace control plane',
        demoCredentials: { identifier: 'demo@example.com', password: 'demo', hint: 'Try demo credentials' },
        onsubmit,
      },
    });
    expect(container.querySelector('[data-svadmin-component="LoginTemplate"]')?.getAttribute('data-login-layout')).toBe('split');
    expect(screen.getByText('Try demo credentials')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Fill demo' }));
    await fireEvent.submit(requireValue(container.querySelector('[data-svadmin-login-form]')));
    expect(onsubmit).toHaveBeenCalledWith(expect.objectContaining({
      mode: 'account',
      identifier: 'demo@example.com',
      password: 'demo',
    }));

    await fireEvent.click(screen.getByRole('tab', { name: 'Phone OTP' }));
    expect(screen.getByPlaceholderText('Enter phone number')).toBeTruthy();
    cleanup();

    const centered = render(LoginTemplate, {
      props: {
        layout: 'centered',
        enableSliderCaptcha: true,
      },
    });
    expect(centered.container.querySelector('[data-svadmin-component="LoginTemplate"]')?.getAttribute('data-login-layout')).toBe('centered');
    expect(centered.container.querySelector('[data-svadmin-login-captcha]')).toBeTruthy();
  });

  it('localizes ExceptionTemplate when Chinese locale is active', () => {
    const view = renderWithI18n(ExceptionTemplate, { props: { status: 403 } }, 'zh-CN');
    expect(screen.getByRole('heading', { name: '暂无访问权限' })).toBeTruthy();
    view.unmount();

    const s500 = renderWithI18n(ExceptionTemplate, { props: { status: 500 } }, 'zh-CN');
    expect(screen.getByRole('heading', { name: '服务暂不可用' })).toBeTruthy();
    s500.unmount();
  });
});