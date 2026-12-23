<script lang="ts">
  import type { AIProviderTelemetry } from './ai-provider-context.js';
  import AIFileTree, { type AIFileTreeNode } from './components/AIFileTree.svelte';
  import AIProvider from './components/AIProvider.svelte';
  import BubbleList, {
    type BubbleListItem,
    type BubbleListRolesConfig,
  } from './components/BubbleList.svelte';
  import FeedbackActions, { type FeedbackRatingValue } from './components/FeedbackActions.svelte';
  import Suggestion, { type SuggestionEntry } from './components/Suggestion.svelte';

  interface Props {
    items: readonly BubbleListItem[];
    roles?: BubbleListRolesConfig;
    suggestions: readonly SuggestionEntry[];
    filePaths?: readonly string[];
    fileNodes?: readonly AIFileTreeNode[];
    telemetry?: AIProviderTelemetry;
    onSuggestionSelect?: (
      value: string,
      entry: SuggestionEntry,
      trail: readonly SuggestionEntry[],
    ) => void;
    onFileSelect?: (path: string, node: AIFileTreeNode) => void;
    onRatingChange?: (next: FeedbackRatingValue) => void;
    onRetry?: () => void;
  }

  let {
    items,
    roles,
    suggestions,
    filePaths,
    fileNodes,
    telemetry,
    onSuggestionSelect,
    onFileSelect,
    onRatingChange,
    onRetry,
  }: Props = $props();

  let suggestionRef: ReturnType<typeof Suggestion> | undefined = $state();

  export function feedInput(text: string): boolean {
    return suggestionRef ? suggestionRef.handleInputText(text) : false;
  }

  export function feedKey(event: KeyboardEvent): boolean {
    return suggestionRef ? suggestionRef.handleKeyDown(event) : false;
  }
</script>

<AIProvider
  locale="zh-CN"
  dir="ltr"
  {...(telemetry ? { telemetry } : {})}
  classNames={{
    BubbleList: { root: 'provider-bubble-list' },
    Suggestion: { root: 'provider-suggestion' },
    FeedbackActions: { root: 'provider-feedback' },
    AIFileTree: { root: 'provider-file-tree' },
  }}
>
  <BubbleList {items} {...(roles ? { roles } : {})} />
  <Suggestion
    bind:this={suggestionRef}
    items={suggestions}
    {...(onSuggestionSelect ? { onSelect: onSuggestionSelect } : {})}
  />
  <FeedbackActions
    targetId="turn-88"
    copyText="SELECT count(*) FROM orders;"
    {...(onRatingChange ? { onRatingChange } : {})}
    {...(onRetry ? { onRetry } : {})}
    extraItems={[{ key: 'pin', label: '固定到看板' }]}
  />
  <AIFileTree
    title="变更产物"
    {...(fileNodes ? { nodes: fileNodes } : {})}
    {...(filePaths ? { paths: filePaths } : {})}
    {...(onFileSelect ? { onSelect: onFileSelect } : {})}
  />
</AIProvider>
