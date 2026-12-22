/**
 * Enterprise AI Attachment & Artifact FileCard Semantic Classifiers
 * (`@svadmin/ai-elements` — Horizon-7 `h7-8`).
 */

export type FileCardCategory =
  | 'code'
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'archive'
  | 'image'
  | 'audio'
  | 'video'
  | 'data'
  | 'generic';

export interface FileCardClassification {
  readonly category: FileCardCategory;
  readonly extension: string;
  readonly badgeLabel: string;
  readonly previewableAsText: boolean;
}

const EXT_CATEGORY_MAP: Readonly<Record<string, { category: FileCardCategory; badge: string; textPreview: boolean }>> = {
  ts: { category: 'code', badge: 'TS', textPreview: true },
  tsx: { category: 'code', badge: 'TSX', textPreview: true },
  js: { category: 'code', badge: 'JS', textPreview: true },
  jsx: { category: 'code', badge: 'JSX', textPreview: true },
  svelte: { category: 'code', badge: 'SVELTE', textPreview: true },
  py: { category: 'code', badge: 'PY', textPreview: true },
  rs: { category: 'code', badge: 'RS', textPreview: true },
  go: { category: 'code', badge: 'GO', textPreview: true },
  sql: { category: 'code', badge: 'SQL', textPreview: true },
  sh: { category: 'code', badge: 'SH', textPreview: true },
  css: { category: 'code', badge: 'CSS', textPreview: true },
  html: { category: 'code', badge: 'HTML', textPreview: true },
  json: { category: 'data', badge: 'JSON', textPreview: true },
  jsonl: { category: 'data', badge: 'JSONL', textPreview: true },
  yaml: { category: 'data', badge: 'YAML', textPreview: true },
  yml: { category: 'data', badge: 'YAML', textPreview: true },
  toml: { category: 'data', badge: 'TOML', textPreview: true },
  csv: { category: 'spreadsheet', badge: 'CSV', textPreview: true },
  tsv: { category: 'spreadsheet', badge: 'TSV', textPreview: true },
  xlsx: { category: 'spreadsheet', badge: 'XLSX', textPreview: false },
  xls: { category: 'spreadsheet', badge: 'XLS', textPreview: false },
  pdf: { category: 'document', badge: 'PDF', textPreview: false },
  doc: { category: 'document', badge: 'DOC', textPreview: false },
  docx: { category: 'document', badge: 'DOCX', textPreview: false },
  md: { category: 'document', badge: 'MD', textPreview: true },
  txt: { category: 'document', badge: 'TXT', textPreview: true },
  log: { category: 'document', badge: 'LOG', textPreview: true },
  ppt: { category: 'presentation', badge: 'PPT', textPreview: false },
  pptx: { category: 'presentation', badge: 'PPTX', textPreview: false },
  zip: { category: 'archive', badge: 'ZIP', textPreview: false },
  tar: { category: 'archive', badge: 'TAR', textPreview: false },
  gz: { category: 'archive', badge: 'GZ', textPreview: false },
  tgz: { category: 'archive', badge: 'TGZ', textPreview: false },
  '7z': { category: 'archive', badge: '7Z', textPreview: false },
  png: { category: 'image', badge: 'PNG', textPreview: false },
  jpg: { category: 'image', badge: 'JPG', textPreview: false },
  jpeg: { category: 'image', badge: 'JPEG', textPreview: false },
  webp: { category: 'image', badge: 'WEBP', textPreview: false },
  svg: { category: 'image', badge: 'SVG', textPreview: true },
  mp3: { category: 'audio', badge: 'MP3', textPreview: false },
  wav: { category: 'audio', badge: 'WAV', textPreview: false },
  ogg: { category: 'audio', badge: 'OGG', textPreview: false },
  m4a: { category: 'audio', badge: 'M4A', textPreview: false },
  mp4: { category: 'video', badge: 'MP4', textPreview: false },
  webm: { category: 'video', badge: 'WEBM', textPreview: false },
  mov: { category: 'video', badge: 'MOV', textPreview: false },
};

export function formatFileCardBytes(bytes: number | undefined | null): string {
  if (bytes === undefined || bytes === null || !Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'] as const;
  let value = bytes / 1024;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  const formatted = value >= 100 ? Math.round(value).toString() : value.toFixed(1).replace(/\.0$/u, '');
  return `${formatted} ${units[unitIdx]}`;
}

export function classifyFileCardExtension(
  filename: string,
  mimeType?: string | undefined,
): FileCardClassification {
  const cleanName = filename.trim();
  const dotIdx = cleanName.lastIndexOf('.');
  const ext = dotIdx >= 0 && dotIdx < cleanName.length - 1 ? cleanName.slice(dotIdx + 1).toLowerCase() : '';
  const mapped = ext ? EXT_CATEGORY_MAP[ext] : undefined;
  if (mapped) {
    return {
      category: mapped.category,
      extension: ext,
      badgeLabel: mapped.badge,
      previewableAsText: mapped.textPreview,
    };
  }

  const mime = (mimeType ?? '').toLowerCase();
  if (mime.startsWith('image/')) {
    return { category: 'image', extension: ext, badgeLabel: (ext || 'IMG').toUpperCase(), previewableAsText: false };
  }
  if (mime.startsWith('audio/')) {
    return { category: 'audio', extension: ext, badgeLabel: (ext || 'AUDIO').toUpperCase(), previewableAsText: false };
  }
  if (mime.startsWith('video/')) {
    return { category: 'video', extension: ext, badgeLabel: (ext || 'VIDEO').toUpperCase(), previewableAsText: false };
  }
  if (mime.startsWith('text/') || mime.includes('json') || mime.includes('xml')) {
    return { category: 'data', extension: ext, badgeLabel: (ext || 'TEXT').toUpperCase(), previewableAsText: true };
  }

  return {
    category: 'generic',
    extension: ext,
    badgeLabel: ext ? ext.slice(0, 6).toUpperCase() : 'FILE',
    previewableAsText: false,
  };
}
