import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Header } from '../components/Header';
import { AnatomyExplorer } from '../anatomy/AnatomyExplorer';
import { href } from '../router';

export default function AnatomyScreen({ id }: { id: string }) {
  const inspection = useLiveQuery(() => db.inspections.get(id), [id], null);
  if (inspection === null) return <main className="page"><p className="muted">Loading…</p></main>;
  return (
    <>
      <Header title="Vehicle diagram" back={href({ name: 'checklist', id })} />
      <main className="page">
        {inspection ? (
          <AnatomyExplorer
            inspectionId={id}
            vehicleType={inspection.vehicleType}
            brakeType={inspection.brakeType}
            results={inspection.results}
          />
        ) : (
          <p className="empty">Inspection not found.</p>
        )}
      </main>
    </>
  );
}
