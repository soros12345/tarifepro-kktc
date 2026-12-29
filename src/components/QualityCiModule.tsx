import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function QualityCiModule() {
  const [status, setStatus] = useState('PASS');
  const [log, setLog] = useRecord<string>('quality_ci_log', '[]');

  const record = () => {
    const list = JSON.parse(log);
    list.unshift({ status, date: new Date().toISOString() });
    setLog(JSON.stringify(list));
    alert('Kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Test & Kalite</h1>
      <select className="rounded border p-2" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option>PASS</option>
        <option>FAIL</option>
        <option>SKIP</option>
      </select>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={record}>
        Kaydet
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}