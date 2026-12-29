import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function AlertCenterModule() {
  const [items, setItems] = useState<string[]>([
    'Eksik belge: Fatura',
    'Süre uyarısı: 3 gün kaldı',
  ]);
  const [log, setLog] = useRecord<string>('alert_center_log', '[]');

  const addAlert = (msg: string) => {
    setItems((prev) => [msg, ...prev]);
    const list = JSON.parse(log);
    list.unshift({ msg, date: new Date().toISOString() });
    setLog(JSON.stringify(list));
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Uyarı & Bildirim</h1>
      <button
        className="rounded bg-blue-700 px-4 py-2 text-white"
        onClick={() => addAlert('Yeni uyarı eklendi.')}
      >
        Uyarı Ekle
      </button>
      <ul className="space-y-2">
        {items.map((t, i) => (
          <li key={i} className="rounded border p-3">{t}</li>
        ))}
      </ul>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}