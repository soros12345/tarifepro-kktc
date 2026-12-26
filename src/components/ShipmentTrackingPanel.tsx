import {records as storage25} from '../utils/cloud';
import { useState, type FormEvent } from 'react';

const shippingLines = {
  maersk: { name: 'Maersk', url: 'https://www.maersk.com/tracking/' },
  msc: { name: 'MSC', url: 'https://www.msc.com/en/track-a-shipment' },
  one: { name: 'Ocean Network Express (ONE)', url: 'https://ecomm.one-line.com/one-ecom/manage-shipment/cargo-tracking' },
  other: { name: 'Diğer / Ro-Ro acentesi', url: '' },
} as const;

type RecordFields = {
  carrier: keyof typeof shippingLines;
  mode: 'container' | 'roro';
  container: string;
  reference: string;
  vessel: string;
  voyage: string;
  imo: string;
  mmsi: string;
  event: string;
  eta: string;
  checkedAt: string;
};
type TrackingRecord = RecordFields & { id: string };

const empty: RecordFields = {
  carrier: 'maersk', mode: 'container', container: '', reference: '', vessel: '', voyage: '',
  imo: '', mmsi: '', event: '', eta: '', checkedAt: '',
};
const storageKey = 'tarifepro_shipment_tracking_v1';
const inputClass = 'mt-1 block w-full rounded border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950';
const actionClass = 'rounded border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800';

function readRecords(): TrackingRecord[] {
  try {
    const value = JSON.parse(storage25.getItem(storageKey) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function formatDate(value: string) {
  return value ? new Date(value).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
}

export function ShipmentTrackingPanel() {
  const [records, setRecords] = useState(readRecords);
  const [draft, setDraft] = useState<RecordFields>(empty);
  const [editing, setEditing] = useState<string>();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const container = draft.container.toUpperCase().replace(/[\s-]/g, '');
  const number = draft.mode === 'container' && container ? container : draft.reference.trim();
  const ship = draft.imo.trim() || draft.mmsi.trim() || draft.vessel.trim();
  const carrierUrl = shippingLines[draft.carrier].url;

  function change<K extends keyof RecordFields>(key: K, value: RecordFields[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError('');
    setStatus('');
  }

  function save(event: FormEvent) {
    event.preventDefault();
    setStatus('');
    setError('');
    if (!number && !ship) {
      setError('Konteyner, konşimento, rezervasyon veya gemi bilgisi girin.');
      return;
    }
    if (draft.event.trim() && !draft.checkedAt) {
      setError('Son olay için kontrol zamanını girin.');
      return;
    }
    const entry: TrackingRecord = {
      ...draft,
      container: draft.mode === 'container' ? container : '',
      reference: draft.reference.trim(),
      vessel: draft.vessel.trim(),
      imo: draft.imo.trim(),
      mmsi: draft.mmsi.trim(),
      event: draft.event.trim(),
      voyage: draft.voyage.trim(),
      id: editing ?? crypto.randomUUID(),
    };
    // Read the latest records when saving so another tab's additions are preserved.
    const previous = readRecords();
    const next = [entry, ...previous.filter((item) => item.id !== entry.id)];
    try {
      storage25.setItem(storageKey, JSON.stringify(next));
    } catch {
      setError('Tarayıcı depolamasına kayıt yapılamadı.');
      return;
    }
    setRecords(next);
    setEditing(entry.id);
    setStatus('Takip kaydı güncellendi.');
  }

  async function copyReference(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('Sorgu numarası kopyalandı.');
    } catch {
      setError('Kopyalama kullanılamadı. Numarayı alandan seçip kopyalayın.');
    }
  }

  return <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
    <div>
      <h2 className="text-lg font-semibold">Gemi ve konteyner takibi</h2>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
        Resmî taşıyıcı ekranında yükü, AIS haritasında gemiyi sorgulayın. Son olay ve ETA bu tarayıcıya elle kaydedilir.
      </p>
    </div>
    <form onSubmit={save} className="space-y-4">
      <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <label>Taşıyıcı
          <select className={inputClass} value={draft.carrier} onChange={(event) => change('carrier', event.target.value as RecordFields['carrier'])}>
            {Object.entries(shippingLines).map(([id, carrier]) => <option key={id} value={id}>{carrier.name}</option>)}
          </select>
        </label>
        <label>Taşıma türü
          <select className={inputClass} value={draft.mode} onChange={(event) => change('mode', event.target.value as RecordFields['mode'])}>
            <option value="container">Konteyner</option><option value="roro">Ro-Ro</option>
          </select>
        </label>
        {draft.mode === 'container' && <label>Konteyner numarası
          <input className={inputClass} value={draft.container} maxLength={22}
            pattern="[A-Za-z]{4}[ \-]?[0-9]{6}[ \-]?[0-9]" placeholder="ABCU1234567"
            onChange={(event) => change('container', event.target.value)} />
        </label>}
        <label>Konşimento / rezervasyon numarası
          <input className={inputClass} value={draft.reference} maxLength={64} onChange={(event) => change('reference', event.target.value)} />
        </label>
        <label>Gemi adı
          <input className={inputClass} value={draft.vessel} maxLength={100} onChange={(event) => change('vessel', event.target.value)} />
        </label>
        <label>Sefer numarası
          <input className={inputClass} value={draft.voyage} maxLength={48} onChange={(event) => change('voyage', event.target.value)} />
        </label>
        <label>IMO
          <input className={inputClass} value={draft.imo} inputMode="numeric" pattern="[0-9]{7}" maxLength={7}
            onChange={(event) => change('imo', event.target.value)} />
        </label>
        <label>MMSI
          <input className={inputClass} value={draft.mmsi} inputMode="numeric" pattern="[0-9]{9}" maxLength={9}
            onChange={(event) => change('mmsi', event.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        {carrierUrl && <a className={actionClass} href={carrierUrl} target="_blank" rel="noreferrer">Taşıyıcıda sorgula</a>}
        {number && <button className={actionClass} type="button" onClick={() => void copyReference(number)}>Sorgu numarasını kopyala</button>}
        <a className={actionClass} href="https://www.vesselfinder.com/vessels" target="_blank" rel="noreferrer">AIS gemi aramasını aç</a>
        {ship && <button className={actionClass} type="button" onClick={() => void copyReference(ship)}>Gemi sorgusunu kopyala</button>}
      </div>
      {!carrierUrl && <p className="text-xs">Konşimento veya rezervasyon numarasıyla acentenizden son durumu isteyin.</p>}
      <div className="grid gap-3 text-xs sm:grid-cols-3">
        <label>Son doğrulanan olay
          <input className={inputClass} value={draft.event} maxLength={200} onChange={(event) => change('event', event.target.value)} />
        </label>
        <label>Tahmini varış (ETA)
          <input className={inputClass} type="datetime-local" value={draft.eta} onChange={(event) => change('eta', event.target.value)} />
        </label>
        <label>Son kontrol zamanı
          <input className={inputClass} type="datetime-local" value={draft.checkedAt} onChange={(event) => change('checkedAt', event.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="rounded bg-blue-700 px-3 py-2 text-xs font-semibold text-white" type="submit">Takip kaydını kaydet</button>
        {editing && <button type="button" className={actionClass}
          onClick={() => { setEditing(undefined); setDraft(empty); setStatus(''); setError(''); }}>Yeni kayıt</button>}
      </div>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      {status && <p role="status" className="text-sm">{status}</p>}
    </form>
    {records.length > 0 && <ul className="divide-y divide-slate-200 dark:divide-slate-700">
      {records.map((record) => <li className="py-2 text-sm" key={record.id}>
        <button type="button" className="font-semibold underline" onClick={() => {
          setDraft(record); setEditing(record.id); setError(''); setStatus('Takip kaydı açıldı.');
        }}>{record.container || record.reference || record.vessel || record.imo || record.mmsi}</button>
        <span> · {shippingLines[record.carrier].name}{record.voyage && ' · Sefer ' + record.voyage}</span>
        <p className="text-xs">{record.event || 'Olay kaydı yok'} · ETA {formatDate(record.eta)} · Kontrol {formatDate(record.checkedAt)}</p>
      </li>)}
    </ul>}
  </section>;
}
