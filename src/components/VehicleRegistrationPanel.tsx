import { useEffect, useState } from 'react';
import { aiRequest } from '../utils/aiRequest';
import { registrationFields, type RegistrationKey, type RegistrationResult } from '../../vehicleRegistration';

export type RegistrationValues = Partial<Record<RegistrationKey, string>>;
const supported = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const keys = Object.keys(registrationFields) as RegistrationKey[];
const input = 'block w-full rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-950';

function encode(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}

export function VehicleRegistrationPanel({ onApply }: { onApply: (values: RegistrationValues) => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<RegistrationResult>();
  const [values, setValues] = useState<RegistrationValues>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [asset, setAsset] = useState(0);
  const [preview, setPreview] = useState('');
  const [showFields, setShowFields] = useState(false);
  const previewFile = files[asset];

  useEffect(() => {
    if (!previewFile) { setPreview(''); return; }
    const url = URL.createObjectURL(previewFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [previewFile]);

  async function analyze() {
    setError('');
    setMessage('');
    if (!files.length || files.length > 6 || files.some((file) => !supported.includes(file.type)) ||
      files.reduce((size, file) => size + file.size, 0) > 12 * 1024 * 1024 - 12) {
      setError('Bir araca ait 1–6 PDF, JPG, PNG veya WebP yükleyin. Toplam sınır 12 MB.');
      return;
    }
    setBusy(true);
    setResult(undefined);
    setValues({});
    try {
      const encoded = await Promise.all(files.map(async (file) => ({ mimeType: file.type, data: await encode(file) })));
      const response = await aiRequest('/api/ai/parse-vehicle-registration', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ files: encoded }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Koçan okunamadı.');
      const extracted = data as RegistrationResult;
      const next: RegistrationValues = {};
      for (const key of keys) {
        const candidates = [...new Set(extracted.fields.filter((field) => field.key === key).map((field) => field.value))];
        if (candidates.length === 1) next[key] = candidates[0];
      }
      setResult(extracted);
      setValues(next);
      setShowFields(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Koçan okunamadı.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="space-y-3 rounded border border-slate-300 p-3 text-xs dark:border-slate-700">
    <h3 className="text-sm font-semibold">Koçan / ruhsat tara</h3>
    <p>İngiliz V5C, Japon tescil ve ihracat belgeleri, Türk ruhsatı ve diğer düzenler. Bir araca ait ön ve arka sayfaları birlikte yükleyebilirsiniz.</p>
    <label>Koçan dosyaları <input className={input} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" multiple disabled={busy}
      onChange={(event) => {
        setFiles(Array.from(event.target.files ?? [])); setAsset(0); setResult(undefined); setValues({}); setError(''); setMessage('');
      }} /></label>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="rounded bg-blue-700 px-2 py-1 text-white disabled:opacity-50" disabled={busy || !files.length}
        onClick={() => void analyze()}>{busy ? 'Belge okunuyor…' : 'Belgeden alanları ayıkla'}</button>
      {!showFields && <button type="button" className="rounded border px-2 py-1" onClick={() => setShowFields(true)}>Alanları elle doldur</button>}
    </div>
    {preview && <details>
      <summary>Belgeyi önizle</summary>
      {files.length > 1 && <label>Dosya
        <select className={input} value={asset} onChange={(event) => setAsset(Number(event.target.value))}>
          {files.map((file, index) => <option value={index} key={index}>{index + 1}. {file.name}</option>)}
        </select>
      </label>}
      {previewFile?.type === 'application/pdf'
        ? <a href={preview} target="_blank" rel="noreferrer" className="underline">PDF’yi aç</a>
        : <img src={preview} alt="Yüklenen araç koçanı" className="max-h-64 object-contain" />}
    </details>}
    {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
    {result && <p><strong>{result.type}</strong> · {result.fields.length} kaynaklı okuma
      {result.warnings.map((warning) => <span key={warning}> · {warning}</span>)}
    </p>}
    {showFields && <>
      <p>Değerleri belgeyle karşılaştırın. Bir alanda farklı okumalar varsa doğruladığınız değeri yazın. Tarihlerde gün eksikse ay ve yılı koruyun.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {keys.map((key) => {
          const readings = result?.fields.filter((field) => field.key === key) ?? [];
          const conflict = new Set(readings.map((field) => field.value)).size > 1;
          return <label key={key}>
            {registrationFields[key]} {conflict && <span className="font-semibold text-amber-700 dark:text-amber-400">· Çelişki</span>}
            <input className={input} value={values[key] ?? ''} maxLength={120} disabled={busy}
              onChange={(event) => { setValues({ ...values, [key]: event.target.value }); setMessage(''); }} />
            {readings.map((reading, index) => <span className="block text-slate-500 dark:text-slate-400" key={index}>
              Dosya {reading.file}{reading.page ? ' · Sayfa ' + reading.page : ''} · {reading.source} · {reading.value}
            </span>)}
          </label>;
        })}
      </div>
      <button type="button" disabled={busy} className="rounded bg-blue-700 px-2 py-1 text-white"
        onClick={() => {
          const selected = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value));
          if (!Object.keys(selected).length) { setError('Aktarmak için en az bir alan girin.'); return; }
          onApply(selected);
          setError('');
          setMessage('Gözden geçirilen alanlar araç formuna aktarıldı.');
        }}>Gözden geçirilen alanları araca aktar</button>
    </>}
    {message && <p role="status">{message}</p>}
  </section>;
}
