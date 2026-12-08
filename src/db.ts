import Dexie, { type EntityTable } from 'dexie';
import type { Inspection, ItemResult, Photo } from './types';
import { checklist } from './logic/checklist';
import { isResultComplete, summarize } from './logic/summary';
import type { InspectionFormValues } from './logic/validation';

interface Setting {
  key: string;
  value: string;
}

export class InspectionDB extends Dexie {
  inspections!: EntityTable<Inspection, 'id'>;
  photos!: EntityTable<Photo, 'id'>;
  settings!: EntityTable<Setting, 'key'>;

  constructor(name = 'pretrip-inspector') {
    super(name);
    this.version(1).stores({
      inspections: 'id, createdAt, dateTime, status',
      photos: 'id, inspectionId, [inspectionId+itemId]',
      settings: 'key',
    });
  }
}

export const db = new InspectionDB();

const uuid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export async function getInspectorName(): Promise<string> {
  return (await db.settings.get('inspectorName'))?.value ?? '';
}

export async function setInspectorName(name: string): Promise<void> {
  await db.settings.put({ key: 'inspectorName', value: name.trim() });
}

export async function createInspection(v: InspectionFormValues): Promise<string> {
  const now = new Date().toISOString();
  const id = uuid();
  const inspection: Inspection = {
    id,
    createdAt: now,
    updatedAt: now,
    dateTime: v.dateTime,
    location: v.location.trim(),
    inspector: v.inspector.trim(),
    carrier: v.carrier.trim(),
    vin: v.vin.trim().toUpperCase(),
    unitNumber: v.unitNumber.trim(),
    odometer: v.odometer.trim(),
    vehicleType: v.vehicleType,
    brakeType: v.brakeType,
    status: 'in_progress',
    completedAt: null,
    checklistVersion: checklist.version,
    results: {},
    signature: null,
  };
  await db.transaction('rw', db.inspections, db.settings, async () => {
    await db.inspections.add(inspection);
    await setInspectorName(v.inspector);
  });
  return id;
}

export async function updateInspectionDetails(id: string, v: InspectionFormValues): Promise<void> {
  await db.transaction('rw', db.inspections, db.settings, async () => {
    const current = await db.inspections.get(id);
    if (!current) return;
    const next: Inspection = {
      ...current,
      dateTime: v.dateTime,
      location: v.location.trim(),
      inspector: v.inspector.trim(),
      carrier: v.carrier.trim(),
      vin: v.vin.trim().toUpperCase(),
      unitNumber: v.unitNumber.trim(),
      odometer: v.odometer.trim(),
      vehicleType: v.vehicleType,
      brakeType: v.brakeType,
      updatedAt: new Date().toISOString(),
    };
    await db.inspections.put(reconcileStatus(next));
    await setInspectorName(v.inspector);
  });
}

/** A completed inspection drops back to in progress if an edit leaves items unfinished. */
function reconcileStatus(i: Inspection): Inspection {
  if (i.status === 'complete' && summarize(i).incomplete.length > 0) {
    return { ...i, status: 'in_progress', completedAt: null };
  }
  return i;
}

export async function saveItemResult(inspectionId: string, itemId: string, patch: Partial<ItemResult>): Promise<void> {
  await db.transaction('rw', db.inspections, async () => {
    const current = await db.inspections.get(inspectionId);
    if (!current) return;
    const prev: ItemResult = current.results[itemId] ?? { status: null, notes: '', naReason: '', updatedAt: '' };
    const now = new Date().toISOString();
    const next: Inspection = {
      ...current,
      updatedAt: now,
      results: { ...current.results, [itemId]: { ...prev, ...patch, updatedAt: now } },
    };
    await db.inspections.put(reconcileStatus(next));
  });
}

/** Mark complete. Returns false (and changes nothing) if any item is unfinished. */
export async function completeInspection(id: string, signatureName: string): Promise<boolean> {
  return db.transaction('rw', db.inspections, async () => {
    const current = await db.inspections.get(id);
    if (!current) return false;
    const items = summarize(current);
    if (items.incomplete.length > 0) return false;
    const now = new Date().toISOString();
    await db.inspections.put({
      ...current,
      status: 'complete',
      completedAt: now,
      updatedAt: now,
      signature: signatureName.trim() ? { kind: 'typed', name: signatureName.trim(), signedAt: now } : null,
    });
    return true;
  });
}

export async function deleteInspection(id: string): Promise<void> {
  await db.transaction('rw', db.inspections, db.photos, async () => {
    await db.photos.where('inspectionId').equals(id).delete();
    await db.inspections.delete(id);
  });
}

export async function addPhoto(p: Omit<Photo, 'id' | 'createdAt'>): Promise<string> {
  const id = uuid();
  await db.photos.add({ ...p, id, createdAt: new Date().toISOString() });
  return id;
}

export async function deletePhoto(id: string): Promise<void> {
  await db.photos.delete(id);
}

export { isResultComplete };
