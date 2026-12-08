import { beforeEach, describe, expect, it } from 'vitest';
import { completeInspection, createInspection, db, getInspectorName, saveItemResult } from './db';
import { applicableItems } from './logic/checklist';
import type { InspectionFormValues } from './logic/validation';

const form: InspectionFormValues = {
  dateTime: '2026-12-08T09:30', location: ' Yard 3 ', inspector: ' Pat ', carrier: '', vin: 'abc', unitNumber: '12', odometer: '',
  vehicleType: 'straight_truck', brakeType: 'hydraulic',
};

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('database', () => {
  it('creates an inspection and remembers the inspector name', async () => {
    const id = await createInspection(form);
    const i = await db.inspections.get(id);
    expect(i).toMatchObject({ location: 'Yard 3', inspector: 'Pat', vin: 'ABC', status: 'in_progress' });
    expect(await getInspectorName()).toBe('Pat');
  });

  it('auto-saves item results and completes only when every item is done', async () => {
    const id = await createInspection(form);
    const items = applicableItems('straight_truck', 'hydraulic');
    await saveItemResult(id, items[0].id, { status: 'ok' });
    expect(await completeInspection(id, 'Pat')).toBe(false);

    for (const item of items) await saveItemResult(id, item.id, { status: 'ok' });
    expect(await completeInspection(id, 'Pat')).toBe(true);
    const done = await db.inspections.get(id);
    expect(done?.status).toBe('complete');
    expect(done?.signature?.name).toBe('Pat');

    // Clearing an item reopens the inspection.
    await saveItemResult(id, items[0].id, { status: null });
    expect((await db.inspections.get(id))?.status).toBe('in_progress');
  });
});
