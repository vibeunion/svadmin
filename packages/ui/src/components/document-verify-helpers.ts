/**
 * 双栏原件—表单核对工作台定位与阻塞摘要纯逻辑（适用于委托单 OCR、检验原始记录与证书核验）。
 */
export interface DocumentVerifyRegion {
  readonly id: string;
  readonly fieldKey: string;
  readonly label: string;
  /** 归一化 [0..1] 区域坐标 */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly needsReview?: boolean | undefined;
  readonly confidence?: number | undefined;
}

export interface DocumentVerifyDiagnostic {
  readonly id: string;
  readonly fieldKey: string;
  readonly label: string;
  readonly message: string;
  readonly severity?: 'blocker' | 'warning' | undefined;
}

export function summarizeVerifyDiagnostics(diagnostics: readonly DocumentVerifyDiagnostic[]): {
  readonly blockerCount: number;
  readonly warningCount: number;
  readonly primaryBlocker: DocumentVerifyDiagnostic | null;
} {
  let blockerCount = 0;
  let warningCount = 0;
  let primaryBlocker: DocumentVerifyDiagnostic | null = null;

  for (const item of diagnostics) {
    if ((item.severity ?? 'blocker') === 'blocker') {
      blockerCount += 1;
      if (!primaryBlocker) primaryBlocker = item;
    } else {
      warningCount += 1;
    }
  }
  return { blockerCount, warningCount, primaryBlocker };
}

export function clampDocumentZoom(zoomPercent: number): number {
  if (!Number.isFinite(zoomPercent)) return 100;
  return Math.min(300, Math.max(50, Math.round(zoomPercent)));
}
