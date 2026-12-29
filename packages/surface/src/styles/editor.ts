// 本地有限变体，与 editor.css 一起维护。
export const editorClasses = {
  "default": "svsurface-surface-editor box-border w-full min-w-0"
} as const;
export const editorButtonClasses = {
  "secondary": "svsurface-surface-editor-button svsurface-surface-editor-button--variant_secondary cursor-pointer appearance-none disabled:cursor-not-allowed disabled:opacity-50",
  "primary": "svsurface-surface-editor-button svsurface-surface-editor-button--variant_primary cursor-pointer appearance-none disabled:cursor-not-allowed disabled:opacity-50"
} as const;
