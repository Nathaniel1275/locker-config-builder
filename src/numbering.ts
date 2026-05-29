import type { Column } from './types';

/**
 * Re-derives compartment ids as door numbers from the canonical traversal:
 *  1. Columns left-to-right (array order).
 *  2. Within a column, left sub-column (x === 0) first, then right sub-column (x === 1).
 *     A width-2 compartment lives at x === 0 and is therefore numbered with the
 *     left sub-column even though it visually spans both.
 *  3. Within a sub-column, top-to-bottom (sorted by y ascending).
 *
 * Terminal compartments (isTerminal === true) are excluded from numbering —
 * they keep id 0 and the running counter skips them. The array still includes
 * them in canonical traversal order so toSchema and rendering work the same.
 */
export function renumberColumns(columns: Column[]): Column[] {
  let n = 1;
  return columns.map((column) => {
    const left = column.compartments.filter((c) => c.x === 0).sort((a, b) => a.y - b.y);
    const right = column.compartments.filter((c) => c.x === 1).sort((a, b) => a.y - b.y);
    return {
      ...column,
      compartments: [...left, ...right].map((c) =>
        c.isTerminal ? { ...c, id: 0 } : { ...c, id: n++ },
      ),
    };
  });
}
