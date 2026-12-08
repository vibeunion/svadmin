<script lang="ts">
  import { untrack } from 'svelte';
  import { Plus, Trash2, RotateCcw, Filter as FilterIcon, Check } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';
  import { Select } from './ui/select/index.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import type { CrudOperator, FieldDefinition, Filter } from '@svadmin/core';
  import { isNumericFilterField as isNumericField } from '@svadmin/core';
  import FilterCollectionInput from './FilterCollectionInput.svelte';
  import { filterText, filterOperatorText } from './filter-i18n.js';
  import { readFilterTree, compileFilterTree, filterOperators, parseFilterInput, isCollectionOperator, isListOperator, isRangeOperator, isNullOperator,
    FILTER_EDITOR_LIMITS, type FilterGroupNode, type FilterNode, type FilterRuleNode, type FilterEditorIssue, type FilterIssueCode } from './enterprise/filter-tree.js';

  export interface FilterRuleItem {
    id: string;
    field: string;
    operator: CrudOperator;
    value: unknown;
  }

  interface Props {
    fields?: FieldDefinition[];
    filters?: Filter[];
    logicalOperator?: 'and' | 'or';
    /** 宿主服务端只支持部分操作符时，限制编辑器可选项；默认沿用字段全量操作符。 */
    allowedOperators?: readonly CrudOperator[];
    /** 按字段进一步限制操作符，与全局白名单取交集；未列出的字段沿用全局限制。 */
    fieldOperators?: Readonly<Record<string, readonly CrudOperator[]>>;
    /** 宿主只支持单一组合逻辑时（如扁平 AND 查询），限制逻辑选择；默认 AND/OR 都可用。 */
    allowedLogicalOperators?: readonly ('and' | 'or')[];
    /** 宿主不支持嵌套条件组时关闭新增入口；已保存的嵌套组仍会按白名单校验。 */
    allowGroups?: boolean;
    disabled?: boolean;
    class?: string;
    onApply?: (filters: Filter[]) => void;
    onReset?: () => void;
    onInvalid?: (issues: FilterEditorIssue[]) => void;
  }
  let { fields = [], filters = $bindable([]), logicalOperator = $bindable('and'), allowedOperators = undefined, fieldOperators = undefined,
    allowedLogicalOperators = ['and', 'or'], allowGroups = true, disabled = false,
    class: className, onApply, onReset, onInvalid }: Props = $props();
  const uid = $props.id();
  const i18n = useTranslation();
  const availableFields = $derived(fields.filter((field) => field.filterable !== false));
  const logicalOperators = $derived<readonly ('and' | 'or')[]>(
    allowedLogicalOperators.length > 0 ? allowedLogicalOperators : ['and'],
  );
  const activeLogicalOperator = $derived<'and' | 'or'>(
    logicalOperators.includes(logicalOperator) ? logicalOperator : (logicalOperators[0] ?? 'and'),
  );
  // 金额、评分等数字字段沿用 core 的输入语义；树编译器统一按 number 验证。
  const editorFields = $derived(fields.map(field => isNumericField(field) ? { ...field, type: 'number' as const } : field));
  const allowedOperatorSet = $derived(allowedOperators ? new Set(allowedOperators) : null);
  function operatorsFor(field: FieldDefinition | undefined): CrudOperator[] {
    const operators = filterOperators(field);
    const perField = field && fieldOperators && Object.hasOwn(fieldOperators, field.key)
      ? fieldOperators[field.key] : undefined;
    const perFieldSet = perField ? new Set(perField) : null;
    return operators.filter(operator => (!allowedOperatorSet || allowedOperatorSet.has(operator))
      && (!perFieldSet || perFieldSet.has(operator)));
  }
  function defaultOperator(field: FieldDefinition | undefined): CrudOperator | undefined {
    const operators = operatorsFor(field);
    if (operators.includes('contains')) return 'contains';
    return operators[0];
  }
  let root = $state<FilterGroupNode>({ kind: 'group', id: 'root', operator: 'and', children: [], wrapped: false });
  let loadIssues = $state<FilterEditorIssue[]>([]);
  let attempted = $state(false);
  let nextId = 0;
  let lastInputFilters: Filter[] | undefined;
  let preserved = $state.raw<ReadonlyMap<string, Filter>>(new Map());
  const compilation = $derived.by(() => {
    const compiled = compileFilterTree({ ...root, operator: activeLogicalOperator }, editorFields, preserved);
    if (!compiled.ok) return compiled;
    const issues: FilterEditorIssue[] = [];
    function validate(node: FilterNode): void {
      if (node.kind === 'group') node.children.forEach(validate);
      else if (!node.readonly && !operatorsFor(editorFields.find(field => field.key === node.field)).includes(node.operator)) {
        issues.push({ path: node.id, code: 'operator' });
      }
    }
    validate(root);
    return issues.length ? { ok: false as const, issues } : compiled;
  });
  const issues = $derived(loadIssues.length ? loadIssues : attempted && !compilation.ok ? compilation.issues : []);
  function countNodes(node: FilterNode): number { return 1 + (node.kind === 'group' ? node.children.reduce((sum, child) => sum + countNodes(child), 0) : 0); }
  const nodeCount = $derived(countNodes(root));
  const full = $derived(nodeCount >= FILTER_EDITOR_LIMITS.nodes);

  function snapshotNode(node: FilterNode): Filter {
    if (node.kind === 'group') {
      const value = node.children.map(snapshotNode);
      return node.key ? { key: node.key, operator: node.operator, value } : { operator: node.operator, value };
    }
    return { field: node.field, operator: node.operator, value: Array.isArray(node.value) ? [...node.value] : node.value };
  }

  function unsupportedLogic(node: FilterNode, top = false): FilterIssueCode | undefined {
    if (node.kind === 'rule') return undefined;
    if (!top && !allowGroups) return 'invalid-filter';
    // 顶层扁平 filters 的 AND 是查询语义，不是用户选择的组合逻辑。
    if (!(top && !node.wrapped) && !logicalOperators.includes(node.operator)) return 'logic';
    for (const child of node.children) {
      if (child.kind !== 'group') continue;
      const issue = unsupportedLogic(child);
      if (issue) return issue;
    }
    return undefined;
  }

  function cannotEdit(node: FilterRuleNode): boolean {
    return !compileFilterTree({ kind: 'group', id: 'probe', operator: 'and', children: [node] }, editorFields).ok;
  }
  function remember(node: FilterNode, saved: Map<string, Filter>): void {
    saved.set(node.id, snapshotNode(node));
    if (node.kind === 'group') node.children.forEach(child => remember(child, saved));
    else node.readonly = cannotEdit(node);
  }

  $effect(() => {
    const input = filters;
    const metadata = editorFields;
    untrack(() => {
      if (input !== lastInputFilters) {
        lastInputFilters = input;
        const parsed = readFilterTree(input);
        const saved = new Map<string, Filter>();
        const logicIssue = parsed.ok ? unsupportedLogic(parsed.root, true) : undefined;
        if (parsed.ok && !logicIssue) {
          root = parsed.root;
          remember(root, saved);
          loadIssues = [];
          if (input.length) logicalOperator = logicalOperators.includes(root.operator)
            ? root.operator : (logicalOperators[0] ?? 'and');
        } else if (parsed.ok && logicIssue) {
          root = { kind: 'group', id: 'root', operator: 'and', children: [], wrapped: false };
          loadIssues = [{ path: 'root', code: logicIssue }];
        } else if (!parsed.ok) {
          root = { kind: 'group', id: 'root', operator: 'and', children: [], wrapped: false };
          loadIssues = parsed.issues;
        }
        preserved = saved;
        attempted = false;
      } else {
        // 元数据加载后只解锁已支持的历史条件；不能把失效草稿改成只读而绕过校验。
        function unlock(node: FilterNode): void {
          if (node.kind === 'group') node.children.forEach(unlock);
          else if (node.readonly && compileFilterTree({ kind: 'group', id: 'probe', operator: 'and', children: [node] }, metadata).ok) node.readonly = false;
        }
        unlock(root);
      }
    });
  });

  function message(code: FilterIssueCode): string {
    return filterText(i18n, `filterBuilder.error.${code}`);
  }

  function appendRule(group: FilterGroupNode): void {
    if (disabled || loadIssues.length || full) return;
    const field = availableFields[0];
    if (!field) return;
    const operator = defaultOperator(editorFields.find(item => item.key === field.key));
    if (!operator) return;
    group.children = [...group.children, { kind: 'rule', id: `draft-${++nextId}`, field: field.key,
      operator, value: undefined }];
  }

  function appendGroup(group: FilterGroupNode): void {
    if (!allowGroups || disabled || loadIssues.length || full) return;
    group.children = [...group.children, { kind: 'group', id: `draft-${++nextId}`, operator: 'and', children: [] }];
  }

  function removeNode(group: FilterGroupNode, id: string): void {
    if (disabled || loadIssues.length) return;
    group.children = group.children.filter(child => child.id !== id);
  }

  export function addRule(): void { appendRule(root); }
  export function removeRule(index: number): void { const node = root.children[index]; if (node) removeNode(root, node.id); }
  export function reset(): void {
    if (disabled) return;
    root = { kind: 'group', id: 'root', operator: 'and', children: [], wrapped: false };
    loadIssues = [];
    preserved = new Map();
    filters = [];
    lastInputFilters = filters;
    attempted = false;
    onReset?.();
  }

  export function apply(): void {
    if (disabled) return;
    attempted = true;
    if (loadIssues.length) { onInvalid?.(loadIssues); return; }
    if (!compilation.ok) { onInvalid?.(compilation.issues); return; }
    // 失败时不输出部分条件，避免改变查询含义。
    filters = compilation.filters;
    lastInputFilters = filters;
    onApply?.(compilation.filters);
  }

  function changeField(rule: FilterRuleNode, key: string): void {
    if (disabled || rule.readonly) return;
    const operator = defaultOperator(editorFields.find(field => field.key === key));
    if (!operator) return;
    rule.field = key;
    rule.operator = operator;
    rule.value = undefined;
  }

  function changeValue(rule: FilterRuleNode, raw: string): void {
    if (disabled || rule.readonly) return;
    try { rule.value = parseFilterInput(raw, editorFields.find(field => field.key === rule.field), rule.operator); }
    catch { rule.value = raw; }
  }
  function valueText(value: unknown): string { return Array.isArray(value) ? JSON.stringify(value) : value === undefined || value === null ? '' : String(value); }

  function changeOperator(rule: FilterRuleNode, operator: CrudOperator): void {
    if (disabled || rule.readonly) return;
    const previous = rule.operator;
    rule.operator = operator;
    if (isNullOperator(operator)) rule.value = null;
    else if (isRangeOperator(operator)) {
      if (!isRangeOperator(previous)) rule.value = [null, null];
    } else if (isListOperator(operator)) {
      if (!isListOperator(previous)) rule.value = [null];
    } else if (isCollectionOperator(previous) || isNullOperator(previous)) rule.value = undefined;
  }
</script>

{#snippet groupEditor(group: FilterGroupNode, depth: number, top: boolean)}
  <fieldset class="filter-group" data-testid={top ? 'filter-builder-root' : 'filter-builder-group'} data-filter-group={group.id} disabled={disabled}>
    <legend>{filterText(i18n, top ? 'filterBuilder.filters' : 'filterBuilder.group')}</legend>
    <div class="group-actions">
      <label for={`${uid}-${group.id}-logic`}>{filterText(i18n, 'filterBuilder.logic')}</label>
      {#if logicalOperators.length === 1}
        <output id={`${uid}-${group.id}-logic`} aria-label={filterText(i18n, 'filterBuilder.groupLogic')} class="fixed-choice">{filterText(i18n, `filter.${activeLogicalOperator}`)}</output>
      {:else}
      <Select id={`${uid}-${group.id}-logic`} aria-label={filterText(i18n, 'filterBuilder.groupLogic')}
        value={top ? activeLogicalOperator : group.operator}
        disabled={disabled || logicalOperators.length <= 1}
        onchange={(event: Event) => {
          const target = event.currentTarget;
          if (disabled || !(target instanceof HTMLSelectElement)) return;
          const next = target.value === 'or' ? 'or' : 'and';
          if (!logicalOperators.includes(next)) return;
          if (top) logicalOperator = next; else group.operator = next;
        }}>
        {#each logicalOperators as operator (operator)}<option value={operator}>{filterText(i18n, `filter.${operator}`)}</option>{/each}
      </Select>
      {/if}
      <Button type="button" size="sm" variant="outline" disabled={full || depth >= FILTER_EDITOR_LIMITS.depth || !availableFields.length}
        data-testid={top ? 'filter-builder-add-rule' : 'filter-group-add-rule'} onclick={() => appendRule(group)}>
        <Plus size={14} aria-hidden="true" />{i18n.t('common.addRule')}
      </Button>
      {#if allowGroups}
        <Button type="button" size="sm" variant="ghost" disabled={full || depth >= FILTER_EDITOR_LIMITS.depth - 1}
          data-testid="filter-builder-add-group" onclick={() => appendGroup(group)}>{filterText(i18n, 'filterBuilder.addGroup')}</Button>
      {/if}
    </div>
    {#each group.children as node (node.id)}
      {#if node.kind === 'group'}
        <div class="nested-group">
          {@render groupEditor(node, depth + 1, false)}
          <Button type="button" size="sm" variant="ghost" aria-label={filterText(i18n, 'filterBuilder.removeGroup')} onclick={() => removeNode(group, node.id)}><Trash2 size={14} aria-hidden="true" /></Button>
        </div>
      {:else}
        {@const field = availableFields.find((item) => item.key === node.field)}
        {@const allowed = operatorsFor(editorFields.find(item => item.key === node.field))}
        {@const collection = isCollectionOperator(node.operator)}
        {@const invalid = issues.some((issue) => issue.path === node.id)}
        {@const describedby = issues.flatMap((issue, index) => issue.path === node.id ? [`${uid}-issue-${index}`] : []).join(' ') || undefined}
        <div class="filter-rule" data-testid="filter-builder-rule" data-filter-rule={node.id}>
          {#if node.readonly}
            <output aria-label={i18n.t('filter.readonly')}>{field?.label || node.field} {filterOperatorText(i18n, node.operator)} {JSON.stringify(node.value)}</output>
          {:else}
          <div>
            <label for={`${uid}-${node.id}-field`}>{filterText(i18n, 'filterBuilder.field')}</label>
            <Select id={`${uid}-${node.id}-field`} value={node.field} onchange={(event: Event) => { if (event.currentTarget instanceof HTMLSelectElement) changeField(node, event.currentTarget.value); }}>
              {#if !field}<option value={node.field} disabled>{node.field}</option>{/if}
              {#each availableFields as option (option.key)}<option value={option.key}>{option.label || option.key}</option>{/each}
            </Select>
          </div>
          <div>
            <label for={`${uid}-${node.id}-operator`}>{filterText(i18n, 'filterBuilder.operator')}</label>
            {#if allowed.length === 1 && allowed.includes(node.operator)}
              <output id={`${uid}-${node.id}-operator`} aria-label={filterText(i18n, 'filterBuilder.operator')} class="fixed-choice">{filterOperatorText(i18n, node.operator)}</output>
            {:else}
            <Select id={`${uid}-${node.id}-operator`} value={node.operator} onchange={(event: Event) => { if (event.currentTarget instanceof HTMLSelectElement) changeOperator(node, event.currentTarget.value as CrudOperator); }}>
              {#if !allowed.includes(node.operator)}<option value={node.operator} disabled>{filterOperatorText(i18n, node.operator)}</option>{/if}
              {#each allowed as operator (operator)}<option value={operator}>{filterOperatorText(i18n, operator)}</option>{/each}
            </Select>
            {/if}
          </div>
          <div>
            {#if collection && field}
              <span id={`${uid}-${node.id}-value-label`}>{filterText(i18n, 'filterBuilder.value')}</span>
            {:else}
              <label for={`${uid}-${node.id}-value`}>{filterText(i18n, collection ? 'filterBuilder.jsonValue' : 'filterBuilder.value')}</label>
            {/if}
            {#if isNullOperator(node.operator)}
              <Input id={`${uid}-${node.id}-value`} value={filterText(i18n, 'filterBuilder.noValue')} disabled />
            {:else if collection && field}
              <FilterCollectionInput {field} value={node.value}
                {invalid} {describedby} labelledby={`${uid}-${node.id}-value-label`}
                range={node.operator === 'between' || node.operator === 'nbetween'}
                onchange={(value) => { if (!disabled && !node.readonly) node.value = value; }} />
            {:else if !collection && field?.options?.length}
              <Select id={`${uid}-${node.id}-value`} aria-invalid={invalid} aria-describedby={describedby}
                value={field.options.findIndex((option) => option.value === node.value) < 0 ? '' : String(field.options.findIndex((option) => option.value === node.value))}
                onchange={(event: Event) => {
                  if (disabled || node.readonly || !(event.currentTarget instanceof HTMLSelectElement)) return;
                  const raw = event.currentTarget.value;
                  if (raw === '') { node.value = undefined; return; }
                  if (!/^(0|[1-9][0-9]*)$/u.test(raw)) return;
                  const option = field.options?.[Number(raw)];
                  if (option && !option.disabled) node.value = option.value;
                }}>
                <option value="">{filterText(i18n, 'filterBuilder.choose')}</option>
                {#each field.options as option, index (index)}<option value={String(index)} disabled={option.disabled}>{option.label}</option>{/each}
              </Select>
            {:else if !collection && field?.type === 'boolean'}
              <Select id={`${uid}-${node.id}-value`} aria-invalid={invalid} aria-describedby={describedby} value={valueText(node.value)}
                onchange={(event: Event) => { if (event.currentTarget instanceof HTMLSelectElement) changeValue(node, event.currentTarget.value); }}>
                <option value="">{filterText(i18n, 'filterBuilder.choose')}</option><option value="true">{i18n.t('common.yes')}</option><option value="false">{i18n.t('common.no')}</option>
              </Select>
            {:else if !collection && isNumericField(field)}
              <Input id={`${uid}-${node.id}-value`} type="number" step="any" aria-invalid={invalid} aria-describedby={describedby} value={typeof node.value === 'number' ? node.value : undefined}
                oninput={(event: Event) => { if (event.currentTarget instanceof HTMLInputElement) changeValue(node, event.currentTarget.value); }} />
            {:else if !collection && (field?.type === 'date' || field?.type === 'time' || field?.type === 'datetime')}
              <Input id={`${uid}-${node.id}-value`} type={field.type === 'datetime' ? 'datetime-local' : field.type}
                aria-invalid={invalid} aria-describedby={describedby} value={valueText(node.value)}
                oninput={(event: Event) => { if (event.currentTarget instanceof HTMLInputElement) changeValue(node, event.currentTarget.value); }} />
            {:else}
              <Input id={`${uid}-${node.id}-value`} type="text" aria-invalid={invalid} aria-describedby={describedby} value={valueText(node.value)} placeholder={collection ? '[1, 2]' : ''}
                oninput={(event: Event) => { if (event.currentTarget instanceof HTMLInputElement) changeValue(node, event.currentTarget.value); }} />
            {/if}
          </div>
          {/if}
          <Button type="button" size="sm" variant="ghost" aria-label={filterText(i18n, 'filterBuilder.removeRule')} onclick={() => removeNode(group, node.id)}><Trash2 size={14} aria-hidden="true" /></Button>
        </div>
      {/if}
    {:else}
      <p class="empty">{filterText(i18n, 'filterBuilder.empty')}</p>
    {/each}
  </fieldset>
{/snippet}

<div class={cn('svadmin-filter-builder', className)} data-testid="filter-builder">
  <div class="builder-header">
    <span><FilterIcon size={16} aria-hidden="true" /> {i18n.t('common.filterBuilder')}</span>
    <div class="group-actions">
      <Button type="button" variant="ghost" size="sm" disabled={disabled} data-testid="filter-builder-reset" onclick={reset}><RotateCcw size={14} aria-hidden="true" />{i18n.t('common.reset')}</Button>
      <Button type="button" size="sm" disabled={disabled} data-testid="filter-builder-apply" onclick={apply}><Check size={14} aria-hidden="true" />{i18n.t('common.confirm')}</Button>
    </div>
  </div>
  {#if issues.length}<div role="alert" class="errors" data-testid="filter-builder-errors">{#each issues as issue, index (`${issue.path}-${issue.code}-${index}`)}<p id={`${uid}-issue-${index}`}>{issue.path}: {message(issue.code)}</p>{/each}</div>{/if}
  {#if !loadIssues.length}{@render groupEditor(root, root.wrapped || logicalOperator === 'or' ? 1 : 0, true)}{/if}
</div>

<style>
  .fixed-choice { display: flex; align-items: center; min-height: 2.25rem; padding: .375rem .75rem; color: var(--muted-foreground); }
  .svadmin-filter-builder { color: var(--foreground); background: var(--card, var(--background)); border: 1px solid var(--border); border-radius: var(--radius, .5rem); padding: .75rem; font-size: .875rem; }
  .builder-header, .group-actions, .nested-group { display: flex; align-items: center; gap: .5rem; }
  .builder-header { justify-content: space-between; flex-wrap: wrap; padding-block-end: .75rem; }
  .builder-header > span { display: inline-flex; align-items: center; gap: .5rem; font-weight: 600; }
  .group-actions { flex-wrap: wrap; }
  .filter-group { min-width: 0; width: 100%; border: 1px solid var(--border); border-radius: var(--radius, .5rem); padding: .75rem; margin: .5rem 0 0; }
  legend { padding-inline: .25rem; color: var(--muted-foreground); }
  .filter-rule { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 2fr) auto; align-items: end; gap: .5rem; margin-block-start: .75rem; }
  .filter-rule > div { min-width: 0; }
  .filter-rule > output { grid-column: 1 / -2; overflow-wrap: anywhere; }
  .filter-rule label, .filter-rule > div > span { display: block; margin-block-end: .25rem; color: var(--muted-foreground); }
  .empty { padding-block: .75rem; color: var(--muted-foreground); }
  .errors { color: var(--destructive); overflow-wrap: anywhere; }
  .nested-group { align-items: flex-start; }
  @media (max-width: 640px) { .filter-rule { grid-template-columns: minmax(0, 1fr); } .nested-group { gap: .25rem; } }
</style>
