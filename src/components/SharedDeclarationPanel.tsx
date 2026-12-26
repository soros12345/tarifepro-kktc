import { tradeModes, type TradeRequest } from '../../tradeIntake';
import { VehicleWorkspacePanel } from './VehicleWorkspacePanel';
import { useState } from 'react';
import type { DeclarationDocCategory, DeclarationHeaderData, DeclarationLineItem } from '../types/tariff';
import type { Assessment } from './TahakkukPanel';

type Snapshot = {
  company: string;
  reference: string;
  header: DeclarationHeaderData;
  lines: DeclarationLineItem[];
  documents: DeclarationDocCategory[];
  assessment?: Assessment;
  tradeRequest?: Pick<TradeRequest, 'id' | 'estimate'>;
};

type SharedFile = {
  id: string;
  company: string;
  reference: string;
  reviewer_email: string;
  review_note: string;
  revision: number;
  editable: number;
};

const endpoint = '/api/shared-declarations';

export function SharedDeclarationPanel({ snapshot, onLoad }: { snapshot: Snapshot; onLoad: (data: Snapshot, id: string) => void }) {
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [selected, setSelected] = useState<SharedFile>();
  const [fileReference, setFileReference] = useState('');
  const [reviewer, setReviewer] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function request<T>(id?: string, method = 'GET', body?: object): Promise<T> {
    const response = await fetch(endpoint + (id ? '?' + new URLSearchParams({ id }) : ''), {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body && JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Ortak dosya işlemi tamamlanamadı.');
    return data;
  }

  async function run(action: () => Promise<void>) {
    setMessage('');
    setBusy(true);
    try { await action(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'İşlem tamamlanamadı.'); }
    finally { setBusy(false); }
  }

  async function open(id: string, load: boolean) {
    const file = await request<SharedFile & { snapshot: Snapshot }>(id);
    setSelected(file);
    setReviewer(file.reviewer_email);
    setFileReference(file.reference);
    setNote(file.review_note);
    if (load) onLoad(file.snapshot,id);
  }

  async function save(update: boolean) {
    if (reviewer.trim() && !window.confirm('Bu dosya özetini belirtilen inceleyiciyle paylaşmak istiyor musunuz?')) return;
    const data = await request<{ id: string }>(update ? selected?.id : undefined, update ? 'PUT' : 'POST', {
      snapshot: { ...snapshot, reference: fileReference.trim() || snapshot.reference || (snapshot.tradeRequest ? 'Talep ' + snapshot.tradeRequest.id.slice(0, 8) : '') },
      reviewer,
      revision: update ? selected?.revision : undefined,
    });
    await open(data.id, false);
    setFiles(await request<SharedFile[]>());
    setMessage('Ortak dosya kaydedildi.');
  }

  return <section className="space-y-3 rounded-lg border border-slate-300 p-4 dark:border-slate-700">
    <h2 className="font-semibold">Firma ortak dosyası</h2>
    <p className="text-xs">Beyanname, tahakkuk ve belge türü listesi buluta kaydedilir. Firma adı ve dosya referansıyla işe beyan kalemi eklemeden başlayabilirsiniz. İnceleyici, Site erişimi verilmiş ChatGPT hesabıyla dosyayı açabilir.</p>
    {snapshot.tradeRequest && <div className="rounded border p-2 text-xs">
      <p><strong>Rehberden gelen işlem</strong> · {tradeModes[snapshot.tradeRequest.estimate.mode]} · {snapshot.tradeRequest.estimate.country || 'Ülke belirtilmedi'} · {snapshot.tradeRequest.id.slice(0, 8)}</p>
      <ul>{snapshot.tradeRequest.estimate.lines.map((line, index) =>
        <li key={index}>{line.description} · {line.gtip || 'GTİP teyit bekliyor'} · {line.quantity} {line.unit}
          {line.amount !== undefined && ' · Ön hesap: ' + line.amount + ' ' + snapshot.tradeRequest?.estimate.currency}</li>)}</ul>
    </div>}
    <div className="flex flex-wrap items-center gap-2">
      <label className="text-xs">Ortak dosya referansı
        <input className="ml-2 rounded border p-1" maxLength={100} placeholder={snapshot.reference || 'Ör. sevkiyat numarası'} value={fileReference}
          onChange={(e) => setFileReference(e.target.value)} />
      </label>
      <label className="text-xs">İnceleyici e-postası
        <input className="ml-2 rounded border p-1" type="email" value={reviewer} onChange={(e) => setReviewer(e.target.value)} />
      </label>
      <button type="button" className="rounded border px-2 py-1" disabled={busy} onClick={() => void run(() => save(false))}>Yeni ortak dosya kaydet</button>
      {selected?.editable === 1 && <button type="button" className="rounded border px-2 py-1" disabled={busy}
        onClick={() => void run(() => save(true))}>Seçili dosyayı güncelle</button>}
      <button type="button" className="rounded border px-2 py-1" disabled={busy}
        onClick={() => void run(async () => {
          const list = await request<SharedFile[]>();
          setFiles(list);
          setMessage(list.length ? 'Ortak dosyalar yüklendi.' : 'Henüz ortak dosya yok.');
        })}>Ortak dosyaları getir</button>
    </div>
    {files.length > 0 && <ul className="space-y-1 text-sm">{files.map((file) => <li key={file.id}>
      <button type="button" disabled={busy} className="underline" onClick={() => void run(() => open(file.id, true))}>
        {file.company} · {file.reference} · sürüm {file.revision}
      </button>
    </li>)}</ul>}
    {selected && <div className="space-y-2 text-sm">
      <p>Açık ortak dosya · {selected.company} · {selected.reference} · sürüm {selected.revision}</p>
      <label className="block">İnceleme notu
        <textarea className="block w-full rounded border p-2" value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
      </label>
      <button type="button" disabled={busy} className="rounded border px-2 py-1" onClick={() => void run(async () => {
        await request(selected.id, 'PATCH', { note, revision: selected.revision });
        await open(selected.id, false);
        setMessage('İnceleme notu kaydedildi.');
      })}>İnceleme notunu kaydet</button>
    </div>}
    <VehicleWorkspacePanel dossierId={selected?.id} />
    {message && <p role="status" className="text-sm">{message}</p>}
  </section>;
}
