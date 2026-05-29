import type { LockerInfo } from './types';

interface Props {
  info: LockerInfo;
  onChange: (info: LockerInfo) => void;
  rfidEnabled: boolean;
  usbEnabled: boolean;
  onToggleRfid: () => void;
  onToggleUsb: () => void;
}

export function SetupForm({
  info,
  onChange,
  rfidEnabled,
  usbEnabled,
  onToggleRfid,
  onToggleUsb,
}: Props) {
  const setField = <K extends keyof LockerInfo>(key: K, value: LockerInfo[K]) => {
    onChange({ ...info, [key]: value });
  };

  const numberOrNull = (raw: string): number | null => {
    if (raw.trim() === '') return null;
    const n = Number(raw);
    if (!Number.isFinite(n)) return null;
    return Math.max(0, Math.round(n));
  };

  return (
    <div className="setup-form">
      <h2>Locker details</h2>
      <p className="setup-help">
        Enter the locker's identifying info and expected compartment count.
        You can't move on to Layout until the compartment count is set.
      </p>

      <label className="setup-field">
        <span>Locker name</span>
        <input
          type="text"
          value={info.name}
          onChange={(e) => setField('name', e.target.value)}
          placeholder="e.g. MAGNA-001"
        />
      </label>

      <label className="setup-field">
        <span>Locker serial</span>
        <input
          type="text"
          value={info.serial}
          onChange={(e) => setField('serial', e.target.value)}
          placeholder="e.g. magna-example"
        />
      </label>

      <label className="setup-field">
        <span>Base height (inches)</span>
        <input
          type="number"
          min={0}
          value={info.baseHeightInches ?? ''}
          onChange={(e) => setField('baseHeightInches', numberOrNull(e.target.value))}
          placeholder="e.g. 2"
        />
      </label>

      <label className="setup-field">
        <span>Expected compartment count</span>
        <input
          type="number"
          min={0}
          value={info.expectedCompartmentCount ?? ''}
          onChange={(e) =>
            setField('expectedCompartmentCount', numberOrNull(e.target.value))
          }
          placeholder="Number of compartments (excluding terminal)"
        />
      </label>

      <div className="setup-features">
        <span className="setup-features-title">Optional features</span>
        <p className="setup-features-help">
          Enable the hardware features this locker supports. You can place them on
          individual compartments in the Features step.
        </p>

        <label className="toggle-row">
          <span className="switch">
            <input type="checkbox" checked={rfidEnabled} onChange={onToggleRfid} />
            <span className="switch-track" />
          </span>
          <span>RFID</span>
        </label>

        <label className="toggle-row">
          <span className="switch">
            <input type="checkbox" checked={usbEnabled} onChange={onToggleUsb} />
            <span className="switch-track" />
          </span>
          <span>USB</span>
        </label>
      </div>
    </div>
  );
}
