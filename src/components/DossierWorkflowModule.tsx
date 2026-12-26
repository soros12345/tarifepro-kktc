import {demo} from '../utils/cloud'
import {fx,quote} from '../Control';import {estimate} from '../utils/taxCalculator';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Anchor,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FileCheck,
  FilePlus,
  FileSpreadsheet,
  FileText,
  Filter,
  Flame,
  FolderOpen,
  HelpCircle,
  Kanban,
  Layers,
  ListFilter,
  Plus,
  Printer,
  Receipt,
  Search,
  ShieldAlert,
  Ship,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { buildGbsDbyPayloadFromDossier, GBS_CUSTOMS_OFFICES } from '../data/gbsCodes';
import { downloadTextFile } from '../utils/csvHelper';
import {
  ClientLedgerAccount,
  CustomsDossier,
  CustomsRegime,
  DossierExpenseItem,
  DossierStatus,
  InspectionHat,
  TransportMode,
} from '../types/dossier';

interface DossierWorkflowModuleProps {
  dossiers: CustomsDossier[];
  clients: ClientLedgerAccount[];
  onUpdateDossier: (dossier: CustomsDossier) => void;
  onCreateDossier: (dossier: CustomsDossier) => void;
  onDeleteDossier: (id: string) => void;
  onOpenPreflight?: (dossier: CustomsDossier) => void;
  onOpenVoucher?: (dossier: CustomsDossier) => void;
  onOpenDemurrage?: (dossier: CustomsDossier) => void;
  onOpenManifest?: (dossier: CustomsDossier) => void;
  onOpenCustomsLab?: (dossier: CustomsDossier) => void;
  onOpenGuarantees?: (dossier: CustomsDossier) => void;
  onOpenLedger?: (clientTaxNo: string) => void;
}

const STAGE_CONFIG: {
  id: DossierStatus;
  title: string;
  badge: string;
  color: string;
  icon: string;
  description: string;
}[] = [
  {
    id: 'order',
    title: '1. İş Emri & Evrak',
    badge: 'Evrak Kabul',
    color: 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50',
    icon: '📥',
    description: 'İthalatçıdan fatura, konşimento ve noter vekalet kabulü',
  },
  {
    id: 'permits',
    title: '2. Ön İzin & Kurumlar',
    badge: 'Kurum Onayı',
    color: 'border-amber-300 dark:border-amber-700/60 bg-amber-50/40 dark:bg-amber-950/20',
    icon: '📑',
    description: 'Tarım, Ticaret, BTHK veya Sağlık Dairesi uygunluk onayları',
  },
  {
    id: 'preflight',
    title: '3. Pre-Flight & Tescil',
    badge: 'Tescil Aşaması',
    color: 'border-blue-300 dark:border-blue-700/60 bg-blue-50/40 dark:bg-blue-950/20',
    icon: '⚡',
    description: '28 Tüzük denetimi, GTİP teyidi ve beyanname tescil numarası',
  },
  {
    id: 'inspection',
    title: '4. Vezne & Muayene',
    badge: 'Muayene & Hat',
    color: 'border-indigo-300 dark:border-indigo-700/60 bg-indigo-50/40 dark:bg-indigo-950/20',
    icon: '🔍',
    description: 'GV, FİF, KDV vezne ödemesi ve fiziki/belge muayenesi',
  },
  {
    id: 'port_release',
    title: '5. Liman & Çıkış',
    badge: 'Kapı Çıkış',
    color: 'border-cyan-300 dark:border-cyan-700/60 bg-cyan-50/40 dark:bg-cyan-950/20',
    icon: '🚢',
    description: 'Ordino teslimi, ardiye tahakkuku ve liman kapı çıkış fişi',
  },
  {
    id: 'billing',
    title: '6. Dekont & Muhasebe',
    badge: 'Hesap Kapatma',
    color: 'border-emerald-300 dark:border-emerald-700/60 bg-emerald-50/40 dark:bg-emerald-950/20',
    icon: '💰',
    description: 'Masraf dekontu tanzimi, avans mahsubu ve komisyon faturası',
  },
  {
    id: 'closed',
    title: '7. Arşivlendi',
    badge: 'Tamamlandı',
    color: 'border-slate-200 dark:border-slate-800 bg-slate-100/40 dark:bg-slate-900/30',
    icon: '📁',
    description: 'Kapanan ve yasal 5 yıl saklama arşivine kaldırılan dosyalar',
  },
];

const STAGE_ORDER: DossierStatus[] = [
  'order',
  'permits',
  'preflight',
  'inspection',
  'port_release',
  'billing',
  'closed',
];

export function DossierWorkflowModule({
  dossiers,
  clients,
  onUpdateDossier,
  onCreateDossier,
  onDeleteDossier,
  onOpenPreflight,
  onOpenVoucher,
  onOpenDemurrage,
  onOpenManifest,
  onOpenCustomsLab,
  onOpenGuarantees,
  onOpenLedger,
}: DossierWorkflowModuleProps) {
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOffice, setSelectedOffice] = useState<string>('all');
  const [selectedRegime, setSelectedRegime] = useState<string>('all');
  const [selectedHat, setSelectedHat] = useState<string>('all');
  const [showOverdraftOnly, setShowOverdraftOnly] = useState(false);

  // Selected dossier for Drawer / Modal
  const [activeDossierId, setActiveDossierId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newExpenseModalDossier, setNewExpenseModalDossier] = useState<CustomsDossier | null>(null);

  // Expense form state
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseCategory, setExpenseCategory] = useState<'vergi' | 'liman' | 'harc' | 'lojistik'>('vergi');
  const [expenseReceiptNo, setExpenseReceiptNo] = useState('');
  const [expenseAmountTry, setExpenseAmountTry] = useState<number>(0);

  // Filtered dossiers
  const filteredDossiers = useMemo(() => {
    return dossiers.filter((d) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        d.dossierNo.toLowerCase().includes(q) ||
        d.clientName.toLowerCase().includes(q) ||
        d.goodsDescription.toLowerCase().includes(q) ||
        d.primaryGtip.includes(q) ||
        (d.declarationNo && d.declarationNo.toLowerCase().includes(q)) ||
        (d.vesselName && d.vesselName.toLowerCase().includes(q)) ||
        d.containerNos.some((c) => c.toLowerCase().includes(q));

      const matchesOffice = selectedOffice === 'all' || d.customsOffice.includes(selectedOffice);
      const matchesRegime = selectedRegime === 'all' || d.regime === selectedRegime;
      const matchesHat = selectedHat === 'all' || d.inspectionHat === selectedHat;

      const totalDisbursed =
        d.totalTaxesPaidTry +
        d.totalPortFeesPaidTry +
        d.otherExpensesPaidTry +
        d.commissionFeeTry * (1 + d.commissionVatRate / 100);
      const isOverdraft = d.advanceReceivedTry < totalDisbursed;

      const matchesOverdraft = !showOverdraftOnly || isOverdraft;

      return matchesSearch && matchesOffice && matchesRegime && matchesHat && matchesOverdraft;
    });
  }, [dossiers, searchQuery, selectedOffice, selectedRegime, selectedHat, showOverdraftOnly]);

  // Financial summary metrics
  const stats = useMemo(() => {
    let openCount = 0;
    let inspectionCount = 0;
    let portCount = 0;
    let overdraftCount = 0;
    let totalCifVolumeTry = 0;
    let totalAdvancesTry = 0;
    let totalTaxesPaid = 0;

    dossiers.forEach((d) => {
      if (d.status !== 'closed') openCount++;
      if (d.status === 'inspection') inspectionCount++;
      if (d.status === 'port_release') portCount++;
      totalCifVolumeTry += d.cifTry;
      totalAdvancesTry += d.advanceReceivedTry;
      totalTaxesPaid += d.totalTaxesPaidTry;

      const totalDisbursed =
        d.totalTaxesPaidTry +
        d.totalPortFeesPaidTry +
        d.otherExpensesPaidTry +
        d.commissionFeeTry * (1 + d.commissionVatRate / 100);
      if (d.advanceReceivedTry < totalDisbursed) {
        overdraftCount++;
      }
    });

    return {
      openCount,
      inspectionCount,
      portCount,
      overdraftCount,
      totalCifVolumeTry,
      totalAdvancesTry,
      totalTaxesPaid,
    };
  }, [dossiers]);

  const activeDossier = useMemo(() => {
    return dossiers.find((d) => d.id === activeDossierId) ?? null;
  }, [dossiers, activeDossierId]);

  // Stage progression helper
  const handleMoveStage = (dossier: CustomsDossier, direction: 'next' | 'prev') => {
    const curIndex = STAGE_ORDER.indexOf(dossier.status);
    if (direction === 'next' && curIndex < STAGE_ORDER.length - 1) {
      const nextStatus = STAGE_ORDER[curIndex + 1];
      onUpdateDossier({
        ...dossier,
        status: nextStatus,
        updatedAt: new Date().toISOString().split('T')[0],
      });
    } else if (direction === 'prev' && curIndex > 0) {
      const prevStatus = STAGE_ORDER[curIndex - 1];
      onUpdateDossier({
        ...dossier,
        status: prevStatus,
        updatedAt: new Date().toISOString().split('T')[0],
      });
    }
  };

  // Toggle document checked status
  const handleToggleDocument = (dossier: CustomsDossier, docId: string) => {
    const updatedDocs = dossier.documents.map((doc) =>
      doc.id === docId ? { ...doc, uploaded: !doc.uploaded } : doc
    );
    onUpdateDossier({
      ...dossier,
      documents: updatedDocs,
      updatedAt: new Date().toISOString().split('T')[0],
    });
  };

  // Add expense line
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpenseModalDossier || !expenseTitle || expenseAmountTry <= 0) return;

    const newExpense: DossierExpenseItem = {
      id: 'e-' + Date.now(),
      category: expenseCategory,
      title: expenseTitle,
      receiptNo: expenseReceiptNo || 'VEZ-' + Math.floor(10000 + Math.random() * 90000),
      receiptDate: new Date().toISOString().split('T')[0],
      amountTry: expenseAmountTry,
      paidByBroker: true,
    };

    let updatedTaxes = newExpenseModalDossier.totalTaxesPaidTry;
    let updatedPort = newExpenseModalDossier.totalPortFeesPaidTry;
    let updatedOther = newExpenseModalDossier.otherExpensesPaidTry;

    if (expenseCategory === 'vergi') updatedTaxes += expenseAmountTry;
    else if (expenseCategory === 'liman') updatedPort += expenseAmountTry;
    else updatedOther += expenseAmountTry;

    const updatedDossier: CustomsDossier = {
      ...newExpenseModalDossier,
      expenses: [...newExpenseModalDossier.expenses, newExpense],
      totalTaxesPaidTry: updatedTaxes,
      totalPortFeesPaidTry: updatedPort,
      otherExpensesPaidTry: updatedOther,
      updatedAt: new Date().toISOString().split('T')[0],
    };

    onUpdateDossier(updatedDossier);
    setNewExpenseModalDossier(null);
    setExpenseTitle('');
    setExpenseReceiptNo('');
    setExpenseAmountTry(0);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Title */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-bold shadow-sm">
                <Kanban className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  Gümrük İş Dosyası & Pipeline Takip Panosu
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                    Fasıl 313 ERP
                  </span>
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Yeni iş emrinden gümrük veznesi, muayene, liman ardiye ve masraf dekontu muhasebesine kadar uçtan uca dosya yönetimi.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  viewMode === 'kanban'
                    ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-900 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Kanban className="h-3.5 w-3.5" />
                Kanban Pano
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  viewMode === 'list'
                    ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-900 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Tablo / Liste
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <FilePlus className="h-4 w-4" />
              Yeni Dosya Aç
            </button>
          </div>
        </div>

        {/* Quick KPI Metric Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Açık İş Dosyaları</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.openCount}</span>
              <span className="text-[11px] text-slate-400">dosya aktif</span>
            </div>
          </div>

          <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">Vezne & Muayenede</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold text-indigo-900 dark:text-indigo-100">{stats.inspectionCount}</span>
              <span className="text-[11px] text-indigo-600/80 dark:text-indigo-400">Sarı/Kırmızı Hat</span>
            </div>
          </div>

          <div className="rounded-lg border border-cyan-200 bg-cyan-50/40 p-3 dark:border-cyan-900/50 dark:bg-cyan-950/20">
            <span className="text-[11px] font-medium text-cyan-700 dark:text-cyan-300">Liman Tahliye & Kapı</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold text-cyan-900 dark:text-cyan-100">{stats.portCount}</span>
              <span className="text-[11px] text-cyan-600/80 dark:text-cyan-400">çıkış bekliyor</span>
            </div>
          </div>

          <div className={`rounded-lg border p-3 ${
            stats.overdraftCount > 0
              ? 'border-rose-300 bg-rose-50/60 dark:border-rose-800 dark:bg-rose-950/30'
              : 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20'
          }`}>
            <span className={`text-[11px] font-medium ${
              stats.overdraftCount > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'
            }`}>
              Avans Açığı Riski
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className={`text-xl font-bold ${
                stats.overdraftCount > 0 ? 'text-rose-900 dark:text-rose-100' : 'text-emerald-900 dark:text-emerald-100'
              }`}>
                {stats.overdraftCount}
              </span>
              <span className="text-[11px] text-slate-500">
                {stats.overdraftCount > 0 ? 'Müvekkil borçlu!' : 'Avanslar güvende'}
              </span>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-4 lg:col-span-1 rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Yönetilen CIF Hacmi</span>
            <div className="mt-1">
              <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                ₺{stats.totalCifVolumeTry.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="mt-4 flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Dosya no, müvekkil, gemi, konteyner veya GTİP ara..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedOffice}
              onChange={(e) => setSelectedOffice(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Tüm Gümrük Şubeleri</option>
              <option value="Gazimağusa">Gazimağusa Limanı</option>
              <option value="Girne">Girne Limanı</option>
              <option value="Ercan">Ercan Havalimanı</option>
            </select>

            <select
              value={selectedRegime}
              onChange={(e) => setSelectedRegime(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Tüm Rejimler</option>
              <option value="ithalat">İthalat (Serbest Dolaşım)</option>
              <option value="ihracat">İhracat</option>
              <option value="antrepo">Antrepo Rejimi</option>
              <option value="transit">Transit Rejimi</option>
              <option value="gecici_kabul">Geçici Kabul</option>
            </select>

            <select
              value={selectedHat}
              onChange={(e) => setSelectedHat(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Tüm Hatlar</option>
              <option value="yesil">Yeşil Hat (Belgesiz/Muayenesiz)</option>
              <option value="sari">Sarı Hat (Belge Kontrolü)</option>
              <option value="kirmizi">Kırmızı Hat (Fiziki Muayene)</option>
              <option value="mavi">Mavi Hat (Sonradan Kontrol)</option>
            </select>

            <button
              type="button"
              onClick={() => setShowOverdraftOnly(!showOverdraftOnly)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                showOverdraftOnly
                  ? 'border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Sadece Avans Açığı Olanlar
            </button>
          </div>
        </div>
      </div>

      {/* View Mode: Kanban vs Table */}
      {viewMode === 'kanban' ? (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 items-start xl:min-w-[1400px]">
          {STAGE_CONFIG.map((stage) => {
            const stageDossiers = filteredDossiers.filter((d) => d.status === stage.id);
            return (
              <div
                key={stage.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-slate-100/60 p-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900/40 min-h-[550px]"
              >
                {/* Column Header */}
                <div className="mb-3 flex items-center justify-between border-b border-slate-200/80 pb-2 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">{stage.icon}</span>
                    <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">{stage.title}</h2>
                  </div>
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-bold text-slate-700 shadow-xs dark:bg-slate-800 dark:text-slate-200">
                    {stageDossiers.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="flex-1 space-y-3 overflow-y-auto pr-0.5">
                  {stageDossiers.length === 0 ? (
                    <div className="flex h-32 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 text-center text-xs text-slate-400 dark:border-slate-800">
                      <span>Bu aşamada dosya yok</span>
                    </div>
                  ) : (
                    stageDossiers.map((dossier) => {
                      const totalExpenses =
                        dossier.totalTaxesPaidTry +
                        dossier.totalPortFeesPaidTry +
                        dossier.otherExpensesPaidTry +
                        dossier.commissionFeeTry * (1 + dossier.commissionVatRate / 100);
                      const balance = dossier.advanceReceivedTry - totalExpenses;
                      const isOverdraft = balance < 0;
                      const percentUsed =
                        dossier.advanceReceivedTry > 0
                          ? Math.min(100, (totalExpenses / dossier.advanceReceivedTry) * 100)
                          : 100;

                      return (
                        <div
                          key={dossier.id}
                          className="group relative rounded-lg border border-slate-200 bg-white p-3 shadow-sm hover:border-blue-400 transition-all dark:border-slate-700 dark:bg-slate-800"
                        >
                          {/* Dossier Header */}
                          <div className="flex items-start justify-between gap-1">
                            <div>
                              <button
                                type="button"
                                onClick={() => setActiveDossierId(dossier.id)}
                                className="text-xs font-bold text-blue-700 hover:underline dark:text-blue-400 text-left cursor-pointer"
                              >
                                {dossier.dossierNo}
                              </button>
                              <p className="text-[11px] font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                                {dossier.clientName}
                              </p>
                            </div>

                            {/* Inspection Hat Pill */}
                            <span
                              className={`rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider shrink-0 ${
                                dossier.inspectionHat === 'kirmizi'
                                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                                  : dossier.inspectionHat === 'sari'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                                  : dossier.inspectionHat === 'yesil'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                  : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                              }`}
                            >
                              {dossier.inspectionHat} Hat
                            </span>
                          </div>

                          {/* Cargo & Vessel Info */}
                          <div className="mt-2 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <div className="flex items-center gap-1 truncate" title={dossier.goodsDescription}>
                              <Tag className="h-3 w-3 shrink-0 text-slate-400" />
                              <span className="truncate">{dossier.goodsDescription}</span>
                            </div>
                            {dossier.vesselName && (
                              <div className="flex items-center gap-1 truncate text-slate-600 dark:text-slate-300">
                                <Ship className="h-3 w-3 shrink-0 text-blue-500" />
                                <span className="truncate">{dossier.vesselName}</span>
                              </div>
                            )}
                            {dossier.containerNos.length > 0 && (
                              <div className="text-[10px] font-mono text-slate-500 truncate">
                                📦 {dossier.containerNos.join(', ')}
                              </div>
                            )}
                          </div>

                          {/* Financial Health Bar (Advance vs Disbursed) */}
                          <div className="mt-3 rounded-md bg-slate-50 p-2 dark:bg-slate-900/60">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-slate-500 dark:text-slate-400">Avans Kullanımı</span>
                              <span className={`font-semibold ${isOverdraft ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>
                                ₺{totalExpenses.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} / ₺{dossier.advanceReceivedTry.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
                              </span>
                            </div>

                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  isOverdraft
                                    ? 'bg-rose-500'
                                    : percentUsed > 80
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(100, percentUsed)}%` }}
                              />
                            </div>

                            {isOverdraft ? (
                              <div className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                <span>Avans Açığı: -₺{Math.abs(balance).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}</span>
                              </div>
                            ) : (
                              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                                <span>Kalan Avans:</span>
                                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                                  +₺{balance.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Quick Actions Footer */}
                          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-700/60">
                            <div className="flex items-center gap-1">
                              {stage.id !== 'order' && (
                                <button
                                  type="button"
                                  onClick={() => handleMoveStage(dossier, 'prev')}
                                  title="Önceki Aşamaya Geri Al"
                                  className="rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 cursor-pointer"
                                >
                                  ← Geri
                                </button>
                              )}
                              {stage.id !== 'closed' && (
                                <button
                                  type="button"
                                  onClick={() => handleMoveStage(dossier, 'next')}
                                  title="Sonraki Aşamaya İlerlet"
                                  className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900 cursor-pointer"
                                >
                                  İlerle →
                                </button>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => setActiveDossierId(dossier.id)}
                              className="rounded px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              Detaylar
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </div>
      ) : (
        /* Table / List View */
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">Dosya No & Durum</th>
                  <th className="px-4 py-3">Müvekkil & İthalatçı</th>
                  <th className="px-4 py-3">Eşya & GTİP</th>
                  <th className="px-4 py-3">Gümrük / Liman / Taşıt</th>
                  <th className="px-4 py-3">CIF Tutar</th>
                  <th className="px-4 py-3">Alınan Avans</th>
                  <th className="px-4 py-3">Toplam Masraf</th>
                  <th className="px-4 py-3">Kalan Net Bakiye</th>
                  <th className="px-4 py-3 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDossiers.map((dossier) => {
                  const totalExpenses =
                    dossier.totalTaxesPaidTry +
                    dossier.totalPortFeesPaidTry +
                    dossier.otherExpensesPaidTry +
                    dossier.commissionFeeTry * (1 + dossier.commissionVatRate / 100);
                  const balance = dossier.advanceReceivedTry - totalExpenses;
                  const isOverdraft = balance < 0;

                  return (
                    <tr
                      key={dossier.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setActiveDossierId(dossier.id)}
                          className="font-bold text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                        >
                          {dossier.dossierNo}
                        </button>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {STAGE_CONFIG.find((s) => s.id === dossier.status)?.badge ?? dossier.status}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.2 text-[9px] font-semibold uppercase ${
                              dossier.inspectionHat === 'kirmizi'
                                ? 'bg-rose-100 text-rose-700'
                                : dossier.inspectionHat === 'sari'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {dossier.inspectionHat}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {dossier.clientName}
                        </div>
                        <div className="text-[10px] text-slate-400">VKN: {dossier.clientTaxNo}</div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="truncate max-w-[200px] text-slate-700 dark:text-slate-300">
                          {dossier.goodsDescription}
                        </div>
                        <div className="font-mono text-[10px] text-blue-600 dark:text-blue-400">
                          {dossier.primaryGtip}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        <div className="truncate max-w-[160px]">{dossier.customsOffice}</div>
                        <div className="text-[10px] text-slate-500">
                          {dossier.vesselName || dossier.transportMode.toUpperCase()}
                        </div>
                      </td>

                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                        {dossier.cifAmount.toLocaleString('tr-TR')} {dossier.cifCurrency}
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                        ₺{dossier.advanceReceivedTry.toLocaleString('tr-TR')}
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                        ₺{totalExpenses.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`font-bold ${
                            isOverdraft
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isOverdraft ? '-' : '+'}₺{Math.abs(balance).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setActiveDossierId(dossier.id)}
                          className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 cursor-pointer"
                        >
                          Aç
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dossier Detail Drawer / Modal */}
      {activeDossier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                    {activeDossier.dossierNo}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Kayıt: {activeDossier.createdAt} · Sorumlu: {activeDossier.assignedBroker}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {activeDossier.clientName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeDossier.goodsDescription} (GTİP: {activeDossier.primaryGtip})
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveDossierId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Stepper Process Bar */}
            <div className="my-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Gümrükleme Süreci & İş Akışı Aşaması
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleMoveStage(activeDossier, 'prev')}
                    disabled={STAGE_ORDER.indexOf(activeDossier.status) === 0}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                  >
                    ← Önceki Aşama
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveStage(activeDossier, 'next')}
                    disabled={STAGE_ORDER.indexOf(activeDossier.status) === STAGE_ORDER.length - 1}
                    className="rounded bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                  >
                    Sonraki Aşamaya İlerlet →
                  </button>
                </div>
              </div>

              {/* Steps Indicator */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {STAGE_CONFIG.map((stage, idx) => {
                  const currentIdx = STAGE_ORDER.indexOf(activeDossier.status);
                  const isDone = idx < currentIdx;
                  const isCurrent = idx === currentIdx;

                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() =>
                        onUpdateDossier({
                          ...activeDossier,
                          status: stage.id,
                          updatedAt: new Date().toISOString().split('T')[0],
                        })
                      }
                      className={`flex flex-col items-center justify-center p-2 rounded-lg text-center transition-all cursor-pointer ${
                        isCurrent
                          ? 'border-2 border-blue-600 bg-blue-50 text-blue-900 font-bold dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-200'
                          : isDone
                          ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                          : 'border border-slate-200 bg-white text-slate-400 dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      <span className="text-xs mb-0.5">{stage.icon}</span>
                      <span className="text-[10px] leading-tight line-clamp-1">{stage.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Action ERP Shortcuts */}
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 dark:border-blue-900/40 dark:bg-blue-950/20">
              <span className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5 mb-2">
                <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Hızlı Entegre İşlem Köprüleri:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {onOpenPreflight && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenPreflight(activeDossier);
                      setActiveDossierId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 cursor-pointer shadow-xs"
                  >
                    ⚡ Pre-Flight Kontrolüne Aktar
                  </button>
                )}

                {onOpenVoucher && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenVoucher(activeDossier);
                      setActiveDossierId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 cursor-pointer shadow-xs"
                  >
                    🧾 Masraf Dekontu Tanzim Et
                  </button>
                )}

                {onOpenDemurrage && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenDemurrage(activeDossier);
                      setActiveDossierId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer shadow-xs"
                  >
                    ⚓ Liman Ardiye & Demuraj
                  </button>
                )}

                {onOpenManifest && activeDossier.vesselName && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenManifest(activeDossier);
                      setActiveDossierId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer shadow-xs"
                  >
                    🚢 Gemi & Konteyner Takip
                  </button>
                )}

                {onOpenCustomsLab && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenCustomsLab(activeDossier);
                      setActiveDossierId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer shadow-xs"
                  >
                    🧪 Gümrük Laboratuvarı Sevk
                  </button>
                )}

                {onOpenLedger && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenLedger(activeDossier.clientTaxNo);
                      setActiveDossierId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 cursor-pointer shadow-xs"
                  >
                    💰 Cari Hesap Hareketlerine Git
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const payload = buildGbsDbyPayloadFromDossier(activeDossier, 'draft');
                    const slug = (activeDossier.declarationNo || activeDossier.dossierNo).replace(/[^a-zA-Z0-9_-]/g, '_');
                    downloadTextFile(
                      `gbs_dby_${slug}.json`,
                      JSON.stringify(payload, null, 2),
                      'application/json;charset=utf-8;'
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 cursor-pointer shadow-xs"
                >
                  📥 GBS DBY JSON İndir
                </button>
              </div>
            </div>

            {/* Financial Tracking & Overdraft Card */}
            {(() => {
              const totalExpenses =
                activeDossier.totalTaxesPaidTry +
                activeDossier.totalPortFeesPaidTry +
                activeDossier.otherExpensesPaidTry +
                activeDossier.commissionFeeTry * (1 + activeDossier.commissionVatRate / 100);
              const balance = activeDossier.advanceReceivedTry - totalExpenses;
              const isOverdraft = balance < 0;

              return (
                <div className="my-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-700">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      Dosya Avans & Resmi Masraf Takip Tablosu
                    </h3>
                    <button
                      type="button"
                      onClick={() => setNewExpenseModalDossier(activeDossier)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Vezne / Liman Makbuzu Ekle
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/50">
                      <span className="text-[11px] text-slate-500">Alınan Müşteri Avansı</span>
                      <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                        ₺{activeDossier.advanceReceivedTry.toLocaleString('tr-TR')}
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/50">
                      <span className="text-[11px] text-slate-500">Gümrük Vergileri (GV+FİF+KDV)</span>
                      <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                        ₺{activeDossier.totalTaxesPaidTry.toLocaleString('tr-TR')}
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/50">
                      <span className="text-[11px] text-slate-500">Liman & Ardiye & Diğer</span>
                      <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                        ₺{(activeDossier.totalPortFeesPaidTry + activeDossier.otherExpensesPaidTry).toLocaleString('tr-TR')}
                      </div>
                    </div>

                    <div className={`rounded-lg p-3 ${
                      isOverdraft
                        ? 'bg-rose-50 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-900'
                        : 'bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900'
                    }`}>
                      <span className={`text-[11px] font-semibold ${
                        isOverdraft ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'
                      }`}>
                        {isOverdraft ? 'Avans Açığı (Müvekkil Borçlu)' : 'Kalan Avans Bakiyesi'}
                      </span>
                      <div className={`text-base font-bold ${
                        isOverdraft ? 'text-rose-900 dark:text-rose-100' : 'text-emerald-900 dark:text-emerald-100'
                      }`}>
                        {isOverdraft ? '-' : '+'}₺{Math.abs(balance).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
                      </div>
                    </div>
                  </div>

                  {/* Expense Items List */}
                  {activeDossier.expenses.length > 0 && (
                    <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-[10px] uppercase font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          <tr>
                            <th className="px-3 py-2">Masraf / Makbuz Kalemi</th>
                            <th className="px-3 py-2">Kategori</th>
                            <th className="px-3 py-2">Makbuz No</th>
                            <th className="px-3 py-2">Tarih</th>
                            <th className="px-3 py-2 text-right">Tutar (TRY)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {activeDossier.expenses.map((exp) => (
                            <tr key={exp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">{exp.title}</td>
                              <td className="px-3 py-2">
                                <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                                  {exp.category.toUpperCase()}
                                </span>
                              </td>
                              <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-400">{exp.receiptNo}</td>
                              <td className="px-3 py-2 text-slate-500">{exp.receiptDate}</td>
                              <td className="px-3 py-2 text-right font-bold text-slate-900 dark:text-slate-100">
                                ₺{exp.amountTry.toLocaleString('tr-TR')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Documents Checklist */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-800/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-3">
                <FileCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Evrak & Ön İzin Kontrol Listesi
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeDossier.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className={`flex items-start justify-between p-2.5 rounded-lg border transition-all ${
                      doc.uploaded
                        ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                        : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="space-y-0.5 pr-2">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {doc.name}
                      </div>
                      {doc.referenceNo && (
                        <div className="text-[10px] font-mono text-slate-500">Ref: {doc.referenceNo}</div>
                      )}
                      {doc.notes && (
                        <div className="text-[10px] text-amber-600 dark:text-amber-400">{doc.notes}</div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleDocument(activeDossier, doc.id)}
                      className={`rounded px-2 py-1 text-[10px] font-bold shrink-0 cursor-pointer ${
                        doc.uploaded
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {doc.uploaded ? 'Tamamlandı ✓' : 'Eksik / Bekleniyor'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes & Modal Actions */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="text-xs text-slate-500">
                Gümrük İdaresi: <strong>{activeDossier.customsOffice}</strong> · Rejim: <strong>{activeDossier.regime.toUpperCase()}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {confirmDeleteId === activeDossier.id ? (
                  <div className="flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 dark:border-rose-900 dark:bg-rose-950/40">
                    <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      {activeDossier.dossierNo} silinsin mi?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteDossier(activeDossier.id);
                        setConfirmDeleteId(null);
                        setActiveDossierId(null);
                      }}
                      className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      Silmeyi Onayla
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                    >
                      Vazgeç
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(activeDossier.id)}
                    className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    Dosyayı Sil
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setActiveDossierId(null);
                  }}
                  className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Expense Line Modal */}
      {newExpenseModalDossier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Resmi Vezne / Liman Makbuzu Ekle
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Dosya: <strong>{newExpenseModalDossier.dossierNo}</strong> ({newExpenseModalDossier.clientName})
            </p>

            <form onSubmit={handleAddExpense} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Masraf Kategorisi
                </label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as 'vergi' | 'liman' | 'harc' | 'lojistik')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value="vergi">Gümrük Resmi & Fon Veznesi (GV / FİF / KDV)</option>
                  <option value="liman">Liman Tahliye, Ordino & Ardiye</option>
                  <option value="harc">Resmi Harç / Fazla Mesai / Tahlil</option>
                  <option value="lojistik">Kantar / Taşıma / Elleçleme</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Açıklama / Makbuz Başlığı
                </label>
                <input
                  type="text"
                  required
                  value={expenseTitle}
                  onChange={(e) => setExpenseTitle(e.target.value)}
                  placeholder="Örn: Gümrük Vezne Makbuzu GV+FİF"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Resmî Makbuz No
                </label>
                <input
                  type="text"
                  value={expenseReceiptNo}
                  onChange={(e) => setExpenseReceiptNo(e.target.value)}
                  placeholder="Örn: VEZ-49120 veya ORD-8921"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Ödenen Tutar (TRY)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={expenseAmountTry || ''}
                  onChange={(e) => setExpenseAmountTry(Number(e.target.value))}
                  placeholder="0.00"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setNewExpenseModalDossier(null)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  Dosyaya Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Dossier Creation Modal */}
      {isNewModalOpen && (
        <NewDossierModal
          clients={clients}
          onClose={() => setIsNewModalOpen(false)}
          onCreate={(dossier) => {
            onCreateDossier(dossier);
            setIsNewModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

// Subcomponent: New Dossier Modal
interface NewDossierModalProps {
  clients: ClientLedgerAccount[];
  onClose: () => void;
  onCreate: (dossier: CustomsDossier) => void;
}

function NewDossierModal({ clients, onClose, onCreate }: NewDossierModalProps) {
  const [clientName, setClientName] = useState(clients[0]?.companyName || '');
  const [clientTaxNo, setClientTaxNo] = useState(clients[0]?.taxNo || '');
  const [regime, setRegime] = useState<CustomsRegime>('ithalat');
  const [customsOffice, setCustomsOffice] = useState(GBS_CUSTOMS_OFFICES[1].gbsLabel);
  const [declarationNo, setDeclarationNo] = useState('');
  const [transportMode, setTransportMode] = useState<TransportMode>('deniz');
  const [vesselName, setVesselName] = useState('');
  const [containerNos, setContainerNos] = useState('');
  const [primaryGtip, setPrimaryGtip] = useState(demo?('8507.60.00.00.00'):'');
  const [goodsDescription, setGoodsDescription] = useState('');
  const [cifAmount, setCifAmount] = useState(demo?(25000):0);
  const [cifCurrency, setCifCurrency] = useState<'EUR' | 'USD' | 'GBP' | 'TRY'>('EUR');
  const [advanceReceivedTry, setAdvanceReceivedTry] = useState(demo?(150000):0);
  const [assignedBroker, setAssignedBroker] = useState(demo?('Mustafa Yılmaz (Ruhsat: KKTC-GM-084)'):'');

  const handleSelectClient = (cName: string) => {
    setClientName(cName);
    const matched = clients.find((c) => c.companyName === cName);
    if (matched) {
      setClientTaxNo(matched.taxNo);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const rate=fx(cifCurrency);if(!rate){alert('Önce üst çubuktan işlem kurunu alın.');return}
    const containers = containerNos
      ? containerNos.split(',').map((c) => c.trim()).filter(Boolean)
      : [];

    const newDossier: CustomsDossier = {
      id: 'DOS-' + Date.now(),
      dossierNo: `DOS-2026/${Math.floor(1000 + Math.random() * 9000)}`,
      clientName,
      clientTaxNo: clientTaxNo || '05-999999-M',
      regime,
      customsOffice,
      declarationNo: declarationNo.trim() || undefined,
      transportMode,
      vesselName: vesselName || undefined,
      containerNos: containers,
      primaryGtip,
      goodsDescription: goodsDescription || 'Genel Ticari İthalat Emtiası',
      cifCurrency,
      cifAmount,
      exchangeRate: rate,
      cifTry: cifAmount * rate,
      status: 'order',
      inspectionHat: 'sari',
      advanceReceivedTry,
      totalTaxesPaidTry: 0,
      totalPortFeesPaidTry: 0,
      otherExpensesPaidTry: 0,
      commissionFeeTry: 8500,
      commissionVatRate: 16,
      documents: [
        { id: 'd1', name: 'Ticari Fatura (BLG0022)', type: 'fatura', uploaded: false },
        { id: 'd2', name: 'Konşimento / B/L / AWB (BLGRK02)', type: 'konsey', uploaded: false },
        { id: 'd3', name: 'Çeki Listesi (BLGRK12)', type: 'ceki', uploaded: false },
        { id: 'd4', name: 'Noter Onaylı Gümrük Vekaletnamesi', type: 'vekalet', uploaded: false },
        { id: 'd5', name: 'Ön İzin / Uygunluk Belgesi (BLGIMBTHOI / BLGIMEMOOI)', type: 'on_izin', uploaded: false },
      ],
      expenses: [],
      notes: 'Yeni iş emri açıldı. Evrak ve müşteri avansı bekleniyor.',
      assignedBroker,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
    };

    onCreate(newDossier);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FilePlus className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            Yeni Gümrük İş Dosyası Aç (İş Emri Girişi)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Müvekkil / İthalatçı Firma
              </label>
              <select
                value={clientName}
                onChange={(e) => handleSelectClient(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {clients.map((c) => (
                  <option key={c.clientId} value={c.companyName}>
                    {c.companyName} (VKN: {c.taxNo})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Gümrük İdaresi / Şubesi (GBS Kodlu)
              </label>
              <select
                value={customsOffice}
                onChange={(e) => setCustomsOffice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {GBS_CUSTOMS_OFFICES.map((o) => (
                  <option key={o.code} value={o.gbsLabel}>
                    {o.gbsLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              GBS Tescil / Beyanname No (Opsiyonel)
            </label>
            <input
              type="text"
              value={declarationNo}
              onChange={(e) => setDeclarationNo(e.target.value)}
              placeholder="Örn: 26DB010300IM026746"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Gümrük Rejimi
              </label>
              <select
                value={regime}
                onChange={(e) => setRegime(e.target.value as CustomsRegime)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="ithalat">4000 - Serbest Dolaşıma Giriş (İthalat)</option>
                <option value="ihracat">1000 - Kesin İhracat</option>
                <option value="antrepo">7100 - Gümrük Antrepo Rejimi</option>
                <option value="transit">8000 - Transit Rejimi</option>
                <option value="gecici_kabul">5300 - Geçici Kabul</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Taşıma Modu
              </label>
              <select
                value={transportMode}
                onChange={(e) => setTransportMode(e.target.value as TransportMode)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="deniz">Deniz Yolu (Konteyner / Ro-Ro)</option>
                <option value="hava">Hava Yolu (Ercan Kargo)</option>
                <option value="kara">Kara Yolu (TIR)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Gemi / Taşıt Adı
              </label>
              <input
                type="text"
                value={vesselName}
                onChange={(e) => setVesselName(e.target.value)}
                placeholder="Örn: M/V AKDENİZ STAR"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Eşya Ticari Tanımı
              </label>
              <input
                type="text"
                required
                value={goodsDescription}
                onChange={(e) => setGoodsDescription(e.target.value)}
                placeholder="Örn: Güneş Panelleri ve İnvertörler"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Birincil GTİP Kodu (12 Haneli)
              </label>
              <input
                type="text"
                required
                value={primaryGtip}
                onChange={(e) => setPrimaryGtip(e.target.value)}
                placeholder="8507.60.00.00.00"
                className="mt-1 w-full rounded-lg border border-slate-200 font-mono px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                CIF Fatura Tutarı
              </label>
              <input
                type="number"
                required
                min={1}
                value={cifAmount}
                onChange={(e) => setCifAmount(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Döviz Cinsi
              </label>
              <select
                value={cifCurrency}
                onChange={(e) => setCifCurrency(e.target.value as 'EUR' | 'USD' | 'GBP' | 'TRY')}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
                <option value="TRY">TRY (₺)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Alınan Müşteri Avansı (TRY)
              </label>
              <input
                type="number"
                required
                min={0}
                value={advanceReceivedTry}
                onChange={(e) => setAdvanceReceivedTry(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Konteyner Numaraları (Virgülle ayırınız)
            </label>
            <input
              type="text"
              value={containerNos}
              onChange={(e) => setContainerNos(e.target.value)}
              placeholder="Örn: MSCU1234567, MSCU9876543"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 cursor-pointer"
            >
              Dosyayı Aç ve Pipeline'a Ekle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
