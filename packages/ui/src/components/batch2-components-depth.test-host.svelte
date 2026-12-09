<script lang="ts">
  import App from './App.svelte';
  import Grid from './Grid.svelte';
  import GridCell from './GridCell.svelte';
  import CheckboxGroup from './CheckboxGroup.svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import Form from './Form.svelte';
  import FormItem from './FormItem.svelte';
  import { createFormController } from './form-context.svelte.js';
  import { Input } from './ui/input/index.js';
  import { useModal } from './modal-confirm.svelte.js';
  import ListItem from './ListItem.svelte';
  import ListItemMeta from './ListItemMeta.svelte';
  import ItemList from './ItemList.svelte';
  import PresenceAvatarGroup from './PresenceAvatarGroup.svelte';
  import { Avatar } from './ui/avatar/index.js';

  interface Props {
    scenario:
      | 'grid-collapsed'
      | 'grid-offset'
      | 'checkbox-group'
      | 'form-depth'
      | 'list-composable'
      | 'avatar-group-max'
      | 'modal-isolation';
    onSubmit?: (values: Record<string, unknown>) => void;
    onCheckboxChange?: (vals: string[]) => void;
  }

  let { scenario, onSubmit, onCheckboxChange }: Props = $props();

  let checkboxVals = $state<string[]>(['a']);
  let formModel = $state<Record<string, unknown>>({ password: '123', confirm: '123' });
  const form = createFormController();

  function AppModalTrigger({ label, title }: { label: string; title: string }) {
    return { label, title };
  }
  void AppModalTrigger;
</script>

{#if scenario === 'grid-collapsed'}
  <Grid cols={4} collapsed={true} collapsedRows={1}>
    <GridCell><span>Cell-1</span></GridCell>
    <GridCell><span>Cell-2</span></GridCell>
    <GridCell><span>Cell-3</span></GridCell>
    <GridCell><span>Cell-4</span></GridCell>
    <GridCell><span>Cell-5</span></GridCell>
  </Grid>
{:else if scenario === 'grid-offset'}
  <Grid cols={4}>
    <GridCell span={1}><span>First</span></GridCell>
    <GridCell span={1} offset={1}><span data-testid="offset-cell">Shifted</span></GridCell>
  </Grid>
{:else if scenario === 'checkbox-group'}
  <CheckboxGroup bind:value={checkboxVals} onchange={(v) => onCheckboxChange?.(v)}>
    <Checkbox value="a">OptA</Checkbox>
    <Checkbox value="b">OptB</Checkbox>
  </CheckboxGroup>
{:else if scenario === 'form-depth'}
  <Form
    {form}
    bind:model={formModel}
    layout="horizontal"
    autoLabelWidth={true}
    colon={true}
    feedback={true}
    validateTrigger="change"
    onsubmit={(vals) => onSubmit?.(vals)}
  >
    <FormItem field="password" label="Password" rules={[{ required: true }]} validateStatus="success">
      {#snippet children({ value, setValue })}
        <Input value={String(value ?? '')} oninput={(e) => setValue((e.currentTarget as HTMLInputElement).value)} />
      {/snippet}
    </FormItem>
    <FormItem
      field="confirm"
      label="Confirm Password"
      dependencies={['password']}
      rules={[{
        validator: (val, model) => (val === model['password'] ? undefined : 'Passwords do not match'),
      }]}
    >
      {#snippet children({ value, setValue })}
        <Input value={String(value ?? '')} oninput={(e) => setValue((e.currentTarget as HTMLInputElement).value)} />
      {/snippet}
    </FormItem>
    <button type="submit" data-testid="form-submit">Submit</button>
  </Form>
{:else if scenario === 'list-composable'}
  <ItemList>
    <ListItem>
      <ListItemMeta title="Alpha Item" description="Composable description" />
    </ListItem>
    <ListItem>
      <ListItemMeta title="Beta Item" description="Second item" />
    </ListItem>
  </ItemList>
{:else if scenario === 'avatar-group-max'}
  <PresenceAvatarGroup maxCount={2}>
    <Avatar alt="Alice" fallback="A" />
    <Avatar alt="Bob" fallback="B" />
    <Avatar alt="Carol" fallback="C" />
  </PresenceAvatarGroup>
{:else if scenario === 'modal-isolation'}
  <div data-testid="app-one-host">
    <App mountToast={false} mountNotification={false}>
      {@const m1 = useModal()}
      <button type="button" data-testid="open-app-one-modal" onclick={() => m1.info({ title: 'App One Only' })}>Open1</button>
    </App>
  </div>
  <div data-testid="app-two-host">
    <App mountToast={false} mountNotification={false}>
      {@const m2 = useModal()}
      <button type="button" data-testid="open-app-two-modal" onclick={() => m2.info({ title: 'App Two Only' })}>Open2</button>
    </App>
  </div>
{/if}
