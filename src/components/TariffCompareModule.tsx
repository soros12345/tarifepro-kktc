import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function TariffCompareModule() {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [history, setHistory] = useRecord<string>('tariff_compare_history', '[]');

  const compare = () => {
    if (!a.trim() || !b.trim()) return;
    const list = JSON.parse(history);
    list.unshift({ a, b, date: new Date().toISOString() });
    setHistory(JSON.stringify(list));
    alert('Karşılaştırma kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Tarife Karşılaştırma</h1>
      <div className="grid gap-3 md:grid-cols-2">
        <input className="rounded border p-2" placeholder="Tarife A" value={a} onChange={(e) => setA(e.target.value)} />
        <input className="rounded border p-2" placeholder="Tarife B" value={b} onChange={(e) => setB(e.target.value)} />
      </div>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={compare}>
        Karşılaştır (demo)
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}