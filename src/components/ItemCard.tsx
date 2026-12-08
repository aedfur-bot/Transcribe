import { useEffect, useState } from 'react';
import type { ChecklistItem, ItemResult, ItemStatus } from '../types';
import { saveItemResult } from '../db';
import { isOutOfService, isResultComplete } from '../logic/summary';
import { useDebouncedSave } from './useDebouncedSave';
import { ItemPhotos } from './ItemPhotos';

const STATUS: { value: ItemStatus; label: string }[] = [
  { value: 'ok', label: 'OK' },
  { value: 'defect', label: 'Defect' },
  { value: 'na', label: 'N/A' },
];

export function ItemCard({ inspectionId, item, result }: { inspectionId: string; item: ChecklistItem; result?: ItemResult }) {
  const status = result?.status ?? null;
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(result?.notes ?? '');
  const [naReason, setNaReason] = useState(result?.naReason ?? '');

  // Keep local text in sync if the stored value changes elsewhere (e.g. another tab).
  useEffect(() => setNotes((n) => (document.activeElement?.id === `notes-${item.id}` ? n : result?.notes ?? '')), [result?.notes, item.id]);
  useEffect(() => setNaReason((n) => (document.activeElement?.id === `na-${item.id}` ? n : result?.naReason ?? '')), [result?.naReason, item.id]);

  const notesSave = useDebouncedSave<string>((v) => void saveItemResult(inspectionId, item.id, { notes: v }));
  const naSave = useDebouncedSave<string>((v) => void saveItemResult(inspectionId, item.id, { naReason: v }));

  const setStatus = (s: ItemStatus) => {
    notesSave.flush();
    naSave.flush();
    void saveItemResult(inspectionId, item.id, { status: status === s ? null : s });
  };

  const oos = isOutOfService(item, result);
  const complete = isResultComplete(result);

  return (
    <article id={`item-${item.id}`} className={`item status-${status ?? 'none'} ${complete ? 'is-complete' : ''}`}>
      <div className="item-head">
        <h3>{item.title}</h3>
        {item.safety_critical && <span className="badge badge-critical" title="A defect here puts the vehicle out of service">Safety critical</span>}
      </div>
      <div className="item-meta">
        <span className="ref">Manual: {item.manual_ref}</span>
      </div>
      <button type="button" className="link-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? '▾ Hide what to check' : '▸ What to check'}
      </button>
      {open && <p className="what">{item.what_to_check}</p>}
      {item.verify && (
        <div className="verify" role="note">
          <strong>Verify against official test standard.</strong> {item.verify_note}
        </div>
      )}

      <div className="status-group" role="group" aria-label={`Status for ${item.title}`}>
        {STATUS.map((s) => (
          <button
            key={s.value}
            type="button"
            className={`status-btn status-btn-${s.value}`}
            aria-pressed={status === s.value}
            onClick={() => setStatus(s.value)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {oos && (
        <div className="oos" role="alert">
          <strong>Out of service.</strong> A defect on this item means the vehicle must not be operated until it is repaired. You can keep inspecting; the summary will list it.
        </div>
      )}

      {status === 'na' && (
        <div className="field">
          <label htmlFor={`na-${item.id}`}>
            Reason not applicable<span className="req"> (required)</span>
          </label>
          <input
            id={`na-${item.id}`}
            type="text"
            value={naReason}
            maxLength={200}
            placeholder="e.g. Not equipped"
            aria-invalid={!naReason.trim() || undefined}
            onChange={(e) => {
              setNaReason(e.target.value);
              naSave.schedule(e.target.value);
            }}
            onBlur={naSave.flush}
          />
        </div>
      )}

      {status !== null && status !== 'na' && (
        <div className="field">
          <label htmlFor={`notes-${item.id}`}>
            Notes{status === 'defect' ? <span className="req"> (required for a defect)</span> : <span className="muted"> (optional)</span>}
          </label>
          <textarea
            id={`notes-${item.id}`}
            rows={2}
            value={notes}
            placeholder={status === 'defect' ? 'Describe the defect and where it is' : ''}
            aria-invalid={(status === 'defect' && !notes.trim()) || undefined}
            onChange={(e) => {
              setNotes(e.target.value);
              notesSave.schedule(e.target.value);
            }}
            onBlur={notesSave.flush}
          />
        </div>
      )}

      {status !== null && status !== 'na' && <ItemPhotos inspectionId={inspectionId} itemId={item.id} />}
    </article>
  );
}
