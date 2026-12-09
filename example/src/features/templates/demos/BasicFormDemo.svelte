<script lang="ts">
  import { useCreate, useList } from '@svadmin/core';
  import {
    Badge,
    BasicFormTemplate,
    Button,
    ProCard,
    ProForm,
    ProFormDatePicker,
    ProFormDigit,
    ProFormSelect,
    ProFormText,
    ProFormTextArea,
    toast,
  } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const createTodo = useCreate({ resource: demoContracts.todos });
  const recentTodosQuery = useList({
    resource: demoContracts.todos,
    pagination: { current: 1, pageSize: 4 },
  });

  const recentTodos = $derived(demoRenderers.todos.records(recentTodosQuery.data?.data ?? []));

  async function handleFinish(values: Record<string, unknown>): Promise<boolean> {
    const title = String(values['title'] ?? '').trim();
    if (!title) return false;
    await createTodo.mutation.mutateAsync({
      variables: {
        title,
        assigneeId: Number(values['assigneeId'] ?? 1),
        dueDate: String(values['dueDate'] ?? '2026-12-20'),
        priority: String(values['priority'] ?? 'medium'),
        status: 'pending',
        completed: false,
        notes: String(values['notes'] ?? ''),
      },
    });
    toast.success(`Created operational task "${title}"`);
    return true;
  }
</script>

<BasicFormTemplate
  title="Basic Task Request Form"
  description="Single-column ProForm with validation rules that persists records into the DataProvider."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('group-form')}>Grouped form</Button>
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('step-form')}>Step form</Button>
  {/snippet}

  {#snippet form()}
    <div class="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <ProCard title="Task Specification" headerBordered>
        <ProForm
          initialValues={{
            priority: 'high',
            assigneeId: 1,
            dueDate: '2026-12-20',
          }}
          grid
          colProps={{ span: 12 }}
          onFinish={handleFinish}
        >
          <ProFormText
            name="title"
            label="Task Title"
            placeholder="e.g. Verify regional backup failover"
            required
            colProps={{ span: 24 }}
          />
          <ProFormSelect
            name="priority"
            label="Priority"
            required
            options={[
              { label: 'High', value: 'high' },
              { label: 'Medium', value: 'medium' },
              { label: 'Low', value: 'low' },
            ]}
          />
          <ProFormDigit name="assigneeId" label="Assignee ID" min={1} max={10} />
          <ProFormDatePicker name="dueDate" label="Due Date" />
          <ProFormTextArea
            name="notes"
            label="Execution Notes"
            placeholder="Include rollback steps and verification owner"
            colProps={{ span: 24 }}
          />
        </ProForm>
      </ProCard>

      <ProCard title="Recent Tasks (Live)" headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each recentTodos as item (item.id)}
            <div class="flex items-center justify-between gap-2 py-2">
              <div class="min-w-0">
                <p class="font-medium text-foreground truncate">{item.title}</p>
                <p class="text-muted-foreground">{item.dueDate}</p>
              </div>
              <Badge variant="secondary">{item.priority}</Badge>
            </div>
          {/each}
        </div>
      </ProCard>
    </div>
  {/snippet}
</BasicFormTemplate>
