import { describe, expect, it } from 'vitest';
import { applicableItems } from './checklist';
import { isOutOfService, isResultComplete, sectionProgress, summarize } from './summary';
import type { Inspection, ItemResult, ItemStatus } from '../types';

const r = (status: ItemStatus | null, notes = '', naReason = ''): ItemResult => ({ status, notes, naReason, updatedAt: '' });

function inspectionWith(results: Record<string, ItemResult>, vehicleType: Inspection['vehicleType'] = 'straight_truck', brakeType: Inspection['brakeType'] = 'hydraulic') {
  return { vehicleType, brakeType, results };
}

function allOk(vehicleType: Inspection['vehicleType'] = 'straight_truck', brakeType: Inspection['brakeType'] = 'hydraulic') {
  return Object.fromEntries(applicableItems(vehicleType, brakeType).map((i) => [i.id, r('ok')]));
}

const critical = applicableItems('straight_truck', 'hydraulic').find((i) => i.safety_critical)!;
const nonCritical = applicableItems('straight_truck', 'hydraulic').find((i) => !i.safety_critical)!;

describe('item completeness', () => {
  it('requires a status', () => {
    expect(isResultComplete(undefined)).toBe(false);
    expect(isResultComplete(r(null))).toBe(false);
    expect(isResultComplete(r('ok'))).toBe(true);
  });
  it('requires notes for a defect', () => {
    expect(isResultComplete(r('defect'))).toBe(false);
    expect(isResultComplete(r('defect', '   '))).toBe(false);
    expect(isResultComplete(r('defect', 'Cracked'))).toBe(true);
  });
  it('requires a reason for N/A', () => {
    expect(isResultComplete(r('na'))).toBe(false);
    expect(isResultComplete(r('na', '', 'Not equipped'))).toBe(true);
  });
});

describe('out-of-service rule', () => {
  it('is out of service only for a defect on a safety-critical item', () => {
    expect(isOutOfService({ safety_critical: true }, r('defect', 'x'))).toBe(true);
    expect(isOutOfService({ safety_critical: true }, r('ok'))).toBe(false);
    expect(isOutOfService({ safety_critical: true }, r('na', '', 'n'))).toBe(false);
    expect(isOutOfService({ safety_critical: false }, r('defect', 'x'))).toBe(false);
    expect(isOutOfService({ safety_critical: true }, undefined)).toBe(false);
  });
});

describe('summary', () => {
  it('is safe to operate only when every item is done with no defects', () => {
    const s = summarize(inspectionWith(allOk()));
    expect(s.verdict).toBe('safe');
    expect(s.pass).toBe(true);
    expect(s.defects).toEqual([]);
    expect(s.incomplete).toEqual([]);
    expect(s.ok).toBe(s.total);
  });

  it('is incomplete when items are missing, and not safe', () => {
    const results = allOk();
    delete results[nonCritical.id];
    const s = summarize(inspectionWith(results));
    expect(s.verdict).toBe('incomplete');
    expect(s.pass).toBe(false);
    expect(s.incomplete.map((i) => i.id)).toEqual([nonCritical.id]);
  });

  it('counts N/A with a reason as done', () => {
    const s = summarize(inspectionWith({ ...allOk(), [nonCritical.id]: r('na', '', 'Not equipped') }));
    expect(s.verdict).toBe('safe');
    expect(s.na).toBe(1);
  });

  it('lists a non-critical defect with notes and photo count', () => {
    const s = summarize(inspectionWith({ ...allOk(), [nonCritical.id]: r('defect', 'Loose') }), { [nonCritical.id]: 2 });
    expect(s.verdict).toBe('defects');
    expect(s.pass).toBe(false);
    expect(s.defects).toHaveLength(1);
    expect(s.defects[0]).toMatchObject({ notes: 'Loose', photoCount: 2, outOfService: false });
    expect(s.outOfService).toHaveLength(0);
  });

  it('puts the vehicle out of service for a safety-critical defect, even if unfinished', () => {
    const s = summarize(inspectionWith({ [critical.id]: r('defect', 'Cord showing') }));
    expect(s.verdict).toBe('out_of_service');
    expect(s.outOfService.map((d) => d.item.id)).toEqual([critical.id]);
    expect(s.defects[0].photoCount).toBe(0);
  });

  it('counts a defect without notes as a defect but unfinished', () => {
    const s = summarize(inspectionWith({ ...allOk(), [nonCritical.id]: r('defect') }));
    expect(s.verdict).toBe('defects');
    expect(s.incomplete.map((i) => i.id)).toEqual([nonCritical.id]);
  });

  it('ignores results for items hidden by the vehicle or brake type', () => {
    const results = { ...allOk('straight_truck', 'hydraulic'), 'bk-air-leak-static-01': r('defect', 'Leaking') };
    const s = summarize(inspectionWith(results, 'straight_truck', 'hydraulic'));
    expect(s.verdict).toBe('safe');
  });

  it('reports section progress', () => {
    const items = applicableItems('straight_truck', 'hydraulic').slice(0, 3);
    expect(sectionProgress(items, { [items[0].id]: r('ok'), [items[1].id]: r('defect') })).toEqual({ done: 1, total: 3 });
  });
});
