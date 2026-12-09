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
import BasicProfileTemplate from './BasicProfileTemplate.svelte';
import AdvancedProfileTemplate from './AdvancedProfileTemplate.svelte';
import ResultTemplate from './ResultTemplate.svelte';
import SearchTableTemplate from './SearchTableTemplate.svelte';
import StepFormTemplate from './StepFormTemplate.svelte';
import UserInfoTemplate from './UserInfoTemplate.svelte';
import UserSettingsTemplate from './UserSettingsTemplate.svelte';
import AccountCenterTemplate from './AccountCenterTemplate.svelte';
import LoginTemplate from './LoginTemplate.svelte';
import TemplatePageShell from './TemplatePageShell.svelte';
import WorkplaceTemplate from './WorkplaceTemplate.svelte';
import RegisterPage from '../RegisterPage.svelte';
import RegisterResultPage from '../RegisterResultPage.svelte';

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

  it('supports Wave R5-4B upgrades: QR login, RegisterPage controls, template validation, turnkey profiles, and ZH i18n', async () => {
    // LoginTemplate QR tab + non-repeated split banner + ZH i18n
    const loginZh = renderWithI18n(LoginTemplate, {
      props: {
        layout: 'split',
        brandTitle: 'SVAdmin Cloud',
        modes: ['account', 'phone', 'qr'],
      },
    }, 'zh-CN');
    expect(screen.getByRole('tab', { name: '扫码登录' })).toBeTruthy();
    await fireEvent.click(screen.getByRole('tab', { name: '扫码登录' }));
    expect(loginZh.container.querySelector('[data-svadmin-login-qr]')).toBeTruthy();
    loginZh.unmount();

    // RegisterPage phone + verification code + required privacy agreement
    const onSendCode = vi.fn();
    const regView = render(RegisterPage, {
      props: {
        showPhone: true,
        showVerificationCode: true,
        showAgreement: true,
        requireAgreement: true,
        onSendCode,
      },
    });
    expect(regView.container.querySelector('[data-svadmin-register-agreement]')).toBeTruthy();
    await fireEvent.input(regView.container.querySelector('#register-identifier') as HTMLInputElement, {
      target: { value: 'alice@example.com' },
    });
    await fireEvent.input(regView.container.querySelector('#register-password') as HTMLInputElement, {
      target: { value: 'StrongPass123' },
    });
    await fireEvent.input(regView.container.querySelector('#register-confirm') as HTMLInputElement, {
      target: { value: 'StrongPass123' },
    });
    await fireEvent.click(regView.container.querySelector('[data-svadmin-register-send-code]') as HTMLButtonElement);
    expect(onSendCode).toHaveBeenCalledWith('alice@example.com');
    await fireEvent.submit(regView.container.querySelector('form') as HTMLFormElement);
    expect(screen.getByRole('alert').textContent).toContain('Privacy Policy');
    regView.unmount();

    // RegisterResultPage reactive hash updates
    window.location.hash = '#/register-result?email=first%40example.com';
    const resView = render(RegisterResultPage, { props: { title: 'Cloud' } });
    expect(resView.container.textContent).toContain('first@example.com');
    window.location.hash = '#/register-result?email=second%40example.com';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await vi.waitFor(() => {
      expect(resView.container.textContent).toContain('second@example.com');
    });
    resView.unmount();

    // SearchTableTemplate align, sort, select, pagination
    const stView = render(SearchTableTemplate, {
      props: {
        title: 'Sortable Ledger',
        selectable: true,
        pageSize: 2,
        columns: [
          { key: 'name', label: 'Name', sortable: true },
          { key: 'score', label: 'Score', align: 'right', sortable: true },
        ],
        rows: [
          { id: '1', name: 'Beta', score: 20 },
          { id: '2', name: 'Alpha', score: 30 },
          { id: '3', name: 'Gamma', score: 10 },
        ],
      },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(screen.getByText('Alpha')).toBeTruthy();
    stView.unmount();

    // BasicFormTemplate field-level validation error & ZH i18n
    const bfView = renderWithI18n(BasicFormTemplate, {
      props: {
        title: '基础表单',
        fields: [{ key: 'title', label: '任务名称', type: 'text', required: true }],
      },
    }, 'zh-CN');
    await fireEvent.click(screen.getByRole('button', { name: '提交' }));
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    bfView.unmount();

    // StepFormTemplate enforces required stepFields before advancing
    const sfView = render(StepFormTemplate, {
      props: {
        title: 'Wizard',
        steps: [{ title: 'Step 1' }, { title: 'Step 2' }],
        stepFields: [
          [{ key: 'org', label: 'Organization', required: true }],
          [{ key: 'note', label: 'Notes' }],
        ],
      },
    });
    await fireEvent.click(screen.getByRole('button', { name: /next step/i }));
    expect(screen.getByLabelText(/Organization/)).toBeTruthy();
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    sfView.unmount();

    // CardListTemplate wires item.onClick & UserInfoTemplate renders email + location
    const onCardClick = vi.fn();
    const clView = render(CardListTemplate, {
      props: {
        title: 'Cards',
        cards: [{ id: 'c1', title: 'Clickable Card', onClick: onCardClick }],
      },
    });
    await fireEvent.click(screen.getByRole('button', { name: /Clickable Card/ }));
    expect(onCardClick).toHaveBeenCalledTimes(1);
    clView.unmount();

    const uiView = render(UserInfoTemplate, {
      props: {
        title: 'Info',
        profile: { name: 'Ada', email: 'ada@example.com', location: 'London' },
      },
    });
    expect(screen.getByText('ada@example.com')).toBeTruthy();
    expect(screen.getByText('London')).toBeTruthy();
    uiView.unmount();

    // AccountCenterTemplate renders article link, interactive counters, and ZH '运行中' badge
    const acView = renderWithI18n(AccountCenterTemplate, {
      props: {
        profile: { name: 'Jordan' },
        articles: [{ id: 'a1', title: 'Linked Article', href: '#/docs', likes: 10, comments: 2 }],
        applications: [{ id: 'app1', name: 'App One' }],
      },
    }, 'zh-CN');
    expect(screen.getByRole('link', { name: 'Linked Article' }).getAttribute('href')).toBe('#/docs');
    await fireEvent.click(screen.getByRole('tab', { name: /应用/ }));
    expect(screen.getByText('运行中')).toBeTruthy();
    acView.unmount();

    // UserSettingsTemplate UserPanel + field-level certification errors
    const usView = render(UserSettingsTemplate, {
      props: {
        title: 'Settings',
        active: 'verification',
        profile: { name: 'Jordan Lee', email: 'jordan@example.com', verified: true },
        basic: body,
        security: body,
      },
    });
    expect(usView.container.querySelector('[data-svadmin-component="UserSettingsPanel"]')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Submit Certification' }));
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    usView.unmount();

    // Upgraded turnkey data templates (GroupForm, AdvancedForm, Profile, BasicProfile, AdvancedProfile, MultiDimensionAnalysis)
    render(GroupFormTemplate, {
      props: {
        title: 'Data Group Form',
        groups: [{ title: 'Core', fields: [{ key: 'name', label: 'Name', type: 'text' }] }],
        summaryItems: [{ label: 'Hint', value: 'Ready' }],
      },
    });
    expect(screen.getByLabelText('Name')).toBeTruthy();
    cleanup();

    render(AdvancedFormTemplate, {
      props: {
        title: 'Data Adv Form',
        groups: [{ title: 'Pipeline', fields: [{ key: 'pipe', label: 'Pipe', type: 'text' }] }],
      },
    });
    expect(screen.getByLabelText('Pipe')).toBeTruthy();
    cleanup();

    render(ProfileTemplate, {
      props: { title: 'Data Profile', profileData: { name: 'Mina Park', title: 'SRE' } },
    });
    expect(screen.getByText('Mina Park')).toBeTruthy();
    cleanup();

    render(BasicProfileTemplate, {
      props: { title: 'Data Basic Profile', profileData: { name: 'Noah Silva' }, fields: [{ label: 'Team', value: 'Core' }] },
    });
    expect(screen.getByText('Noah Silva')).toBeTruthy();
    cleanup();

    render(AdvancedProfileTemplate, {
      props: { title: 'Data Adv Profile', kpis: [{ label: 'KPI', value: 99 }], profileData: { name: 'Elena' } },
    });
    expect(screen.getByText('Elena')).toBeTruthy();
    cleanup();

    render(MultiDimensionAnalysisTemplate, {
      props: {
        title: 'Data MultiDim',
        kpis: [{ label: 'Score', value: 88 }],
        dimensionItems: [{ label: 'NA', value: '84%', percent: 84 }],
        insightItems: [{ title: 'Top segment', badge: 'Signal' }],
      },
    });
    expect(screen.getByText('Top segment')).toBeTruthy();
  });
});