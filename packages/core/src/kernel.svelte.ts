/**
 * `@svadmin/core/kernel-svelte` — 微内核 + Svelte 5 Scoped 上下文绑定入口。
 *
 * 在 `@svadmin/core/kernel`（零 DOM / 零重依赖）之上叠加 Svelte 上下文安装与作用域覆盖，
 * 供 `@svadmin/gpui`、现代 SSR 与轻量客户端宿主消费。
 */
export * from './kernel';
export {
  createAdminContext,
  provideAdminContext,
  getAdminContext,
  getDataProvider,
  getDataProviderForResource,
  getResources,
  getResource,
  getProviderBundle,
} from './context.svelte';
export type {
  AdminContextSource,
  AdminContextValue,
  AdminContextAccessor,
  ResolvedProviderBundle,
} from './context.svelte';
export { provideAdminConfig } from './admin-config-runtime.svelte';
export { provideResourceScope } from './resource-scope.svelte';
export type { ResourceScope } from './resource-scope.svelte';
