import {fx,quote} from '../Control';import {estimate} from '../utils/taxCalculator';
import {demo,useRecord} from '../utils/cloud';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  History,
  Info,
  Package,
  Plus,
  Printer,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { BondedWarehouseEntry, BondedWarehouseWithdrawalRecord, TariffItem } from '../types/tariff';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';
import { stripGtipDots } from '../utils/searchEngine';
import { loadBondedWarehouses, saveBondedWarehouses } from '../utils/storage';
import { formatPct, formatTry } from '../utils/taxCalculator';

interface BondedWarehouseModuleProps {
  items: TariffItem[];
  onSendToCalculator: (item: TariffItem) => void;
  onOpenInExplorer: (gtip: string) => void;
}

const DEFAULT_WAREHOUSES: BondedWarehouseEntry[] = [
  {
    id: 'wh_1',
    warehouseCode: 'GM-ANT-01',
    warehouseName: 'Gazimağusa Liman Genel Antreposu (A Tipi)',
    warehouseType: 'A Tipi',
    regimeCode: '7100 (Genel Antrepo Girişi)',
    declarationNumber: '2026/GM-4912',
    gtip: '8507.60.00.00.00',
    description: 'Lityum İyon Akümülatörler ve Güneş Enerjisi Depolama Üniteleri',
    consigneeName: 'Akdeniz Enerji ve Solar Ltd.',
    totalQuantity: 1200,
    remainingQuantity: 450,
    withdrawnQuantity: 750,
    unit: 'Adet',
    currency: 'USD',
    cifValueOriginal: 105000,
    cifValueTry: 4042500,
    guaranteeAmountTry: 950000,
    locationDetails: 'Saha A, Blok 3, Raf 12',
    entryDate: '2025-08-15',
    expiryDate: '2026-08-15',
    status: 'Kısmi Çekildi',
    notes: 'Kısmi parti çekilişleri devam ediyor. Teminat mektubu geçerlilik kontrolü yapıldı.',
    withdrawalHistory: [
      {
        id: 'wlog_1',
        date: '2025-10-10',
        drawnQuantity: 400,
        destinationRegime: '4000 (Serbest Dolaşıma Giriş / İthalat)',
        declarationRef: '2025/ITH-8831',
        proRataCifTry: 1347500,
        calculatedTaxesTry: 312000,
        officerNote: '1. Kısmi parti çekilişi tamamlandı.',
      },
      {
        id: 'wlog_2',
        date: '2026-01-20',
        drawnQuantity: 350,
        destinationRegime: '4000 (Serbest Dolaşıma Giriş / İthalat)',
        declarationRef: '2026/ITH-0419',
        proRataCifTry: 1179062,
        calculatedTaxesTry: 273000,
        officerNote: '2. Kısmi parti çekilişi.',
      },
    ],
  },
  {
    id: 'wh_2',
    warehouseCode: 'GR-ANT-03',
    warehouseName: 'Girne Liman Soğuk Hava Özel Antreposu (C Tipi)',
    warehouseType: 'C Tipi',
    regimeCode: '7100 (Özel Antrepo Girişi)',
    declarationNumber: '2026/GR-1084',
    gtip: '2203.00.10.00.00',
    description: 'Şişelenmiş Arpa Maltı Birası ve Malt İçecekleri (Alkol %5)',
    consigneeName: 'Kıbrıs İçecek Dağıtım Ltd.',
    totalQuantity: 10000,
    remainingQuantity: 10000,
    withdrawnQuantity: 0,
    unit: 'Litre',
    currency: 'EUR',
    cifValueOriginal: 45000,
    cifValueTry: 1890000,
    guaranteeAmountTry: 820000,
    locationDetails: 'Soğuk Depo 2, Palet 10-18',
    entryDate: '2026-02-01',
    expiryDate: '2026-08-01',
    status: 'Aktif',
    notes: 'Bira Tüzüğü gereği Sağlık Dairesi numune analizleri beklenmektedir.',
    withdrawalHistory: [],
  },
  {
    id: 'wh_3',
    warehouseCode: 'EC-ANT-02',
    warehouseName: 'Ercan Kargo ve Serbest Antrepo (D Tipi)',
    warehouseType: 'D Tipi',
    regimeCode: '7100 (Özel Sundurma Antreposu)',
    declarationNumber: '2025/EC-0199',
    gtip: '8703.80.00.00.00',
    description: 'Yüzde yüz elektrikli sıfır km binek otomobiller (BEV)',
    consigneeName: 'Toros Otomotiv San. ve Tic.',
    totalQuantity: 20,
    remainingQuantity: 4,
    withdrawnQuantity: 16,
    unit: 'Adet',
    currency: 'EUR',
    cifValueOriginal: 500000,
    cifValueTry: 21000000,
    guaranteeAmountTry: 4200000,
    locationDetails: 'Açık Araç Parkı, Slot 41-44',
    entryDate: '2025-03-10',
    expiryDate: '2026-03-10',
    status: 'Süresi Dolan / Tasfiyelik',
    notes: 'Yasal 1 yıllık süre dolmak üzeredir. Tasfiye Tüzüğü uyarınca süre uzatımı talep edildi.',
    withdrawalHistory: [
      {
        id: 'wlog_3',
        date: '2025-06-15',
        drawnQuantity: 10,
        destinationRegime: '4000 (Serbest Dolaşıma Giriş / İthalat)',
        declarationRef: '2025/ITH-3320',
        proRataCifTry: 10500000,
        calculatedTaxesTry: 1890000,
        officerNote: '10 Adet araç çekildi.',
      },
      {
        id: 'wlog_4',
        date: '2025-11-05',
        drawnQuantity: 6,
        destinationRegime: '4000 (Serbest Dolaşıma Giriş / İthalat)',
        declarationRef: '2025/ITH-7411',
        proRataCifTry: 6300000,
        calculatedTaxesTry: 1134000,
        officerNote: '6 Adet araç çekildi.',
      },
    ],
  },
];

export function BondedWarehouseModule({
  items,
  onSendToCalculator,
  onOpenInExplorer,
}: BondedWarehouseModuleProps) {
  const [warehouses, setWarehouses] = useState<BondedWarehouseEntry[]>(() =>
    loadBondedWarehouses(demo?DEFAULT_WAREHOUSES:[])
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWarehouseType, setSelectedWarehouseType] = useState<string>('Tümü');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('Tümü');

  // Withdrawal Modal State
  const [withdrawalModalItem, setWithdrawalModalItem] = useState<BondedWarehouseEntry | null>(null);
  const [withdrawalQty, setWithdrawalQty] = useState<number>(50);
  const [withdrawalRegime, setWithdrawalRegime] = useState<string>(
    '4000 (Serbest Dolaşıma Giriş / İthalat)'
  );
  const [withdrawalDeclRef, setWithdrawalDeclRef] = useState<string>(demo?('2026/ITH-'):'');
  const [withdrawalOfficerNote, setWithdrawalOfficerNote] = useState<string>('');

  // History Drawer State
  const [historyModalItem, setHistoryModalItem] = useState<BondedWarehouseEntry | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // New Entry Modal State
  const [newEntryModalOpen, setNewEntryModalOpen] = useState(false);
  const [newWarehouseCode, setNewWarehouseCode] = useState(demo?('GM-ANT-01'):'');
  const [newWarehouseName, setNewWarehouseName] = useState(demo?('Gazimağusa Liman Genel Antreposu'):'');
  const [newWarehouseType, setNewWarehouseType] = useState<BondedWarehouseEntry['warehouseType']>('A Tipi');
  const [newRegimeCode, setNewRegimeCode] = useState('7100 (Genel Antrepo Girişi)');
  const [newDeclNo, setNewDeclNo] = useState(demo?(`2026/ANT-${Math.floor(1000 + Math.random() * 9000)}`):'');
  const [newConsignee, setNewConsignee] = useState('');
  const [newGtip, setNewGtip] = useState(demo?(items[0]?.gtip ?? '8507.60.00.00.00'):'');
  const [newDescription, setNewDescription] = useState(demo?(items[0]?.description ?? ''):'');
  const [newTotalQty, setNewTotalQty] = useState(demo?(100):0);
  const [newUnit, setNewUnit] = useState('Adet');
  const [newCurrency, setNewCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'TRY'>('USD');
  const [newCifVal, setNewCifVal] = useState(demo?(10000):0);
  const [newGuarantee, setNewGuarantee] = useState(demo?(85000):0);
  const [newLocation, setNewLocation] = useState(demo?('Açık Ambar Saha B'):'');
  const [newNotes, setNewNotes] = useState('');

  // Sync to localStorage
  const updateWarehouses = (next: BondedWarehouseEntry[]) => {
    setWarehouses(next);
    saveBondedWarehouses(next);
  };

  // Metrics
  const metrics = useMemo(() => {
    const totalEntries = warehouses.length;
    let totalCifTry = 0;
    let totalGuaranteeTry = 0;
    let expiringCount = 0;
    let overdueCount = 0;

    const now = new Date();

    warehouses.forEach((wh) => {
      totalCifTry += wh.cifValueTry * (wh.remainingQuantity / Math.max(1, wh.totalQuantity));
      totalGuaranteeTry += wh.guaranteeAmountTry;

      const expDate = new Date(wh.expiryDate);
      const diffDays = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 0 && wh.remainingQuantity > 0) {
        overdueCount++;
      } else if (diffDays <= 30 && wh.remainingQuantity > 0) {
        expiringCount++;
      }
    });

    return { totalEntries, totalCifTry, totalGuaranteeTry, expiringCount, overdueCount };
  }, [warehouses]);

  // Filtered List
  const filteredWarehouses = useMemo(() => {
    return warehouses.filter((wh) => {
      if (selectedWarehouseType !== 'Tümü' && wh.warehouseType !== selectedWarehouseType) return false;
      if (selectedStatusFilter !== 'Tümü' && wh.status !== selectedStatusFilter) return false;

      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;

      return (
        wh.warehouseCode.toLowerCase().includes(q) ||
        wh.warehouseName.toLowerCase().includes(q) ||
        wh.declarationNumber.toLowerCase().includes(q) ||
        wh.gtip.toLowerCase().includes(q) ||
        wh.description.toLowerCase().includes(q) ||
        wh.consigneeName.toLowerCase().includes(q) ||
        wh.locationDetails.toLowerCase().includes(q)
      );
    });
  }, [warehouses, selectedWarehouseType, selectedStatusFilter, searchQuery]);

  // Withdrawal Submit
  const handleWithdrawalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawalModalItem) return;

    const drawn = Math.min(withdrawalModalItem.remainingQuantity, Math.max(1, withdrawalQty));
    const nextRemaining = withdrawalModalItem.remainingQuantity - drawn;
    const nextWithdrawn = withdrawalModalItem.withdrawnQuantity + drawn;

    let nextStatus: BondedWarehouseEntry['status'] = 'Kısmi Çekildi';
    if (nextRemaining === 0) {
      nextStatus = 'Tamamen Çekildi';
    }

    const proRataCif = Math.round((withdrawalModalItem.cifValueTry / withdrawalModalItem.totalQuantity) * drawn);
    // Estimated duty approx 22% average
    const estimatedTaxes = Math.round(proRataCif * 0.22);

    const newRecord: BondedWarehouseWithdrawalRecord = {
      id: `wlog_${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      drawnQuantity: drawn,
      destinationRegime: withdrawalRegime,
      declarationRef: withdrawalDeclRef,
      proRataCifTry: proRataCif,
      calculatedTaxesTry: estimatedTaxes,
      officerNote: withdrawalOfficerNote || 'Gümrük muayene memuru onaylı kısmi çekiliş.',
    };

    const nextWarehouses = warehouses.map((wh) => {
      if (wh.id === withdrawalModalItem.id) {
        return {
          ...wh,
          remainingQuantity: nextRemaining,
          withdrawnQuantity: nextWithdrawn,
          status: nextStatus,
          withdrawalHistory: [newRecord, ...wh.withdrawalHistory],
        };
      }
      return wh;
    });

    updateWarehouses(nextWarehouses);
    setWithdrawalModalItem(null);
  };

  // Add New Entry Submit
  const handleAddNewEntry = (e: React.FormEvent) => {
    e.preventDefault();

    const rate=fx(newCurrency);if(!rate){alert('Önce üst çubuktan işlem kurunu alın.');return}
    const cifTry = Math.round(newCifVal * rate);

    const today = new Date();
    const entryDateStr = today.toISOString().split('T')[0];
    const expiry = new Date(today);
    expiry.setFullYear(expiry.getFullYear() + 1); // 1 year Fasıl 313 standard
    const expiryDateStr = expiry.toISOString().split('T')[0];

    const newEntry: BondedWarehouseEntry = {
      id: `wh_${Date.now()}`,
      warehouseCode: newWarehouseCode,
      warehouseName: newWarehouseName,
      warehouseType: newWarehouseType,
      regimeCode: newRegimeCode,
      declarationNumber: newDeclNo,
      gtip: newGtip,
      description: newDescription,
      consigneeName: newConsignee || 'Kuzey Kıbrıs İthalat Şirketi',
      totalQuantity: newTotalQty,
      remainingQuantity: newTotalQty,
      withdrawnQuantity: 0,
      unit: newUnit,
      currency: newCurrency,
      cifValueOriginal: newCifVal,
      cifValueTry: cifTry,
      guaranteeAmountTry: newGuarantee,
      locationDetails: newLocation,
      entryDate: entryDateStr,
      expiryDate: expiryDateStr,
      status: 'Aktif',
      notes: newNotes,
      withdrawalHistory: [],
    };

    updateWarehouses([newEntry, ...warehouses]);
    setNewDeclNo(demo?`2026/ANT-${Math.floor(1000 + Math.random() * 9000)}`:'');
    setNewEntryModalOpen(false);
  };

  // Delete Entry
  const handleDeleteEntry = (id: string) => {
    const next = warehouses.filter((w) => w.id !== id);
    updateWarehouses(next);
    setConfirmDeleteId(null);
  };

  // Export to CSV
  const handleExportCsv = () => {
    const headers = [
      'Antrepo Kodu',
      'Antrepo Tipi',
      'Beyanname No',
      'İthalatçı',
      'GTİP',
      'Eşya Tanımı',
      'Toplam Miktar',
      'Kalan Miktar',
      'Birim',
      'Döviz',
      'CIF TRY',
      'Teminat TRY',
      'Giriş Tarihi',
      'Son Çekim Tarihi',
      'Durum',
    ];
    const rows = warehouses.map((w) =>
      toCsvRow([
        w.warehouseCode,
        w.warehouseType,
        w.declarationNumber,
        w.consigneeName,
        w.gtip,
        w.description,
        w.totalQuantity,
        w.remainingQuantity,
        w.unit,
        w.currency,
        w.cifValueTry,
        w.guaranteeAmountTry,
        w.entryDate,
        w.expiryDate,
        w.status,
      ])
    );

    const csvContent = [toCsvRow(headers), ...rows].join('\n');
    downloadTextFile(
      `KKTC_Antrepo_Stok_Raporu_${new Date().toISOString().split('T')[0]}.csv`,
      csvContent,
      'text/csv;charset=utf-8;'
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Top Banner & Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              KKTC Gümrük Antrepoları Yönetimi & Kısmi Çekiliş Takip Sistemi
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Fasıl 313 Gümrük ve İstihsal Yasası Md. 68-75 ve Antrepo Tüzüğü hükümleri uyarınca A, B, C, D, E tipi antrepolardaki eşyaların stok, teminat, yasal süre ve kısmi parti çekilişleri.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Stok Listesi (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Yazdır</span>
          </button>
          <button
            type="button"
            onClick={() => setNewEntryModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Yeni Antrepo Giriş Beyanı</span>
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Kayıtlı Stok Kalemi</span>
            <Package className="h-4 w-4 text-blue-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            {metrics.totalEntries} <span className="text-xs font-normal text-slate-500">kalem</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Antrepolarda kayıtlı tüm partiler</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Kalan Stok CIF Değeri</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatTry(metrics.totalCifTry)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Gümrük vergisi askıda olan mal kıymeti</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Yatırılan Gümrük Teminatı</span>
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="font-display text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {formatTry(metrics.totalGuaranteeTry)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Banka mektubu & nakit teminatlar</div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="flex items-center justify-between text-xs text-amber-800 dark:text-amber-300 mb-1">
            <span>Süresi Yaklaşanlar (&lt;30 Gün)</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="font-display text-2xl font-bold text-amber-700 dark:text-amber-400">
            {metrics.expiringCount}
          </div>
          <div className="text-[11px] text-amber-800 dark:text-amber-300 mt-1">Uzatma veya çekim gerekli</div>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 shadow-sm dark:border-rose-900/40 dark:bg-rose-950/20">
          <div className="flex items-center justify-between text-xs text-rose-800 dark:text-rose-300 mb-1">
            <span>Süresi Dolan / Tasfiyelik</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="font-display text-2xl font-bold text-rose-700 dark:text-rose-400">
            {metrics.overdueCount}
          </div>
          <div className="text-[11px] text-rose-800 dark:text-rose-300 mt-1">Fasıl 313 Tasfiye Tüzüğü tabi</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="mb-6 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Beyanname No, GTİP, Eşya adı, İthalatçı Şirket veya Konum ara..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-4 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={selectedWarehouseType}
            onChange={(e) => setSelectedWarehouseType(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="Tümü">Tüm Antrepo Tipleri (A-E)</option>
            <option value="A Tipi">A Tipi Genel Antrepo</option>
            <option value="B Tipi">B Tipi Genel Antrepo</option>
            <option value="C Tipi">C Tipi Özel Antrepo</option>
            <option value="D Tipi">D Tipi Özel Antrepo</option>
            <option value="E Tipi">E Tipi Özel Depo</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="Tümü">Tüm Durumlar</option>
            <option value="Aktif">Aktif (Tamamı Duruyor)</option>
            <option value="Kısmi Çekildi">Kısmi Çekildi</option>
            <option value="Tamamen Çekildi">Tamamen Çekildi (Kalan: 0)</option>
            <option value="Süresi Dolan / Tasfiyelik">Süresi Dolan / Tasfiyelik</option>
          </select>
        </div>
      </div>

      {/* Warehouse Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {filteredWarehouses.map((wh) => {
          const matchedItem = items.find((i) => i.gtip === wh.gtip);
          const pct = Math.round((wh.remainingQuantity / Math.max(1, wh.totalQuantity)) * 100);

          const now = new Date();
          const expDate = new Date(wh.expiryDate);
          const diffDays = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          const isOverdue = diffDays <= 0 && wh.remainingQuantity > 0;
          const isExpiringSoon = diffDays > 0 && diffDays <= 30 && wh.remainingQuantity > 0;

          return (
            <div
              key={wh.id}
              className={`rounded-2xl border p-5 shadow-sm transition-all flex flex-col justify-between ${
                isOverdue
                  ? 'border-rose-300 bg-rose-50/30 dark:border-rose-900/40 dark:bg-rose-950/10'
                  : isExpiringSoon
                  ? 'border-amber-300 bg-amber-50/30 dark:border-amber-900/40 dark:bg-amber-950/10'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div>
                {/* Header row */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                        {wh.warehouseType} · {wh.warehouseCode}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-mono text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        {wh.regimeCode.split(' ')[0]}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {wh.declarationNumber}
                    </h3>
                    <div className="text-xs text-slate-500 font-medium">{wh.warehouseName}</div>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      wh.status === 'Aktif'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : wh.status === 'Kısmi Çekildi'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : wh.status === 'Tamamen Çekildi'
                        ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    {wh.status}
                  </span>
                </div>

                {/* Consignee & Details */}
                <div className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60 mb-3 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">İthalatçı:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{wh.consigneeName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Konum / Raf:</span>
                    <span className="text-slate-700 dark:text-slate-300">{wh.locationDetails}</span>
                  </div>
                </div>

                {/* Goods details */}
                <div className="space-y-1.5 mb-3 text-xs">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onOpenInExplorer(wh.gtip)}
                      className="font-mono font-bold text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                    >
                      {wh.gtip}
                    </button>
                    <span className="text-slate-500">
                      CIF: {wh.cifValueOriginal.toLocaleString()} {wh.currency} ({formatTry(wh.cifValueTry)})
                    </span>
                  </div>
                  <p className="line-clamp-2 text-slate-600 dark:text-slate-400 text-xs">
                    {wh.description}
                  </p>
                </div>

                {/* Stock Progress Bar */}
                <div className="space-y-1.5 mb-3 rounded-lg border border-slate-100 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/80">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Kalan / Toplam Stok:</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {wh.remainingQuantity.toLocaleString()} / {wh.totalQuantity.toLocaleString()} {wh.unit} (%{pct})
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct === 0
                          ? 'bg-slate-400'
                          : pct < 25
                          ? 'bg-amber-500'
                          : 'bg-blue-600 dark:bg-blue-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>Giriş: {wh.entryDate}</span>
                    <span
                      className={`font-semibold ${
                        isOverdue
                          ? 'text-rose-600 dark:text-rose-400'
                          : isExpiringSoon
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Son: {wh.expiryDate} {isOverdue ? '(DOLDU)' : `(${diffDays} gün)`}
                    </span>
                  </div>
                </div>

                {wh.notes && (
                  <p className="text-[11px] italic text-slate-500 line-clamp-1 mb-2">
                    Not: {wh.notes}
                  </p>
                )}
              </div>

              {/* Action buttons */}
              <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawalModalItem(wh);
                      setWithdrawalQty(Math.min(100, wh.remainingQuantity));
                    }}
                    disabled={wh.remainingQuantity <= 0}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 cursor-pointer shadow-sm"
                  >
                    <Package className="h-3.5 w-3.5" />
                    <span>Kısmi Çekiliş Yap</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHistoryModalItem(wh)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                    title="Çekiliş Geçmişi / Hareket Defteri"
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>({wh.withdrawalHistory.length})</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  {matchedItem ? (
                    <button
                      type="button"
                      onClick={() => onSendToCalculator(matchedItem)}
                      className="text-blue-700 hover:underline dark:text-blue-400 cursor-pointer flex items-center gap-1"
                    >
                      <Scale className="h-3.5 w-3.5" />
                      <span>Vergi Oranlarını Gör</span>
                    </button>
                  ) : <span />}

                  {confirmDeleteId === wh.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(wh.id)}
                        className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                      >
                        Sil
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-slate-300 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        Vazgeç
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(wh.id)}
                      className="text-slate-400 hover:text-rose-600 transition-colors p-1 cursor-pointer"
                      title="Kaydı Sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Partial Withdrawal Modal */}
      {withdrawalModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                  {withdrawalModalItem.warehouseCode}
                </span>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">
                  Antrepodan Kısmi Çekiliş Beyannamesi Tescili
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setWithdrawalModalItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800 space-y-1">
              <div><span className="font-semibold">Antrepo Beyannamesi:</span> {withdrawalModalItem.declarationNumber}</div>
              <div><span className="font-semibold">Eşya:</span> {withdrawalModalItem.gtip} - {withdrawalModalItem.description}</div>
              <div><span className="font-semibold">Mevcut Kalan Miktar:</span> {withdrawalModalItem.remainingQuantity} {withdrawalModalItem.unit}</div>
            </div>

            <form onSubmit={handleWithdrawalSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Çekilecek Miktar ({withdrawalModalItem.unit}) * (Kalan: {withdrawalModalItem.remainingQuantity})
                </label>
                <input
                  type="number"
                  min={1}
                  max={withdrawalModalItem.remainingQuantity}
                  value={withdrawalQty}
                  onChange={(e) => setWithdrawalQty(Number(e.target.value))}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Çekiliş Hedef Rejimi (Gümrük Rejim Kodu) *
                </label>
                <select
                  value={withdrawalRegime}
                  onChange={(e) => setWithdrawalRegime(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="4000 (Serbest Dolaşıma Giriş / İthalat)">4000 - Serbest Dolaşıma Giriş (Yurtiçi Kesin İthalat / Vergiler Ödenir)</option>
                  <option value="3151 (Başka Ülkeye Yeniden İhracat / Transit)">3151 - Yeniden İhracat (Re-export / Transit / Vergisiz Çıkış)</option>
                  <option value="7200 (Antrepolar Arası Nakil)">7200 - Başka Bir Antrepoya Teminatlı Nakil</option>
                  <option value="5100 (Dahilde İşleme Rejimi Kapsamında Çekim)">5100 - Dahilde İşleme Rejimi Altında Şartlı Muafiyetle Çekim</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Çekiliş Beyanname No / Referans No
                </label>
                <input
                  type="text"
                  value={withdrawalDeclRef}
                  onChange={(e) => setWithdrawalDeclRef(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Gümrük Muayene / Müşavir Notu
                </label>
                <input
                  type="text"
                  value={withdrawalOfficerNote}
                  onChange={(e) => setWithdrawalOfficerNote(e.target.value)}
                  placeholder="Gümrük ambar memuru veya tescil notu..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              {/* Live Duty Preview */}
              <div className="rounded-xl bg-slate-900 p-4 text-white dark:bg-slate-950 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Çekilen Partinin Oransal CIF Kıymeti:</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {formatTry(Math.round((withdrawalModalItem.cifValueTry / withdrawalModalItem.totalQuantity) * withdrawalQty))}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Tahmini Tahakkuk Edecek Vergiler (~%22):</span>
                  <span className="font-mono text-amber-400 font-bold">
                    {formatTry(Math.round(((withdrawalModalItem.cifValueTry / withdrawalModalItem.totalQuantity) * withdrawalQty) * 0.22))}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 pt-1">
                  * 3151 veya 7200 transit rejimlerinde vergi ödenmez, teminat serbest bırakılır.
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWithdrawalModalItem(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-sm"
                >
                  Kısmi Çekilişi Onayla & Deftere İşle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Movement History Drawer Modal */}
      {historyModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <History className="h-5 w-5 text-blue-600" />
                  Antrepo Hareket Defteri (Parti Çekiliş Kayıtları)
                </h2>
                <div className="text-xs text-slate-500 mt-1">
                  {historyModalItem.declarationNumber} · {historyModalItem.warehouseName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {historyModalItem.withdrawalHistory.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                Bu antrepo girişine ait henüz hiçbir kısmi çekiliş hareketi yapılmamıştır. Stok tamdır.
              </div>
            ) : (
              <div className="space-y-3">
                {historyModalItem.withdrawalHistory.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {log.drawnQuantity} {historyModalItem.unit} Çekildi
                      </span>
                      <span className="rounded bg-blue-100 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                        {log.date}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Hedef Rejim:</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">{log.destinationRegime}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Çekiliş Beyanname No:</span>
                      <span className="font-mono">{log.declarationRef}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Çekilen CIF / Tahakkuk Vergi:</span>
                      <span>{formatTry(log.proRataCifTry)} / {formatTry(log.calculatedTaxesTry)}</span>
                    </div>
                    {log.officerNote && (
                      <div className="pt-1 text-[11px] italic text-slate-500 border-t border-slate-200 dark:border-slate-700">
                        Memur Notu: {log.officerNote}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setHistoryModalItem(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-slate-800 hover:bg-slate-800"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Warehouse Entry Modal */}
      {newEntryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Plus className="h-5 w-5 text-blue-600" />
                  Yeni Antrepo Giriş Beyannamesi Tescili
                </h2>
                <div className="text-xs text-slate-500 mt-1">
                  Eşyayı gümrük vergilerini askıya alarak KKTC antrepo rejimine kabul edin.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNewEntryModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddNewEntry} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Antrepo Yeri / Adı *
                  </label>
                  <select
                    value={newWarehouseName}
                    onChange={(e) => {
                      setNewWarehouseName(e.target.value);
                      if (e.target.value.includes('Gazimağusa')) {
                        setNewWarehouseCode('GM-ANT-01');
                        setNewWarehouseType('A Tipi');
                      } else if (e.target.value.includes('Girne')) {
                        setNewWarehouseCode('GR-ANT-03');
                        setNewWarehouseType('C Tipi');
                      } else {
                        setNewWarehouseCode('EC-ANT-02');
                        setNewWarehouseType('D Tipi');
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Gazimağusa Liman Genel Antreposu">Gazimağusa Liman Genel Antreposu (A Tipi)</option>
                    <option value="Girne Liman Soğuk Hava Özel Antreposu">Girne Liman Soğuk Hava Özel Antreposu (C Tipi)</option>
                    <option value="Ercan Havalimanı Kargo Antreposu">Ercan Havalimanı Kargo Antreposu (D Tipi)</option>
                    <option value="Lefkoşa Sanayi Bölgesi Özel Sundurma">Lefkoşa Sanayi Bölgesi Özel Sundurma (B Tipi)</option>
                    <option value="Kalecik Akaryakıt Depolama Sahası">Kalecik Akaryakıt Depolama Sahası (E Tipi)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Antrepo Tipi & Rejim Kodu
                  </label>
                  <select
                    value={newRegimeCode}
                    onChange={(e) => setNewRegimeCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="7100 (Genel Antrepo Girişi)">7100 - Genel Antrepo Girişi</option>
                    <option value="7121 (Dahilde İşlemeden Antrepoya)">7121 - Dahilde İşleme Rejiminden Antrepoya</option>
                    <option value="7172 (Antrepodan Antrepoya Nakil)">7172 - Antrepodan Antrepoya Teminatlı Nakil</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Antrepo Beyanname / Tescil No *
                  </label>
                  <input
                    type="text"
                    value={newDeclNo}
                    onChange={(e) => setNewDeclNo(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    İthalatçı / Alıcı Şirket Adı *
                  </label>
                  <input
                    type="text"
                    value={newConsignee}
                    onChange={(e) => setNewConsignee(e.target.value)}
                    placeholder="Şirket unvanı giriniz..."
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Eşya GTİP Kodu (12 Haneli) *
                  </label>
                  <input
                    type="text"
                    value={newGtip}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewGtip(val);
                      const clean = stripGtipDots(val);
                      if (clean.length >= 8) {
                        const matched = items.find((i) => stripGtipDots(i.gtip) === clean);
                        if (matched) setNewDescription(matched.description);
                      }
                    }}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Toplam Miktar ve Birim *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      value={newTotalQty}
                      onChange={(e) => setNewTotalQty(Number(e.target.value))}
                      required
                      className="w-2/3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                    <select
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value)}
                      className="w-1/3 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="Adet">Adet</option>
                      <option value="Kg">Kg</option>
                      <option value="Litre">Litre</option>
                      <option value="Metre">Metre</option>
                      <option value="Paket">Paket</option>
                    </select>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Eşya Ticari Tanımı *
                  </label>
                  <input
                    type="text"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    CIF Değeri ve Döviz Cinsi *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      value={newCifVal}
                      onChange={(e) => setNewCifVal(Number(e.target.value))}
                      required
                      className="w-2/3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                    <select
                      value={newCurrency}
                      onChange={(e) => setNewCurrency(e.target.value as 'USD' | 'EUR' | 'GBP' | 'TRY')}
                      className="w-1/3 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="TRY">TRY</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Gümrüğe Yatırılan Teminat (TRY) *
                  </label>
                  <input
                    type="number"
                    value={newGuarantee}
                    onChange={(e) => setNewGuarantee(Number(e.target.value))}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Antrepo İçi Konum (Raf / Blok)
                  </label>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Özel Notlar
                  </label>
                  <input
                    type="text"
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="İlaç/soğuk zincir vb. özel şartlar..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setNewEntryModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-sm"
                >
                  Antrepo Girişini Tescil Et
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
