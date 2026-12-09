import { expect, userEvent, within } from 'storybook/test';
import EnterpriseSuiteShowcaseStory from './EnterpriseSuiteShowcaseStory.svelte';

const meta = {
  title: 'Enterprise/Suite Showcase',
  component: EnterpriseSuiteShowcaseStory,
  parameters: {
    docs: {
      description: {
        component:
          '@svadmin/ui-enterprise showcase covering BI widgets (PivotTable, PeriodComparisonCard, ConversionFunnel), planning boards (KanbanBoard, GanttChart), approval workflows (ApprovalChainBuilder, ApprovalTimeline), and security/ops widgets (SensitiveDataMask, AbacPolicyMatrix, SystemHealthCheckDashboard, UsageCard, QuotaProgressBar).',
      },
    },
  },
};

export default meta;

export const BiAndPlanningWidgets = {
  render: () => ({ Component: EnterpriseSuiteShowcaseStory, props: { kind: 'bi-planning' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="enterprise-bi-planning"]')).toBeTruthy();
    expect(canvas.getByText('Monthly Recurring Revenue')).toBeTruthy();
    expect(canvas.getByText('North America')).toBeTruthy();
    expect(canvas.getByText('SOC2 Evidence Export')).toBeTruthy();
    expect(canvas.getAllByText('Schema Freeze').length).toBeGreaterThan(0);
  },
};

export const ApprovalGovernanceSuite = {
  render: () => ({ Component: EnterpriseSuiteShowcaseStory, props: { kind: 'approval-workflows' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="enterprise-approval-workflows"]')).toBeTruthy();
    expect(canvas.getByText('Release Approval Chain')).toBeTruthy();
    expect(canvas.getByText('Security Sign-off')).toBeTruthy();
  },
};

export const SecurityAndOpsWidgets = {
  render: () => ({ Component: EnterpriseSuiteShowcaseStory, props: { kind: 'security-ops' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="enterprise-security-ops"]')).toBeTruthy();
    expect(canvas.getByText('ABAC Policy Matrix')).toBeTruthy();
    expect(canvas.getByText('Cluster Health Inspector')).toBeTruthy();
    const upgradeBtn = canvas.getByRole('button', { name: 'Upgrade Plan' });
    await userEvent.click(upgradeBtn);
    expect(canvas.getByRole('button', { name: 'Upgrade Requested' })).toBeTruthy();
  },
};
