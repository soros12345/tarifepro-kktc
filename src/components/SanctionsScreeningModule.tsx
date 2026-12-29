import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function SanctionsScreeningModule() {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useRecord<string>('sanctions_hits', '[]');

  const scan = () => {
    if (!query.trim()) return;
    const list = JSON.parse(hits);
    list.unshift({ query, date: new Date().toISOString() });
    setHits(JSON.stringify(list));
    alert('Tarama tamamlandı (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Yaptırım Taraması</h1>
      <input
        className="w-full rounded border p-2"
        placeholder="Firma / kişi adı"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={scan}>
        Tara (demo)
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}