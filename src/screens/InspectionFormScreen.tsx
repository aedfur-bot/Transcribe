import { useEffect, useState } from 'react';
import { createInspection, db, getInspectorName, updateInspectionDetails } from '../db';
import { Header } from '../components/Header';
import { InspectionForm } from '../components/InspectionForm';
import { href, navigate } from '../router';
import { nowLocalInput, type InspectionFormValues } from '../logic/validation';

const blank = (): InspectionFormValues => ({
  dateTime: nowLocalInput(),
  location: '',
  inspector: '',
  carrier: '',
  vin: '',
  unitNumber: '',
  odometer: '',
  vehicleType: 'combination',
  brakeType: 'air',
});

/** New inspection (no id) or edit details of an existing one. */
export default function InspectionFormScreen({ id }: { id?: string }) {
  const [initial, setInitial] = useState<InspectionFormValues | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      if (id) {
        const i = await db.inspections.get(id);
        if (!live) return;
        if (!i) return setMissing(true);
        setInitial({
          dateTime: i.dateTime,
          location: i.location,
          inspector: i.inspector,
          carrier: i.carrier,
          vin: i.vin,
          unitNumber: i.unitNumber,
          odometer: i.odometer,
          vehicleType: i.vehicleType,
          brakeType: i.brakeType,
        });
      } else {
        const name = await getInspectorName();
        if (live) setInitial({ ...blank(), inspector: name });
      }
    })();
    return () => {
      live = false;
    };
  }, [id]);

  const back = id ? href({ name: 'checklist', id }) : href({ name: 'home' });

  return (
    <>
      <Header title={id ? 'Inspection details' : 'New inspection'} back={back} />
      <main className="page">
        {missing && <p className="empty">Inspection not found.</p>}
        {initial && (
          <InspectionForm
            initial={initial}
            submitLabel={id ? 'Save details' : 'Start inspection'}
            typeChangeNote={
              id ? 'Changing vehicle or brake type changes which items are shown. Answers to hidden items are kept but not counted.' : undefined
            }
            onSubmit={async (v) => {
              if (id) {
                await updateInspectionDetails(id, v);
                navigate({ name: 'checklist', id }, true);
              } else {
                const newId = await createInspection(v);
                navigate({ name: 'checklist', id: newId }, true);
              }
            }}
          />
        )}
      </main>
    </>
  );
}
