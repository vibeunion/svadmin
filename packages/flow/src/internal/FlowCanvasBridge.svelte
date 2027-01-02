<script lang="ts">
  import { onMount } from 'svelte';
  import { useSvelteFlow, useSvelteFlowStore } from '@xyflow/svelte';
  import type { FlowCanvasApi } from '../types.js';
  import { withPromiseResolversFallback } from './with-promise-resolvers.js';

  let { onready, initialFitView = false }: {
    onready: (api: FlowCanvasApi) => void;
    initialFitView?: boolean;
  } = $props();

  const instance = useSvelteFlow();
  const store = useSvelteFlowStore();
  // 包装 store.fitView，使 <Controls /> 适应视图按钮在缺少原生 Promise.withResolvers 的 ES2022 环境中也能工作。
  const originalStoreFitView = store.fitView;
  store.fitView = (options) => withPromiseResolversFallback(() => originalStoreFitView(options));

  const fitView = () => (
    instance.getNodes().length === 0
      ? Promise.resolve(false)
      : withPromiseResolversFallback(() => instance.fitView())
  );

  onMount(() => {
    if (initialFitView) {
      void fitView();
    }
    onready({
      fitView,
      screenToFlowPosition: instance.screenToFlowPosition,
    });
    return () => {
      store.fitView = originalStoreFitView;
    };
  });
</script>
