<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { FormHostBinding } from './form-context.svelte.js';
  import {
    provideFormProviderContext,
    type FormChangeInfo,
    type FormFinishInfo,
  } from './form-provider-context.js';

  export interface FormProviderProps {
    readonly onFormChange?: (name: string, info: FormChangeInfo) => void;
    readonly onFormFinish?: (name: string, info: FormFinishInfo) => void | Promise<void>;
    readonly children?: Snippet;
  }

  let { onFormChange, onFormFinish, children }: FormProviderProps = $props();

  const formsRegistry = new Map<string, FormHostBinding>();

  function snapshotForms(): Readonly<Record<string, FormHostBinding>> {
    const out: Record<string, FormHostBinding> = {};
    for (const [formName, binding] of formsRegistry.entries()) {
      out[formName] = binding;
    }
    return out;
  }

  provideFormProviderContext({
    registerForm(name: string, instance: FormHostBinding) {
      formsRegistry.set(name, instance);
      return () => {
        if (formsRegistry.get(name) === instance) {
          formsRegistry.delete(name);
        }
      };
    },
    notifyFormChange(name: string, changedValues: Record<string, unknown>, values: Record<string, unknown>) {
      onFormChange?.(name, {
        changedValues,
        values,
        forms: snapshotForms(),
      });
    },
    async notifyFormFinish(name: string, values: Record<string, unknown>) {
      await onFormFinish?.(name, {
        values,
        forms: snapshotForms(),
      });
    },
  });
</script>

{@render children?.()}
