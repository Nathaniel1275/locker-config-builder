import type { Compartment, Rect } from './types';
import { COLUMN_WIDTH_U } from './types';

export function normalizeRect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
): Rect {
  const x = Math.min(ax, bx);
  const y = Math.min(ay, by);
  const w = Math.abs(bx - ax) + 1;
  const h = Math.abs(by - ay) + 1;
  return { x, y, w, h };
}

export function clampCell(
  cx: number,
  cy: number,
  heightU: number,
): { cx: number; cy: number } {
  return {
    cx: Math.max(0, Math.min(cx, COLUMN_WIDTH_U - 1)),
    cy: Math.max(0, Math.min(cy, heightU - 1)),
  };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function overlapsAny(rect: Rect, compartments: Compartment[]): boolean {
  return compartments.some((c) => rectsOverlap(rect, c));
}
