// 本地有限变体，色彩、高对比度与状态样式由 Tailwind CSS v4 原生工具类直接承载。
export const editorClasses = {
  "default": "svsurface-surface-editor box-border w-full min-w-0 rounded-lg border p-4 font-sans"
} as const;
export const editorButtonClasses = {
  "secondary": "svsurface-surface-editor-button svsurface-surface-editor-button--variant_secondary min-h-10 max-w-full cursor-pointer appearance-none rounded border bg-[var(--card,Canvas)] px-3.5 py-2 text-sm leading-tight whitespace-normal text-[var(--foreground,CanvasText)] forced-colors:border-[ButtonText] disabled:cursor-not-allowed disabled:opacity-50",
  "primary": "svsurface-surface-editor-button svsurface-surface-editor-button--variant_primary min-h-10 max-w-full cursor-pointer appearance-none rounded border border-[var(--primary,Highlight)] bg-[var(--primary,Highlight)] px-3.5 py-2 text-sm leading-tight whitespace-normal text-[var(--primary-foreground,HighlightText)] forced-colors:forced-color-adjust-none disabled:cursor-not-allowed disabled:opacity-50"
} as const;
