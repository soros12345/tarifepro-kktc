import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function RiskAuditModule() {
  const [score, setScore] = useState(0);
  const [history, setHistory] = useRecord<string>('risk_audit_history', '[]');

  const record = () => {
    const list = JSON.parse(history);
    list.unshift({ score, date: new Date().toISOString() });
    setHistory(JSON.stringify(list));
    alert('Risk kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Risk & Denetim</h1>
      <label className="flex flex-col gap-1 max-w-xs">
        <span>Risk Skoru (0-100)</span>
        <input type="number" className="rounded border p-2" value={score} onChange={(e) => setScore(Number(e.target.value))} />
      </label>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={record}>
        Kaydet
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}