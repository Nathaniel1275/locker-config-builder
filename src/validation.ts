import type { Column, LockerInfo } from './types';
import { COLUMN_WIDTH_U } from './types';

/** 1-based indices of columns that have at least one uncovered grid cell. */
export function columnsWithGaps(columns: Column[]): number[] {
  const result: number[] = [];
  columns.forEach((col, i) => {
    const covered: boolean[] = new Array(COLUMN_WIDTH_U * col.heightU).fill(false);
    for (const c of col.compartments) {
      for (let dy = 0; dy < c.h; dy++) {
        for (let dx = 0; dx < c.w; dx++) {
          const x = c.x + dx;
          const y = c.y + dy;
          if (x < 0 || x >= COLUMN_WIDTH_U || y < 0 || y >= col.heightU) continue;
          covered[y * COLUMN_WIDTH_U + x] = true;
        }
      }
    }
    if (covered.some((cell) => !cell)) result.push(i + 1);
  });
  return result;
}

/** Count of non-terminal compartments across all columns. */
export function countRegularCompartments(columns: Column[]): number {
  let n = 0;
  for (const col of columns) {
    for (const c of col.compartments) {
      if (!c.isTerminal) n++;
    }
  }
  return n;
}

export function canEnterLayout(info: LockerInfo): boolean {
  return (
    info.expectedCompartmentCount !== null && info.expectedCompartmentCount >= 0
  );
}

export function canEnterFeatures(
  info: LockerInfo,
  columns: Column[],
  hasTerminal: boolean,
): boolean {
  if (!canEnterLayout(info)) return false;
  if (countRegularCompartments(columns) !== info.expectedCompartmentCount) return false;
  if (!hasTerminal) return false;
  if (columnsWithGaps(columns).length > 0) return false;
  return true;
}

export function layoutBlockedReason(info: LockerInfo): string | null {
  if (canEnterLayout(info)) return null;
  return 'Enter compartment count in Setup first.';
}

export function featuresBlockedReason(
  info: LockerInfo,
  columns: Column[],
  hasTerminal: boolean,
): string | null {
  if (!canEnterLayout(info)) return 'Enter compartment count in Setup first.';
  const actual = countRegularCompartments(columns);
  const expected = info.expectedCompartmentCount!;
  if (actual !== expected) {
    if (actual < expected) {
      const diff = expected - actual;
      return `Layout has ${actual} compartment${actual === 1 ? '' : 's'} but Setup expects ${expected}. Add ${diff} more.`;
    }
    const diff = actual - expected;
    return `Layout has ${actual} compartment${actual === 1 ? '' : 's'} but Setup expects ${expected}. Remove ${diff}.`;
  }
  if (!hasTerminal) {
    return 'Add a terminal in Layout before moving on to Features.';
  }
  const gapCols = columnsWithGaps(columns);
  if (gapCols.length > 0) {
    const label =
      gapCols.length === 1
        ? `Column ${gapCols[0]} has`
        : `Columns ${gapCols.join(', ')} have`;
    return `${label} empty grid cells. Fill every cell in each column with a compartment before moving on to Features.`;
  }
  return null;
}
