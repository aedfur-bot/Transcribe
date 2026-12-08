export type Tag =
  | 'combination'
  | 'straight_truck'
  | 'hydraulic_brakes'
  | 'air_brakes'
  | 'cargo'
  | 'trailer'
  | 'all';

export interface Section {
  id: string;
  order: number;
  title: string;
  applies_to: Tag[];
}

export interface ChecklistItem {
  id: string;
  section_id: string;
  order: number;
  title: string;
  what_to_check: string;
  manual_ref: string;
  safety_critical: boolean;
  tags: Tag[];
  /** Figure should be checked against the official test standard. */
  verify?: boolean;
  verify_note?: string;
}

export interface Checklist {
  version: number;
  source: string;
  page_refs_note: string;
  sections: Section[];
  items: ChecklistItem[];
}

export type VehicleType = 'combination' | 'straight_truck';
export type BrakeType = 'hydraulic' | 'air' | 'both';
export type ItemStatus = 'ok' | 'defect' | 'na';

export interface ItemResult {
  status: ItemStatus | null;
  /** Free text. Required when status is 'defect'. */
  notes: string;
  /** Required when status is 'na'. */
  naReason: string;
  updatedAt: string;
}

export interface Signature {
  /** Stage 1 stores a typed name only; stage 3 adds a drawn signature. */
  kind: 'typed';
  name: string;
  signedAt: string;
}

export interface Inspection {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** Local date-time of the inspection, as entered (YYYY-MM-DDTHH:mm). */
  dateTime: string;
  location: string;
  inspector: string;
  carrier: string;
  vin: string;
  unitNumber: string;
  odometer: string;
  vehicleType: VehicleType;
  brakeType: BrakeType;
  status: 'in_progress' | 'complete';
  completedAt: string | null;
  checklistVersion: number;
  results: Record<string, ItemResult>;
  signature: Signature | null;
}

export interface Photo {
  id: string;
  inspectionId: string;
  itemId: string;
  blob: Blob;
  width: number;
  height: number;
  createdAt: string;
}
