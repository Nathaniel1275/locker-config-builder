import type { Mode } from './types';
import {
  SIDECAR_WIDTH_U,
  SIDECAR_HEIGHT_U,
  U_WIDTH_PX,
  U_HEIGHT_PX,
} from './types';

interface Props {
  mode: Mode;
  onDelete: () => void;
}

export function Sidecar({ mode, onDelete }: Props) {
  const showDelete = mode === 'layout';

  return (
    <div
      className={`sidecar ${mode === 'feature' ? 'feature-mode' : ''}`}
      style={{
        width: SIDECAR_WIDTH_U * U_WIDTH_PX,
        height: SIDECAR_HEIGHT_U * U_HEIGHT_PX,
      }}
    >
      <span className="sidecar-label">Terminal</span>
      {showDelete && (
        <button
          type="button"
          className="compartment-delete"
          aria-label="Delete sidecar terminal"
          onClick={onDelete}
        >
          ×
        </button>
      )}
    </div>
  );
}
