import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function NotificationModule() {
  const [items, setItems] = useState<string[]>([
    'Yeni dosya oluşturuldu.',
    'Kur bilgisi güncellendi.',
  ]);
  const [log, setLog] = useRecord<string>('notification_log', '[]');

  const addNotification = (msg: string) => {
    setItems((prev) => [msg, ...prev]);
    setLog(JSON.stringify([msg, ...JSON.parse(log)]));
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Bildirimler</h1>
      <button
        className="rounded bg-blue-700 px-4 py-2 text-white"
        onClick={() => addNotification('Yeni bildirim eklendi.')}
      >
        Bildirim Ekle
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