import { useState } from 'react';
import { tradeModes, type TradeRequest } from '../../tradeIntake';

export function TradeIntakePanel({ onImport }: { onImport: (request: TradeRequest) => void }) {
  const [requests, setRequests] = useState<TradeRequest[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function load() {
    setError(''); setBusy(true);
    try {
      const response = await fetch('/api/trade-inbox', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Talepler alınamadı.');
      setRequests(data);
    } catch (e) { setError(e instanceof Error ? e.message : 'Talepler alınamadı.'); }
    finally { setBusy(false); }
  }
  return <details className="rounded-lg border p-4">
    <summary className="font-semibold cursor-pointer">Ticaret rehberi · uzman talepleri</summary>
    <button className="my-2 rounded border px-2 py-1 text-sm" type="button" disabled={busy} onClick={() => void load()}>Gelen talepleri getir</button>
    {error && <p role="alert" className="text-sm">{error}</p>}
    {requests?.length === 0 && <p className="text-sm">Henüz inceleme talebi yok.</p>}
    <ul className="divide-y">
      {requests?.map((entry) => <li className="space-y-1 py-2 text-sm" key={entry.id}>
        <p><strong>{tradeModes[entry.estimate.mode]} · {entry.estimate.country || 'Ülke belirtilmedi'}</strong> · {entry.estimate.lines.length} kalem</p>
        <p>{entry.created_at.slice(0, 10)} · {entry.email} · {entry.id.slice(0, 8)}</p>
        <p>{entry.message}</p>
        <p>{entry.estimate.lines.slice(0, 4).map((line) => line.description).join(' · ')}</p>
        <button type="button" className="rounded border px-2 py-1" onClick={() => onImport(entry)}>Ortak dosya taslağına aktar</button>
      </li>)}
    </ul>
  </details>;
}
