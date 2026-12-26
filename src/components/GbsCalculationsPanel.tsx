import { useState, type FormEvent } from 'react';
import {
  gbsAddDays, gbsAllocateExpense, gbsCustomsValue, gbsElapsedDays, gbsLateStart, gbsSplitPayment,
  gbsSurveillance, gbsWarehouseAdmission,
} from '../utils/gbsCalculations';

type Field = { label: string; type?: 'date' | 'integer' | 'text'; positive?: boolean; optional?: boolean };
type Result = [string, string | number][];
type Calculation = { title: string; fields: Field[]; calculate: (values: string[]) => Result };
const expenseNames = ['Fatura', 'Navlun', 'Sigorta', 'Yurt içi gider', 'Yurt dışı gider'];
const forms: Calculation[] = [
  {
    title: 'DBY · İthalat gümrük ve istatistiki kıymeti',
    fields: [
      ...expenseNames.flatMap(label => [{ label: label + ' bedeli' }, { label: label + ' kuru (TL)', positive: true }]),
      { label: 'Referans tarihindeki USD kuru (TL)', positive: true },
    ],
    calculate: values => {
      const numbers = values.map(Number);
      const result = gbsCustomsValue(numbers.slice(0, 10).filter((_, index) => index % 2 === 0),
        numbers.slice(0, 10).filter((_, index) => index % 2 === 1), numbers[10]);
      return [['Gümrük kıymeti (TL)', result.customsTry], ['İstatistiki kıymet (USD)', result.statisticalUsd]];
    },
  },
  {
    title: 'DBY · Kaleme gider dağıtımı',
    fields: [{ label: 'Kalem fatura bedeli (TL)' }, { label: 'Beyanname fatura toplamı (TL)', positive: true },
      { label: 'Dağıtılacak navlun, sigorta veya gider (TL)' }, { label: 'Kalem gider döviz kuru (TL)', positive: true }],
    calculate: values => {
      const [line, invoice, cost, rate] = values.map(Number);
      const result = gbsAllocateExpense(line, invoice, cost, rate);
      return [['Kalem payı (%)', result.share * 100], ['Kalem gideri (TL)', result.allocatedTry],
        ['Kalem gideri (seçilen döviz)', result.allocatedCurrency]];
    },
  },
  {
    title: 'OBY · Geçici depolama, devlet antreposu ve taşıma senedi ek süresi',
    fields: [{ label: 'Özet beyan tescil tarihi', type: 'date' }, { label: 'Taşıma şekline göre geçici depolama (gün)', type: 'integer' },
      { label: 'Devlet antreposu süresi (gün)', type: 'integer' }, { label: 'Ek süre (gün)', type: 'integer' }],
    calculate: ([date, storage, warehouse, extension]) => {
      const storageEnd = gbsAddDays(date, Number(storage));
      const warehouseEnd = gbsAddDays(storageEnd, Number(warehouse));
      return [['Geçici depolama sonu', storageEnd], ['Devlet antreposu sonu', warehouseEnd],
        ['Ek süreli son tarih', gbsAddDays(warehouseEnd, Number(extension))]];
    },
  },
  {
    title: 'OBY · Tutanak ek süresi',
    fields: [{ label: 'Tutanak onay tarihi', type: 'date' }, { label: 'Sistem parametresi (gün)', type: 'integer' },
      { label: 'Ek süre (gün)', type: 'integer' }],
    calculate: ([date, duration, extension]) => {
      const end = gbsAddDays(date, Number(duration));
      return [['Eski son tarih', end], ['Ek süreli son tarih', gbsAddDays(end, Number(extension))]];
    },
  },
  {
    title: 'AST · Antrepo giriş miktarı sınırı',
    fields: [{ label: 'Satışa esas kalem miktarı' }, { label: 'Antrepo dışı geçerli veya sonlanmış açmalar' },
      { label: 'Önceden onaylı antrepo giriş miktarı' }, { label: 'Yeni giriş satırlarının toplamı' }],
    calculate: values => {
      const [quantity, opened, approved, requested] = values.map(Number);
      const result = gbsWarehouseAdmission(quantity, opened, approved, requested);
      return [['Kalan miktar', result.remaining], ['Miktar kontrolü', result.allowed ? 'Sınır içinde' : 'Sınır aşılıyor']];
    },
  },
  {
    title: 'TAR · Gözetim kıymeti',
    fields: [{ label: 'Eşya miktarı' }, { label: 'Uygulanabilir birim gözetim kıymeti', positive: true },
      { label: 'Beyan edilen CIF (aynı döviz)' }],
    calculate: values => {
      const [quantity, unit, value] = values.map(Number);
      const result = gbsSurveillance(quantity, unit, value);
      return [['Gözetim eşiği', result.threshold], ['Eşiğe kalan fark', result.difference]];
    },
  },
  {
    title: 'TAH · Gecikme zammı başlangıç tarihi',
    fields: [{ label: 'Son ödeme tarihi', type: 'date' }, { label: 'Tahakkuk türündeki süre (gün)', type: 'integer' },
      { label: 'Resmî tatiller (YYYY-AA-GG, virgülle ayırın)', type: 'text', optional: true }],
    calculate: ([date, grace, holidays]) =>
      [['İlk uygun iş günü', gbsLateStart(date, Number(grace), holidays.split(',').map(value => value.trim()).filter(Boolean))]],
  },
  {
    title: 'TAH · Parçalı ödeme dağılımı',
    fields: [{ label: 'Seçilen vergilerin kalan anaparası' }, { label: 'Bu vergilere ait hesaplanmış gecikme zammı' },
      { label: 'Ödeme tutarı' }],
    calculate: values => {
      const [principal, surcharge, payment] = values.map(Number);
      const result = gbsSplitPayment(principal, surcharge, payment);
      return [['Anaparaya ayrılan tutar', result.principalPart], ['Gecikme zammına ayrılan tutar', result.surchargePart]];
    },
  },
  {
    title: 'OBY · İhbar sonrası ardiye günleri ve katsayısı',
    fields: [{ label: 'İhbar tarihi', type: 'date' }, { label: 'Ambar çıkış tarihi', type: 'date' },
      { label: 'Günlük ardiye bedeli (TL)' }, { label: 'GBS ihbar katsayısı', positive: true }],
    calculate: ([notice, exit, daily, multiplier]) => {
      if (exit < notice) throw new Error('Ambar çıkışı ihbar tarihinden önce olamaz.');
      const days = gbsElapsedDays(notice, exit);
      return [['İhbar günü hariç net gün', days], ['İhbar sonrası ardiye (TL, KDV hariç)', money(days * Number(daily) * Number(multiplier))]];
    },
  },
  {
    title: 'OBY · Ardiye KDV ve ödenecek toplam',
    fields: [{ label: 'Hesaplanmış ardiye (TL)' }, { label: 'Uygulanabilir KDV oranı (%)' }],
    calculate: values => {
      const [storage, rate] = values.map(Number);
      const tax = money(storage * rate / 100);
      return [['KDV (TL)', tax], ['Ödenecek toplam (TL)', money(storage + tax)]];
    },
  },
  {
    title: 'TAH · Gecikme zammı üst sınırı',
    fields: [{ label: 'Kalan vergi borcu' }, { label: 'Tahakkuk para birimi için GBS tavan çarpanı' },
      { label: 'Tavan öncesi hesaplanmış gecikme zammı' }],
    calculate: values => {
      const [principal, multiplier, surcharge] = values.map(Number);
      const limit = money(principal * multiplier);
      return [['Azami zam', limit], ['Tavan uygulandıktan sonraki zam', money(Math.min(limit, surcharge))]];
    },
  },
  {
    title: 'TAH · Kalan tahakkuk ve ödeme durumu',
    fields: [{ label: 'Tahakkuk toplamı' }, { label: 'Önceki tahsilatların toplamı' }, { label: 'Yeni tahsilat' }],
    calculate: values => {
      const [assessment, previous, payment] = values.map(Number);
      const paid = money(previous + payment);
      const remaining = money(Math.max(0, money(assessment) - paid));
      return [['Toplam tahsilat', paid], ['Kalan tahakkuk', remaining],
        ['Ödeme durumu', remaining === 0 ? 'Ödenmiş' : paid > 0 ? 'Ödeme Başlatıldı' : 'Henüz ödeme yok']];
    },
  },
  {
    title: 'TAS · Tasfiye satışına esas bedel',
    fields: [{ label: 'Tarife Maketi’nden alınan vergi toplamı (TL)' },
      { label: 'Ardiye ücreti (TL)' }, { label: 'Diğer ücretler toplamı (TL)' }],
    calculate: values => [['Satışa esas bedel (TL)', money(values.map(Number).reduce((sum, value) => sum + value, 0))]],
  },
  {
    title: 'AKY · Araç, konteyner veya yolcu gecikme günü',
    fields: [{ label: 'GBS’deki izin veya ek süre bitiş tarihi', type: 'date' },
      { label: 'Fiilî çıkış veya kontrol tarihi', type: 'date' }],
    calculate: ([due, exit]) => [['Bitişi aşan takvim günü', gbsElapsedDays(due, exit)]],
  },
];

const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const format = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 6 });
function CalculationForm({ definition }: { definition: Calculation }) {
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = definition.fields.map((_, index) => String(data.get(String(index)) ?? '').trim());
    try {
      const next = definition.calculate(values);
      if (next.some(([, value]) => typeof value === 'number' && !Number.isFinite(value))) {
        throw new Error('Hesap sonucu desteklenen sayı aralığının dışında.');
      }
      setResult(next);
      setError('');
    } catch (reason) {
      setResult(undefined);
      setError(reason instanceof Error ? reason.message : 'Hesaplama yapılamadı.');
    }
  }
  return (
    <details className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
      <summary className="cursor-pointer font-medium">{definition.title}</summary>
      <form className="mt-3 space-y-3" onSubmit={submit} onChange={() => { setResult(undefined); setError(''); }}>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {definition.fields.map((field, index) => (
            <label key={field.label} className="grid gap-1 text-sm">
              {field.label}
              <input className="rounded border border-slate-300 bg-transparent p-2 dark:border-slate-600"
                name={String(index)} type={field.type === 'text' || field.type === 'date' ? field.type : 'number'}
                required={!field.optional} step={field.type === 'integer' ? 1 : 'any'}
                min={field.positive ? 0.00000001 : 0} />
            </label>
          ))}
        </div>
        <button className="rounded bg-blue-700 px-3 py-2 text-sm text-white" type="submit">Hesapla</button>
        {error && <p role="alert">{error}</p>}
        {result && <dl aria-live="polite">{result.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-2 border-t border-slate-200 py-2 dark:border-slate-700">
            <dt>{label}</dt><dd className="font-semibold">{typeof value === 'number' ? format.format(value) : value}</dd>
          </div>
        ))}</dl>}
      </form>
    </details>
  );
}

export function GbsCalculationsPanel() {
  return (
    <section className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <h2 className="font-semibold">GBS kılavuzlarına göre hesaplamalar</h2>
      <p className="text-sm">Referans tarihindeki kur, süre ve diğer parametreleri girin. TL için kuru 1 girin. Sonuçlar kılavuz hesabıdır ve canlı GBS ile karşılaştırılmamıştır.</p>
      {forms.map(definition => <CalculationForm key={definition.title} definition={definition} />)}
    </section>
  );
}
