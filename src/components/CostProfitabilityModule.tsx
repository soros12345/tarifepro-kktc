import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';
import { validatePositiveNumber } from '../utils/moduleUtils';

export function CostProfitabilityModule() {
  const [cost, setCost] = useState(0);
  const [price, setPrice] = useState(0);
  const [history, setHistory] = useRecord<string>('cost_profit_history', '[]');
  const profit = validatePositiveNumber(price) - validatePositiveNumber(cost);

  const save = () => {
    const list = JSON.parse(history);
    list.unshift({ cost, price, profit, date: new Date().toISOString() });
    setHistory(JSON.stringify(list));
    alert('Kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Maliyet & Karlılık</h1>
      <div className="grid gap-3 md:grid-cols-2 max-w-xl">
        <label className="flex flex-col gap-1">
          <span>Maliyet (TRY)</span>
          <input type="number" className="rounded border p-2" value={cost} onChange={(e) => setCost(Number(e.target.value))} />
        </label>
        <label className="flex flex-col gap-1">
          <span>Satış Fiyatı (TRY)</span>
          <input type="number" className="rounded border p-2" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
        </label>
      </div>
      <p className="font-semibold">Kâr: {profit.toFixed(2)} TRY</p>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={save}>
        Kaydet
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}