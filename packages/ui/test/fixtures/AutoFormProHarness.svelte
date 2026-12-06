<script lang="ts">
  import { defineResource } from '@svadmin/core';
  import { definedOptions } from '@svadmin/core/options';
  import type { DataProvider, FieldDefinition, ResourceDefinition, RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import AdminApp from '../../src/components/AdminApp.svelte';
  import AutoForm from '../../src/components/AutoForm.svelte';
  import JsonSchemaForm from '../../src/components/JsonSchemaForm.svelte';

  interface Props {
    target?: 'autoform' | 'jsonschema';
    mode?: 'create' | 'edit' | 'show';
    id?: string | number;
    layout?: 'vertical' | 'horizontal' | 'inline';
    labelWidth?: number | string;
    labelCol?: number;
    labelAlign?: 'left' | 'right';
    scrollToFirstError?: boolean;
    readonlyMode?: 'disabled' | 'descriptions';
    validate?: (values: Record<string, unknown>) => Record<string, string> | null;
    convertValues?: (values: Record<string, unknown>) => Record<string, unknown>;
    transformValues?: (values: Record<string, unknown>) => Record<string, unknown>;
    onCreate?: (variables: Record<string, unknown>) => void;
    onUpdate?: (variables: Record<string, unknown>) => void;
    onJsonSubmit?: (data: Record<string, unknown>) => void;
    initialRecord?: Record<string, unknown>;
  }

  let {
    target = 'autoform',
    mode = 'create',
    id,
    layout = 'vertical',
    labelWidth,
    labelCol,
    labelAlign = 'left',
    scrollToFirstError = true,
    readonlyMode = 'disabled',
    validate,
    convertValues,
    transformValues,
    onCreate,
    onUpdate,
    onJsonSubmit,
    initialRecord = { id: '1', name: 'Alice', password: 'secret', confirmPassword: 'secret', tags: 'a,b' },
  }: Props = $props();

  const recordSchema = Type.Object({
    id: Type.String(),
    name: Type.String(),
    password: Type.String(),
    confirmPassword: Type.String(),
    tags: Type.String(),
  });
  const writeSchema = Type.Object({
    name: Type.String(),
    password: Type.String(),
    confirmPassword: Type.String(),
    tags: Type.String(),
  });

  const fields: FieldDefinition[] = [
    { key: 'name', label: 'Name', type: 'text', required: true },
    { key: 'password', label: 'Password', type: 'text', required: true },
    {
      key: 'confirmPassword',
      label: 'Confirm Password',
      type: 'text',
      validate: (value, values) => (values && value !== values['password'] ? 'Passwords do not match' : null),
    },
    {
      key: 'tags',
      label: 'Tags',
      type: 'text',
      convertValue: (val) => (Array.isArray(val) ? val.join(',') : val),
      transform: (val) => (typeof val === 'string' ? val.trim() : val),
    },
  ];

  const resources: ResourceDefinition[] = [{
    name: 'users',
    label: 'Users',
    contract: defineResource('users', { record: recordSchema, create: writeSchema, update: writeSchema }),
    fields,
  }];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async () => ({ data: [initialRecord] as never, total: 1 }),
    getOne: async () => ({ data: { ...initialRecord } as never }),
    create: async ({ variables }) => {
      onCreate?.(variables as Record<string, unknown>);
      return { data: { id: '2', ...(variables as Record<string, unknown>) } as never };
    },
    update: async ({ id: recordId, variables }) => {
      onUpdate?.(variables as Record<string, unknown>);
      return { data: { id: recordId, ...(variables as Record<string, unknown>) } as never };
    },
    deleteOne: async ({ id: recordId }) => ({ data: { id: recordId } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: {} }),
  };

  const jsonSchema = {
    type: 'object' as const,
    required: ['title'],
    properties: {
      title: { type: 'string' as const, title: 'Title', minLength: 2 },
    },
  };
</script>

{#snippet dashboard()}
  {#if target === 'jsonschema'}
    <JsonSchemaForm
      schema={jsonSchema}
      value={{}}
      onsubmit={onJsonSubmit}
      {layout}
      {labelAlign}
      {scrollToFirstError}
      {...definedOptions({ labelWidth })}
    />
  {:else}
    <AutoForm
      resourceName="users"
      {mode}
      {...definedOptions({ id, labelWidth, labelCol, validate, convertValues, transformValues })}
      {layout}
      {labelAlign}
      {scrollToFirstError}
      {readonlyMode}
      showHeader={false}
    />
  {/if}
{/snippet}

<AdminApp
  {dataProvider}
  {resources}
  {routerProvider}
  locale="en"
  {dashboard}
/>
