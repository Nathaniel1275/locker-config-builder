export const COLUMN_WIDTH_U = 2;
export const DEFAULT_COLUMN_HEIGHT_U = 12;
export const MIN_COLUMN_HEIGHT_U = 1;
export const MAX_COLUMN_HEIGHT_U = 32;
export const U_WIDTH_PX = 80;
export const U_HEIGHT_PX = 40;

export type DoorType = 'solid' | 'clear' | 'vented';

export const DOOR_TYPES: DoorType[] = ['solid', 'clear', 'vented'];

export interface Compartment {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  isTerminal?: boolean;
  hasRfid?: boolean;
  usbPortCount?: number;
  doorType?: DoorType;
}

export interface Column {
  id: string;
  heightU: number;
  compartments: Compartment[];
}

export interface Sidecar {
  id: string;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Mode = 'setup' | 'layout' | 'feature';

export interface LockerInfo {
  name: string;
  serial: string;
  baseHeightInches: number | null;
  expectedCompartmentCount: number | null;
}

export type Tool = 'compartment' | 'terminal';

export const SIDECAR_WIDTH_U = 1;
export const SIDECAR_HEIGHT_U = 2;
export const TERMINAL_WIDTH_U = 2;
export const TERMINAL_SHORT_H = 2;
export const TERMINAL_TALL_H = 4;

export const RFID_READER_ID = 'AdvanReader-1';
export const RFID_READER_PORT_COUNT = 4;
export const RFID_MUX_PORT_COUNT = 16;

export interface RfidMultiplexerPort {
  port: number;
  antenna?: { id: number };
}
export interface RfidMultiplexer {
  id: string;
  portCount: number;
  ports: RfidMultiplexerPort[];
}
export interface RfidReaderPort {
  port: number;
  multiplexer?: RfidMultiplexer;
}
export interface RfidReader {
  id: string;
  portCount: number;
  ports: RfidReaderPort[];
}

export const USB_CONTROLLER_PORT_COUNT = 16;

export interface UsbController {
  serial: string;
  portCount: number;
}
