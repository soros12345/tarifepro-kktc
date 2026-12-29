import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function TariffUpdatesModule() {
  const [note, setNote] = useState('');
  const [updates, setUpdates] = useRecord<string>('tariff_updates', '[]');

  const add = () => {
    if (!note.trim()) return;
    const list = JSON.parse(updates);
    list.unshift({ note, date: new Date().toISOString() });
    setUpdates(JSON.stringify(list));
    setNote('');
    alert('Güncelleme kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Güncel Tarife</h1>
      <label className="flex flex-col gap-1 max-w-lg">
        <span>Güncelleme notu</span>
        <input className="rounded border p-2" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={add}>
        Ekle (demo)
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}