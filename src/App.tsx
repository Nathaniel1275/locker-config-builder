import { useState } from 'react';
import { Column } from './Column';
import { Sidecar } from './Sidecar';
import { SidePanel } from './SidePanel';
import { SetupForm } from './SetupForm';
import { renumberColumns } from './numbering';
import { toSchema } from './toSchema';
import { countRfidCompartments } from './rfid';
import { countUsbCompartments } from './usb';
import {
  canEnterFeatures,
  canEnterLayout,
  featuresBlockedReason,
  layoutBlockedReason,
} from './validation';
import type {
  Column as ColumnModel,
  Compartment,
  DoorType,
  LockerInfo,
  Mode,
  Sidecar as SidecarModel,
  Tool,
} from './types';
import {
  DEFAULT_COLUMN_HEIGHT_U,
  MAX_COLUMN_HEIGHT_U,
  MIN_COLUMN_HEIGHT_U,
} from './types';
import './App.css';

function makeColumn(heightU: number): ColumnModel {
  return { id: crypto.randomUUID(), heightU, compartments: [] };
}

function hasAnyTerminal(columns: ColumnModel[], sidecar: SidecarModel | null): boolean {
  if (sidecar !== null) return true;
  return columns.some((c) => c.compartments.some((k) => k.isTerminal));
}

const INITIAL_INFO: LockerInfo = {
  name: '',
  serial: '',
  baseHeightInches: null,
  expectedCompartmentCount: null,
};

export default function App() {
  const [mode, setModeRaw] = useState<Mode>('setup');
  const [tool, setTool] = useState<Tool>('compartment');
  const [columns, setColumns] = useState<ColumnModel[]>([]);
  const [sidecar, setSidecar] = useState<SidecarModel | null>(null);
  const [nextHeight, setNextHeight] = useState<number>(DEFAULT_COLUMN_HEIGHT_U);
  const [rfidEnabled, setRfidEnabled] = useState<boolean>(false);
  const [usbEnabled, setUsbEnabled] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [info, setInfo] = useState<LockerInfo>(INITIAL_INFO);
  const [blockMessage, setBlockMessage] = useState<string | null>(null);

  const hasTerminal = hasAnyTerminal(columns, sidecar);

  const layoutBlock = layoutBlockedReason(info);
  const featuresBlock = featuresBlockedReason(info, columns, hasTerminal);
  const layoutAllowed = layoutBlock === null;
  const featuresAllowed = featuresBlock === null;

  const setMode = (next: Mode) => {
    if (next === 'layout' && !layoutAllowed) {
      setBlockMessage(layoutBlock);
      return;
    }
    if (next === 'feature' && !featuresAllowed) {
      setBlockMessage(featuresBlock);
      return;
    }
    setBlockMessage(null);
    setModeRaw(next);
    setSelectedIds([]);
  };

  const addColumn = () => {
    const clamped = Math.max(
      MIN_COLUMN_HEIGHT_U,
      Math.min(MAX_COLUMN_HEIGHT_U, Math.round(nextHeight) || DEFAULT_COLUMN_HEIGHT_U),
    );
    setColumns((prev) => [...prev, makeColumn(clamped)]);
  };

  const commitCompartment = (columnId: string, rect: Omit<Compartment, 'id'>) => {
    setColumns((prev) =>
      renumberColumns(
        prev.map((c) =>
          c.id === columnId
            ? { ...c, compartments: [...c.compartments, { ...rect, id: 0 }] }
            : c,
        ),
      ),
    );
    if (rect.isTerminal) setTool('compartment');
  };

  const deleteColumn = (columnId: string) => {
    setColumns((prev) => renumberColumns(prev.filter((c) => c.id !== columnId)));
  };

  const deleteCompartment = (columnId: string, compartmentId: number) => {
    setColumns((prev) =>
      renumberColumns(
        prev.map((c) =>
          c.id === columnId
            ? { ...c, compartments: c.compartments.filter((k) => k.id !== compartmentId) }
            : c,
        ),
      ),
    );
  };

  const deleteEmbeddedTerminal = (columnId: string) => {
    setColumns((prev) =>
      renumberColumns(
        prev.map((c) =>
          c.id === columnId
            ? { ...c, compartments: c.compartments.filter((k) => !k.isTerminal) }
            : c,
        ),
      ),
    );
  };

  const addSidecar = () => {
    setSidecar({ id: crypto.randomUUID() });
    setTool('compartment');
  };

  const deleteSidecar = () => setSidecar(null);

  const toggleSelection = (compartmentId: number) => {
    setSelectedIds((prev) =>
      prev.includes(compartmentId)
        ? prev.filter((id) => id !== compartmentId)
        : [...prev, compartmentId],
    );
  };

  const selectAllCompartments = () => {
    setSelectedIds(
      columns.flatMap((col) =>
        col.compartments.filter((c) => !c.isTerminal).map((c) => c.id),
      ),
    );
  };

  const clearSelection = () => setSelectedIds([]);

  const setRfidOnSelected = (value: boolean) => {
    const selected = new Set(selectedIds);
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        compartments: col.compartments.map((c) =>
          selected.has(c.id) && !c.isTerminal ? { ...c, hasRfid: value } : c,
        ),
      })),
    );
    setSelectedIds([]);
  };

  const toggleLockerRfid = () => {
    if (rfidEnabled) {
      const count = countRfidCompartments(columns);
      if (count > 0) {
        const ok = window.confirm(
          `This will remove RFID from ${count} compartment${count === 1 ? '' : 's'}. Continue?`,
        );
        if (!ok) return;
        setColumns((prev) =>
          prev.map((col) => ({
            ...col,
            compartments: col.compartments.map((c) =>
              c.hasRfid ? { ...c, hasRfid: false } : c,
            ),
          })),
        );
      }
      setRfidEnabled(false);
    } else {
      setRfidEnabled(true);
    }
  };

  const setUsbOnSelected = (count: number) => {
    const selected = new Set(selectedIds);
    const effective = Math.max(0, Math.round(count));
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        compartments: col.compartments.map((c) => {
          if (!selected.has(c.id) || c.isTerminal) return c;
          if (effective <= 0) {
            const { usbPortCount: _u, ...rest } = c;
            return rest;
          }
          return { ...c, usbPortCount: effective };
        }),
      })),
    );
    setSelectedIds([]);
  };

  const setDoorTypeOnSelected = (type: DoorType) => {
    const selected = new Set(selectedIds);
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        compartments: col.compartments.map((c) =>
          selected.has(c.id) && !c.isTerminal ? { ...c, doorType: type } : c,
        ),
      })),
    );
    setSelectedIds([]);
  };

  const toggleLockerUsb = () => {
    if (usbEnabled) {
      const count = countUsbCompartments(columns);
      if (count > 0) {
        const ok = window.confirm(
          `This will remove USB from ${count} compartment${count === 1 ? '' : 's'}. Continue?`,
        );
        if (!ok) return;
        setColumns((prev) =>
          prev.map((col) => ({
            ...col,
            compartments: col.compartments.map((c) => {
              if ((c.usbPortCount ?? 0) <= 0) return c;
              const { usbPortCount: _u, ...rest } = c;
              return rest;
            }),
          })),
        );
      }
      setUsbEnabled(false);
    } else {
      setUsbEnabled(true);
    }
  };

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <span className="site-header--title">
            Asset<span className="site-header--title-accent">Tracer</span> Locker Builder
          </span>
        </div>
      </header>
      <div className="app">
      <nav className="tabs">
        <button
          type="button"
          className={`tab ${mode === 'setup' ? 'active' : ''}`}
          onClick={() => setMode('setup')}
        >
          1. Setup
        </button>
        <button
          type="button"
          className={`tab ${mode === 'layout' ? 'active' : ''} ${!layoutAllowed ? 'locked' : ''}`}
          onClick={() => setMode('layout')}
        >
          2. Layout
        </button>
        <button
          type="button"
          className={`tab ${mode === 'feature' ? 'active' : ''} ${!featuresAllowed ? 'locked' : ''}`}
          onClick={() => setMode('feature')}
        >
          3. Features
        </button>
      </nav>
      {blockMessage && (
        <div className="block-banner" role="alert">
          <span>{blockMessage}</span>
          <button
            type="button"
            className="block-banner-close"
            aria-label="Dismiss"
            onClick={() => setBlockMessage(null)}
          >
            ×
          </button>
        </div>
      )}
      {mode === 'layout' && (
        <div className="app-header">
            <label className="height-input">
              Next column height (U):
              <input
                type="number"
                min={MIN_COLUMN_HEIGHT_U}
                max={MAX_COLUMN_HEIGHT_U}
                value={nextHeight}
                onChange={(e) => setNextHeight(Number(e.target.value))}
              />
            </label>
            <button type="button" onClick={addColumn}>
              Add column
            </button>
            <div className="tool-selector" role="group" aria-label="Placement tool">
              <button
                type="button"
                className={`tool ${tool === 'compartment' ? 'active' : ''}`}
                onClick={() => setTool('compartment')}
              >
                Compartment
              </button>
              <button
                type="button"
                className={`tool ${tool === 'terminal' ? 'active' : ''}`}
                onClick={() => setTool('terminal')}
                disabled={hasTerminal}
                title={hasTerminal ? 'A terminal already exists — delete it to add another' : ''}
              >
                Terminal
              </button>
            </div>
            <button
              type="button"
              className="sidecar-add"
              onClick={addSidecar}
              disabled={hasTerminal}
              title={hasTerminal ? 'A terminal already exists — delete it to add a sidecar' : ''}
            >
              Add sidecar
            </button>
        </div>
      )}
      <div className="main-area">
        <div className="workspace">
          {mode === 'setup' ? (
            <SetupForm
              info={info}
              onChange={setInfo}
              rfidEnabled={rfidEnabled}
              usbEnabled={usbEnabled}
              onToggleRfid={toggleLockerRfid}
              onToggleUsb={toggleLockerUsb}
            />
          ) : (
            <>
              {columns.map((col, i) => {
                const hasEmbeddedTerminal = col.compartments.some((k) => k.isTerminal);
                return (
                  <Column
                    key={col.id}
                    column={col}
                    index={i}
                    mode={mode}
                    tool={tool}
                    selectedIds={selectedIds}
                    onCommit={commitCompartment}
                    onDelete={deleteColumn}
                    onDeleteCompartment={(cid, kid) => {
                      if (kid === 0 && hasEmbeddedTerminal) {
                        deleteEmbeddedTerminal(cid);
                      } else {
                        deleteCompartment(cid, kid);
                      }
                    }}
                    onToggleSelection={toggleSelection}
                  />
                );
              })}
              {sidecar && <Sidecar mode={mode} onDelete={deleteSidecar} />}
            </>
          )}
        </div>
        <div className="right-column">
          <SidePanel
            mode={mode}
            rfidEnabled={rfidEnabled}
            usbEnabled={usbEnabled}
            selectedIds={selectedIds}
            columns={columns}
            onSelectAll={selectAllCompartments}
            onClearSelection={clearSelection}
            onAddRfid={() => setRfidOnSelected(true)}
            onRemoveRfid={() => setRfidOnSelected(false)}
            onApplyUsb={(n) => setUsbOnSelected(n)}
            onRemoveUsb={() => setUsbOnSelected(0)}
            onSetDoorType={setDoorTypeOnSelected}
          />
          <pre className="debug">{JSON.stringify(toSchema(columns, info, rfidEnabled, usbEnabled), null, 2)}</pre>
        </div>
      </div>
      </div>
    </>
  );
}
