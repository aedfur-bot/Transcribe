import type { BrakeType, VehicleType } from '../types';

export interface InspectionFormValues {
  dateTime: string;
  location: string;
  inspector: string;
  carrier: string;
  vin: string;
  unitNumber: string;
  odometer: string;
  vehicleType: VehicleType;
  brakeType: BrakeType;
}

export type FormErrors = Partial<Record<keyof InspectionFormValues, string>>;

export function validateInspectionForm(v: InspectionFormValues): FormErrors {
  const e: FormErrors = {};
  if (!v.dateTime) e.dateTime = 'Date and time are required.';
  if (!v.location.trim()) e.location = 'Location is required.';
  if (!v.inspector.trim()) e.inspector = 'Inspector name is required.';
  if (v.odometer.trim() && !/^\d[\d,]*(\.\d+)?$/.test(v.odometer.trim())) e.odometer = 'Odometer should be a number.';
  return e;
}

/** Current local time as YYYY-MM-DDTHH:mm for a datetime-local input. */
export function nowLocalInput(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
