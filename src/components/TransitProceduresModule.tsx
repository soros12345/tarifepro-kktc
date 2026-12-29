import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function TransitProceduresModule() {
  const [ref, setRef] = useState('');
  const [trips, setTrips] = useRecord<string>('transit_trips', '[]');

  const addTrip = () => {
    if (!ref.trim()) return;
    const list = JSON.parse(trips);
    list.unshift({ ref, date: new Date().toISOString() });
    setTrips(JSON.stringify(list));
    setRef('');
    alert('Transit kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Transit (T1/T2) Takip</h1>
      <label className="flex flex-col gap-1 max-w-md">
        <span>Transit referans no</span>
        <input className="rounded border p-2" value={ref} onChange={(e) => setRef(e.target.value)} />
      </label>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={addTrip}>
        Kaydet
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}