<script lang="ts">
  import type { Snippet } from 'svelte';
  import {
    mergeAIProviderMessages,
    setAIProviderContext,
    type AIProviderContextValue,
    type AIProviderDirection,
    type AIProviderLocale,
    type AIProviderMessagesOverride,
    type AIProviderShortcuts,
    type AIProviderTelemetry,
    type AISemanticSlotMap,
  } from '../ai-provider-context.js';
  import type { InferencePricingConfig, VendorProtocol } from '../chat-vendor-adapters.js';
  import { cn } from '../utils.js';

  interface Props {
    readonly locale?: AIProviderLocale;
    readonly messages?: AIProviderMessagesOverride;
    readonly classNames?: AISemanticSlotMap;
    readonly styles?: AISemanticSlotMap;
    readonly shortcuts?: AIProviderShortcuts;
    readonly defaultVendor?: VendorProtocol | 'auto';
    readonly pricingConfig?: InferencePricingConfig;
    readonly dir?: AIProviderDirection;
    /** 所有 AI 组件根类名的前缀（默认 `svadmin`，对应 `svadmin-ai-*`）。 */
    readonly classPrefix?: string;
    /** 是否允许气泡 / 对话 / Copilot 组件启用附件上传（默认 true）。 */
    readonly allowAttachments?: boolean;
    /** 全局遥测回调：复制、反馈、分支切换、引用点击与思考块展开。 */
    readonly telemetry?: AIProviderTelemetry;
    readonly class?: string;
    readonly style?: string;
    readonly children?: Snippet;
  }

  let {
    locale = 'en-US',
    messages,
    classNames,
    styles,
    shortcuts,
    defaultVendor = 'auto',
    pricingConfig,
    dir,
    classPrefix = 'svadmin',
    allowAttachments = true,
    telemetry,
    class: className = '',
    style: rootStyle,
    children,
  }: Props = $props();

  const resolvedDir = $derived<AIProviderDirection>(dir ?? 'ltr');

  const contextValue: AIProviderContextValue = {
    get locale() {
      return locale;
    },
    get dir() {
      return resolvedDir;
    },
    get classPrefix() {
      return classPrefix;
    },
    get allowAttachments() {
      return allowAttachments;
    },
    get telemetry() {
      return telemetry ?? {};
    },
    get messages() {
      return mergeAIProviderMessages(locale, messages);
    },
    get classNames() {
      return classNames ?? {};
    },
    get styles() {
      return styles ?? {};
    },
    get shortcuts() {
      return shortcuts ?? { submit: 'enter' };
    },
    get defaultVendor() {
      return defaultVendor;
    },
    get pricingConfig() {
      return pricingConfig;
    },
  };

  setAIProviderContext(contextValue);
</script>

<div
  class={cn('svadmin-ai-provider', className)}
  style={rootStyle}
  dir={resolvedDir}
  data-svadmin-component="AIProvider"
  data-testid="ai-provider"
  data-locale={locale}
  data-class-prefix={classPrefix}
  data-allow-attachments={allowAttachments ? 'true' : 'false'}
>
  {@render children?.()}
</div>
