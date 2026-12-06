<script lang="ts">
  import { defineResource } from '@svadmin/core';
  import type { DataProvider, RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import AdminApp from '../../src/components/AdminApp.svelte';
  import FileUpload from '../../src/components/FileUpload.svelte';
  import Calendar from '../../src/components/Calendar.svelte';
  import Transfer, { type TransferItem } from '../../src/components/Transfer.svelte';
  import Statistic from '../../src/components/Statistic.svelte';
  import Anchor from '../../src/components/Anchor.svelte';
  import Tour, { type TourStep } from '../../src/components/Tour.svelte';
  import AutoTable from '../../src/components/AutoTable.svelte';
  import AutoForm from '../../src/components/AutoForm.svelte';
  import StepsForm from '../../src/components/StepsForm.svelte';
  import ModalStepsForm from '../../src/components/ModalStepsForm.svelte';
  import ChartContainer from '../../src/components/content/ChartContainer.svelte';
  import type { BeforeUploadHandler, ChunkUploadHandler } from '../../src/components/file-upload-types.js';
  import type { StepDef } from '../../src/components/steps-form-types.js';

  interface Props {
    mode:
      | 'file-upload'
      | 'calendar'
      | 'transfer'
      | 'statistic'
      | 'anchor-tour'
      | 'auto-table'
      | 'auto-form'
      | 'steps-modal'
      | 'chart-container';
    beforeUpload?: BeforeUploadHandler | undefined;
    uploadChunk?: ChunkUploadHandler | undefined;
    chunkSize?: number | undefined;
    directory?: boolean | undefined;
    onPanelChange?: ((date: string, nextMode: 'month' | 'year') => void) | undefined;
    onTransferChange?: ((nextTargetKeys: (string | number)[]) => void) | undefined;
    onStepChange?: ((step: number) => void) | undefined;
    onStepsSuccess?: (() => void) | undefined;
    onBrushChange?: ((range: [number, number] | null) => void) | undefined;
  }

  let {
    mode,
    beforeUpload,
    uploadChunk,
    chunkSize = 4,
    directory = false,
    onPanelChange,
    onTransferChange,
    onStepChange,
    onStepsSuccess,
    onBrushChange,
  }: Props = $props();

  const recordSchema = Type.Object({
    id: Type.String(),
    name: Type.String(),
    email: Type.String(),
    role: Type.String(),
  });
  const writeSchema = Type.Object({
    name: Type.String(),
    email: Type.String(),
    role: Type.String(),
  });

  const resources = [
    {
      name: 'users',
      label: 'Users',
      contract: defineResource('users', {
        record: recordSchema,
        create: writeSchema,
        update: writeSchema,
      }),
      fields: [
        { key: 'name', label: 'Name', type: 'text' as const, group: 'Basic' },
        { key: 'email', label: 'Email', type: 'text' as const, group: 'Basic' },
        { key: 'role', label: 'Role', type: 'text' as const, group: 'Security' },
      ],
    },
  ];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async () => ({
      data: [
        { id: '1', name: 'Alice', email: 'alice@example.test', role: 'admin' },
        { id: '2', name: 'Bob', email: 'bob@example.test', role: 'editor' },
      ] as never,
      total: 2,
    }),
    getOne: async ({ id }) => ({
      data: { id, name: 'Alice', email: 'alice@example.test', role: 'admin' } as never,
    }),
    create: async ({ variables }) => ({
      data: { id: '3', ...(variables as Record<string, unknown>) } as never,
    }),
    update: async ({ id, variables }) => ({
      data: { id, ...(variables as Record<string, unknown>) } as never,
    }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: {} }),
  };

  let calendarValue = $state('2026-12-06');
  let calendarMode = $state<'month' | 'year'>('month');
  const transferItems: TransferItem[] = Array.from({ length: 12 }, (_, idx) => ({
    key: `k-${idx + 1}`,
    title: `Role ${idx + 1}`,
    description: idx % 2 === 0 ? 'group-even' : 'group-odd',
  }));
  let targetKeys = $state<(string | number)[]>([]);
  let tourOpen = $state(true);
  let targetBtn = $state<HTMLElement | null>(null);
  const tourSteps = $derived<TourStep[]>([
    {
      title: 'Step One',
      description: 'Target callback step',
      target: () => targetBtn,
      cover: tourCoverSnippet,
    },
  ]);
  let tableViewMode = $state<'table' | 'card'>('table');
  const steps: StepDef[] = [
    { title: 'Identity', description: 'Enter identity details', fields: ['name'] },
    { title: 'Contact', description: 'Enter contact details', fields: ['email', 'role'] },
  ];
  let chartRef = $state<{
    exportSvg: () => boolean;
    exportCsv: () => boolean;
    updateBrushRange: (range: [number, number] | null) => void;
  } | null>(null);
</script>

{#snippet tourCoverSnippet()}
  <div data-tour-cover="0">Tour Cover 1</div>
{/snippet}

{#if mode === 'file-upload'}
  <FileUpload
    listType="picture"
    multiple
    {beforeUpload}
    {uploadChunk}
    {chunkSize}
    {directory}
  />
{:else if mode === 'calendar'}
  <Calendar
    bind:value={calendarValue}
    bind:mode={calendarMode}
    events={[{ id: 'e1', date: '2026-12-06', label: 'Release', tone: 'info' }]}
    {onPanelChange}
  >
    {#snippet headerRender({ value, onTypeChange })}
      <div data-custom-cal-header>
        <span>{value}</span>
        <button type="button" data-toggle-year onclick={() => onTypeChange('year')}>Year</button>
        <button type="button" data-toggle-month onclick={() => onTypeChange('month')}>Month</button>
      </div>
    {/snippet}
    {#snippet dateCellRender({ day, iso })}
      <span data-cell-date={iso}>{day ? '*' : ''}</span>
    {/snippet}
    {#snippet monthCellRender({ month })}
      <span data-cell-month={month}>M{month + 1}</span>
    {/snippet}
  </Calendar>
{:else if mode === 'transfer'}
  <Transfer
    dataSource={transferItems}
    bind:targetKeys
    pagination={{ pageSize: 5 }}
    filterOption={(query, item) => Boolean(item.description?.includes(query))}
    onChange={(next) => onTransferChange?.(next)}
  >
    {#snippet footer({ direction })}
      <span data-transfer-footer={direction}>Footer:{direction}</span>
    {/snippet}
  </Transfer>
{:else if mode === 'statistic'}
  <Statistic title="Revenue" value={1234.5} precision={1} countUp duration={0}>
    {#snippet formatter({ formatted })}
      <strong data-stat-formatted>{formatted} USD</strong>
    {/snippet}
  </Statistic>
{:else if mode === 'anchor-tour'}
  <div data-scroll-container style="height: 240px; overflow: auto;">
    <Anchor
      direction="horizontal"
      getContainer={() => document.querySelector('[data-scroll-container]')}
      items={[
        { key: 'sec-1', href: '#sec-1', title: 'Section 1' },
        { key: 'sec-2', href: '#sec-2', title: 'Section 2' },
      ]}
    />
    <button type="button" bind:this={targetBtn} data-tour-target-btn>Target Action</button>
    <Tour steps={tourSteps} bind:open={tourOpen} />
  </div>
{:else if mode === 'auto-table'}
  {#snippet autoTableBody()}
    <AutoTable
      resourceName="users"
      syncWithLocation={false}
      allowViewSwitch
      bind:viewMode={tableViewMode}
    >
      {#snippet cardRender({ record, id })}
        <div data-custom-card={String(id)}>{String(record.name ?? '')}</div>
      {/snippet}
    </AutoTable>
  {/snippet}
  <AdminApp {dataProvider} {resources} {routerProvider} dashboard={autoTableBody} />
{:else if mode === 'auto-form'}
  {#snippet autoFormBody()}
    <AutoForm
      resourceName="users"
      mode="create"
      collapsibleGroups
      defaultCollapsedGroups={['Security']}
    >
      {#snippet groupExtra({ group })}
        <span data-group-extra={group.name}>Extra:{group.name}</span>
      {/snippet}
    </AutoForm>
  {/snippet}
  <AdminApp {dataProvider} {resources} {routerProvider} dashboard={autoFormBody} />
{:else if mode === 'steps-modal'}
  {#snippet stepsBody()}
    <StepsForm
      resourceName="users"
      mode="create"
      {steps}
      {onStepChange}
      onSuccess={onStepsSuccess}
    />
    <ModalStepsForm
      resourceName="users"
      title="Wizard Dialog"
      triggerText="Launch Wizard"
      {steps}
      {onStepChange}
      onSuccess={onStepsSuccess}
    />
  {/snippet}
  <AdminApp {dataProvider} {resources} {routerProvider} dashboard={stepsBody} />
{:else if mode === 'chart-container'}
  <div>
    <button type="button" data-trigger-svg onclick={() => chartRef?.exportSvg()}>Export SVG Action</button>
    <button type="button" data-trigger-csv onclick={() => chartRef?.exportCsv()}>Export CSV Action</button>
    <button type="button" data-trigger-brush onclick={() => chartRef?.updateBrushRange([0, 1])}>Brush 0-1</button>
    <ChartContainer
      bind:this={chartRef}
      title="Metrics Chart"
      exportFilename="metrics-sample"
      data={[
        { month: 'Jan', value: 10 },
        { month: 'Feb', value: 20 },
        { month: 'Mar', value: 30 },
      ]}
      columns={[
        { key: 'month', label: 'Month' },
        { key: 'value', label: 'Value' },
      ]}
      {onBrushChange}
    >
      <svg viewBox="0 0 100 40"><rect width="100" height="40" /></svg>
    </ChartContainer>
  </div>
{/if}
