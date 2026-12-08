import type { ChecklistItem, Inspection, ItemResult } from '../types';
import { applicableItems } from './checklist';

/** An item result is complete when it has a status and any required text. */
export function isResultComplete(r: ItemResult | undefined): boolean {
  if (!r || !r.status) return false;
  if (r.status === 'defect') return r.notes.trim().length > 0;
  if (r.status === 'na') return r.naReason.trim().length > 0;
  return true;
}

/** Out-of-service rule: a defect on a safety-critical item puts the vehicle out of service. */
export function isOutOfService(item: Pick<ChecklistItem, 'safety_critical'>, r: ItemResult | undefined): boolean {
  return item.safety_critical && r?.status === 'defect';
}

export interface DefectEntry {
  item: ChecklistItem;
  notes: string;
  photoCount: number;
  outOfService: boolean;
}

export type Verdict = 'safe' | 'out_of_service' | 'defects' | 'incomplete';

export interface Summary {
  total: number;
  answered: number;
  ok: number;
  na: number;
  defects: DefectEntry[];
  outOfService: DefectEntry[];
  /** Items with no status, or a Defect/N/A missing its required text. */
  incomplete: ChecklistItem[];
  verdict: Verdict;
  /** Pass only when every item is answered and there are no defects. */
  pass: boolean;
}

/**
 * Summarise an inspection. Only items that apply to its vehicle and brake type
 * count; results for items hidden by a later change of type are ignored.
 *
 * "Vehicle safe to operate" (verdict `safe`) is shown only when there are no
 * defects and every item has been completed.
 */
export function summarize(
  inspection: Pick<Inspection, 'vehicleType' | 'brakeType' | 'results'>,
  photoCounts: Record<string, number> = {},
): Summary {
  const items = applicableItems(inspection.vehicleType, inspection.brakeType);
  const defects: DefectEntry[] = [];
  const incomplete: ChecklistItem[] = [];
  let ok = 0;
  let na = 0;
  let answered = 0;
  for (const item of items) {
    const r = inspection.results[item.id];
    if (r?.status) answered++;
    if (!isResultComplete(r)) incomplete.push(item);
    if (r?.status === 'ok') ok++;
    if (r?.status === 'na') na++;
    if (r?.status === 'defect') {
      defects.push({
        item,
        notes: r.notes,
        photoCount: photoCounts[item.id] ?? 0,
        outOfService: isOutOfService(item, r),
      });
    }
  }
  const outOfService = defects.filter((d) => d.outOfService);
  let verdict: Verdict;
  if (outOfService.length > 0) verdict = 'out_of_service';
  else if (defects.length > 0) verdict = 'defects';
  else if (incomplete.length > 0) verdict = 'incomplete';
  else verdict = 'safe';
  return {
    total: items.length,
    answered,
    ok,
    na,
    defects,
    outOfService,
    incomplete,
    verdict,
    pass: verdict === 'safe',
  };
}

/** Per-section progress: completed / total. */
export function sectionProgress(items: ChecklistItem[], results: Record<string, ItemResult>): { done: number; total: number } {
  return { done: items.filter((i) => isResultComplete(results[i.id])).length, total: items.length };
}
