import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function LegislationArchiveModule() {
  const [query, setQuery] = useState('');
  const [archived, setArchived] = useRecord<string>('legislation_archive', '[]');

  const search = () => {
    if (!query.trim()) return;
    const list = JSON.parse(archived);
    list.unshift({ query, date: new Date().toISOString() });
    setArchived(JSON.stringify(list));
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Mevzuat Arşivi</h1>
      <input
        className="w-full rounded border p-2"
        placeholder="Mevzuat başlığı"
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