<script module lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import type { AnyExtension } from '@tiptap/core';
  import type { Lowlight } from '../extensions/index.js';

  export interface EditorProps extends Pick<HTMLAttributes<HTMLDivElement>,
    'id' | 'aria-label' | 'aria-labelledby' | 'aria-invalid' | 'aria-describedby' | 'aria-required'> {
    /** HTML string content (bindable) */
    value?: string;
    /** Placeholder text */
    placeholder?: string;
    /** Whether the editor is editable */
    editable?: boolean;
    /** Autofocus on mount */
    autofocus?: boolean | 'start' | 'end';
    /** Max character count */
    maxLength?: number;
    /** Show toolbar */
    showToolbar?: boolean;
    /** Show bubble menu on text selection */
    showBubbleMenu?: boolean;
    /** Show floating menu on empty lines */
    showFloatingMenu?: boolean;
    /** Show character count in footer */
    showCharCount?: boolean;
    /** Extension preset */
    preset?: 'full' | 'minimal' | 'prose';
    /** Custom extensions (overrides preset) */
    extensions?: AnyExtension[];
    /** Image upload handler */
    onUpload?: (file: File) => Promise<string>;
    /** Called on every content change */
    onchange?: (html: string) => void;
    /** Additional CSS class for the wrapper */
    class?: string;
    /** Min height for the editor content area */
    minHeight?: string;
    /** Max height for the editor content area */
    maxHeight?: string;
    /** 禁用编辑但保留当前 HTML 值。 */
    disabled?: boolean;
    /** lowlight instance for syntax-highlighted code blocks */
    lowlight?: Lowlight;
  }
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

  import { Editor as TiptapEditor } from '@tiptap/core';
  import { fullPreset, minimalPreset, prosePreset, type EditorPresetOptions } from '../extensions/index.js';
  import Toolbar from './Toolbar.svelte';
  import { EDITOR_TOOLBAR_BTN_CLASS } from './ToolbarButton.svelte';
  import BubbleMenuComp from './BubbleMenu.svelte';
  import FloatingMenuComp from './FloatingMenu.svelte';
  import { t } from '@svadmin/core';
  import { RotateCw, X } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import '../styles/editor.css';

  let {
    value = $bindable(''),
    placeholder = t('editor.startWriting'),
    editable = true,
    autofocus = false,
    maxLength = 0,
    showToolbar = true,
    showBubbleMenu = true,
    showFloatingMenu = true,
    showCharCount = true,
    preset = 'full',
    extensions: customExtensions,
    onUpload,
    onchange,
    class: className = '',
    minHeight = '200px',
    maxHeight = '600px',
    id,
    disabled = false,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-required': ariaRequired,
    lowlight,
  }: EditorProps = $props();

  let editorElement: HTMLDivElement | undefined = $state();
  let editor: TiptapEditor | null = $state(null);
  let editorGeneration = 0;
  let uploadTaskId = 0;
  let uploadTasks = $state<UploadTask[]>([]);
  const canEdit = $derived(editable && !disabled);
  const extensionPreset = $derived(preset);
  const extensionPlaceholder = $derived(placeholder);
  const extensionLimit = $derived(maxLength);
  const extensionLowlight = $derived(lowlight);
  const extensionOverride = $derived(customExtensions);
  const uploadHandler = $derived(onUpload);

  interface UploadTask {
    id: number;
    file: File;
    position: number;
    end: number;
    attempt: number;
    pending: boolean;
    error: boolean;
  }

  $effect.pre(() => {
    void canEdit;
    void uploadHandler;
    editorGeneration++;
    uploadTasks = [];
  });

  function currentUpload(instance: TiptapEditor, generation: number): boolean {
    return canEdit && editor === instance && !instance.isDestroyed && editorGeneration === generation;
  }

  function updateUploadTask(id: number, update: Partial<UploadTask>): void {
    uploadTasks = uploadTasks.map(task => task.id === id ? { ...task, ...update } : task);
  }

  function removeUploadTask(id: number): void {
    uploadTasks = uploadTasks.filter(task => task.id !== id);
  }

  function insertUploadedImage(instance: TiptapEditor, task: UploadTask, url: string): void {
    const imageNode = instance.state.schema.nodes['image'];
    if (!imageNode) return;
    const safePosition = Math.max(0, Math.min(task.position, instance.state.doc.content.size));
    const safeEnd = Math.max(safePosition, Math.min(task.end, instance.state.doc.content.size));
    const transaction = instance.state.tr.replaceRangeWith(safePosition, safeEnd, imageNode.create({ src: url, alt: task.file.name }));
    instance.view.dispatch(transaction);
  }

  async function startImageUpload(instance: TiptapEditor, file: File, position: number, end = position, task?: UploadTask): Promise<void> {
    if (!onUpload || !currentUpload(instance, editorGeneration)) return;
    const currentTask = task ? uploadTasks.find(item => item.id === task.id) : {
      id: ++uploadTaskId,
      file,
      position,
      end,
      attempt: 0,
      pending: false,
      error: false,
    };
    if (!currentTask || currentTask.pending) return;
    const attempt = currentTask.attempt + 1;
    if (!task) uploadTasks = [...uploadTasks, currentTask];
    updateUploadTask(currentTask.id, { attempt, pending: true, error: false });
    const generation = editorGeneration;
    const handler = onUpload;
    try {
      const url = await handler(file);
      const active = uploadTasks.find(item => item.id === currentTask.id);
      if (!active || active.attempt !== attempt || !currentUpload(instance, generation)) return;
      insertUploadedImage(instance, active, url);
      removeUploadTask(currentTask.id);
    } catch {
      const active = uploadTasks.find(item => item.id === currentTask.id);
      if (!active || active.attempt !== attempt || !currentUpload(instance, generation)) return;
      updateUploadTask(currentTask.id, { pending: false, error: true });
    }
  }

  function retryImageUpload(task: UploadTask): void {
    if (task.pending || !editor || !canEdit) return;
    void startImageUpload(editor, task.file, task.position, task.end, task);
  }

  let isUpdatingFromExternal = false;

  function buildExtensions(): AnyExtension[] {
    if (extensionOverride) return extensionOverride;

    const opts: EditorPresetOptions = definedOptions({
      placeholder: extensionPlaceholder,
      maxLength: extensionLimit,
      lowlight: extensionLowlight,
    });

    switch (extensionPreset) {
      case 'minimal': return minimalPreset(opts);
      case 'prose': return prosePreset(opts);
      case 'full':
      default: return fullPreset(opts);
    }
  }

  $effect(() => {
    const element = editorElement;
    if (!element) return;
    const ext = buildExtensions();

    const instance: TiptapEditor = untrack(() => new TiptapEditor({
      element,
      extensions: ext,
      content: value || '',
      editable: canEdit,
      autofocus: canEdit ? autofocus : false,
      editorProps: {
        attributes: {
          class: 'tiptap',
        },
        handleDrop(view, event, slice, moved) {
          if (!canEdit || editor !== instance || !instance.schema.nodes['image']) return false;
          if (!moved && event.dataTransfer?.files?.length && onUpload) {
            const files = event.dataTransfer.files;
            let handled = false;
            const pos = view.posAtCoords({ left: event.clientX, top: event.clientY });
            for (const file of files) {
              if (file.type.startsWith('image/')) {
                event.preventDefault();
                void startImageUpload(instance, file, pos?.pos ?? instance.state.selection.from);
                handled = true;
              }
            }
            return handled;
          }
          return false;
        },
        handlePaste(view, event) {
          if (!canEdit || editor !== instance || !instance.schema.nodes['image']) return false;
          const items = event.clipboardData?.items;
          if (items && onUpload) {
            let handled = false;
            for (const item of items) {
              if (item.type.startsWith('image/')) {
                const file = item.getAsFile();
                if (file) {
                  event.preventDefault();
                  void startImageUpload(instance, file, instance.state.selection.from, instance.state.selection.to);
                  handled = true;
                }
              }
            }
            return handled;
          }
          return false;
        },
      },
      onTransaction({ transaction, appendedTransactions }) {
        const transactions = [transaction, ...appendedTransactions].filter(item => item.docChanged);
        if (!transactions.length) return;
        untrack(() => {
          uploadTasks = uploadTasks.map(task => {
            let position = task.position;
            let end = task.end;
            for (const item of transactions) {
              for (const step of item.mapping.maps) {
                let edited = false;
                step.forEach((from, to) => {
                  if (from < end && to > position) edited = true;
                });
                position = step.map(position);
                end = edited ? position : Math.max(position, step.map(end, -1));
              }
            }
            return { ...task, position, end };
          });
        });
      },
      onUpdate({ editor: e }) {
        if (isUpdatingFromExternal) return;
        const html = e.getHTML();
        value = html;
        onchange?.(html);
      },
    }));
    editor = instance;

    return () => {
      instance.destroy();
      editorGeneration++;
      uploadTasks = [];
      editor = null;
    };
  });

  $effect(() => {
    if (!editor) return;
    const currentHtml = editor.getHTML();
    if (value !== currentHtml) {
      uploadTasks = [];
      editorGeneration++;
      isUpdatingFromExternal = true;
      editor.commands.setContent(value || '', { emitUpdate: false });
      isUpdatingFromExternal = false;
    }
  });

  $effect(() => {
    if (editor) editor.setEditable(canEdit, false);
  });

  $effect(() => {
    if (!editor) return;
    editor.setOptions({
      editorProps: {
        ...editor.options.editorProps,
        attributes: {
          class: 'tiptap',
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-readonly': String(!canEdit),
          ...(disabled ? { 'aria-disabled': 'true', tabindex: '-1' } : {}),
          ...(id ? { id } : {}),
          ...(ariaLabel ? { 'aria-label': ariaLabel } : {}),
          ...(ariaLabelledBy ? { 'aria-labelledby': ariaLabelledBy } : {}),
          ...(ariaInvalid !== undefined ? { 'aria-invalid': String(ariaInvalid) } : {}),
          ...(ariaDescribedBy ? { 'aria-describedby': ariaDescribedBy } : {}),
          ...(ariaRequired !== undefined ? { 'aria-required': String(ariaRequired) } : {}),
        },
      },
    });
  });

  const charCount = $derived.by(() => editor?.storage.characterCount?.characters() ?? 0);
  const wordCount = $derived.by(() => editor?.storage.characterCount?.words() ?? 0);
</script>

<div
  class="svadmin-editor relative overflow-hidden rounded-[var(--editor-radius,var(--radius,0.5rem))] border border-[var(--editor-border,var(--border))] bg-[var(--editor-bg,var(--background))] transition-[border-color,box-shadow] duration-200 ease-out focus-within:border-[var(--editor-ring,var(--ring))] focus-within:shadow-[0_0_0_2px_color-mix(in_srgb,var(--ring)_15%,transparent)] motion-reduce:transition-none motion-reduce:[&_*]:transition-none motion-reduce:[&_*]:animate-none{className ? ` ${className}` : ''}"
>
  {#if showToolbar && editor && canEdit}
    <Toolbar {editor} {...definedOptions({ "onUpload": onUpload })} {preset} />
  {/if}

  <div
    class="svadmin-editor-content overflow-y-auto px-5 py-4 [&_.ProseMirror_.is-empty::before]:transition-opacity [&_.ProseMirror_.is-empty::before]:duration-150 [&_.ProseMirror_.is-empty::before]:ease-out [&_.tiptap]:min-h-[180px] [&_.tiptap]:outline-none [&_.tiptap]:text-foreground [&_.ProseMirror-gapcursor::after]:border-t [&_.ProseMirror-gapcursor::after]:border-t-foreground [&_.tiptap_table_.selectedCell::after]:pointer-events-none [&_.tiptap_table_.selectedCell::after]:absolute [&_.tiptap_table_.selectedCell::after]:inset-0 [&_.tiptap_table_.selectedCell::after]:border-2 [&_.tiptap_table_.selectedCell::after]:border-primary/30 [&_.tiptap_table_.selectedCell::after]:content-[''] [&_.tiptap]:text-[15px] [&_.tiptap]:leading-[1.7] [&_.tiptap]:text-foreground [&_.tiptap]:outline-none [&_.tiptap>*+*]:mt-[0.75em] [&_.tiptap_h1]:mt-[1em] [&_.tiptap_h1]:mb-[0.4em] [&_.tiptap_h1]:text-[2em] [&_.tiptap_h1]:leading-[1.2] [&_.tiptap_h1]:font-bold [&_.tiptap_h2]:mt-[0.8em] [&_.tiptap_h2]:mb-[0.3em] [&_.tiptap_h2]:text-[1.5em] [&_.tiptap_h2]:leading-[1.3] [&_.tiptap_h2]:font-[650] [&_.tiptap_h3]:mt-[0.6em] [&_.tiptap_h3]:mb-[0.25em] [&_.tiptap_h3]:text-[1.25em] [&_.tiptap_h3]:leading-[1.35] [&_.tiptap_h3]:font-semibold [&_.tiptap_h4]:text-[1.1em] [&_.tiptap_h4]:leading-[1.4] [&_.tiptap_h4]:font-semibold [&_.tiptap_strong]:font-[650] [&_.tiptap_em]:italic [&_.tiptap_u]:underline [&_.tiptap_u]:underline-offset-2 [&_.tiptap_s]:line-through [&_.tiptap_sub]:align-sub [&_.tiptap_sub]:text-[0.75em] [&_.tiptap_sup]:align-super [&_.tiptap_sup]:text-[0.75em] [&_.tiptap_ul]:list-disc [&_.tiptap_ul]:ps-[1.5em] [&_.tiptap_ol]:list-decimal [&_.tiptap_ol]:ps-[1.5em] [&_.tiptap_li]:my-[0.2em] [&_.tiptap_hr]:my-[1.5em] [&_.tiptap_hr]:border-0 [&_.tiptap_hr]:border-t [&_.tiptap_hr]:border-border [&_.tiptap_.tableWrapper]:my-[0.5em] [&_.tiptap_.tableWrapper]:overflow-x-auto [&_.tiptap_p]:m-0 [&_.tiptap_li>p]:m-0 [&_.tiptap_table_td>p]:m-0 [&_.tiptap_table_th>p]:m-0 [&_.tiptap_a]:cursor-pointer [&_.tiptap_a]:text-primary [&_.tiptap_a]:underline [&_.tiptap_a]:underline-offset-2 [&_.tiptap_a]:transition-opacity [&_.tiptap_a]:duration-150 [&_.tiptap_a:hover]:opacity-80 [&_.tiptap_ul[data-type=taskList]]:list-none [&_.tiptap_ul[data-type=taskList]]:ps-0 [&_.tiptap_ul[data-type=taskList]_li]:flex [&_.tiptap_ul[data-type=taskList]_li]:items-start [&_.tiptap_ul[data-type=taskList]_li]:gap-2 [&_.tiptap_ul[data-type=taskList]_li>label]:mt-[3px] [&_.tiptap_ul[data-type=taskList]_li>label]:shrink-0 [&_.tiptap_ul[data-type=taskList]_li>label_input[type=checkbox]]:size-4 [&_.tiptap_ul[data-type=taskList]_li>label_input[type=checkbox]]:cursor-pointer [&_.tiptap_ul[data-type=taskList]_li>label_input[type=checkbox]]:rounded-[3px] [&_.tiptap_ul[data-type=taskList]_li>label_input[type=checkbox]]:accent-primary [&_.tiptap_ul[data-type=taskList]_li[data-checked=true]>div>p]:line-through [&_.tiptap_ul[data-type=taskList]_li[data-checked=true]>div>p]:opacity-50 [&_.tiptap_blockquote]:ms-0 [&_.tiptap_blockquote]:border-s-[3px] [&_.tiptap_blockquote]:border-primary [&_.tiptap_blockquote]:ps-[1em] [&_.tiptap_blockquote]:text-muted-foreground [&_.tiptap_blockquote]:italic [&_.tiptap_code]:rounded [&_.tiptap_code]:bg-muted/50 [&_.tiptap_code]:px-1.5 [&_.tiptap_code]:py-0.5 [&_.tiptap_code]:font-mono [&_.tiptap_code]:text-[0.875em] [&_.tiptap_code]:text-destructive [&_.tiptap_pre]:overflow-x-auto [&_.tiptap_pre]:rounded-lg [&_.tiptap_pre]:border [&_.tiptap_pre]:border-border [&_.tiptap_pre]:bg-card [&_.tiptap_pre]:px-5 [&_.tiptap_pre]:py-4 [&_.tiptap_pre]:font-mono [&_.tiptap_pre]:text-[0.875em] [&_.tiptap_pre]:leading-[1.6] [&_.tiptap_pre_code]:rounded-none [&_.tiptap_pre_code]:bg-transparent [&_.tiptap_pre_code]:p-0 [&_.tiptap_pre_code]:text-[length:inherit] [&_.tiptap_pre_code]:text-inherit [&_.tiptap_img]:my-[0.5em] [&_.tiptap_img]:h-auto [&_.tiptap_img]:max-w-full [&_.tiptap_img]:cursor-pointer [&_.tiptap_img]:rounded-lg [&_.tiptap_img]:transition-shadow [&_.tiptap_img]:duration-200 [&_.tiptap_img]:ease-out [&_.tiptap_img:hover]:shadow-[0_0_0_2px_var(--primary)] [&_.tiptap_img.ProseMirror-selectednode]:shadow-[0_0_0_2px_var(--primary)] [&_.tiptap_table]:my-[0.5em] [&_.tiptap_table]:w-full [&_.tiptap_table]:border-collapse [&_.tiptap_table]:overflow-hidden [&_.tiptap_table]:rounded-[6px] [&_.tiptap_table]:border [&_.tiptap_table]:border-border [&_.tiptap_table_td]:relative [&_.tiptap_table_td]:min-w-20 [&_.tiptap_table_td]:border [&_.tiptap_table_td]:border-border [&_.tiptap_table_td]:px-3 [&_.tiptap_table_td]:py-2 [&_.tiptap_table_td]:align-top [&_.tiptap_table_th]:relative [&_.tiptap_table_th]:min-w-20 [&_.tiptap_table_th]:border [&_.tiptap_table_th]:border-border [&_.tiptap_table_th]:bg-muted/40 [&_.tiptap_table_th]:px-3 [&_.tiptap_table_th]:py-2 [&_.tiptap_table_th]:text-start [&_.tiptap_table_th]:align-top [&_.tiptap_table_th]:font-semibold [&_.tiptap_table_.selectedCell]:bg-primary/8 [&_.tiptap_.column-resize-handle]:absolute [&_.tiptap_.column-resize-handle]:top-0 [&_.tiptap_.column-resize-handle]:-end-0.5 [&_.tiptap_.column-resize-handle]:-bottom-0.5 [&_.tiptap_.column-resize-handle]:z-10 [&_.tiptap_.column-resize-handle]:w-1 [&_.tiptap_.column-resize-handle]:cursor-col-resize [&_.tiptap_.column-resize-handle]:bg-primary [&_.tiptap_mark]:rounded-[2px] [&_.tiptap_mark]:bg-[var(--warning-light-1,color-mix(in_oklab,var(--warning,Highlight)_18%,Canvas))] [&_.tiptap_mark]:px-0.5 [&_.tiptap_mark]:py-px [&_.tiptap_mark]:text-inherit dark:[&_.tiptap_mark]:bg-[color-mix(in_oklab,var(--warning,Highlight)_28%,transparent)] dark:[&_.tiptap_mark]:text-foreground [&_.ProseMirror-gapcursor]:relative"
    style="min-height: {minHeight}; max-height: {maxHeight};"
    bind:this={editorElement}
  ></div>

  {#if uploadTasks.length}
    <div
      class="svadmin-editor-upload-feedback border-t border-[var(--editor-border,var(--border))] p-2"
      role="group"
      aria-label={t('editor.image.upload')}
    >
      {#each uploadTasks as task (task.id)}
        <div class="svadmin-editor-upload-item flex flex-wrap items-center gap-2 text-[13px]" aria-busy={task.pending}>
          <span class="svadmin-editor-upload-name min-w-0 flex-[1_1_160px] [overflow-wrap:anywhere]">{task.file.name}</span>
          {#if task.error}
            <span role="alert" class="text-destructive">{t('common.error')}</span>
            <button
              type="button"
              class={EDITOR_TOOLBAR_BTN_CLASS}
              title={t('common.retry')}
              aria-label={`${t('common.retry')}: ${task.file.name}`}
              onclick={() => retryImageUpload(task)}
            >
              <RotateCw aria-hidden="true" />
            </button>
          {:else}
            <span role="status" class="text-[var(--editor-muted,var(--muted-foreground))]">{t('editor.image.uploading')}</span>
          {/if}
          <button
            type="button"
            class={EDITOR_TOOLBAR_BTN_CLASS}
            title={t('common.remove')}
            aria-label={`${t('common.remove')}: ${task.file.name}`}
            onclick={() => removeUploadTask(task.id)}
          >
            <X aria-hidden="true" />
          </button>
        </div>
      {/each}
    </div>
  {/if}

  {#if editor && canEdit && showBubbleMenu && preset !== 'minimal'}
    <BubbleMenuComp {editor} />
  {/if}

  {#if editor && canEdit && showFloatingMenu && preset !== 'minimal'}
    <FloatingMenuComp {editor} />
  {/if}

  {#if showCharCount && editor}
    <div
      class="svadmin-editor-footer flex items-center justify-end gap-3 border-t border-[var(--editor-border,var(--border))] bg-muted/20 px-3 py-1 text-[11px] text-[var(--editor-muted,var(--muted-foreground))]"
    >
      <span>{wordCount} words</span>
      <span>{charCount} characters{maxLength ? ` / ${maxLength}` : ''}</span>
    </div>
  {/if}
</div>
