import type { Rect } from './types';
import { U_WIDTH_PX, U_HEIGHT_PX } from './types';

interface Props {
  rect: Rect;
  invalid: boolean;
}

export function DragPreview({ rect, invalid }: Props) {
  return (
    <div
      className={`drag-preview ${invalid ? 'invalid' : ''}`}
      style={{
        position: 'absolute',
        left: rect.x * U_WIDTH_PX,
        top: rect.y * U_HEIGHT_PX,
        width: rect.w * U_WIDTH_PX,
        height: rect.h * U_HEIGHT_PX,
        pointerEvents: 'none',
      }}
    />
  );
}
