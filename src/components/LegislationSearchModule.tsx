import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function LegislationSearchModule() {
  const [query, setQuery] = useState('');
  const [history, setHistory] = useRecord<string>('legislation_search_history', '[]');

  const search = () => {
    if (!query.trim()) return;
    const list = JSON.parse(history);
    list.unshift({ query, date: new Date().toISOString() });
    setHistory(JSON.stringify(list));
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Mevzuat Arama</h1>
      <input
        className="w-full rounded border p-2"
        placeholder="Anahtar kelime"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={search}>
        Ara (demo)
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}