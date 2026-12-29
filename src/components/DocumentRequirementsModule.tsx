import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';
import { validateGtip } from '../utils/moduleUtils';

export function DocumentRequirementsModule() {
  const [gtip, setGtip] = useState('');
  const [history, setHistory] = useRecord<string>('document_requirements_history', '[]');

  const check = () => {
    const code = validateGtip(gtip);
    if (!code) {
      alert('Geçersiz GTİP kodu.');
      return;
    }
    const list = JSON.parse(history);
    list.unshift({ gtip: code, date: new Date().toISOString() });
    setHistory(JSON.stringify(list));
    alert('Belge listesi kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Belge Gereksinimleri</h1>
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