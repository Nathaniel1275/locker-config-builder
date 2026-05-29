import type { Column, UsbController } from './types';
import { USB_CONTROLLER_PORT_COUNT } from './types';

/**
 * Derives USB port assignments and the controllers list from current state.
 *
 * Invariant: USB-bearing compartments sorted by door number ascending get
 * their ports allocated sequentially starting at "1-1". Ports fill controller
 * 1 (16 ports), then overflow onto controller 2 starting at "2-1", and so on.
 *
 * Terminals are excluded — they're not USB-eligible.
 */
export function deriveUsb(
  columns: Column[],
  usbEnabled: boolean,
): {
  portsByCompartmentId: Map<number, string[]>;
  controllers: UsbController[];
} {
  if (!usbEnabled) {
    return { portsByCompartmentId: new Map(), controllers: [] };
  }

  // Collect compartments with ports, sorted by door number ascending.
  const entries: { compartmentId: number; count: number }[] = [];
  for (const col of columns) {
    for (const c of col.compartments) {
      if (c.isTerminal) continue;
      const n = c.usbPortCount ?? 0;
      if (n > 0) entries.push({ compartmentId: c.id, count: n });
    }
  }
  entries.sort((a, b) => a.compartmentId - b.compartmentId);

  const portsByCompartmentId = new Map<number, string[]>();
  let nextGlobalPort = 1;
  for (const entry of entries) {
    const slots: string[] = [];
    for (let i = 0; i < entry.count; i++) {
      const g = nextGlobalPort + i;
      const controllerSerial = String(Math.floor((g - 1) / USB_CONTROLLER_PORT_COUNT) + 1);
      const portIndex = ((g - 1) % USB_CONTROLLER_PORT_COUNT) + 1;
      slots.push(`${controllerSerial}-${portIndex}`);
    }
    portsByCompartmentId.set(entry.compartmentId, slots);
    nextGlobalPort += entry.count;
  }

  const total = nextGlobalPort - 1;
  const controllerCount = Math.ceil(total / USB_CONTROLLER_PORT_COUNT);
  const controllers: UsbController[] = [];
  for (let i = 0; i < controllerCount; i++) {
    controllers.push({
      serial: String(i + 1),
      portCount: Math.min(USB_CONTROLLER_PORT_COUNT, total - i * USB_CONTROLLER_PORT_COUNT),
    });
  }

  return { portsByCompartmentId, controllers };
}

/** Count of compartments with at least one USB port. */
export function countUsbCompartments(columns: Column[]): number {
  let n = 0;
  for (const col of columns) {
    for (const c of col.compartments) {
      if (!c.isTerminal && (c.usbPortCount ?? 0) > 0) n++;
    }
  }
  return n;
}

/** Sum of all USB ports across all compartments. */
export function countUsbPorts(columns: Column[]): number {
  let n = 0;
  for (const col of columns) {
    for (const c of col.compartments) {
      if (!c.isTerminal) n += c.usbPortCount ?? 0;
    }
  }
  return n;
}
