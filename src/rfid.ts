import type { Column, RfidReader, RfidReaderPort, RfidMultiplexerPort } from './types';
import {
  RFID_READER_ID,
  RFID_READER_PORT_COUNT,
  RFID_MUX_PORT_COUNT,
} from './types';

/**
 * Derives RFID antenna assignments and the full reader/multiplexer/antenna
 * topology from the current columns + locker-level rfidEnabled flag.
 *
 * Invariant: RFID-enabled compartments sorted by door number ascending map
 * to antenna IDs 1, 2, 3, ... in that order. Antenna 1 lives on reader port 1,
 * multiplexer 1, mux port 1. Mux ports fill 1..16, then antenna 17 spills onto
 * reader port 2 with a fresh multiplexer 2, and so on.
 *
 * Terminals are excluded — they're not RFID-eligible.
 */
export function deriveRfid(
  columns: Column[],
  rfidEnabled: boolean,
): {
  antennaByCompartmentId: Map<number, number>;
  reader: RfidReader | null;
} {
  if (!rfidEnabled) {
    return { antennaByCompartmentId: new Map(), reader: null };
  }

  // 1. Collect RFID-enabled compartments (non-terminal, hasRfid).
  const enabled: { compartmentId: number }[] = [];
  for (const col of columns) {
    for (const c of col.compartments) {
      if (c.hasRfid && !c.isTerminal) {
        enabled.push({ compartmentId: c.id });
      }
    }
  }

  // 2. Sort by door number ascending.
  enabled.sort((a, b) => a.compartmentId - b.compartmentId);

  // 3. Assign antenna IDs and group by reader port.
  const antennaByCompartmentId = new Map<number, number>();
  const muxAssignments = new Map<number, RfidMultiplexerPort[]>();
  enabled.forEach((entry, i) => {
    const antennaId = i + 1;
    antennaByCompartmentId.set(entry.compartmentId, antennaId);
    const readerPort = Math.floor(i / RFID_MUX_PORT_COUNT) + 1;
    const muxPort = (i % RFID_MUX_PORT_COUNT) + 1;
    let assignments = muxAssignments.get(readerPort);
    if (!assignments) {
      assignments = [];
      muxAssignments.set(readerPort, assignments);
    }
    assignments.push({ port: muxPort, antenna: { id: antennaId } });
  });

  // 4. Build the reader: 4 ports. Each port carries a multiplexer if any
  //    antenna falls into it; otherwise emit a bare port.
  const ports: RfidReaderPort[] = [];
  for (let p = 1; p <= RFID_READER_PORT_COUNT; p++) {
    const occupied = muxAssignments.get(p);
    if (!occupied || occupied.length === 0) {
      ports.push({ port: p });
      continue;
    }
    const occupiedByPort = new Map(occupied.map((o) => [o.port, o]));
    const muxPorts: RfidMultiplexerPort[] = [];
    for (let mp = 1; mp <= RFID_MUX_PORT_COUNT; mp++) {
      const slot = occupiedByPort.get(mp);
      muxPorts.push(slot ?? { port: mp });
    }
    ports.push({
      port: p,
      multiplexer: {
        id: String(p),
        portCount: RFID_MUX_PORT_COUNT,
        ports: muxPorts,
      },
    });
  }

  return {
    antennaByCompartmentId,
    reader: { id: RFID_READER_ID, portCount: RFID_READER_PORT_COUNT, ports },
  };
}

/** Count of RFID-enabled (non-terminal) compartments across all columns. */
export function countRfidCompartments(columns: Column[]): number {
  let n = 0;
  for (const col of columns) {
    for (const c of col.compartments) {
      if (c.hasRfid && !c.isTerminal) n++;
    }
  }
  return n;
}
