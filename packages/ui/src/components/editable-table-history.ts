/**
 * Horizon-17 `h17-5`: Bounded Transaction Undo/Redo History Stack for `EditableTable`.
 *
 * Captures atomic data snapshots across single-cell edits (coalescing rapid keystrokes on
 * the same cell within `coalesceMs`), N×M TSV matrix pastes, fill-down ranges, row additions,
 * row deletions, and row drag-reorders without leaking references.
 */

export type EditableHistoryLabel =
  | 'cell'
  | 'paste'
  | 'fill-down'
  | 'add-row'
  | 'delete-row'
  | 'reorder'
  | 'cancel-row';

export type EditableHistoryActionKind = EditableHistoryLabel;

export interface EditableHistoryMeta {
  readonly rowKey?: string | number | undefined;
  readonly colKey?: string | undefined;
}

export interface EditableHistoryEntry {
  readonly kind: EditableHistoryLabel;
  readonly timestampMs: number;
  readonly cellTarget?: string | undefined;
  readonly beforeRows: Record<string, unknown>[];
  readonly afterRows: Record<string, unknown>[];
}

export interface EditableTableHistoryOptions {
  readonly initialRows?: readonly Record<string, unknown>[] | undefined;
  readonly maxDepth?: number | undefined;
  readonly coalesceMs?: number | undefined;
  readonly now?: (() => number) | undefined;
}

export interface EditableHistoryRecordObjectInput {
  readonly kind: EditableHistoryLabel;
  readonly beforeRows: readonly Record<string, unknown>[];
  readonly afterRows: readonly Record<string, unknown>[];
  readonly cellTarget?: string | undefined;
}

export interface EditableTableHistoryController {
  record(
    nextRowsOrInput: readonly Record<string, unknown>[] | EditableHistoryRecordObjectInput,
    label?: EditableHistoryLabel,
    meta?: EditableHistoryMeta,
  ): void;
  setBaseline(rows: readonly Record<string, unknown>[]): void;
  undo(): Record<string, unknown>[] | null;
  redo(): Record<string, unknown>[] | null;
  canUndo(): boolean;
  canRedo(): boolean;
  getDepth(): { readonly undoCount: number; readonly redoCount: number };
  clear(nextBaseline?: readonly Record<string, unknown>[]): void;
}

export function cloneEditableRowsSnapshot(
  rows: readonly Record<string, unknown>[],
): Record<string, unknown>[] {
  return rows.map((row) => {
    try {
      return structuredClone(row);
    } catch {
      const copy: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(row)) {
        copy[key] = Array.isArray(value) ? [...value] : value;
      }
      return copy;
    }
  });
}

export function resolveEditableHistoryShortcut(
  event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey' | 'isComposing'>,
): 'undo' | 'redo' | null {
  if (event.isComposing || event.altKey) return null;
  const mod = event.metaKey || event.ctrlKey;
  if (!mod) return null;
  const lower = event.key.toLowerCase();
  if (lower === 'z') {
    return event.shiftKey ? 'redo' : 'undo';
  }
  if (lower === 'y' && !event.metaKey && !event.shiftKey) {
    return 'redo';
  }
  return null;
}

export function createEditableTableHistory(
  options: EditableTableHistoryOptions = {},
): EditableTableHistoryController {
  const maxDepth = Math.max(1, Math.trunc(options.maxDepth ?? 50));
  const coalesceMs = Math.max(0, options.coalesceMs ?? 350);
  const now = options.now ?? (() => Date.now());

  let currentCursorRows: Record<string, unknown>[] = cloneEditableRowsSnapshot(options.initialRows ?? []);
  let undoStack: EditableHistoryEntry[] = [];
  let redoStack: EditableHistoryEntry[] = [];

  return {
    setBaseline(rows) {
      currentCursorRows = cloneEditableRowsSnapshot(rows);
    },
    record(nextRowsOrInput, label = 'cell', meta) {
      const ts = now();
      let kind: EditableHistoryLabel;
      let beforeSnapshot: Record<string, unknown>[];
      let afterSnapshot: Record<string, unknown>[];
      let cellTarget: string | undefined;

      if (Array.isArray(nextRowsOrInput)) {
        kind = label;
        beforeSnapshot = currentCursorRows;
        afterSnapshot = cloneEditableRowsSnapshot(nextRowsOrInput);
        cellTarget =
          meta?.rowKey !== undefined && meta?.colKey
            ? `${String(meta.rowKey)}:${meta.colKey}`
            : undefined;
      } else {
        const obj = nextRowsOrInput as EditableHistoryRecordObjectInput;
        kind = obj.kind;
        beforeSnapshot = cloneEditableRowsSnapshot(obj.beforeRows);
        afterSnapshot = cloneEditableRowsSnapshot(obj.afterRows);
        cellTarget = obj.cellTarget;
      }

      currentCursorRows = afterSnapshot;
      const top = undoStack.at(-1);

      if (
        kind === 'cell' &&
        cellTarget &&
        top &&
        top.kind === 'cell' &&
        top.cellTarget === cellTarget &&
        ts - top.timestampMs <= coalesceMs
      ) {
        undoStack[undoStack.length - 1] = {
          ...top,
          timestampMs: ts,
          afterRows: afterSnapshot,
        };
        redoStack = [];
        return;
      }

      const entry: EditableHistoryEntry = {
        kind,
        timestampMs: ts,
        ...(cellTarget ? { cellTarget } : {}),
        beforeRows: beforeSnapshot,
        afterRows: afterSnapshot,
      };
      undoStack.push(entry);
      if (undoStack.length > maxDepth) {
        undoStack = undoStack.slice(undoStack.length - maxDepth);
      }
      redoStack = [];
    },
    undo() {
      const entry = undoStack.pop();
      if (!entry) return null;
      redoStack.push(entry);
      currentCursorRows = cloneEditableRowsSnapshot(entry.beforeRows);
      return cloneEditableRowsSnapshot(entry.beforeRows);
    },
    redo() {
      const entry = redoStack.pop();
      if (!entry) return null;
      undoStack.push(entry);
      currentCursorRows = cloneEditableRowsSnapshot(entry.afterRows);
      return cloneEditableRowsSnapshot(entry.afterRows);
    },
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
    getDepth: () => ({ undoCount: undoStack.length, redoCount: redoStack.length }),
    clear(nextBaseline) {
      undoStack = [];
      redoStack = [];
      if (nextBaseline) {
        currentCursorRows = cloneEditableRowsSnapshot(nextBaseline);
      }
    },
  };
}
