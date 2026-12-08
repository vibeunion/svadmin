import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';

function manualChunks(id: string): string | undefined {
  const normalizedId = id.replaceAll('\\', '/');

  if (normalizedId.includes('/packages/core/')) {
    if (
      normalizedId.includes('/packages/core/src/locales/')
      && !normalizedId.endsWith('/meta.ts')
      && !normalizedId.endsWith('/loader.ts')
    ) {
      return undefined;
    }
    // 仅由懒加载业务页使用的导入/表格/日历模块不强行并入首屏 svadmin-core chunk。
    if (
      /\/packages\/core\/src\/(?:import-contract\.ts|import-hooks\.svelte\.ts|spreadsheet-clipboard\.ts|spreadsheet-workbook\.ts|date-time\.ts)$/.test(normalizedId)
    ) {
      return undefined;
    }
    return 'svadmin-core';
  }
  if (!normalizedId.includes('/node_modules/')) return undefined;

  if (/\/node_modules\/prosemirror-[^/]+\//.test(normalizedId)) return 'editor-prosemirror';
  if (normalizedId.includes('/node_modules/@tiptap/')) return 'editor-tiptap';
  if (normalizedId.includes('/node_modules/katex/')) return 'katex';
  if (/\/node_modules\/(?:highlight\.js|lowlight|linkifyjs|rope-sequence|dompurify|isomorphic-dompurify)\//.test(normalizedId)) return 'editor-support';
  if (normalizedId.includes('/node_modules/@tanstack/')) return 'tanstack';
  // 这两个库被 core 启动图引用。单独成块，避免共享模块落进懒加载页面后把整页拉回首屏。
  if (normalizedId.includes('/node_modules/papaparse/')) return 'papaparse';
  if (normalizedId.includes('/node_modules/@internationalized/date/')) return 'internationalized-date';
  if (/\/node_modules\/(?:clsx)\//.test(normalizedId)) return 'styling';
  if (normalizedId.includes('/node_modules/svelte/')) return 'svelte-runtime';
  return undefined;
}

export default defineConfig({
  plugins: [
    tailwindcss({ optimize: false }),
    svelte(),
  ],
  server: {
    port: 5173,
  },
  resolve: {
    conditions: ['browser'],
  },
  optimizeDeps: {
    exclude: ['@svadmin/core', '@svadmin/ai-elements', '@svadmin/surface', '@svadmin/ui', '@svadmin/supabase'],
  },
  build: {
    // 仅降低 Chromium 的基线，保留 Vite 原有的其他浏览器目标。
    target: ['chrome100', 'edge100', 'firefox114', 'safari16.4', 'ios16.4'],
    cssMinify: 'lightningcss',
    manifest: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [{ name: manualChunks }],
        },
      },
    },
  },
});
