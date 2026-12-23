<script lang="ts">
  import Form from './Form.svelte';
  import FormItem from './FormItem.svelte';
  import { Input } from './ui/input/index.js';

  interface Props {
    asyncValidator: (value: unknown, signal: AbortSignal) => Promise<string | null | undefined>;
    validateDebounceMs?: number | undefined;
  }

  let { asyncValidator, validateDebounceMs = 30 }: Props = $props();
</script>

<Form initialValues={{ username: '' }} validateTrigger="change">
  <FormItem field="username" label="Username" {asyncValidator} {validateDebounceMs}>
    {#snippet children({ value, inputId, describedBy, setValue })}
      <Input
        id={inputId}
        name="username"
        aria-label="Username"
        aria-describedby={describedBy}
        value={String(value ?? '')}
        oninput={(event) => setValue((event.currentTarget as HTMLInputElement).value)}
      />
    {/snippet}
  </FormItem>
</Form>
