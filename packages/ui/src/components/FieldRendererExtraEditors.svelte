<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import type { FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Input } from './ui/input/index.js';
  import { Textarea } from './ui/textarea/index.js';
  import { Button } from './ui/button/index.js';
  import TooltipButton from './TooltipButton.svelte';
  import PasswordInput from './PasswordInput.svelte';
  import FileUpload from './FileUpload.svelte';
  import FileUploadField from './FileUploadField.svelte';
  import type { UploadCancelHandler, UploadHandler } from './file-upload-types.js';
  import DigitRangeInput from './DigitRangeInput.svelte';
  import SegmentedControl from './SegmentedControl.svelte';
  import Slider from './Slider.svelte';
  import OtpInput from './OtpInput.svelte';
  import MediaThumbnail from './content/MediaThumbnail.svelte';
  import MarkdownField from './fields/MarkdownField.svelte';
  import AvatarField from './fields/AvatarField.svelte';
  import IndexField from './fields/IndexField.svelte';
  import NumberInput from './NumberInput.svelte';
  import DateTimeInput from './DateTimeInput.svelte';
  import { Plus, X, Copy, Check, Eye, Pencil } from '@lucide/svelte';

  const i18n = useTranslation();

  let {
    field,
    value,
    onchange,
    disabled = false,
    invalid = false,
    controlId,
    describedBy,
    nativeFieldName,
    nativeArrayName,
    upload,
    cancelUpload,
    onUploadStateChange,
    fileReferenceMode = false,
    fileScopeKey,
    placeholder,
  }: {
    field: FieldDefinition;
    value: unknown;
    onchange: (val: unknown) => void;
    disabled?: boolean;
    invalid?: boolean;
    controlId: string;
    describedBy?: string | undefined;
    nativeFieldName?: string | undefined;
    nativeArrayName?: string | undefined;
    upload?: UploadHandler;
    cancelUpload?: UploadCancelHandler;
    onUploadStateChange?: (state: { busy: boolean; unresolved: boolean }) => void;
    fileReferenceMode?: boolean;
    fileScopeKey?: string | number | object;
    placeholder?: string | undefined;
  } = $props();

  const strVal = $derived(typeof value === 'string' ? value : value == null ? '' : String(value));
  const imagesVal = $derived(Array.isArray(value) ? (value as string[]) : []);
  const fieldPlaceholder = $derived.by(() => {
    if (typeof placeholder === 'string' && placeholder) return placeholder;
    const raw = Reflect.get(field, 'placeholder');
    return typeof raw === 'string' && raw ? raw : undefined;
  });
  const fieldLanguage = $derived.by(() => {
    const raw = Reflect.get(field, 'language');
    return typeof raw === 'string' && raw ? raw : undefined;
  });
  let markdownPreview = $state(false);
  let copied = $state(false);

  let codeEditorPromise = $derived(field.type === 'code' ? import('./CodeEditor.svelte') : undefined);
  let jsonEditorPromise = $derived(field.type === 'jsonCode' ? import('./JsonEditor.svelte') : undefined);
  const parsedJsonValue = $derived.by(() => {
    if (typeof value !== 'string') return value;
    try {
      return value.trim() ? JSON.parse(value) : undefined;
    } catch {
      return value;
    }
  });

  function addImage() {
    if (disabled) return;
    onchange([...imagesVal, '']);
  }

  function updateImage(index: number, url: string) {
    if (disabled) return;
    onchange(imagesVal.map((item, i) => (i === index ? url : item)));
  }

  function removeImage(index: number) {
    if (disabled) return;
    onchange(imagesVal.filter((_, i) => i !== index));
  }

  async function copyCurrentValue() {
    if (!strVal) return;
    const writeText = globalThis.navigator?.clipboard?.writeText;
    if (!writeText) return;
    try {
      await writeText.call(globalThis.navigator.clipboard, strVal);
      copied = true;
      setTimeout(() => { copied = false; }, 1200);
    } catch {
      // ignore clipboard denial in sandboxed environments
    }
  }
</script>

{#if field.type === 'password'}
  <PasswordInput
    id={controlId}
    name={nativeFieldName}
    label={field.label}
    showLabel={false}
    value={strVal}
    placeholder={fieldPlaceholder ?? i18n.t('field.enterValue', { label: field.label })}
    autocomplete="new-password"
    ariaInvalid={invalid ? 'true' : undefined}
    ariaDescribedby={describedBy}
    {disabled}
    onchange={(next) => onchange(next)}
  />

{:else if field.type === 'image'}
  <div class="space-y-2" data-svadmin-image-editor>
    {#if fileReferenceMode || upload}
      {#key fileScopeKey}
        <FileUploadField
          id={controlId}
          field={{ ...field, accept: field.accept ?? 'image/*' }}
          {value}
          {onchange}
          {invalid}
          {...definedOptions({ describedby: describedBy, disabled, upload, cancelUpload, onUploadStateChange })}
        />
      {/key}
    {:else}
      <FileUpload
        id={`${controlId}-upload`}
        name={nativeFieldName}
        accept={field.accept ?? 'image/*'}
        maxSize={field.maxSize}
        disabled={disabled}
        ariaLabel={field.label}
        invalid={invalid}
        {...definedOptions({ describedby: describedBy })}
        onChange={(items) => onchange(items[0]?.file ?? null)}
      />
      <Input
        id={controlId}
        name={typeof value === 'string' || value == null ? nativeFieldName : undefined}
        type="url"
        value={typeof value === 'string' ? value : ''}
        oninput={(e) => onchange((e.target as HTMLInputElement).value)}
        placeholder={fieldPlaceholder ?? 'https://example.com/image.jpg'}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        {disabled}
      />
    {/if}
    {#if typeof value === 'string' && value.trim()}
      <div class="size-16 overflow-hidden rounded-md border border-border">
        <MediaThumbnail src={value} alt={field.label} size="full" fit="cover" showOverlay={false} />
      </div>
    {/if}
  </div>

{:else if field.type === 'images'}
  {#each imagesVal as url, imageIndex (imageIndex)}
    <input type="hidden" name={nativeArrayName} value={url} {disabled} />
  {/each}
  <div class="space-y-2">
    {#each imagesVal as url, i (i)}
      <div class="flex items-center gap-2">
        <Input
          id={i === 0 ? controlId : undefined}
          type="text"
          value={url}
          oninput={(e) => updateImage(i, (e.target as HTMLInputElement).value)}
          placeholder="https://example.com/image.jpg"
          class="flex-1"
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {disabled}
        />
        {#if url}
          <div class="size-9 shrink-0"><MediaThumbnail src={url} alt="preview" size="full" fit="cover" showOverlay={false} /></div>
        {/if}
        <TooltipButton
          tooltip={i18n.t('common.removeImage')}
          variant="ghost"
          size="icon"
          class="h-8 w-8 shrink-0"
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          {disabled}
          onclick={() => removeImage(i)}
        >
          <X class="h-3.5 w-3.5" />
        </TooltipButton>
      </div>
    {/each}
    <Button
      variant="outline"
      size="sm"
      type="button"
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      {disabled}
      onclick={addImage}
    >
      <Plus class="h-3.5 w-3.5 me-1" /> {i18n.t('field.addImage')}
    </Button>
  </div>

{:else if field.type === 'code'}
  <div class="overflow-hidden rounded-md border border-input bg-background">
    <div class="flex items-center justify-between border-b border-border/60 bg-muted/40 px-2.5 py-1 text-[11px] font-mono text-muted-foreground">
      <span>{(fieldLanguage ?? 'code').toUpperCase()}</span>
    </div>
    {#if codeEditorPromise}
      {#await codeEditorPromise}
        <Textarea
          id={controlId}
          name={nativeFieldName}
          value={strVal}
          oninput={(e) => onchange((e.target as HTMLTextAreaElement).value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {disabled}
          rows={6}
          placeholder={fieldPlaceholder ?? i18n.t('field.enterValue', { label: field.label })}
          class="border-0 rounded-none resize-y font-mono text-xs focus-visible:ring-0"
        />
      {:then mod}
        {@const CodeEditor = mod.default}
        <CodeEditor
          value={strVal}
          placeholder={fieldPlaceholder ?? i18n.t('field.enterValue', { label: field.label })}
          editable={!disabled}
          ariaLabel={field.label}
          class="border-0 rounded-none"
          onchange={(next) => onchange(next)}
        />
      {:catch}
        <Textarea
          id={controlId}
          name={nativeFieldName}
          value={strVal}
          oninput={(e) => onchange((e.target as HTMLTextAreaElement).value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {disabled}
          rows={6}
          placeholder={fieldPlaceholder ?? i18n.t('field.enterValue', { label: field.label })}
          class="border-0 rounded-none resize-y font-mono text-xs focus-visible:ring-0"
        />
      {/await}
    {/if}
  </div>

{:else if field.type === 'jsonCode'}
  <div class="overflow-hidden rounded-md border border-input bg-background">
    <div class="flex items-center justify-between border-b border-border/60 bg-muted/40 px-2.5 py-1 text-[11px] font-mono text-muted-foreground">
      <span>{(fieldLanguage ?? 'json').toUpperCase()}</span>
    </div>
    {#if jsonEditorPromise}
      {#await jsonEditorPromise}
        <Textarea
          id={controlId}
          name={nativeFieldName}
          value={strVal}
          oninput={(e) => onchange((e.target as HTMLTextAreaElement).value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {disabled}
          rows={6}
          placeholder={fieldPlaceholder ?? i18n.t('field.enterValue', { label: field.label })}
          class="border-0 rounded-none resize-y font-mono text-xs focus-visible:ring-0"
        />
      {:then mod}
        {@const JsonEditor = mod.default}
        <JsonEditor
          value={parsedJsonValue}
          mode="text"
          readonly={disabled}
          height="14rem"
          ariaLabel={field.label}
          class="border-0 rounded-none"
          onchange={(next) => onchange(typeof value === 'string' && typeof next !== 'string' ? JSON.stringify(next, null, 2) : next)}
        />
      {:catch}
        <Textarea
          id={controlId}
          name={nativeFieldName}
          value={strVal}
          oninput={(e) => onchange((e.target as HTMLTextAreaElement).value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {disabled}
          rows={6}
          placeholder={fieldPlaceholder ?? i18n.t('field.enterValue', { label: field.label })}
          class="border-0 rounded-none resize-y font-mono text-xs focus-visible:ring-0"
        />
      {/await}
    {/if}
  </div>

{:else if field.type === 'markdown'}
  <div class="space-y-2 rounded-md border border-input bg-background p-2">
    <div class="flex items-center justify-end gap-1 border-b border-border/60 pb-1.5">
      <Button type="button" size="sm" variant={!markdownPreview ? 'secondary' : 'ghost'} class="h-7 px-2 text-xs" onclick={() => { markdownPreview = false; }}>
        <Pencil class="me-1 h-3 w-3" /> {i18n.t('common.edit')}
      </Button>
      <Button type="button" size="sm" variant={markdownPreview ? 'secondary' : 'ghost'} class="h-7 px-2 text-xs" onclick={() => { markdownPreview = true; }}>
        <Eye class="me-1 h-3 w-3" /> {i18n.t('common.preview') ?? 'Preview'}
      </Button>
    </div>
    {#if markdownPreview}
      {#if nativeFieldName}<input type="hidden" name={nativeFieldName} value={strVal} {disabled} />{/if}
      <div class="min-h-24 p-2"><MarkdownField value={strVal} /></div>
    {:else}
      <Textarea
        id={controlId}
        name={nativeFieldName}
        value={strVal}
        oninput={(e) => onchange((e.target as HTMLTextAreaElement).value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        {disabled}
        rows={6}
        placeholder={fieldPlaceholder ?? i18n.t('field.enterValue', { label: field.label })}
        class="border-0 p-1 resize-y font-mono text-xs focus-visible:ring-0"
      />
    {/if}
  </div>

{:else if field.type === 'avatar'}
  <div class="flex items-center gap-3">
    <AvatarField src={strVal} name={field.label} size="default" />
    <Input
      id={controlId}
      name={nativeFieldName}
      type="url"
      value={strVal}
      oninput={(e) => onchange((e.target as HTMLInputElement).value)}
      placeholder={fieldPlaceholder ?? 'https://example.com/avatar.png'}
      class="flex-1"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      {disabled}
    />
  </div>

{:else if field.type === 'copy'}
  <div class="flex items-center gap-1.5">
    <Input
      id={controlId}
      name={nativeFieldName}
      type="text"
      value={strVal}
      oninput={(e) => onchange((e.target as HTMLInputElement).value)}
      class="flex-1 font-mono"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      {disabled}
    />
    <TooltipButton tooltip={i18n.t('common.copy') ?? 'Copy'} variant="outline" size="icon" class="h-9 w-9 shrink-0" onclick={copyCurrentValue}>
      {#if copied}<Check class="h-4 w-4 text-success" />{:else}<Copy class="h-4 w-4" />{/if}
    </TooltipButton>
  </div>

{:else if field.type === 'digitRange'}
  <DigitRangeInput
    id={controlId}
    name={nativeFieldName}
    value={Array.isArray(value) ? (value as [number | null, number | null]) : null}
    {...definedOptions({ min: field.min, max: field.max, step: field.step, describedby: describedBy })}
    {disabled}
    {invalid}
    onchange={(next: [number | null, number | null]) => onchange(next)}
  />

{:else if field.type === 'segmented'}
  {#if nativeFieldName}<input type="hidden" name={nativeFieldName} value={strVal} {disabled} />{/if}
  <SegmentedControl
    options={(field.options ?? []).map((o) => ({ label: o.label, value: String(o.value) }))}
    value={strVal || undefined}
    ariaLabel={field.label}
    {disabled}
    onchange={(next: string) => onchange(next)}
  />

{:else if field.type === 'slider'}
  <Slider
    id={controlId}
    value={typeof value === 'number' && !Number.isNaN(value) ? value : (field.min ?? 0)}
    min={field.min ?? 0}
    max={field.max ?? 100}
    step={field.step ?? 1}
    ariaLabel={field.label}
    {...definedOptions({ name: nativeFieldName, describedby: describedBy })}
    {disabled}
    {invalid}
    showValue
    onChange={(next: number) => onchange(next)}
  />

{:else if field.type === 'otp'}
  {#if nativeFieldName}<input type="hidden" name={nativeFieldName} value={strVal} {disabled} />{/if}
  <OtpInput
    length={field.otpLength ?? 6}
    value={strVal}
    {disabled}
    error={invalid}
    aria-label={field.label}
    onchange={(next: string) => onchange(next)}
  />

{:else if field.type === 'progress'}
  <Slider
    id={controlId}
    value={typeof value === 'number' && !Number.isNaN(value) ? value : 0}
    min={field.min ?? 0}
    max={field.max ?? 100}
    step={field.step ?? 1}
    ariaLabel={field.label}
    {...definedOptions({ name: nativeFieldName, describedby: describedBy })}
    {disabled}
    {invalid}
    showValue
    onChange={(next: number) => onchange(next)}
  />

{:else if field.type === 'second'}
  <NumberInput
    id={controlId}
    name={nativeFieldName}
    value={typeof value === 'number' && !Number.isNaN(value) ? value : null}
    min={field.min ?? 0}
    max={field.max}
    step={field.step ?? 1}
    onchange={(next) => onchange(next)}
    required={field.required}
    invalid={invalid}
    describedby={describedBy}
    {disabled}
  />

{:else if field.type === 'index' || field.type === 'indexBorder'}
  <div class="pt-1">
    <IndexField value={typeof value === 'number' || typeof value === 'string' ? value : null} bordered={field.type === 'indexBorder'} />
  </div>

{:else if field.type === 'fromNow'}
  <DateTimeInput
    id={controlId}
    mode="datetime"
    value={strVal || null}
    {...definedOptions({
      name: nativeFieldName,
      describedby: describedBy,
      valueMode: strVal.endsWith('Z') ? 'instant' : undefined,
      timeZone: strVal.endsWith('Z') ? 'UTC' : undefined,
    })}
    {disabled}
    {invalid}
    ariaLabel={field.label}
    onchange={(next) => onchange(next ?? '')}
  />
{/if}
