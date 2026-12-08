import { describe, expect, it } from 'vitest';
import { applicableItems, checklist, filterChecklist, itemApplies, validateChecklist } from './checklist';
import type { Checklist } from '../types';

describe('checklist integrity', () => {
  it('passes validation', () => {
    expect(validateChecklist(checklist)).toEqual([]);
  });

  it('has unique item ids', () => {
    const ids = checklist.items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('references only existing sections', () => {
    const sectionIds = new Set(checklist.sections.map((s) => s.id));
    for (const item of checklist.items) expect(sectionIds, item.id).toContain(item.section_id);
  });

  it('gives every item a manual_ref', () => {
    for (const item of checklist.items) expect(item.manual_ref.trim(), item.id).not.toBe('');
  });

  it('has sections 0 to 16 in examiner memory-aid order', () => {
    expect(checklist.sections.map((s) => s.id)).toEqual(Array.from({ length: 17 }, (_, n) => String(n)));
    expect(checklist.sections.map((s) => s.order)).toEqual(Array.from({ length: 17 }, (_, n) => n));
  });

  it('flags the air leakage limits for verification', () => {
    const leak = checklist.items.filter((i) => i.id.startsWith('bk-air-leak'));
    expect(leak).toHaveLength(2);
    for (const i of leak) {
      expect(i.verify).toBe(true);
      expect(i.tags).toContain('air_brakes');
    }
  });

  it('contains the required numeric checks', () => {
    const text = (id: string) => checklist.items.find((i) => i.id === id)!.what_to_check;
    expect(text('en-belts-01')).toMatch(/1\/2 to 3\/4 inch/);
    expect(text('bk-air-governor-01')).toMatch(/125 psi/);
    expect(text('bk-air-governor-01')).toMatch(/100 psi/);
    expect(text('bk-air-lowwarn-01')).toMatch(/55 psi/);
    expect(text('bk-air-spring-01')).toMatch(/20 and 45 psi/);
    expect(text('bk-air-full-01')).toMatch(/100 psi/);
    expect(text('bk-service-01')).toMatch(/5 mph/);
    expect(text('bk-air-leak-static-01')).toMatch(/under 2 psi.*under 3 psi/);
    expect(text('bk-air-leak-applied-01')).toMatch(/more than 3 psi.*more than 4 psi/);
    expect(text('sa-drums-01')).toMatch(/half the width of the friction area/);
  });

  it('detects broken data', () => {
    const bad: Checklist = {
      ...checklist,
      items: [
        { ...checklist.items[0] },
        { ...checklist.items[0], order: 99 },
        { ...checklist.items[1], id: 'x-1', section_id: '99', manual_ref: ' ' },
      ],
    };
    const errors = validateChecklist(bad);
    expect(errors.some((e) => e.includes('duplicate item id'))).toBe(true);
    expect(errors.some((e) => e.includes('unknown section_id 99'))).toBe(true);
    expect(errors.some((e) => e.includes('missing manual_ref'))).toBe(true);
  });
});

describe('filtering by vehicle and brake type', () => {
  it('applies "all" items everywhere', () => {
    for (const v of ['combination', 'straight_truck'] as const)
      for (const b of ['air', 'hydraulic', 'both'] as const) expect(itemApplies(['all'], v, b)).toBe(true);
  });

  it('hides straight-truck-only items for a combination', () => {
    expect(itemApplies(['straight_truck'], 'combination', 'air')).toBe(false);
    expect(itemApplies(['straight_truck'], 'straight_truck', 'air')).toBe(true);
    const ids = applicableItems('combination', 'air').map((i) => i.id);
    expect(ids).not.toContain('sd-bodymount-01');
  });

  it('hides combination and trailer items for a straight truck', () => {
    expect(itemApplies(['combination'], 'straight_truck', 'air')).toBe(false);
    expect(itemApplies(['trailer'], 'straight_truck', 'air')).toBe(false);
    const sectionIds = filterChecklist('straight_truck', 'air').map((g) => g.section.id);
    expect(sectionIds).not.toContain('9');
    expect(sectionIds).not.toContain('11');
    expect(sectionIds).not.toContain('12');
  });

  it('shows coupling and trailer sections for a combination', () => {
    const sectionIds = filterChecklist('combination', 'air').map((g) => g.section.id);
    expect(sectionIds).toEqual(expect.arrayContaining(['9', '11', '12']));
  });

  it('filters by brake type', () => {
    expect(itemApplies(['air_brakes'], 'combination', 'hydraulic')).toBe(false);
    expect(itemApplies(['hydraulic_brakes'], 'combination', 'air')).toBe(false);
    expect(itemApplies(['air_brakes'], 'combination', 'both')).toBe(true);
    expect(itemApplies(['hydraulic_brakes'], 'combination', 'both')).toBe(true);

    const hyd = applicableItems('straight_truck', 'hydraulic').map((i) => i.id);
    expect(hyd).toContain('bk-hyd-01');
    expect(hyd).toContain('en-master-01');
    expect(hyd).not.toContain('bk-air-governor-01');
    expect(hyd).not.toContain('sa-slack-01');

    const air = applicableItems('straight_truck', 'air').map((i) => i.id);
    expect(air).not.toContain('bk-hyd-01');
    expect(air).toContain('bk-air-leak-static-01');
  });

  it('requires both vehicle and brake to match for mixed tags', () => {
    expect(itemApplies(['combination', 'air_brakes'], 'combination', 'air')).toBe(true);
    expect(itemApplies(['combination', 'air_brakes'], 'combination', 'hydraulic')).toBe(false);
    expect(itemApplies(['combination', 'air_brakes'], 'straight_truck', 'air')).toBe(false);
  });

  it('keeps cargo items for every vehicle', () => {
    expect(itemApplies(['cargo'], 'straight_truck', 'hydraulic')).toBe(true);
    expect(itemApplies(['cargo'], 'combination', 'air')).toBe(true);
  });

  it('keeps section and item order', () => {
    const groups = filterChecklist('combination', 'both');
    const orders = groups.map((g) => g.section.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    for (const g of groups) {
      const o = g.items.map((i) => i.order);
      expect(o).toEqual([...o].sort((a, b) => a - b));
    }
  });
});
