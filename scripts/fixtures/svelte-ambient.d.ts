// svelte-check 4.8.1 的 --tsgo 会改写 node_modules/svelte/types/index.d.ts，移除其
// `*.svelte` 环境声明以便暴露缺失的组件导入。测试内的 TS 编译器 API 只校验指定文件，
// 通过显式引用本文件保留 sibling `.svelte` 导入的占位解析，避免依赖被改写的第三方声明。
declare module '*.svelte' {
  import type { LegacyComponentType } from 'svelte/legacy';

  const component: LegacyComponentType;
  export default component;
}
