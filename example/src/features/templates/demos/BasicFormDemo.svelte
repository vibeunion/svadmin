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
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const ti = useTemplateI18n();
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
    toast.success(ti.text(`Created operational task "${title}"`, `已创建任务 "${title}"`));
    return true;
  }
</script>

<BasicFormTemplate
  title={ti.text('Basic Task Request Form', '基础任务申请表单')}
  description={ti.text(
    'Single-column ProForm with validation rules that persists records into the DataProvider.',
    '基于 ProForm 构建的标准单栏表单，支持字段校验并将记录写入 DataProvider。',
  )}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('group-form')}>
      {ti.text('Grouped form', '分组表单')}
    </Button>
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('step-form')}>
      {ti.text('Step form', '分步表单')}
    </Button>
  {/snippet}

  {#snippet form()}
    <div class="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <ProCard title={ti.text('Task Specification', '任务规格说明')} headerBordered>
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
            label={ti.text('Task Title', '任务标题')}
            placeholder={ti.text('e.g. Verify regional backup failover', '例如：验证跨区容灾切换流程')}
            required
            colProps={{ span: 24 }}
          />
          <ProFormSelect
            name="priority"
            label={ti.text('Priority', '优先级')}
            required
            options={[
              { label: ti.text('High', '高'), value: 'high' },
              { label: ti.text('Medium', '中'), value: 'medium' },
              { label: ti.text('Low', '低'), value: 'low' },
            ]}
          />
          <ProFormDigit name="assigneeId" label={ti.text('Assignee ID', '指派成员编号')} min={1} max={10} />
          <ProFormDatePicker name="dueDate" label={ti.text('Due Date', '截止日期')} />
          <ProFormTextArea
            name="notes"
            label={ti.text('Execution Notes', '执行备注')}
            placeholder={ti.text('Include rollback steps and verification owner', '填写回滚预案及验收负责人')}
            colProps={{ span: 24 }}
          />
        </ProForm>
      </ProCard>

      <ProCard title={ti.text('Recent Tasks (Live)', '近期任务（实时数据）')} headerBordered>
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
