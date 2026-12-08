import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { completeInspection, db } from '../db';
import { Header } from '../components/Header';
import { summarize, type DefectEntry } from '../logic/summary';
import { BRAKE_LABELS, VEHICLE_LABELS, checklist } from '../logic/checklist';
import { href, navigate } from '../router';
import type { ChecklistItem } from '../types';
import { formatDateTime } from '../format';

const sectionTitle = new Map(checklist.sections.map((s) => [s.id, s.title]));

/** Group items by section, keeping checklist order. */
function groupBySection(items: ChecklistItem[]): { sectionId: string; items: ChecklistItem[] }[] {
  const groups = new Map<string, ChecklistItem[]>();
  for (const i of items) groups.set(i.section_id, [...(groups.get(i.section_id) ?? []), i]);
  return [...groups].map(([sectionId, list]) => ({ sectionId, items: list }));
}

export default function SummaryScreen({ id }: { id: string }) {
  const inspection = useLiveQuery(() => db.inspections.get(id), [id], null);
  const photoCounts = useLiveQuery(async () => {
    const counts: Record<string, number> = {};
    await db.photos.where('inspectionId').equals(id).each((p) => {
      counts[p.itemId] = (counts[p.itemId] ?? 0) + 1;
    });
    return counts;
  }, [id]);
  const [signature, setSignature] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (inspection) setSignature((s) => s || inspection.signature?.name || '');
  }, [inspection]);

  if (inspection === null) return <main className="page"><p className="muted">Loading…</p></main>;
  if (inspection === undefined)
    return (
      <>
        <Header title="Summary" back={href({ name: 'home' })} />
        <main className="page"><p className="empty">Inspection not found.</p></main>
      </>
    );

  const s = summarize(inspection, photoCounts ?? {});
  const complete = inspection.status === 'complete';

  return (
    <>
      <Header title="Summary" back={href({ name: 'checklist', id })} />
      <main className="page summary">
        <Verdict verdict={s.verdict} incomplete={s.incomplete.length} />

        <dl className="facts">
          <Fact k="Date and time" v={formatDateTime(inspection.dateTime)} />
          <Fact k="Location" v={inspection.location} />
          <Fact k="Inspector" v={inspection.inspector} />
          <Fact k="Carrier" v={inspection.carrier} />
          <Fact k="VIN" v={inspection.vin} />
          <Fact k="Unit or trailer" v={inspection.unitNumber} />
          <Fact k="Odometer" v={inspection.odometer} />
          <Fact k="Vehicle type" v={VEHICLE_LABELS[inspection.vehicleType]} />
          <Fact k="Brake type" v={BRAKE_LABELS[inspection.brakeType]} />
          <Fact k="Result" v={s.pass ? 'Pass' : s.verdict === 'incomplete' ? 'Not finished' : 'Fail'} />
        </dl>

        <p className="counts">
          {s.ok} OK · {s.defects.length} defect{s.defects.length === 1 ? '' : 's'} · {s.na} N/A · {s.incomplete.length} not finished · {s.total} items
        </p>

        {s.outOfService.length > 0 && (
          <DefectList title="Out of service (safety-critical defects)" entries={s.outOfService} id={id} critical />
        )}
        {s.defects.some((d) => !d.outOfService) && (
          <DefectList title="Other defects" entries={s.defects.filter((d) => !d.outOfService)} id={id} />
        )}

        {s.incomplete.length > 0 && (
          <section className="card">
            <h2>Not finished ({s.incomplete.length})</h2>
            <ul className="plain-list">
              {groupBySection(s.incomplete).map(({ sectionId, items }) => (
                <li key={sectionId}>
                  <a href={href({ name: 'checklist', id, focus: items[0].id })}>{sectionTitle.get(sectionId)}</a>
                  <span className="muted small"> — {items.length} item{items.length === 1 ? '' : 's'}{items.length <= 3 ? `: ${items.map((i) => i.title).join(', ')}` : ''}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="card">
          <h2>Inspector signature</h2>
          <p className="muted small">Placeholder: type your name. Drawn signature capture comes in stage 3.</p>
          <div className="field">
            <label htmlFor="signature">Signed by</label>
            <input id="signature" type="text" value={signature} onChange={(e) => setSignature(e.target.value)} autoComplete="name" />
          </div>
          {complete ? (
            <p className="ok-text">
              Completed {inspection.completedAt ? new Date(inspection.completedAt).toLocaleString() : ''}
              {inspection.signature ? ` · signed by ${inspection.signature.name}` : ''}
            </p>
          ) : null}
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={s.incomplete.length > 0}
            onClick={async () => {
              const okDone = await completeInspection(id, signature);
              setMessage(okDone ? 'Inspection marked complete.' : 'Finish every item first.');
              if (okDone) navigate({ name: 'home' });
            }}
          >
            {complete ? 'Update and close' : 'Complete inspection'}
          </button>
          {s.incomplete.length > 0 && <p className="muted small">Finish every item to complete the inspection.</p>}
          {message && <p role="status">{message}</p>}
        </section>

        <button type="button" className="btn btn-secondary btn-block" disabled>
          Export PDF (coming in stage 3)
        </button>
      </main>
    </>
  );
}

function Verdict({ verdict, incomplete }: { verdict: ReturnType<typeof summarize>['verdict']; incomplete: number }) {
  switch (verdict) {
    case 'safe':
      return <div className="verdict verdict-safe" role="status">✓ Vehicle safe to operate</div>;
    case 'out_of_service':
      return <div className="verdict verdict-oos" role="status">⛔ Out of service — do not operate</div>;
    case 'defects':
      return <div className="verdict verdict-defects" role="status">⚠ Defects found — repair before operating</div>;
    case 'incomplete':
      return <div className="verdict verdict-incomplete" role="status">Inspection not finished: {incomplete} item{incomplete === 1 ? '' : 's'} left</div>;
  }
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="fact">
      <dt>{k}</dt>
      <dd>{v || '—'}</dd>
    </div>
  );
}

function DefectList({ title, entries, id, critical }: { title: string; entries: DefectEntry[]; id: string; critical?: boolean }) {
  return (
    <section className={`card ${critical ? 'card-critical' : ''}`}>
      <h2>{title}</h2>
      <ul className="defect-list">
        {entries.map((d) => (
          <li key={d.item.id}>
            <a href={href({ name: 'checklist', id, focus: d.item.id })}>
              <strong>{d.item.title}</strong>
            </a>
            <div className="muted small">{sectionTitle.get(d.item.section_id)} · {d.item.manual_ref}</div>
            <p className="defect-notes">{d.notes || <em>No notes</em>}</p>
            <div className="small">{d.photoCount} photo{d.photoCount === 1 ? '' : 's'}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}
