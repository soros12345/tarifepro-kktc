import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';
import { validatePositiveNumber } from '../utils/moduleUtils';

export function FxRateCenterModule() {
  const [rate, setRate] = useState(42.1234);
  const [rates, setRates] = useRecord<string>('fx_rate_history', '[]');

  const save = () => {
    const r = validatePositiveNumber(rate);
    if (r <= 0) return;
    const list = JSON.parse(rates);
    list.unshift({ rate: r, date: new Date().toISOString() });
    setRates(JSON.stringify(list));
    alert('Kur kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Kur & Döviz Merkezi</h1>
      <label className="flex flex-col gap-1 max-w-xs">
        <span>EUR/TRY kuru</span>
        <input type="number" className="rounded border p-2" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
      </label>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={save}>
        Kaydet
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}