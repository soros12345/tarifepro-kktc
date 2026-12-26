import {records} from '../utils/cloud';
import { useEffect, useState } from 'react';
import { costCents, costKeys, emptyDetail, emptyShipment, type CostKey, type Detail, type Shipment, type VehicleRow } from '../../vehicleWorkspace';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';
import { formatTry } from '../utils/taxCalculator';

const endpoint = '/api/vehicle-workspace';
const field = 'block w-full rounded border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-700';
const button = 'rounded border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50';
const categories = ['konşimento', 'ordino', 'taşıma', 'koçan', 'fatura', 'menşe', 'izin', 'tahakkuk', 'diğer'];
type DocumentRow = { id: string; title: string; category: string; vehicle_id?: string; size: number };
type Workspace = { role: 'owner' | 'reviewer' | 'logistics'; revision: number; shipment: Shipment; detail?: Detail;
  logisticsEmail?: string; taskDue?: string; taskDone?: boolean; documents: DocumentRow[] };
type InboxRow = { id: string; company: string; reference: string; task_due: string; kind: 'reviewer' | 'logistics' };
type Choice = { chassis: string; name: string; registration: string };

function localVehicles(): Choice[] {
  try {
    const list = JSON.parse(records.getItem('tarifepro_vehicle_portfolio_v1') ?? '[]');
    return Array.isArray(list) ? list.filter((row) => typeof row?.chassisNo === 'string').map((row) => ({
      chassis: row.chassisNo, name: row.brandModel || '', registration: row.firstRegistration || row.registration?.firstRegistration || '',
    })) : [];
  } catch { return []; }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...options, cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Araç dosyası işlemi tamamlanamadı.');
  return data;
}

const blankRow = (): VehicleRow => ({ id: crypto.randomUUID(), chassis: '', name: '', registration: '', estimated: {}, actual: {} });
const costCodes = Object.keys(costKeys) as CostKey[];
const shipmentLabels: Record<keyof Shipment, string> = {
  carrier: 'Taşıyıcı', reference: 'Konşimento / rezervasyon', vessel: 'Gemi', voyage: 'Sefer',
  eta: 'Tahmini varış', freeUntil: 'Son ücretsiz gün', status: 'Son doğrulanan durum',
};

function timeWarning(date: string) {
  if (!date) return '';
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Nicosia' }).format(new Date());
  const days = (Date.parse(date) - Date.parse(today)) / 86400000;
  return days < 0 ? 'Son ücretsiz gün geçti.' : days <= 3 ? 'Son ücretsiz güne ' + days + ' gün kaldı.' : '';
}

function costDisplay(value: number | null) { return value === null ? '—' : formatTry(value / 100); }

export function VehicleWorkspacePanel({ dossierId }: { dossierId?: string }) {
  const [active, setActive] = useState(dossierId);
  const [inbox, setInbox] = useState<InboxRow[]>([]);
  const [workspace, setWorkspace] = useState<Workspace>();
  const [shipment, setShipment] = useState(emptyShipment);
  const [detail, setDetail] = useState(emptyDetail);
  const [logisticsEmail, setLogisticsEmail] = useState('');
  const [due, setDue] = useState('');
  const [reopen, setReopen] = useState(false);
  const [reviewNote, setReviewNote] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [local] = useState(localVehicles);
  const [localIndex, setLocalIndex] = useState('');
  const [document, setDocument] = useState<File>();
  const [category, setCategory] = useState(categories[0]);
  const [documentVehicle, setDocumentVehicle] = useState('');
  const [fileVersion, setFileVersion] = useState(0);

  async function refreshInbox() { setInbox(await request<InboxRow[]>(endpoint)); }
  useEffect(() => {
    let active = true;
    request<InboxRow[]>(endpoint).then((rows) => { if (active) setInbox(rows); }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setActive(dossierId);
    setWorkspace(undefined);
    setMessage('');
    setDocument(undefined);
    setFileVersion((value) => value + 1);
  }, [dossierId]);

  async function load(id: string) {
    const record = await request<Workspace>(endpoint + '?' + new URLSearchParams({ id }));
    setActive(id);
    setWorkspace(record);
    setShipment(record.shipment);
    setDetail(record.detail ?? emptyDetail);
    setLogisticsEmail(record.logisticsEmail ?? '');
    setDue(record.taskDue ?? '');
    setReviewNote(record.detail?.reviewNote ?? '');
    setCategory(categories[0]);
    setDocumentVehicle('');
    setReopen(false);
    setDocument(undefined);
    setFileVersion((value) => value + 1);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try { await action(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'İşlem tamamlanamadı.'); }
    finally { setBusy(false); }
  }

  function updateVehicle(id: string, patch: Partial<VehicleRow>) {
    setDetail((current) => ({ ...current, vehicles: current.vehicles.map((row) => row.id === id ? { ...row, ...patch } : row) }));
  }

  async function save() {
    if (!active || !workspace) return;
    if (workspace.role === 'owner' && logisticsEmail.trim().toLowerCase() !== (workspace.logisticsEmail ?? '') &&
        logisticsEmail.trim() && !window.confirm('Bu hesapla sevkiyat bilgileri ve taşıma belgeleri paylaşılacak. Devam edilsin mi?')) return;
    await request(endpoint + '?' + new URLSearchParams({ id: active }), {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: workspace.revision, shipment, detail, logisticsEmail, reviewNote, taskDue: due, reopenTask: reopen }),
    });
    await load(active);
    await refreshInbox();
    setMessage('Araç dosyası güncellendi.');
  }

  async function upload() {
    if (!active || !document) return;
    if (document.size > 10 * 1024 * 1024) throw new Error('Dosya en fazla 10 MB olabilir.');
    await request(endpoint + '/document?' + new URLSearchParams({ id: active, title: document.name, category, vehicle: documentVehicle }), {
      method: 'POST', headers: { 'Content-Type': document.type }, body: document,
    });
    const latest = await request<Workspace>(endpoint + '?' + new URLSearchParams({ id: active }));
    setWorkspace((previous) => previous && { ...previous, documents: latest.documents });
    setDocument(undefined);
    setFileVersion((value) => value + 1);
    setMessage('Belge dosyaya yüklendi.');
  }

  function exportCosts() {
    const safe = (value: string) => /^[\s]*[=+\-@]/.test(value) ? "'" + value : value;
    const rows = [['Şasi', 'Araç', 'Tahakkuk referansı', 'Kalem', 'Tahmin TL', 'Gerçek TL', 'Fark TL']];
    for (const row of detail.vehicles) {
      for (const key of costCodes) {
        const estimate = row.estimated[key] ?? '';
        const actual = row.actual[key] ?? '';
        rows.push([safe(row.chassis), safe(row.name), safe(detail.taxReference), costKeys[key], estimate, actual,
          estimate === '' || actual === '' ? '' : ((Math.round(Number(actual) * 100) - Math.round(Number(estimate) * 100)) / 100).toFixed(2)]);
      }
    }
    downloadTextFile('arac-maliyet-karsilastirmasi.csv', rows.map((row) => toCsvRow(row)).join('\n'));
  }

  const owner = workspace?.role === 'owner';
  const reviewer = workspace?.role === 'reviewer';
  const warning = timeWarning(shipment.freeUntil);
  return <section className="space-y-3 rounded-lg border border-slate-300 p-4 dark:border-slate-700">
    <h2 className="font-semibold">Ortak araç ve sevkiyat dosyası</h2>
    <p className="text-xs">İthalatçı dosyayı yönetir. İnceleyici görev sonucunu yazar. Lojistik hesabı sevkiyat ile taşıma belgelerine erişir.</p>
    <div className="flex flex-wrap gap-2">
      {active && <button type="button" className={button} disabled={busy} onClick={() => void run(() => load(active))}>Araç dosyasını aç / yenile</button>}
      <button type="button" className={button} disabled={busy} onClick={() => void run(refreshInbox)}>Görev ve sevkiyat kutusunu yenile</button>
    </div>
    <div className="text-xs" aria-live="polite">
      <strong>Gelen kutusu · {inbox.length}</strong>
      {inbox.length > 0 ? <ul className="space-y-1">{inbox.map((row) => <li key={row.id}>
        <button type="button" className="underline" disabled={busy} onClick={() => void run(() => load(row.id))}>
          {row.company} · {row.reference} · {row.kind === 'logistics' ? 'Sevkiyata eriş' : 'İnceleme görevi · ' + row.task_due}
        </button>
      </li>)}</ul> : <p>Bekleyen inceleme veya atanmış sevkiyat yok.</p>}
    </div>
    {!active && <p className="text-xs">Başlamak için bir firma ortak dosyası kaydedin veya gelen kutusundan açın.</p>}
    {workspace && <>
      <p className="text-xs">Dosya {active?.slice(0, 8)} · Sürüm {workspace.revision}</p>
      <h3 className="text-sm font-semibold">Sevkiyat</h3>
      <div className="grid gap-2 text-xs sm:grid-cols-3">
        {(Object.keys(shipmentLabels) as (keyof Shipment)[]).map((key) => <label key={key}>{shipmentLabels[key]}
          <input className={field} value={shipment[key]} readOnly={reviewer} maxLength={key === 'status' ? 300 : 100}
            type={key === 'eta' || key === 'freeUntil' ? 'date' : 'text'}
            onChange={(event) => setShipment({ ...shipment, [key]: event.target.value })} />
        </label>)}
      </div>
      {warning && <p role="status" className="text-sm font-semibold text-amber-700">{warning}</p>}
      {owner && <div className="grid gap-2 text-xs sm:grid-cols-2">
        <label>Lojistik hesabı e-postası <input className={field} type="email" value={logisticsEmail} onChange={(event) => setLogisticsEmail(event.target.value)} /></label>
        <label>İnceleme son tarihi <input className={field} type="date" value={due} onChange={(event) => setDue(event.target.value)} /></label>
        <label className="sm:col-span-2">Komisyoncu görevi
          <input className={field} maxLength={500} value={detail.task} onChange={(event) => setDetail({ ...detail, task: event.target.value })} />
        </label>
        {workspace.taskDone && <label><input type="checkbox" checked={reopen} onChange={(event) => setReopen(event.target.checked)} /> Görevi yeniden aç</label>}
      </div>}
      {workspace.role !== 'logistics' && <>
        <h3 className="text-sm font-semibold">Araçlar ve maliyet karşılaştırması</h3>
        {detail.task && <p className="text-sm">{workspace.taskDone ? 'İnceleme tamamlandı' : 'Teyit bekliyor'} · {detail.task}{due && ' · ' + due}</p>}
        {detail.reviewNote && <p className="text-sm">İnceleme sonucu · {detail.reviewNote}</p>}
        {reviewer && due && !workspace.taskDone && <label className="block text-xs">İnceleme sonucu
          <textarea className={field} maxLength={2000} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} />
        </label>}
        <label className="block text-xs">GBS tahakkuk referansı <input className={field} maxLength={160} value={detail.taxReference}
          readOnly={!owner} onChange={(event) => setDetail({ ...detail, taxReference: event.target.value })} /></label>
        {owner && <div className="flex flex-wrap items-end gap-2">
          <button type="button" className={button} disabled={detail.vehicles.length >= 100}
            onClick={() => setDetail({ ...detail, vehicles: [...detail.vehicles, blankRow()] })}>Araç ekle</button>
          {local.length > 0 && <>
            <label className="text-xs">Tarayıcıdaki araç portföyü
              <select className={field} value={localIndex} onChange={(event) => setLocalIndex(event.target.value)}>
                <option value="">Araç seçin</option>
                {local.map((row, index) => <option key={index} value={index}>{row.chassis} · {row.name}</option>)}
              </select>
            </label>
            <button type="button" className={button} disabled={!localIndex || detail.vehicles.length >= 100} onClick={() => {
              const picked = local[Number(localIndex)];
              if (!picked) return;
              setDetail({ ...detail, vehicles: [...detail.vehicles, { ...blankRow(),
                chassis: picked.chassis, name: picked.name, registration: picked.registration,
              }] });
            }}>Portföyden aktar</button>
          </>}
        </div>}
        {detail.vehicles.map((row) => {
          const estimate = costCents(row.estimated);
          const actual = costCents(row.actual);
          const complete = costCodes.every((key) => row.estimated[key] && row.actual[key]);
          return <details className="rounded border p-2" key={row.id}>
            <summary className="cursor-pointer text-sm">{row.chassis || 'Yeni araç'} · {row.name || '—'} · Tahmin {costDisplay(estimate)} · Gerçek {costDisplay(actual)} · {complete && estimate !== null && actual !== null ? 'Fark ' + costDisplay(actual - estimate) : 'Eksik kalem var'}</summary>
            <div className="my-2 grid gap-2 text-xs sm:grid-cols-3">
              {([['chassis', 'Şasi'], ['name', 'Marka / model'], ['registration', 'İlk tescil']] as const).map(([key, label]) =>
                <label key={key}>{label}<input className={field} value={row[key]} readOnly={!owner} onChange={(event) => updateVehicle(row.id, { [key]: event.target.value })} /></label>)}
            </div>
            <p className="text-xs">Tutarları TL girin. Boş alan eksik bilgidir. Masraf yoksa 0 yazın.</p>
            <div className="overflow-x-auto"><table className="w-full text-xs">
              <thead><tr><th scope="col">Kalem</th><th scope="col">Tahmin TL</th><th scope="col">Gerçek TL</th><th scope="col">Fark</th></tr></thead>
              <tbody>{costCodes.map((key) => {
                const estimate = row.estimated[key] ?? '';
                const actual = row.actual[key] ?? '';
                return <tr className="border-t" key={key}><th className="text-left" scope="row">{costKeys[key]}</th>
                  <td><input className={field} type="number" min="0" step="0.01" aria-label={costKeys[key] + ' tahmin'}
                    value={estimate} readOnly={!owner} onChange={(event) => updateVehicle(row.id, { estimated: { ...row.estimated, [key]: event.target.value } })} /></td>
                  <td><input className={field} type="number" min="0" step="0.01" aria-label={costKeys[key] + ' gerçek'}
                    value={actual} readOnly={!owner} onChange={(event) => updateVehicle(row.id, { actual: { ...row.actual, [key]: event.target.value } })} /></td>
                  <td>{estimate && actual ? costDisplay(Math.round(Number(actual) * 100) - Math.round(Number(estimate) * 100)) : '—'}</td>
                </tr>;
              })}</tbody>
            </table></div>
            {owner && <button type="button" className={button} onClick={() =>
              setDetail({ ...detail, vehicles: detail.vehicles.filter((vehicle) => vehicle.id !== row.id) })}>Araç satırını kaldır</button>}
          </details>;
        })}
        {detail.vehicles.length > 0 && <button type="button" className={button} onClick={exportCosts}>Maliyet karşılaştırmasını indir</button>}
      </>}
      {(!reviewer || (due && !workspace.taskDone)) && <button type="button" className={button} disabled={busy}
        onClick={() => void run(save)}>{reviewer ? 'İncelemeyi tamamla' : 'Araç dosyasını kaydet'}</button>}
      <h3 className="text-sm font-semibold">Paylaşılan belgeler</h3>
      <p className="text-xs">PDF, JPG veya PNG · En fazla 10 MB. Taşıma kategorileri lojistik hesabına açıktır.</p>
      <div className="flex flex-wrap items-end gap-2 text-xs">
        <label>Belge kategorisi <select className={field} value={category} onChange={(event) => setCategory(event.target.value)}>
          {categories.slice(0, workspace.role === 'logistics' ? 3 : undefined).map((name) => <option key={name}>{name}</option>)}
        </select></label>
        {workspace.role !== 'logistics' && (workspace.detail?.vehicles.length ?? 0) > 0 && <label>Araç
          <select className={field} value={documentVehicle} onChange={(event) => setDocumentVehicle(event.target.value)}>
            <option value="">Tüm sevkiyat</option>{workspace.detail?.vehicles.map((vehicle) =>
              <option key={vehicle.id} value={vehicle.id}>{vehicle.chassis}</option>)}
          </select></label>}
        <label>Belge <input key={fileVersion} className={field} type="file" accept="application/pdf,image/jpeg,image/png"
          onChange={(event) => setDocument(event.target.files?.[0])} /></label>
        <button type="button" className={button} disabled={busy || !document} onClick={() => void run(upload)}>Belgeyi yükle</button>
      </div>
      <ul className="space-y-1 text-xs">{workspace.documents.map((entry) => <li key={entry.id}>
        <a className="underline" href={endpoint + '/document?' + new URLSearchParams({ id: active ?? '', doc: entry.id })}>
          {entry.title} · {entry.category} · {Math.ceil(entry.size / 1024)} KB
          {entry.vehicle_id && ' · ' + (detail.vehicles.find((vehicle) => vehicle.id === entry.vehicle_id)?.chassis ?? 'Önceki araç satırı')}
        </a>
      </li>)}</ul>
    </>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </section>;
}
