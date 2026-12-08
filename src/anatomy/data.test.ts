import { describe, expect, it } from 'vitest';
import { checklist } from '../logic/checklist';
import { hotspots, missingItems, unmapped, validateHotspots, views, viewsFor, type Hotspot, type AnatomyView } from './data';

describe('hotspot map integrity', () => {
  it('passes validation (ids, sections, views, 48-unit size, no overlaps)', () => {
    expect(validateHotspots()).toEqual([]);
  });

  it('fails when a hotspot references an item that does not exist', () => {
    const bad: Hotspot = { ...hotspots[0], hotspot_id: 'bad-1', item_ids: ['no-such-item'] };
    expect(validateHotspots([bad], [])).toContain('bad-1: unknown item no-such-item');
  });

  it('fails when a hotspot is too small or overlaps another', () => {
    const v = views[0];
    const a: Hotspot = { view_id: v.id, hotspot_id: 'a', section_id: '5', label: 'A', item_ids: ['sa-tread-01'], shape: { type: 'rect', x: 0, y: 0, width: 40, height: 60 } };
    const b: Hotspot = { ...a, hotspot_id: 'b', shape: { type: 'circle', cx: 30, cy: 30, r: 30 } };
    const errors = validateHotspots([a, b], []);
    expect(errors).toContain('a: smaller than 48 units');
    expect(errors).toContain('a overlaps b');
  });

  it('gives every unmapped item a reason', () => {
    for (const u of unmapped) expect(u.reason.trim(), u.item_id).not.toBe('');
  });

  it('detects a checklist item that is neither mapped nor unmapped', () => {
    expect(missingItems([], [], checklist.items.slice(0, 2))).toEqual(checklist.items.slice(0, 2).map((i) => i.id));
    expect(missingItems([], [{ item_id: checklist.items[0].id, reason: 'x' }], checklist.items.slice(0, 1))).toEqual([]);
  });

  // Step 1 (sample view) covers only the driver side. This test turns on in step 2,
  // once every view is drawn; until then the gap is listed by the test below.
  it.skip('maps every checklist item to a hotspot or the unmapped list', () => {
    expect(missingItems()).toEqual([]);
  });

  it('driver-side sample view covers every item in sections 5, 6, 7, 8, 11 and 12', () => {
    const onView = new Set(hotspots.filter((h) => h.view_id === 'combo-driver-side').flatMap((h) => h.item_ids));
    const expected = checklist.items.filter((i) => ['5', '6', '7', '8', '11', '12'].includes(i.section_id));
    expect(expected.filter((i) => !onView.has(i.id)).map((i) => i.id)).toEqual([]);
  });
});

describe('view filter by vehicle type', () => {
  it('returns the combination views for a combination', () => {
    expect(viewsFor('combination').map((v) => v.id)).toEqual(['combo-driver-side']);
  });

  it('returns no combination-only views for a straight truck', () => {
    expect(viewsFor('straight_truck').map((v) => v.id)).toEqual([]);
  });

  it('filters on the vehicle_type tag and keeps order', () => {
    const vs: AnatomyView[] = [
      { id: 'b', order: 2, title: 'B', description: '', vehicle_type: ['combination', 'straight_truck'], view_box: [0, 0, 10, 10] },
      { id: 'a', order: 1, title: 'A', description: '', vehicle_type: ['combination'], view_box: [0, 0, 10, 10] },
      { id: 'c', order: 3, title: 'C', description: '', vehicle_type: ['straight_truck'], view_box: [0, 0, 10, 10] },
    ];
    expect(viewsFor('straight_truck', vs).map((v) => v.id)).toEqual(['b', 'c']);
    expect(viewsFor('combination', vs).map((v) => v.id)).toEqual(['b', 'a']);
  });
});
