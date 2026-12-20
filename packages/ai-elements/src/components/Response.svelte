<script module lang="ts">
  import type { StreamdownProps } from '../../vendor/streamdown/index.js';

  export type ResponseProps = Omit<
    StreamdownProps<Record<string, unknown>>,
    'content' | 'class' | 'className' | 'mode' | 'static' | 'isAnimating' | 'caret'
  > & {
    content?: string;
    text?: string;
    streaming?: boolean;
    /** 按标题分段记忆已完成章节，仅增量重处理正在增长的末尾段落（默认 true）。 */
    incremental?: boolean;
    /** 在流式阶段即时闭合未完成的围栏代码、粗体、链接与表格头（默认跟随 streaming）。 */
    completeIncompleteSyntax?: boolean;
    /** 转义正文字面量货币金额（如 $19.99），防止单美元符号误触发数学公式模式（默认 true）。 */
    protectCurrencyMath?: boolean;
    class?: string;
  };
</script>

<script lang="ts">
  import { definedReactiveOptions } from '@svadmin/core/options';
  import { Streamdown } from '../../vendor/streamdown/index.js';
  import { createIncrementalMarkdownProcessor } from '../markdown-stream.js';
  import { cn } from '../utils.js';

  let {
    content = '',
    text,
    streaming = false,
    incremental = true,
    completeIncompleteSyntax,
    protectCurrencyMath = true,
    class: className = '',
    baseTheme = 'shadcn',
    skipHtml = true,
    controls = { code: { copy: true, download: false }, mermaid: false, table: false },
    translations,
    streamdown = $bindable(),
    ...rest
  }: ResponseProps = $props();

  const markdownProcessor = createIncrementalMarkdownProcessor();

  const responseText = $derived(
    markdownProcessor.process(text ?? content, {
      streaming,
      escapeHtml: true,
      incremental,
      protectCurrencyMath,
      ...(completeIncompleteSyntax === undefined ? {} : { completeIncompleteSyntax }),
    }),
  );

  // Preserve the renderer-owned context when parent props or streaming state change.
  const contextBinding = definedReactiveOptions({
    get streamdown() { return streamdown; },
    set streamdown(next: StreamdownProps<Record<string, unknown>>['streamdown']) { streamdown = next; },
  });
</script>

<Streamdown
  {...rest}
  {...contextBinding}
  content={responseText}
  class={cn('svadmin-ai__markdown', className)}
  mode={streaming ? 'streaming' : 'static'}
  isAnimating={streaming}
  caret="block"
  {baseTheme}
  {skipHtml}
  {controls}
  translations={{ copyCode: 'Copy code', copied: 'Copied', ...translations }}
/>
