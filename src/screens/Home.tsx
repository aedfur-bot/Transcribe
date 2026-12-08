import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteInspection } from '../db';
import { Header } from '../components/Header';
import { href } from '../router';
import { formatDateTime } from '../format';

export default function Home() {
  const inspections = useLiveQuery(() => db.inspections.orderBy('createdAt').reverse().toArray(), []);

  return (
    <>
      <Header title="Pre-Trip Inspections" />
      <main className="page">
        <a className="btn btn-primary btn-block" href={href({ name: 'new' })}>
          + Start new inspection
        </a>

        {inspections === undefined ? null : inspections.length === 0 ? (
          <p className="empty">No inspections yet. Start one above. Everything is saved on this device only.</p>
        ) : (
          <ul className="inspection-list" aria-label="Inspections">
            {inspections.map((i) => (
              <li key={i.id} className="inspection-row">
                <a
                  className="inspection-link"
                  href={href(i.status === 'complete' ? { name: 'summary', id: i.id } : { name: 'checklist', id: i.id })}
                >
                  <div className="row-top">
                    <strong>{formatDateTime(i.dateTime)}</strong>
                    <span className={`badge ${i.status === 'complete' ? 'badge-ok' : 'badge-progress'}`}>
                      {i.status === 'complete' ? 'Complete' : 'In progress'}
                    </span>
                  </div>
                  <div className="row-sub">{i.location}</div>
                  <div className="row-sub muted">Unit {i.unitNumber || '—'}</div>
                </a>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Delete inspection at ${i.location}`}
                  onClick={() => {
                    if (confirm('Delete this inspection and its photos? This cannot be undone.')) void deleteInspection(i.id);
                  }}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
