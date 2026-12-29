// 本地有限变体，与 editor.css 一起维护。
export const editorClasses = {
  "default": "svsurface-surface-editor box-border w-full min-w-0 rounded-lg border p-4 font-sans"
} as const;
export const editorButtonClasses = {
  "secondary": "svsurface-surface-editor-button svsurface-surface-editor-button--variant_secondary min-h-10 max-w-full cursor-pointer appearance-none rounded border px-3.5 py-2 text-sm leading-tight whitespace-normal disabled:cursor-not-allowed disabled:opacity-50",
  "primary": "svsurface-surface-editor-button svsurface-surface-editor-button--variant_primary min-h-10 max-w-full cursor-pointer appearance-none rounded border px-3.5 py-2 text-sm leading-tight whitespace-normal disabled:cursor-not-allowed disabled:opacity-50"
} as const;
