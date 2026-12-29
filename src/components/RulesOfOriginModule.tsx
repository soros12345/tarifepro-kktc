import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';
import { validateGtip } from '../utils/moduleUtils';

export function RulesOfOriginModule() {
  const [gtip, setGtip] = useState('');
  const [result, setResult] = useRecord<string>('rules_of_origin_result', 'null');

  const check = () => {
    const code = validateGtip(gtip);
    if (!code) {
      alert('Geçersiz GTİP kodu.');
      return;
    }
    setResult(JSON.stringify({ gtip: code, date: new Date().toISOString() }));
    alert('Menşe kuralları kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Menşe Kuralları</h1>
      <input
        className="w-full rounded border p-2"
        placeholder="GTİP kodu"
        value={gtip}
        onChange={(e) => setGtip(e.target.value)}
      />
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={check}>
        Kontrol Et (demo)
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}