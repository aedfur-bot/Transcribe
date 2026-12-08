import { describe, expect, it } from 'vitest';
import { nowLocalInput, validateInspectionForm, type InspectionFormValues } from './validation';

const base: InspectionFormValues = {
  dateTime: '2026-12-08T09:30', location: 'Yard', inspector: 'Sam', carrier: '', vin: '', unitNumber: '', odometer: '',
  vehicleType: 'combination', brakeType: 'air',
};

describe('inspection form validation', () => {
  it('accepts a minimal valid form', () => expect(validateInspectionForm(base)).toEqual({}));
  it('requires location and inspector (whitespace does not count)', () => {
    const e = validateInspectionForm({ ...base, location: '  ', inspector: '' });
    expect(e.location).toBeTruthy();
    expect(e.inspector).toBeTruthy();
  });
  it('checks odometer is numeric when given', () => {
    expect(validateInspectionForm({ ...base, odometer: 'abc' }).odometer).toBeTruthy();
    expect(validateInspectionForm({ ...base, odometer: '123,456' }).odometer).toBeUndefined();
  });
  it('formats now for a datetime-local input', () => {
    expect(nowLocalInput(new Date(2026, 0, 5, 7, 4))).toBe('2026-01-05T07:04');
  });
});
