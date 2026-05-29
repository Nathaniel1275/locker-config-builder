import type { Compartment as CompartmentModel, Mode } from './types';
import { U_WIDTH_PX, U_HEIGHT_PX } from './types';

interface Props {
  compartment: CompartmentModel;
  mode: Mode;
  selected: boolean;
  onDelete: () => void;
  onToggleSelection: () => void;
}

export function Compartment({
  compartment,
  mode,
  selected,
  onDelete,
  onToggleSelection,
}: Props) {
  const isTerminal = compartment.isTerminal === true;
  const hasRfid = compartment.hasRfid === true && !isTerminal;
  const usbPortCount = !isTerminal ? (compartment.usbPortCount ?? 0) : 0;
  const doorType = !isTerminal ? (compartment.doorType ?? 'solid') : null;
  const showDelete = mode === 'layout';
  const clickableForSelection = mode === 'feature' && !isTerminal;

  const classes = [
    'compartment',
    isTerminal ? 'terminal' : '',
    mode === 'feature' ? 'feature-mode' : '',
    selected ? 'selected' : '',
    hasRfid ? 'has-rfid' : '',
    usbPortCount > 0 ? 'has-usb' : '',
    doorType && doorType !== 'solid' ? `door-${doorType}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      style={{
        position: 'absolute',
        left: compartment.x * U_WIDTH_PX,
        top: compartment.y * U_HEIGHT_PX,
        width: compartment.w * U_WIDTH_PX,
        height: compartment.h * U_HEIGHT_PX,
      }}
      onClick={clickableForSelection ? onToggleSelection : undefined}
    >
      <span className="compartment-number">
        {isTerminal ? 'Terminal' : compartment.id}
      </span>
      {hasRfid && <span className="rfid-tag" title="RFID antenna" />}
      {usbPortCount > 0 && (
        <span className="usb-badge" title={`${usbPortCount} USB port${usbPortCount === 1 ? '' : 's'}`}>
          {usbPortCount}
        </span>
      )}
      {selected && <span className="selected-badge">✓</span>}
      {showDelete && (
        <button
          type="button"
          className="compartment-delete"
          aria-label={isTerminal ? 'Delete terminal' : `Delete compartment ${compartment.id}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}
