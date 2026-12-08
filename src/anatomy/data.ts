import hotspotData from '../data/hotspots.json';
import viewData from '../data/views.json';
import { checklist } from '../logic/checklist';
import type { VehicleType } from '../types';

export type HotspotShape =
  | { type: 'rect'; x: number; y: number; width: number; height: number }
  | { type: 'circle'; cx: number; cy: number; r: number }
  | { type: 'path'; d: string; bbox: [number, number, number, number] };

export interface Hotspot {
  view_id: string;
  hotspot_id: string;
  shape: HotspotShape;
  item_ids: string[];
  section_id: string;
  label: string;
}

export interface Unmapped {
  item_id: string;
  reason: string;
}

export interface AnatomyView {
  id: string;
  order: number;
  title: string;
  description: string;
  vehicle_type: VehicleType[];
  /** [minX, minY, width, height] */
  view_box: [number, number, number, number];
}

export const views = (viewData.views as AnatomyView[]).slice().sort((a, b) => a.order - b.order);
export const hotspots = hotspotData.hotspots as Hotspot[];
export const unmapped = hotspotData.unmapped as Unmapped[];

/** Smallest hotspot side in viewBox units. The viewer opens at 1 CSS px per unit or more, so this is also the minimum in px. */
export const MIN_HOTSPOT_SIZE = 48;

export function viewsFor(vehicle: VehicleType, source: AnatomyView[] = views): AnatomyView[] {
  return source.filter((v) => v.vehicle_type.includes(vehicle));
}

export function hotspotsFor(viewId: string, source: Hotspot[] = hotspots): Hotspot[] {
  return source.filter((h) => h.view_id === viewId);
}

/** Bounding box [x, y, width, height] in viewBox units. */
export function bbox(s: HotspotShape): [number, number, number, number] {
  if (s.type === 'rect') return [s.x, s.y, s.width, s.height];
  if (s.type === 'circle') return [s.cx - s.r, s.cy - s.r, s.r * 2, s.r * 2];
  return s.bbox;
}

function overlaps(a: [number, number, number, number], b: [number, number, number, number]): boolean {
  return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
}

/** Problems with the hotspot map. Empty array means it is valid. */
export function validateHotspots(
  hs: Hotspot[] = hotspots,
  um: Unmapped[] = unmapped,
  vs: AnatomyView[] = views,
  items = checklist.items,
  sections = checklist.sections,
): string[] {
  const errors: string[] = [];
  const itemIds = new Set(items.map((i) => i.id));
  const sectionIds = new Set(sections.map((s) => s.id));
  const viewIds = new Map(vs.map((v) => [v.id, v]));
  const seen = new Set<string>();
  for (const h of hs) {
    if (seen.has(h.hotspot_id)) errors.push(`duplicate hotspot_id ${h.hotspot_id}`);
    seen.add(h.hotspot_id);
    const view = viewIds.get(h.view_id);
    if (!view) errors.push(`${h.hotspot_id}: unknown view_id ${h.view_id}`);
    if (!sectionIds.has(h.section_id)) errors.push(`${h.hotspot_id}: unknown section_id ${h.section_id}`);
    if (!h.label?.trim()) errors.push(`${h.hotspot_id}: missing label`);
    if (!h.item_ids?.length) errors.push(`${h.hotspot_id}: no item_ids`);
    for (const id of h.item_ids ?? []) if (!itemIds.has(id)) errors.push(`${h.hotspot_id}: unknown item ${id}`);
    const [x, y, w, hgt] = bbox(h.shape);
    if (w < MIN_HOTSPOT_SIZE || hgt < MIN_HOTSPOT_SIZE) errors.push(`${h.hotspot_id}: smaller than ${MIN_HOTSPOT_SIZE} units`);
    if (view) {
      const [vx, vy, vw, vh] = view.view_box;
      if (x < vx || y < vy || x + w > vx + vw || y + hgt > vy + vh) errors.push(`${h.hotspot_id}: outside the view`);
    }
  }
  // Hotspots in one view must not overlap, or one would hide the other.
  for (const v of vs) {
    const list = hs.filter((h) => h.view_id === v.id);
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++)
        if (overlaps(bbox(list[i].shape), bbox(list[j].shape)))
          errors.push(`${list[i].hotspot_id} overlaps ${list[j].hotspot_id}`);
  }
  for (const u of um) {
    if (!itemIds.has(u.item_id)) errors.push(`unmapped: unknown item ${u.item_id}`);
    if (!u.reason?.trim()) errors.push(`unmapped ${u.item_id}: missing reason`);
  }
  return errors;
}

/** Checklist items that are on no hotspot and not listed as unmapped. */
export function missingItems(hs: Hotspot[] = hotspots, um: Unmapped[] = unmapped, items = checklist.items): string[] {
  const covered = new Set([...hs.flatMap((h) => h.item_ids), ...um.map((u) => u.item_id)]);
  return items.filter((i) => !covered.has(i.id)).map((i) => i.id);
}
