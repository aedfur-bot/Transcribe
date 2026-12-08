import { useCallback, useMemo, useRef, useState } from 'react';
import type { BrakeType, ItemResult, VehicleType } from '../types';
import { checklist, itemApplies, itemsById } from '../logic/checklist';
import { href } from '../router';
import { hotspotsFor, viewsFor, type Hotspot } from './data';
import { viewArt } from './views';
import { ZoomPan } from './ZoomPan';

const sectionTitle = new Map(checklist.sections.map((s) => [s.id, s.title]));
const STATUS_LABEL = { ok: 'OK', defect: 'Defect', na: 'N/A' } as const;

interface Props {
  inspectionId: string;
  vehicleType: VehicleType;
  brakeType: BrakeType;
  results: Record<string, ItemResult>;
}

export function AnatomyExplorer({ inspectionId, vehicleType, brakeType, results }: Props) {
  const available = useMemo(() => viewsFor(vehicleType), [vehicleType]);
  const [viewId, setViewId] = useState(available[0]?.id);
  const [selected, setSelected] = useState<string | null>(null);
  const wasDrag = useRef<() => boolean>(() => false);
  const panel = useRef<HTMLDivElement>(null);
  const guard = useCallback((fn: () => boolean) => (wasDrag.current = fn), []);

  const view = available.find((v) => v.id === viewId) ?? available[0];
  // Only hotspots with at least one item that applies to this vehicle and brake type.
  const spots = useMemo(
    () =>
      view
        ? hotspotsFor(view.id)
            .map((h) => ({ h, items: h.item_ids.map((id) => itemsById.get(id)!).filter((i) => i && itemApplies(i.tags, vehicleType, brakeType)) }))
            .filter((s) => s.items.length > 0)
        : [],
    [view, vehicleType, brakeType],
  );

  if (!view) return <p className="empty">No diagrams for this vehicle type yet.</p>;
  const Art = viewArt[view.id];
  const current = spots.find((s) => s.h.hotspot_id === selected);

  const choose = (h: Hotspot) => {
    setSelected(h.hotspot_id);
    requestAnimationFrame(() => panel.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }));
  };

  return (
    <div className="explorer">
      {available.length > 1 && (
        <div className="view-tabs" role="tablist" aria-label="Diagram views">
          {available.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={v.id === view.id}
              className="view-tab"
              onClick={() => {
                setViewId(v.id);
                setSelected(null);
              }}
            >
              {v.title}
            </button>
          ))}
        </div>
      )}
      <p className="muted small">{view.description} Tap a part. Pinch or use the buttons to zoom; drag to move.</p>

      <ZoomPan key={view.id} viewBox={view.view_box} label={`${view.title} diagram`} dragGuard={guard}>
        {Art && <Art />}
        <g className="hotspots">
          {spots.map(({ h, items }) => {
            const props = {
              key: h.hotspot_id,
              className: `hotspot${h.hotspot_id === selected ? ' is-selected' : ''}`,
              role: 'button',
              tabIndex: 0,
              'aria-label': h.label,
              'aria-pressed': h.hotspot_id === selected,
              'data-hotspot-id': h.hotspot_id,
              'data-section-id': h.section_id,
              'data-item-id': items.length === 1 ? items[0].id : undefined,
              'data-item-ids': items.map((i) => i.id).join(' '),
              onClick: () => {
                if (!wasDrag.current()) choose(h);
              },
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  choose(h);
                }
              },
            };
            const s = h.shape;
            if (s.type === 'rect') return <rect {...props} x={s.x} y={s.y} width={s.width} height={s.height} rx={6} />;
            if (s.type === 'circle') return <circle {...props} cx={s.cx} cy={s.cy} r={s.r} />;
            return <path {...props} d={s.d} />;
          })}
        </g>
      </ZoomPan>

      <div ref={panel} className="hotspot-panel" aria-live="polite">
        {current ? (
          <section className="card" aria-label={current.h.label}>
            <div className="muted small">Section {current.h.section_id}: {sectionTitle.get(current.h.section_id)}</div>
            <h2>{current.h.label}</h2>
            <ul className="hotspot-items">
              {current.items.map((item) => {
                const st = results[item.id]?.status;
                return (
                  <li key={item.id}>
                    <a className="hotspot-item" href={href({ name: 'checklist', id: inspectionId, focus: item.id })}>
                      <span>
                        {item.title}
                        {item.section_id !== current.h.section_id && (
                          <span className="muted small"> · {sectionTitle.get(item.section_id)}</span>
                        )}
                      </span>
                      {st ? <span className={`badge badge-st-${st}`}>{STATUS_LABEL[st]}</span> : <span className="muted small">Not checked</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          <p className="muted small hotspot-hint">Nothing selected. Tap a part of the vehicle to see what to check there.</p>
        )}
      </div>

      <details className="optional-fields">
        <summary>All parts in this view ({spots.length})</summary>
        <ul className="plain-list">
          {spots.map(({ h, items }) => (
            <li key={h.hotspot_id}>
              <button type="button" className="link-btn" onClick={() => choose(h)}>
                {h.label}
              </button>
              <span className="muted small"> — {items.length} item{items.length === 1 ? '' : 's'}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
