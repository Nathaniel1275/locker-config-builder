import type { Column, LockerInfo } from './types';
import { deriveRfid } from './rfid';
import { deriveUsb } from './usb';
import { countRegularCompartments } from './validation';

/**
 * Converts canvas state + locker info into the subset of locker-config-schema.json
 * that can be derived purely from current app state.
 *
 * Mapping rules:
 *  - Top-level identifying fields (smartLockerName, smartLockerSerial,
 *    baseHeight) are emitted only when the user has entered a non-empty value.
 *  - compartmentCount and latchCount both equal the count of regular
 *    (non-terminal) compartments. Embedded terminal is NOT counted; sidecar
 *    is NOT counted (it's not in the schema yet).
 *  - lock.controllers always emits exactly one controller `{cu: "1", latchCount}`
 *    that owns every latch. Multi-CU splitting is a future concern.
 *  - One visual column = one schema column entry. columnId is the 1-based
 *    visual index (left to right).
 *  - Compartments within a schema column are listed in row-major order
 *    (y asc, x asc).
 *  - Per non-terminal compartment: `doorType` (default "solid"), `latchCu`
 *    formatted as "1-<doorNumber>".
 *  - Terminals emit only `isTerminal: true`, `width`, `height` — no doorType,
 *    no latchCu.
 *  - RFID: when `rfidEnabled`, emits top-level `rfid.readers[]`; per-compartment
 *    `rfidAntenna` derived by door-number ordering.
 *  - USB: when `usbEnabled`, emits top-level `usb.controllers[]`; per-compartment
 *    `usbPorts[]` derived by door-number ordering.
 *  - Power block is intentionally not emitted yet.
 *  - Sidecar terminal is intentionally not emitted yet.
 *  - Empty top-level (no columns and no setup info) collapses to {}.
 */
export function toSchema(
  columns: Column[],
  info: LockerInfo,
  rfidEnabled: boolean,
  usbEnabled: boolean,
): object {
  const out: Record<string, unknown> = {};

  const name = info.name.trim();
  const serial = info.serial.trim();
  if (name !== '') out.smartLockerName = name;
  if (serial !== '') out.smartLockerSerial = serial;
  if (info.baseHeightInches !== null) out.baseHeight = info.baseHeightInches;

  if (columns.length === 0) {
    if (Object.keys(out).length === 0) return {};
    return out;
  }

  const { antennaByCompartmentId, reader } = deriveRfid(columns, rfidEnabled);
  const { portsByCompartmentId, controllers } = deriveUsb(columns, usbEnabled);

  const regularCount = countRegularCompartments(columns);

  out.compartmentCount = regularCount;
  out.latchCount = regularCount;
  out.lock = {
    controllers: [{ cu: '1', latchCount: regularCount }],
  };

  out.columns = columns.map((col, i) => ({
    columnId: i + 1,
    compartments: [...col.compartments]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .map((c) => {
        const base: Record<string, unknown> = {};
        if (c.isTerminal) base.isTerminal = true;
        base.width = c.w;
        base.height = c.h;
        if (!c.isTerminal) {
          base.doorType = c.doorType ?? 'solid';
          base.latchCu = `1-${c.id}`;
        }
        const antennaId = antennaByCompartmentId.get(c.id);
        if (antennaId !== undefined) base.rfidAntenna = antennaId;
        const usbSlots = portsByCompartmentId.get(c.id);
        if (usbSlots !== undefined) {
          base.usbPorts = usbSlots.map((port) => ({ port, device: '' }));
        }
        return base;
      }),
  }));

  if (usbEnabled) out.usb = { controllers };
  if (reader) out.rfid = { readers: [reader] };

  return out;
}
