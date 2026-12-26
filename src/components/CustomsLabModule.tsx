import {records} from '../utils/cloud';
import {demo,useRecord} from '../utils/cloud';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Beaker,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Filter,
  FlaskConical,
  HelpCircle,
  Microscope,
  Plus,
  Printer,
  Scale,
  Search,
  Sparkles,
  TestTube,
  Trash2,
} from 'lucide-react';
import { TariffItem } from '../types/tariff';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';
import { stripGtipDots } from '../utils/searchEngine';

interface LabSampleItem {
  id: string;
  sampleNo: string;
  declarationNo: string;
  gtipDeclared: string;
  goodsDescription: string;
  testCategory: 'Alkol / İçecek' | 'Gıda & Yağlar' | 'Tekstil Elyaf' | 'Petrol & Akaryakıt' | 'Kimyasal / Polimer';
  sealNumber: string;
  sampleQuantity: string;
  customsOffice: string;
  dispatchDate: string;
  resultDate?: string;
  status: 'Numune Alındı' | 'Laboratuvarda' | 'Onaylandı (Tarife Uygun)' | 'İhtilaflı (GTİP Farkı)';
  labFindingsSummary: string;
  officialFeeTry: number;
}

const INITIAL_SAMPLES: LabSampleItem[] = [
  {
    id: 's_1',
    sampleNo: 'LAB-2026/0412',
    declarationNo: '2026/G-04812',
    gtipDeclared: '2203.00.01.00.00',
    goodsDescription: 'Arpa Maltından Bira (50cl Teneke Kutu)',
    testCategory: 'Alkol / İçecek',
    sealNumber: 'GM-SEAL-88912',
    sampleQuantity: '3 x 50 cl Ambalajlı Kutu',
    customsOffice: 'Gazimağusa Liman Gümrüğü',
    dispatchDate: '2026-02-10',
    resultDate: '2026-02-14',
    status: 'Onaylandı (Tarife Uygun)',
    labFindingsSummary: 'Alkol derecesi hacmen %5.0 tespit edilmiş olup, metil alkol saptanmamıştır. Beyan edilen GTİP uygundur.',
    officialFeeTry: 3500,
  },
  {
    id: 's_2',
    sampleNo: 'LAB-2026/0419',
    declarationNo: '2026/G-05118',
    gtipDeclared: '5208.11.00.00.00',
    goodsDescription: 'Pamuklu Dokuma Kumaş (Top Halinde)',
    testCategory: 'Tekstil Elyaf',
    sealNumber: 'GM-SEAL-89004',
    sampleQuantity: '1 m x 1 m Kumaş Parçası',
    customsOffice: 'Gazimağusa Liman Gümrüğü',
    dispatchDate: '2026-02-15',
    status: 'Laboratuvarda',
    labFindingsSummary: 'Devlet Kimyagerliği tekstil laboratuvarında mikroskobik elyaf sayımı ve gramaj analizi devam etmektedir.',
    officialFeeTry: 2800,
  },
  {
    id: 's_3',
    sampleNo: 'LAB-2026/0398',
    declarationNo: '2026/G-03890',
    gtipDeclared: '1509.20.00.00.00',
    goodsDescription: 'Natürel Sızma Zeytinyağı (Teneke Ambalaj)',
    testCategory: 'Gıda & Yağlar',
    sealNumber: 'GM-SEAL-87550',
    sampleQuantity: '2 x 1 Litre Cam Şişe',
    customsOffice: 'Girne Liman Gümrüğü',
    dispatchDate: '2026-01-28',
    resultDate: '2026-02-04',
    status: 'İhtilaflı (GTİP Farkı)',
    labFindingsSummary: 'Oleik asit cinsinden serbest asitlik %1.4 olarak tespit edilmiş olup natürel sızma (max %0.8) standardını aşmıştır. 1509.90 (Riviera/Rafine) olarak vergilendirilmelidir.',
    officialFeeTry: 4200,
  },
];

export function CustomsLabModule({ items, onOpenInExplorer }: { items: TariffItem[]; onOpenInExplorer?: (q: string) => void }) {
  const [samples, setSamples] = useState<LabSampleItem[]>(() => {
    try {
      const saved = records.getItem('tarifepro_kktc_lab_samples_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return demo?INITIAL_SAMPLES:[];
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [witnessSampleItem, setWitnessSampleItem] = useState<LabSampleItem | null>(null);

  // New Sample state
  const [newSampleNo, setNewSampleNo] = useState(demo?(`LAB-2026/0${Math.floor(500 + Math.random() * 400)}`):'');
  const [newDeclNo, setNewDeclNo] = useState(demo?('2026/G-0'):'');
  const [newGtip, setNewGtip] = useState(demo?('2208.30.11.00.00'):'');
  const [newDesc, setNewDesc] = useState(demo?('İskoç Viskisi 70cl'):'');
  const [newCategory, setNewCategory] = useState<LabSampleItem['testCategory']>('Alkol / İçecek');
  const [newSeal, setNewSeal] = useState(demo?(`GM-SEAL-${Math.floor(10000 + Math.random() * 89999)}`):'');
  const [newQty, setNewQty] = useState(demo?('2 x 70 cl Numune'):'');
  const [newOffice, setNewOffice] = useState('Gazimağusa Liman Gümrüğü');
  const [newFee, setNewFee] = useState(demo?(3500):0);

  const saveToStorage = (list: LabSampleItem[]) => {
    setSamples(list);
    try {
      records.setItem('tarifepro_kktc_lab_samples_v1', JSON.stringify(list));
    } catch {}
  };

  const filteredSamples = useMemo(() => {
    return samples.filter((s) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        s.sampleNo.toLowerCase().includes(q) ||
        s.declarationNo.toLowerCase().includes(q) ||
        s.gtipDeclared.toLowerCase().includes(q) ||
        s.goodsDescription.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'all' || s.testCategory === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [samples, searchQuery, categoryFilter]);

  const handleAddSample = () => {
    if (!newSampleNo.trim() || !newDeclNo.trim() || !newDesc.trim()) return;
    const item: LabSampleItem = {
      id: Date.now().toString(),
      sampleNo: newSampleNo.trim(),
      declarationNo: newDeclNo.trim(),
      gtipDeclared: newGtip.trim(),
      goodsDescription: newDesc.trim(),
      testCategory: newCategory,
      sealNumber: newSeal.trim(),
      sampleQuantity: newQty.trim(),
      customsOffice: newOffice.trim(),
      dispatchDate: new Date().toISOString().split('T')[0],
      status: 'Numune Alındı',
      labFindingsSummary: 'Numune gümrük muayene memuru ve komisyoncu huzurunda mühürlenip Devlet Kimyagerliğine sevk edildi.',
      officialFeeTry: Math.max(0, newFee),
    };
    saveToStorage([item, ...samples]);
    setNewSampleNo(demo?`LAB-2026/0${Math.floor(500 + Math.random() * 400)}`:'');
    setNewSeal(demo?`GM-SEAL-${Math.floor(10000 + Math.random() * 89999)}`:'');
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const csv = [
      toCsvRow(['KKTC GÜMRÜK DEVLET KİMYAGERLİĞİ NUMUNE TAHLİL TAKİP RAPORU']),
      toCsvRow([
        'Numune No',
        'Beyanname No',
        'GTİP',
        'Eşya Tanımı',
        'Kategori',
        'Mühür No',
        'Sevk Tarihi',
        'Durum',
        'Tahlil Harcı (TRY)',
        'Laboratuvar Bulgusu',
      ]),
      ...samples.map((s) =>
        toCsvRow([
          s.sampleNo,
          s.declarationNo,
          s.gtipDeclared,
          s.goodsDescription,
          s.testCategory,
          s.sealNumber,
          s.dispatchDate,
          s.status,
          s.officialFeeTry,
          s.labFindingsSummary,
        ])
      ),
    ].join('\n');

    downloadTextFile(
      `kktc_gumruk_tahlil_listesi_${new Date().toISOString().split('T')[0]}.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Gümrük Laboratuvarı & Devlet Kimyagerliği Tahlil Takip Modülü
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Fasıl 313 ve Gümrük Tahlil Harçları Tüzüğü uyarınca alkol, kimyasal madde, gıda, tekstil ve akaryakıt
            numunelerinin resmi mühür takibi, tahlil harçları ve şahit numune itiraz süreçleri.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            <span>CSV İndir</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Numune Sevk Tutanağı Aç</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs text-slate-500 font-medium">Toplam Tahlil Dosyası</span>
          <p className="text-xl font-mono font-bold text-slate-900 dark:text-slate-100 mt-1">{samples.length}</p>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs text-amber-600 font-medium">Laboratuvarda İşlemde</span>
          <p className="text-xl font-mono font-bold text-amber-700 dark:text-amber-400 mt-1">
            {samples.filter((s) => s.status === 'Laboratuvarda' || s.status === 'Numune Alındı').length}
          </p>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs text-emerald-600 font-medium">Onaylanan (Uygun)</span>
          <p className="text-xl font-mono font-bold text-emerald-700 dark:text-emerald-400 mt-1">
            {samples.filter((s) => s.status === 'Onaylandı (Tarife Uygun)').length}
          </p>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs text-rose-600 font-medium">İhtilaflı / Tarife Değişen</span>
          <p className="text-xl font-mono font-bold text-rose-700 dark:text-rose-400 mt-1">
            {samples.filter((s) => s.status === 'İhtilaflı (GTİP Farkı)').length}
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
        <div className="relative w-full sm:w-80">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Numune No, Beyanname veya Eşya ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-slate-500 shrink-0" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">Tüm Tahlil Kategorileri</option>
            <option value="Alkol / İçecek">Alkol / İçecek</option>
            <option value="Gıda & Yağlar">Gıda & Yağlar</option>
            <option value="Tekstil Elyaf">Tekstil Elyaf</option>
            <option value="Petrol & Akaryakıt">Petrol & Akaryakıt</option>
            <option value="Kimyasal / Polimer">Kimyasal / Polimer</option>
          </select>
        </div>
      </div>

      {/* Samples List */}
      <div className="space-y-3">
        {filteredSamples.map((s) => {
          const isApproved = s.status === 'Onaylandı (Tarife Uygun)';
          const isDisputed = s.status === 'İhtilaflı (GTİP Farkı)';

          return (
            <div
              key={s.id}
              className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 text-xs space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-blue-700 dark:text-blue-400 text-sm">{s.sampleNo}</span>
                  <span className="px-2 py-0.5 rounded font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {s.testCategory}
                  </span>
                  <span className="font-mono text-slate-500">Beyanname: {s.declarationNo}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded font-bold uppercase tracking-wider text-[10px] ${
                      isApproved
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : isDisputed
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {s.status}
                  </span>
                  <span className="font-mono text-slate-600 dark:text-slate-400 font-semibold">
                    Harcı: ₺{s.officialFeeTry.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-500 text-[11px] block">Beyan Edilen Eşya & GTİP:</span>
                  <p className="font-bold text-slate-900 dark:text-slate-100">{s.goodsDescription}</p>
                  {onOpenInExplorer ? (
                    <button
                      type="button"
                      onClick={() => onOpenInExplorer(s.gtipDeclared)}
                      className="font-mono text-blue-700 dark:text-blue-400 text-[11px] hover:underline cursor-pointer"
                    >
                      {s.gtipDeclared}
                    </button>
                  ) : (
                    <p className="font-mono text-blue-700 dark:text-blue-400 text-[11px]">{s.gtipDeclared}</p>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] block">Mühür & Numune Detayı:</span>
                  <p className="font-mono text-slate-800 dark:text-slate-200 font-semibold">{s.sealNumber}</p>
                  <p className="text-slate-600 dark:text-slate-400">{s.sampleQuantity}</p>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] block">Gümrük Amirliği & Sevk Tarihi:</span>
                  <p className="text-slate-800 dark:text-slate-200">{s.customsOffice}</p>
                  <p className="text-slate-500">{s.dispatchDate} {s.resultDate ? `· Sonuç: ${s.resultDate}` : ''}</p>
                </div>
              </div>

              {/* Lab Findings Box */}
              <div
                className={`p-2.5 rounded-md text-xs leading-relaxed ${
                  isDisputed
                    ? 'bg-rose-50 text-rose-900 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-200'
                    : 'bg-slate-50 text-slate-700 dark:bg-slate-800/50 dark:text-slate-300'
                }`}
              >
                <div className="flex items-start gap-1.5">
                  <Microscope className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
                  <div>
                    <strong>Devlet Kimyagerliği Bulgusu: </strong>
                    <span>{s.labFindingsSummary}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-1 text-[11px]">
                <span className="text-slate-500">Mühür altında 2 adet şahit numune gümrük ambarında saklanmaktadır.</span>
                <div className="flex gap-2">
                  {isDisputed && (
                    <button
                      type="button"
                      onClick={() => setWitnessSampleItem(s)}
                      className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
                    >
                      Şahit Numune (2. Tahlil) İtirazı Aç
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300 font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    Sevk Fişi Yazdır
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* New Sample Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 text-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-1.5">
              <FlaskConical className="h-4 w-4 text-blue-600" />
              <span>Devlet Kimyagerliğine Numune Sevk Tutanağı</span>
            </h3>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Numune Takip No</label>
                  <input
                    type="text"
                    value={newSampleNo}
                    onChange={(e) => setNewSampleNo(e.target.value)}
                    className="w-full rounded border border-slate-300 p-2 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Beyanname No</label>
                  <input
                    type="text"
                    value={newDeclNo}
                    onChange={(e) => setNewDeclNo(e.target.value)}
                    className="w-full rounded border border-slate-300 p-2 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">GTİP Kodu</label>
                  <input
                    type="text"
                    value={newGtip}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewGtip(val);
                      const clean = stripGtipDots(val);
                      if (clean.length >= 8) {
                        const matched = items.find((it) => stripGtipDots(it.gtip) === clean);
                        if (matched) setNewDesc(matched.description);
                      }
                    }}
                    className="w-full rounded border border-slate-300 p-2 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Tahlil Kategorisi</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as LabSampleItem['testCategory'])}
                    className="w-full rounded border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Alkol / İçecek">Alkol / İçecek</option>
                    <option value="Gıda & Yağlar">Gıda & Yağlar</option>
                    <option value="Tekstil Elyaf">Tekstil Elyaf</option>
                    <option value="Petrol & Akaryakıt">Petrol & Akaryakıt</option>
                    <option value="Kimyasal / Polimer">Kimyasal / Polimer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Eşya Tanımı</label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Gümrük Mühür Numarası</label>
                  <input
                    type="text"
                    value={newSeal}
                    onChange={(e) => setNewSeal(e.target.value)}
                    className="w-full rounded border border-slate-300 p-2 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Numune Miktarı</label>
                  <input
                    type="text"
                    value={newQty}
                    onChange={(e) => setNewQty(e.target.value)}
                    className="w-full rounded border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Gümrük İdaresi</label>
                  <input
                    type="text"
                    value={newOffice}
                    onChange={(e) => setNewOffice(e.target.value)}
                    className="w-full rounded border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Tahlil Harcı (TRY)</label>
                  <input
                    type="number"
                    min={0}
                    value={newFee}
                    onChange={(e) => setNewFee(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded border border-slate-300 p-2 font-mono font-bold dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3 py-1.5 rounded border border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleAddSample}
                className="px-4 py-1.5 rounded bg-blue-700 text-white font-semibold hover:bg-blue-800 cursor-pointer"
              >
                Kaydet & Sevk Et
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Witness Sample Appeal Modal */}
      {witnessSampleItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 text-xs">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Microscope className="h-4 w-4 text-rose-600" />
                <span>Şahit Numune (İkinci Tahlil) İtiraz Dilekçesi</span>
              </h3>
              <button
                type="button"
                onClick={() => setWitnessSampleItem(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-950 font-mono text-slate-800 dark:text-slate-200 border rounded whitespace-pre-wrap leading-relaxed text-[11px] max-h-[400px] overflow-y-auto">
{`KUZEY KIBRIS TÜRK CUMHURİYETİ
MALİYE BAKANLIĞI
GÜMRÜK VE RÜSUMAT DAİRESİ MÜDÜRLÜĞÜ
${witnessSampleItem.customsOffice.toUpperCase()}

TARİH: ${new Date().toLocaleDateString('tr-TR')}
KONU: Devlet Kimyagerliği Tahlil Raporuna İtiraz ve Şahit Numunenin İkinci Tahlile Sevki Talebi
İLK TAHLİL RAPOR NO: ${witnessSampleItem.sampleNo}
BEYANNAME NO: ${witnessSampleItem.declarationNo}
EŞYA TANIMI: ${witnessSampleItem.goodsDescription}
ŞAHİT NUMUNE MÜHÜR NO: ${witnessSampleItem.sealNumber}

GÜMRÜK VE RÜSUMAT DAİRESİ MÜDÜRLÜĞÜ'NE,

Müdürlüğünüzün yukarıda referansı verilen beyannamesi kapsamında ithali gerçekleştirilen eşyamız için Devlet Kimyagerliği tarafından düzenlenen tahlil raporunda varılan sonuca ve buna bağlı olarak tesis edilen tarife (GTİP) değişikliğine itiraz etmekteyiz.

Üretici fabrikanın orijinal kalite kontrol sertifikası ve akredite uluslararası test raporları eşyamızın beyan ettiğimiz ${witnessSampleItem.gtipDeclared} tarife pozisyonuna tam uyduğunu tevsik etmektedir.

Fasıl 313 Gümrük ve İstihsal Yasası ve Gümrük Laboratuvarı Tüzüğü hükümleri uyarınca, gümrük ambarında yed-i eminde bulunan ${witnessSampleItem.sealNumber} numaralı mühürlü ŞAHİT NUMUNENİN hakem laboratuvara / üniversite tahliline sevk edilerek ikinci bir tahlil yapılmasını saygılarımızla arz ve talep ederiz.

Mükellef / Yetkili Gümrük Müşaviri
İmza ve Kaşe`}
            </div>

            <div className="mt-4 flex items-center justify-between pt-3 border-t">
              <span className="text-slate-500 text-[11px]">Fasıl 313 Md. 89 Gümrük Tahlil İtirazı</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded bg-blue-700 text-white font-semibold hover:bg-blue-800 cursor-pointer"
                >
                  Yazdır (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => setWitnessSampleItem(null)}
                  className="px-3 py-1.5 rounded border border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
