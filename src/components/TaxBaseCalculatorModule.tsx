import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';
import { validatePositiveNumber } from '../utils/moduleUtils';

export function TaxBaseCalculatorModule() {
  const [cif, setCif] = useState(0);
  const [gv, setGv] = useState(0);
  const [history, setHistory] = useRecord<string>('tax_base_history', '[]');
  const base = validatePositiveNumber(cif) + validatePositiveNumber(gv);

  const save = () => {
    const list = JSON.parse(history);
    list.unshift({ cif, gv, base, date: new Date().toISOString() });
    setHistory(JSON.stringify(list));
    alert('Matrah kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">KDV & Vergi Matrahı</h1>
      <div className="grid gap-3 md:grid-cols-2 max-w-xl">
        <label className="flex flex-col gap-1">
          <span>CIF (TRY)</span>
          <input type="number" className="rounded border p-2" value={cif} onChange={(e) => setCif(Number(e.target.value))} />
        </label>
        <label className="flex flex-col gap-1">
          <span>Gümrük Vergisi (TRY)</span>
          <input type="number" className="rounded border p-2" value={gv} onChange={(e) => setGv(Number(e.target.value))} />
        </label>
      </div>
      <p className="font-semibold">Matrah: {base.toFixed(2)} TRY</p>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={save}>
        Kaydet
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}