import data from '../data/checklist.json';
import type { BrakeType, Checklist, ChecklistItem, Section, Tag, VehicleType } from '../types';

export const checklist = data as Checklist;

export const VEHICLE_LABELS: Record<VehicleType, string> = {
  combination: 'Combination (tractor-trailer or truck-trailer)',
  straight_truck: 'Straight truck or bus',
};

export const BRAKE_LABELS: Record<BrakeType, string> = {
  hydraulic: 'Hydraulic',
  air: 'Air',
  both: 'Both (air and hydraulic)',
};

/**
 * Decide whether an item applies to a given vehicle and brake configuration.
 *
 * Vehicle tags: `combination` and `trailer` apply only to combinations;
 * `straight_truck` applies only to straight trucks and buses. An item with no
 * vehicle tag (only `all`, `cargo`, or brake tags) applies to both.
 *
 * Brake tags: `air_brakes` / `hydraulic_brakes` apply when that system is
 * present (brake type `both` includes both). An item with no brake tag applies
 * to every brake type.
 */
export function itemApplies(tags: readonly Tag[], vehicle: VehicleType, brake: BrakeType): boolean {
  const vehicleMatches = new Set<VehicleType>();
  for (const t of tags) {
    if (t === 'combination' || t === 'trailer') vehicleMatches.add('combination');
    if (t === 'straight_truck') vehicleMatches.add('straight_truck');
  }
  if (vehicleMatches.size > 0 && !vehicleMatches.has(vehicle)) return false;

  const needsAir = tags.includes('air_brakes');
  const needsHyd = tags.includes('hydraulic_brakes');
  if (needsAir || needsHyd) {
    const hasAir = brake === 'air' || brake === 'both';
    const hasHyd = brake === 'hydraulic' || brake === 'both';
    if (!((needsAir && hasAir) || (needsHyd && hasHyd))) return false;
  }
  return true;
}

export interface SectionWithItems {
  section: Section;
  items: ChecklistItem[];
}

/** Items that apply, grouped by section in order. Sections with no items are dropped. */
export function filterChecklist(
  vehicle: VehicleType,
  brake: BrakeType,
  source: Checklist = checklist,
): SectionWithItems[] {
  return [...source.sections]
    .sort((a, b) => a.order - b.order)
    .map((section) => ({
      section,
      items: source.items
        .filter((i) => i.section_id === section.id && itemApplies(i.tags, vehicle, brake))
        .sort((a, b) => a.order - b.order),
    }))
    .filter((g) => g.items.length > 0);
}

export function applicableItems(vehicle: VehicleType, brake: BrakeType, source: Checklist = checklist): ChecklistItem[] {
  return filterChecklist(vehicle, brake, source).flatMap((g) => g.items);
}

export const itemsById: ReadonlyMap<string, ChecklistItem> = new Map(checklist.items.map((i) => [i.id, i]));

/** Problems with a checklist file. Empty array means it is valid. Used by tests. */
export function validateChecklist(source: Checklist): string[] {
  const errors: string[] = [];
  const validTags = new Set<Tag>(['combination', 'straight_truck', 'hydraulic_brakes', 'air_brakes', 'cargo', 'trailer', 'all']);
  const sectionIds = new Set<string>();
  for (const s of source.sections) {
    if (sectionIds.has(s.id)) errors.push(`duplicate section id ${s.id}`);
    sectionIds.add(s.id);
  }
  const ids = new Set<string>();
  const orderKeys = new Set<string>();
  for (const i of source.items) {
    if (ids.has(i.id)) errors.push(`duplicate item id ${i.id}`);
    ids.add(i.id);
    if (!sectionIds.has(i.section_id)) errors.push(`${i.id}: unknown section_id ${i.section_id}`);
    if (!i.manual_ref?.trim()) errors.push(`${i.id}: missing manual_ref`);
    if (!i.title?.trim()) errors.push(`${i.id}: missing title`);
    if (!i.what_to_check?.trim()) errors.push(`${i.id}: missing what_to_check`);
    if (!Number.isInteger(i.order)) errors.push(`${i.id}: order is not an integer`);
    const key = `${i.section_id}:${i.order}`;
    if (orderKeys.has(key)) errors.push(`${i.id}: duplicate order ${i.order} in section ${i.section_id}`);
    orderKeys.add(key);
    if (typeof i.safety_critical !== 'boolean') errors.push(`${i.id}: safety_critical must be boolean`);
    if (!Array.isArray(i.tags) || i.tags.length === 0) errors.push(`${i.id}: tags must be a non-empty array`);
    for (const t of i.tags ?? []) if (!validTags.has(t)) errors.push(`${i.id}: invalid tag ${t}`);
    if (i.verify && !i.verify_note?.trim()) errors.push(`${i.id}: verify item needs verify_note`);
  }
  for (const s of source.sections) {
    if (!source.items.some((i) => i.section_id === s.id)) errors.push(`section ${s.id} has no items`);
  }
  return errors;
}
