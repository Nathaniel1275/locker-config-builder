import { useState } from 'react';
import type { Column, DoorType, Mode } from './types';
import { DOOR_TYPES } from './types';
import { countRfidCompartments } from './rfid';
import { countUsbCompartments, countUsbPorts } from './usb';

interface Props {
  mode: Mode;
  rfidEnabled: boolean;
  usbEnabled: boolean;
  selectedIds: number[];
  columns: Column[];
  onSelectAll: () => void;
  onClearSelection: () => void;
  onAddRfid: () => void;
  onRemoveRfid: () => void;
  onApplyUsb: (portsPerCompartment: number) => void;
  onRemoveUsb: () => void;
  onSetDoorType: (type: DoorType) => void;
}

export function SidePanel({
  mode,
  rfidEnabled,
  usbEnabled,
  selectedIds,
  columns,
  onSelectAll,
  onClearSelection,
  onAddRfid,
  onRemoveRfid,
  onApplyUsb,
  onRemoveUsb,
  onSetDoorType,
}: Props) {
  const [usbInput, setUsbInput] = useState<number>(1);

  if (mode !== 'feature') {
    return null;
  }

  const rfidCount = countRfidCompartments(columns);
  const usbCompartmentCount = countUsbCompartments(columns);
  const usbTotalPorts = countUsbPorts(columns);

  const selectedSet = new Set(selectedIds);
  let anySelectedLackRfid = false;
  let anySelectedHaveRfid = false;
  let anySelectedHaveUsb = false;
  for (const col of columns) {
    for (const c of col.compartments) {
      if (!selectedSet.has(c.id)) continue;
      if (c.hasRfid) anySelectedHaveRfid = true;
      else anySelectedLackRfid = true;
      if ((c.usbPortCount ?? 0) > 0) anySelectedHaveUsb = true;
    }
  }

  const selectionEmpty = selectedIds.length === 0;

  const selectableCount = columns.reduce(
    (n, col) => n + col.compartments.filter((c) => !c.isTerminal).length,
    0,
  );
  const allSelected = selectableCount > 0 && selectedIds.length >= selectableCount;

  return (
    <aside className="side-panel">
      <h2>Features</h2>

      <div className="feature-stats selected-summary">
        <div>Selected: <strong>{selectedIds.length}</strong></div>
        <button
          type="button"
          className="secondary select-all-button"
          onClick={allSelected ? onClearSelection : onSelectAll}
          disabled={selectableCount === 0}
        >
          {allSelected ? 'Deselect all' : 'Select all'}
        </button>
      </div>

      {rfidEnabled && (
        <section className="feature-block">
          <div className="feature-heading">RFID</div>
          <div className="feature-body">
            <div className="feature-stats">
              <div>Antennas placed: <strong>{rfidCount}</strong></div>
            </div>
            <button type="button" onClick={onAddRfid} disabled={!anySelectedLackRfid}>
              + Add antenna
            </button>
            <button
              type="button"
              className="secondary"
              onClick={onRemoveRfid}
              disabled={!anySelectedHaveRfid}
            >
              − Remove antenna
            </button>
          </div>
        </section>
      )}

      {usbEnabled && (
        <section className="feature-block">
          <div className="feature-heading">USB</div>
          <div className="feature-body">
            <div className="feature-stats">
              <div>Total ports placed: <strong>{usbTotalPorts}</strong> ({usbCompartmentCount} compartments)</div>
            </div>
            <label className="ports-input">
              Ports each:
              <input
                type="number"
                min={1}
                value={usbInput}
                onChange={(e) => setUsbInput(Math.max(1, Number(e.target.value) || 1))}
              />
            </label>
            <button
              type="button"
              onClick={() => onApplyUsb(usbInput)}
              disabled={selectionEmpty || usbInput < 1}
            >
              + Apply USB
            </button>
            <button
              type="button"
              className="secondary"
              onClick={onRemoveUsb}
              disabled={!anySelectedHaveUsb}
            >
              − Remove USB
            </button>
          </div>
        </section>
      )}

      <section className="feature-block">
        <div className="feature-heading">Door type</div>
        <div className="feature-body">
          <div className="door-type-buttons">
            {DOOR_TYPES.map((dt) => (
              <button
                key={dt}
                type="button"
                className={`door-type-button door-type-${dt}`}
                onClick={() => onSetDoorType(dt)}
                disabled={selectionEmpty}
              >
                {dt.charAt(0).toUpperCase() + dt.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </section>
    </aside>
  );
}
