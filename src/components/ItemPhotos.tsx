import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { addPhoto, db, deletePhoto } from '../db';
import { downscaleImage, MAX_PHOTOS_PER_ITEM } from '../logic/image';

export function ItemPhotos({ inspectionId, itemId }: { inspectionId: string; itemId: string }) {
  const photos = useLiveQuery(
    () => db.photos.where('[inspectionId+itemId]').equals([inspectionId, itemId]).sortBy('createdAt'),
    [inspectionId, itemId],
  );
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState<string | null>(null);

  const urls = useMemo(() => new Map((photos ?? []).map((p) => [p.id, URL.createObjectURL(p.blob)])), [photos]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const count = photos?.length ?? 0;
  const full = count >= MAX_PHOTOS_PER_ITEM;

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError('');
    setBusy(true);
    try {
      const room = MAX_PHOTOS_PER_ITEM - count;
      for (const file of Array.from(files).slice(0, room)) {
        const { blob, width, height } = await downscaleImage(file);
        await addPhoto({ inspectionId, itemId, blob, width, height });
      }
      if (files.length > room) setError(`Only ${MAX_PHOTOS_PER_ITEM} photos per item. Extra photos were not added.`);
    } catch {
      setError('Could not read that photo. Try again.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className="photos">
      <div className="photo-row">
        {photos?.map((p, n) => (
          <button key={p.id} type="button" className="thumb" onClick={() => setViewing(p.id)} aria-label={`View photo ${n + 1}`}>
            <img src={urls.get(p.id)} alt="" />
          </button>
        ))}
        {!full && (
          <label className={`btn btn-secondary photo-add ${busy ? 'is-busy' : ''}`}>
            {busy ? 'Saving…' : `📷 Add photo (${count}/${MAX_PHOTOS_PER_ITEM})`}
            <input
              ref={input}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              disabled={busy}
              onChange={(e) => void onFiles(e.target.files)}
            />
          </label>
        )}
      </div>
      {error && <p className="error">{error}</p>}
      {viewing && urls.get(viewing) && (
        <div className="viewer" role="dialog" aria-modal="true" aria-label="Photo">
          <img src={urls.get(viewing)} alt="Inspection photo" />
          <div className="viewer-actions">
            <button
              type="button"
              className="btn btn-danger"
              onClick={async () => {
                if (confirm('Delete this photo?')) {
                  await deletePhoto(viewing);
                  setViewing(null);
                }
              }}
            >
              Delete photo
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setViewing(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
