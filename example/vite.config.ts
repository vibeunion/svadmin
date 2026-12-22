import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';

function manualChunks(id: string): string | undefined {
  const normalizedId = id.replaceAll('\\', '/');

  // 让 Rolldown 按真实引用图自动拆分 @svadmin/core，避免把 200+ 仅懒加载页用到的 hooks/schema/audit 强行拉入首屏。
  if (!normalizedId.includes('/node_modules/')) return undefined;

  if (/\/node_modules\/prosemirror-[^/]+\//.test(normalizedId)) return 'editor-prosemirror';
  if (normalizedId.includes('/node_modules/@tiptap/')) return 'editor-tiptap';
  if (normalizedId.includes('/node_modules/katex/')) return 'katex';
  if (/\/node_modules\/(?:highlight\.js|lowlight|linkifyjs|rope-sequence|dompurify|isomorphic-dompurify)\//.test(normalizedId)) return 'editor-support';
  // 仅将首屏 QueryClient 使用的 query 家族独立成块，避免把仅列表页使用的 @tanstack/table-* 拉入首屏。
  if (/\/node_modules\/@tanstack\/(?:svelte-query|query-core)\//.test(normalizedId)) return 'tanstack-query';
  if (normalizedId.includes('/node_modules/papaparse/')) return 'papaparse';
  if (normalizedId.includes('/node_modules/@xyflow/')) return 'xyflow';
  if (normalizedId.includes('/node_modules/@internationalized/date/')) return 'internationalized-date';
  if (/\/node_modules\/(?:clsx)\//.test(normalizedId)) return 'styling';
  if (normalizedId.includes('/node_modules/@lucide/svelte/')) return 'lucide-icons';
  if (normalizedId.includes('/node_modules/svelte/')) return 'svelte-runtime';
  return undefined;
}

export default defineConfig(({ mode }) => ({
  plugins: [
    tailwindcss({ optimize: false }),
    svelte(),
  ],
  server: {
    port: 5173,
  },
  resolve: {
    conditions: mode === 'development' ? ['development', 'browser'] : ['browser'],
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
          groups: [{ debugName: 'svadmin-manual-chunks', name: manualChunks }],
        },
      },
    },
  },
}));
