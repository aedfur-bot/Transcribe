import { useState, type FormEvent } from 'react';
import { BRAKE_LABELS, VEHICLE_LABELS } from '../logic/checklist';
import { validateInspectionForm, type FormErrors, type InspectionFormValues } from '../logic/validation';
import type { BrakeType, VehicleType } from '../types';

interface Props {
  initial: InspectionFormValues;
  submitLabel: string;
  onSubmit: (values: InspectionFormValues) => void | Promise<void>;
  /** Shown when editing an existing inspection whose type changes would hide answered items. */
  typeChangeNote?: string;
}

export function InspectionForm({ initial, submitLabel, onSubmit, typeChangeNote }: Props) {
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof InspectionFormValues>(k: K, value: InspectionFormValues[K]) => {
    setV((prev) => ({ ...prev, [k]: value }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = validateInspectionForm(v);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await onSubmit(v);
    } finally {
      setBusy(false);
    }
  }

  const field = (k: keyof InspectionFormValues, label: string, opts: { required?: boolean; inputMode?: 'numeric' | 'text'; autoComplete?: string; placeholder?: string } = {}) => (
    <div className="field">
      <label htmlFor={`f-${k}`}>
        {label}
        {opts.required ? <span className="req"> (required)</span> : <span className="muted"> (optional)</span>}
      </label>
      <input
        id={`f-${k}`}
        type="text"
        value={v[k] as string}
        inputMode={opts.inputMode}
        autoComplete={opts.autoComplete ?? 'off'}
        placeholder={opts.placeholder}
        aria-invalid={errors[k] ? true : undefined}
        aria-describedby={errors[k] ? `e-${k}` : undefined}
        onChange={(e) => set(k, e.target.value)}
      />
      {errors[k] && (
        <p className="error" id={`e-${k}`} role="alert">
          {errors[k]}
        </p>
      )}
    </div>
  );

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="f-dateTime">
          Date and time<span className="req"> (required)</span>
        </label>
        <input
          id="f-dateTime"
          type="datetime-local"
          value={v.dateTime}
          aria-invalid={errors.dateTime ? true : undefined}
          onChange={(e) => set('dateTime', e.target.value)}
        />
        {errors.dateTime && <p className="error" role="alert">{errors.dateTime}</p>}
      </div>
      {field('location', 'Location', { required: true, placeholder: 'e.g. Yard 3, 1200 Main St, Tampa' })}
      {field('inspector', 'Inspector name', { required: true, autoComplete: 'name' })}

      <fieldset className="field">
        <legend>Vehicle type</legend>
        {(Object.keys(VEHICLE_LABELS) as VehicleType[]).map((t) => (
          <label key={t} className="choice">
            <input type="radio" name="vehicleType" value={t} checked={v.vehicleType === t} onChange={() => set('vehicleType', t)} />
            <span>{VEHICLE_LABELS[t]}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="field">
        <legend>Brake type</legend>
        {(Object.keys(BRAKE_LABELS) as BrakeType[]).map((t) => (
          <label key={t} className="choice">
            <input type="radio" name="brakeType" value={t} checked={v.brakeType === t} onChange={() => set('brakeType', t)} />
            <span>{BRAKE_LABELS[t]}</span>
          </label>
        ))}
      </fieldset>
      {typeChangeNote && <p className="hint">{typeChangeNote}</p>}

      <details className="optional-fields" open={Boolean(v.carrier || v.vin || v.unitNumber || v.odometer)}>
        <summary>Vehicle details (optional)</summary>
        {field('carrier', 'Carrier')}
        {field('vin', 'VIN')}
        {field('unitNumber', 'Unit or trailer number')}
        {field('odometer', 'Odometer', { inputMode: 'numeric' })}
      </details>

      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {submitLabel}
      </button>
    </form>
  );
}
