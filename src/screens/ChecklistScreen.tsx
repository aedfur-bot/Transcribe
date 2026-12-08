import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Header } from '../components/Header';
import { ItemCard } from '../components/ItemCard';
import { filterChecklist, VEHICLE_LABELS, BRAKE_LABELS } from '../logic/checklist';
import { sectionProgress, summarize } from '../logic/summary';
import { href } from '../router';
import { viewsFor } from '../anatomy/data';

export default function ChecklistScreen({ id, focus }: { id: string; focus?: string }) {
  const inspection = useLiveQuery(() => db.inspections.get(id), [id], null);
  const groups = useMemo(
    () => (inspection ? filterChecklist(inspection.vehicleType, inspection.brakeType) : []),
    [inspection?.vehicleType, inspection?.brakeType],
  );
  const [openSections, setOpenSections] = useState<Set<string> | null>(null);

  // On first load, open the section containing the focused item, or the first unfinished section.
  useEffect(() => {
    if (!inspection || openSections) return;
    const focusSection = focus ? groups.find((g) => g.items.some((i) => i.id === focus)) : undefined;
    const firstOpen =
      focusSection ?? groups.find((g) => { const p = sectionProgress(g.items, inspection.results); return p.done < p.total; }) ?? groups[0];
    setOpenSections(new Set(firstOpen ? [firstOpen.section.id] : []));
  }, [inspection, groups, focus, openSections]);

  useEffect(() => {
    if (focus && openSections) document.getElementById(`item-${focus}`)?.scrollIntoView({ block: 'start' });
  }, [focus, openSections]);

  if (inspection === null) return <Loading />;
  if (inspection === undefined)
    return (
      <>
        <Header title="Inspection" back={href({ name: 'home' })} />
        <main className="page"><p className="empty">Inspection not found.</p></main>
      </>
    );

  const summary = summarize(inspection);
  const done = summary.total - summary.incomplete.length;
  const toggle = (sid: string) =>
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(sid)) next.delete(sid);
      else next.add(sid);
      return next;
    });

  return (
    <>
      <Header
        title={inspection.unitNumber ? `Unit ${inspection.unitNumber}` : 'Inspection'}
        back={href({ name: 'home' })}
        right={<a className="icon-btn" href={href({ name: 'edit', id })} aria-label="Edit inspection details">✎</a>}
      />
      <main className="page checklist">
        <div className="overview">
          <div className="muted small">
            {inspection.location} · {VEHICLE_LABELS[inspection.vehicleType]} · {BRAKE_LABELS[inspection.brakeType]} brakes
          </div>
          <Progress done={done} total={summary.total} label="Overall progress" />
          {summary.outOfService.length > 0 && (
            <div className="oos" role="status">
              <strong>Out of service:</strong> {summary.outOfService.length} safety-critical defect{summary.outOfService.length === 1 ? '' : 's'} recorded.
            </div>
          )}
          <p className="muted small saved-note">Changes save automatically on this device.</p>
          {viewsFor(inspection.vehicleType).length > 0 && (
            <a className="btn btn-secondary btn-block" href={href({ name: 'diagram', id })}>
              Find items on the vehicle diagram
            </a>
          )}
        </div>

        {groups.map(({ section, items }) => {
          const p = sectionProgress(items, inspection.results);
          const isOpen = openSections?.has(section.id) ?? false;
          const defects = items.filter((i) => inspection.results[i.id]?.status === 'defect').length;
          return (
            <section key={section.id} className="section">
              <button
                type="button"
                className={`section-head ${p.done === p.total ? 'is-done' : ''}`}
                aria-expanded={isOpen}
                aria-controls={`sec-${section.id}`}
                onClick={() => toggle(section.id)}
              >
                <span className="section-title">
                  <span className="section-num">{section.order}</span> {section.title}
                </span>
                <span className="section-stats">
                  {defects > 0 && <span className="badge badge-defect">{defects} defect{defects === 1 ? '' : 's'}</span>}
                  <span className="count">{p.done}/{p.total}</span>
                </span>
                <span className="mini-bar" aria-hidden="true">
                  <span style={{ width: `${(p.done / p.total) * 100}%` }} />
                </span>
              </button>
              {isOpen && (
                <div id={`sec-${section.id}`} className="section-body">
                  {items.map((item) => (
                    <ItemCard key={item.id} inspectionId={id} item={item} result={inspection.results[item.id]} />
                  ))}
                </div>
              )}
            </section>
          );
        })}

        <a className="btn btn-primary btn-block sticky-bottom" href={href({ name: 'summary', id })}>
          Review summary ({done}/{summary.total})
        </a>
      </main>
    </>
  );
}

function Progress({ done, total, label }: { done: number; total: number; label: string }) {
  return (
    <div className="progress">
      <div className="progress-text">
        <span>{label}</span>
        <span>{done} of {total}</span>
      </div>
      <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
    </div>
  );
}

function Loading() {
  return <main className="page"><p className="muted">Loading…</p></main>;
}
