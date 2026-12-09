<script lang="ts">
  import {
    Button,
    DescriptionList,
    ExceptionTemplate,
    ResultTemplate,
  } from '@svadmin/ui';

  let {
    mode = 'result',
    subtitle = 'Workspace configuration has been published and distributed across edge regions.',
    onNavigate,
  }: {
    mode?: 'result' | 'result-error' | 'exception-403' | 'exception-404' | 'exception-500';
    subtitle?: string;
    onNavigate?: (routeId: string) => void;
  } = $props();

  const successDetails = [
    { label: 'Deployment ID', value: 'dep_2026_edge_8841' },
    { label: 'Edge Regions', value: 'us-east-1, eu-west-1, ap-southeast-1' },
    { label: 'Health Status', value: 'Healthy & Active' },
  ];

  const errorDetails = [
    { label: 'Trace ID', value: 'trc_2026_ops_9412' },
    { label: 'Rule Check', value: 'Quota policy validation' },
    { label: 'Suggested Action', value: 'Verify workspace name and reviewer quorum' },
  ];
</script>

{#if mode === 'result'}
  <ResultTemplate
    status="success"
    title="Workspace Published"
    {subtitle}
  >
    {#snippet actions()}
      <Button size="sm" onclick={() => onNavigate?.('workplace')}>Back to workplace</Button>
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('basic-detail')}>Inspect record</Button>
    {/snippet}
    {#snippet details()}
      <DescriptionList items={successDetails} columns={1} layout="horizontal" />
    {/snippet}
  </ResultTemplate>
{:else if mode === 'result-error'}
  <ResultTemplate
    status="failure"
    title="Submission Failed"
    subtitle="Validation errors prevented publishing this workspace change."
  >
    {#snippet actions()}
      <Button size="sm" onclick={() => onNavigate?.('advanced-form')}>Return to form</Button>
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('workplace')}>Back to workplace</Button>
    {/snippet}
    {#snippet details()}
      <DescriptionList items={errorDetails} columns={1} layout="horizontal" />
    {/snippet}
  </ResultTemplate>
{:else}
  <ExceptionTemplate status={mode === 'exception-404' ? 404 : mode === 'exception-500' ? 500 : 403}>
    {#snippet actions()}
      <Button size="sm" onclick={() => onNavigate?.('workplace')}>Back to workplace</Button>
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('monitor')}>Open system monitor</Button>
    {/snippet}
  </ExceptionTemplate>
{/if}
