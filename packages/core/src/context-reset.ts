// 内部复位注册表：打破 context.svelte.ts 对上层 hooks 的反向依赖，避免运行时循环引用。
const contextResetters = new Set<() => void>();

export function registerContextResetter(resetter: () => void): void {
  contextResetters.add(resetter);
}

export function runRegisteredContextResetters(): void {
  for (const resetter of contextResetters) {
    resetter();
  }
}
