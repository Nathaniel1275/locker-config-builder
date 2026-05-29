import { useEffect, useRef, useState } from 'react';
import type {
  Column as ColumnModel,
  Compartment as CompartmentModel,
  Mode,
  Rect,
  Tool,
} from './types';
import {
  COLUMN_WIDTH_U,
  U_WIDTH_PX,
  U_HEIGHT_PX,
  TERMINAL_WIDTH_U,
  TERMINAL_SHORT_H,
  TERMINAL_TALL_H,
} from './types';
import { Compartment } from './Compartment';
import { DragPreview } from './DragPreview';
import { clampCell, normalizeRect, overlapsAny } from './geometry';

interface Props {
  column: ColumnModel;
  index: number;
  mode: Mode;
  tool: Tool;
  selectedIds: number[];
  onCommit: (
    columnId: string,
    compartment: Omit<CompartmentModel, 'id'>,
  ) => void;
  onDelete: (columnId: string) => void;
  onDeleteCompartment: (columnId: string, compartmentId: number) => void;
  onToggleSelection: (compartmentId: number) => void;
}

interface DragState {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

function deriveRect(
  startX: number,
  startY: number,
  currentX: number,
  currentY: number,
  tool: Tool,
): Rect {
  if (tool === 'terminal') {
    const span = Math.abs(currentY - startY) + 1;
    const h = span >= 3 ? TERMINAL_TALL_H : TERMINAL_SHORT_H;
    return {
      x: 0,
      y: Math.min(startY, currentY),
      w: TERMINAL_WIDTH_U,
      h,
    };
  }
  return normalizeRect(startX, startY, currentX, currentY);
}

function rectFitsBay(rect: Rect, heightU: number): boolean {
  return (
    rect.x >= 0 &&
    rect.y >= 0 &&
    rect.x + rect.w <= COLUMN_WIDTH_U &&
    rect.y + rect.h <= heightU
  );
}

export function Column({
  column,
  index,
  mode,
  tool,
  selectedIds,
  onCommit,
  onDelete,
  onDeleteCompartment,
  onToggleSelection,
}: Props) {
  const selectedSet = new Set(selectedIds);
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);

  const pointerToCell = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cx = Math.floor((clientX - r.left) / U_WIDTH_PX);
    const cy = Math.floor((clientY - r.top) / U_HEIGHT_PX);
    return clampCell(cx, cy, column.heightU);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const cell = pointerToCell(e.clientX, e.clientY);
    if (!cell) return;
    const startRect = deriveRect(cell.cx, cell.cy, cell.cx, cell.cy, tool);
    if (!rectFitsBay(startRect, column.heightU)) return;
    if (overlapsAny(startRect, column.compartments)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({
      startX: cell.cx,
      startY: cell.cy,
      currentX: cell.cx,
      currentY: cell.cy,
    });
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const cell = pointerToCell(e.clientX, e.clientY);
    if (!cell) return;
    if (cell.cx === drag.currentX && cell.cy === drag.currentY) return;
    setDrag({ ...drag, currentX: cell.cx, currentY: cell.cy });
  };

  const finishDrag = (commit: boolean) => {
    if (!drag) return;
    if (commit) {
      const rect = deriveRect(drag.startX, drag.startY, drag.currentX, drag.currentY, tool);
      if (rectFitsBay(rect, column.heightU) && !overlapsAny(rect, column.compartments)) {
        const payload: Omit<CompartmentModel, 'id'> =
          tool === 'terminal' ? { ...rect, isTerminal: true } : rect;
        onCommit(column.id, payload);
      }
    }
    setDrag(null);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    finishDrag(true);
  };

  const onPointerCancel = () => finishDrag(false);

  useEffect(() => {
    if (!drag) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finishDrag(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drag]);

  const previewRect = drag
    ? deriveRect(drag.startX, drag.startY, drag.currentX, drag.currentY, tool)
    : null;
  const previewInvalid =
    previewRect &&
    (!rectFitsBay(previewRect, column.heightU) ||
      overlapsAny(previewRect, column.compartments));

  const isLayout = mode === 'layout';

  return (
    <div
      ref={ref}
      className={`column ${mode === 'feature' ? 'feature-mode' : ''}`}
      style={{
        width: COLUMN_WIDTH_U * U_WIDTH_PX,
        height: column.heightU * U_HEIGHT_PX,
        backgroundSize: `${U_WIDTH_PX}px ${U_HEIGHT_PX}px`,
      }}
      data-column-id={column.id}
      onPointerDown={isLayout ? onPointerDown : undefined}
      onPointerMove={isLayout ? onPointerMove : undefined}
      onPointerUp={isLayout ? onPointerUp : undefined}
      onPointerCancel={isLayout ? onPointerCancel : undefined}
    >
      <div className="column-label">
        <span>Column {index + 1} ({column.heightU}U)</span>
        {isLayout && (
          <button
            type="button"
            className="column-delete"
            aria-label={`Delete column ${index + 1}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(column.id);
            }}
          >
            ×
          </button>
        )}
      </div>
      {column.compartments.map((c) => (
        <Compartment
          key={c.isTerminal ? `terminal-${c.x}-${c.y}` : c.id}
          compartment={c}
          mode={mode}
          selected={selectedSet.has(c.id) && !c.isTerminal}
          onDelete={() => onDeleteCompartment(column.id, c.id)}
          onToggleSelection={() => onToggleSelection(c.id)}
        />
      ))}
      {isLayout && previewRect && (
        <DragPreview rect={previewRect} invalid={previewInvalid ?? false} />
      )}
    </div>
  );
}
