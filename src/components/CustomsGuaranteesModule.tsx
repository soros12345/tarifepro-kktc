import {records} from '../utils/cloud';
import {demo,useRecord} from '../utils/cloud';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Banknote,
  Building,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Filter,
  HelpCircle,
  Lock,
  Plus,
  Printer,
  Scale,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';

export interface CustomsGuaranteeItem {
  id: string;
  bankName: string;
  guaranteeNo: string;
  guaranteeType: 'Antrepo Global Teminatı' | 'Geçici İthalat Teminatı' | 'DİR Şartlı Muafiyet' | 'Transit Teminatı' | 'İtiraz / Dava Teminatı';
  currency: 'TRY' | 'USD' | 'EUR';
  amount: number;
  blockedAmount: number;
  customsOffice: string;
  beneficiary: string;
  issueDate: string;
  expiryDate: string;
  declarationRef: string;
  status: 'Aktif' | 'Kritik Vade (<30 Gün)' | 'Süresi Dolan' | 'Fekk Edildi (Kapatıldı)';
  notes: string;
}

const INITIAL_GUARANTEES: CustomsGuaranteeItem[] = [
  {
    id: 'g_1',
    bankName: 'Kıbrıs İktisat Bankası Ltd.',
    guaranteeNo: 'TM-2025/00841',
    guaranteeType: 'Antrepo Global Teminatı',
    currency: 'TRY',
    amount: 5000000,
    blockedAmount: 3450000,
    customsOffice: 'Gazimağusa Liman Gümrüğü',
    beneficiary: 'KKTC Maliye Bakanlığı Gümrük ve Rüsumat Dairesi',
    issueDate: '2025-04-10',
    expiryDate: '2026-04-10',
    declarationRef: 'A Tipi Genel Antrepo Sicil No: 04',
    status: 'Aktif',
    notes: 'Gazimağusa A Tipi Genel Antrepo toplam gümrük vergileri teminatı.',
  },
  {
    id: 'g_2',
    bankName: 'Türkiye İş Bankası A.Ş. (Lefkoşa)',
    guaranteeNo: 'IS-KKTC-9921',
    guaranteeType: 'Geçici İthalat Teminatı',
    currency: 'TRY',
    amount: 1200000,
    blockedAmount: 1200000,
    customsOffice: 'Lefkoşa Merkez Gümrüğü',
    beneficiary: 'KKTC Gümrük ve Rüsumat Dairesi',
    issueDate: '2025-11-20',
    expiryDate: '2026-11-20',
    declarationRef: '2025/G-03481 (İnşaat İş Makinesi)',
    status: 'Aktif',
    notes: '1 yıl süreyle geçici ithal edilen ekskavatör ve kule vinç teminatı.',
  },
  {
    id: 'g_3',
    bankName: 'Creditwest Bank Ltd.',
    guaranteeNo: 'CW-2025-4109',
    guaranteeType: 'DİR Şartlı Muafiyet',
    currency: 'TRY',
    amount: 850000,
    blockedAmount: 620000,
    customsOffice: 'Gazimağusa Liman Gümrüğü',
    beneficiary: 'KKTC Gümrük ve Rüsumat Dairesi',
    issueDate: '2025-01-15',
    expiryDate: '2026-01-15',
    declarationRef: 'DİR İzin Belgesi: 2025/14',
    status: 'Kritik Vade (<30 Gün)',
    notes: 'İhracat taahhütlü hammadde ithalatı şartlı muafiyet teminatı. Vade yaklaşıyor!',
  },
  {
    id: 'g_4',
    bankName: 'Garanti BBVA (Girne)',
    guaranteeNo: 'GR-2024-118',
    guaranteeType: 'İtiraz / Dava Teminatı',
    currency: 'TRY',
    amount: 320000,
    blockedAmount: 0,
    customsOffice: 'Girne Liman Gümrüğü',
    beneficiary: 'KKTC Gümrük ve Rüsumat Dairesi',
    issueDate: '2024-06-01',
    expiryDate: '2025-06-01',
    declarationRef: '2024/G-01129 Emsal Kıymet İtirazı',
    status: 'Fekk Edildi (Kapatıldı)',
    notes: 'Kıymet davası mükellef lehine sonuçlandı; teminat mektubu fekk edilip bankaya iade edildi.',
  },
];

export function CustomsGuaranteesModule() {
  const [guarantees, setGuarantees] = useState<CustomsGuaranteeItem[]>(() => {
    try {
      const saved = records.getItem('tarifepro_kktc_guarantees_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return demo?INITIAL_GUARANTEES:[];
  });

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [fekkModalItem, setFekkModalItem] = useState<CustomsGuaranteeItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // New item form
  const [newBank, setNewBank] = useState<string>(demo?('Kıbrıs İktisat Bankası Ltd.'):'');
  const [newNo, setNewNo] = useState<string>('');
  const [newType, setNewType] = useState<CustomsGuaranteeItem['guaranteeType']>('Antrepo Global Teminatı');
  const [newAmount, setNewAmount] = useState<number>(demo?(1000000):0);
  const [newExpiry, setNewExpiry] = useState<string>(new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0]);
  const [newOffice, setNewOffice] = useState<string>('Gazimağusa Liman Gümrüğü');
  const [newRef, setNewRef] = useState<string>('');

  const saveToStorage = (list: CustomsGuaranteeItem[]) => {
    setGuarantees(list);
    try {
      records.setItem('tarifepro_kktc_guarantees_v1', JSON.stringify(list));
    } catch {}
  };

  // Aggregated Metrics
  const metrics = useMemo(() => {
    const activeList = guarantees.filter((g) => g.status !== 'Fekk Edildi (Kapatıldı)');
    const totalLimit = activeList.reduce((acc, g) => acc + g.amount, 0);
    const totalBlocked = activeList.reduce((acc, g) => acc + g.blockedAmount, 0);
    const freeLimit = totalLimit - totalBlocked;
    const criticalCount = activeList.filter((g) => g.status === 'Kritik Vade (<30 Gün)' || g.status === 'Süresi Dolan').length;

    return {
      totalLimit,
      totalBlocked,
      freeLimit,
      criticalCount,
      activeCount: activeList.length,
    };
  }, [guarantees]);

  const filteredGuarantees = useMemo(() => {
    return guarantees.filter((g) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        g.bankName.toLowerCase().includes(q) ||
        g.guaranteeNo.toLowerCase().includes(q) ||
        g.declarationRef.toLowerCase().includes(q);
      const matchType = typeFilter === 'all' || g.guaranteeType === typeFilter;
      return matchSearch && matchType;
    });
  }, [guarantees, searchQuery, typeFilter]);

  const handleAddGuarantee = () => {
    if (!newNo.trim()) return;
    const item: CustomsGuaranteeItem = {
      id: Date.now().toString(),
      bankName: newBank,
      guaranteeNo: newNo,
      guaranteeType: newType,
      currency: 'TRY',
      amount: newAmount,
      blockedAmount: newAmount * 0.7,
      customsOffice: newOffice,
      beneficiary: 'KKTC Maliye Bakanlığı Gümrük ve Rüsumat Dairesi',
      issueDate: new Date().toISOString().split('T')[0],
      expiryDate: newExpiry,
      declarationRef: newRef || 'Genel Teminat',
      status: 'Aktif',
      notes: 'Sisteme yeni kaydedilen gümrük teminat mektubu.',
    };
    saveToStorage([item, ...guarantees]);
    setModalOpen(false);
    setNewNo('');
    setNewRef('');
  };

  const handleDelete = (id: string) => {
    saveToStorage(guarantees.filter((g) => g.id !== id));
    setConfirmDeleteId(null);
  };

  const handleExportCsv = () => {
    const csvContent = [
      toCsvRow(['KKTC GÜMRÜK TEMİNAT MEKTUBU VE GLOBAL TEMİNAT TAKİP LİSTESİ']),
      toCsvRow([
        'Banka',
        'Mektup No',
        'Tür',
        'Tutar (TRY)',
        'Bloke Edilen (TRY)',
        'Serbest Limit (TRY)',
        'Vade Tarihi',
        'Gümrük Amirliği',
        'Durum',
      ]),
      ...guarantees.map((g) =>
        toCsvRow([
          g.bankName,
          g.guaranteeNo,
          g.guaranteeType,
          g.amount,
          g.blockedAmount,
          g.amount - g.blockedAmount,
          g.expiryDate,
          g.customsOffice,
          g.status,
        ])
      ),
    ].join('\n');

    downloadTextFile(
      `kktc_gumruk_teminatlari_${new Date().toISOString().split('T')[0]}.csv`,
      csvContent,
      'text/csv;charset=utf-8;'
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Gümrük Teminat Mektubu & Global Teminat Takip Paneli
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Fasıl 313 Md. 68-75 uyarınca Antrepo, Geçici İthalat, Dahilde İşleme (DİR) ve itiraz teminat mektuplarının
            limitleri, bloke oranları, vade süreleri ve fekki (iadesi) yönetimi.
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
            <span>Yeni Teminat Ekle</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500">Toplam Teminat Havuzu</span>
          <p className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 mt-1">
            ₺{metrics.totalLimit.toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400">{metrics.activeCount} Aktif Teminat Mektubu</span>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-rose-600 dark:text-rose-400 font-semibold">Bloke / Kullanılan Teminat</span>
          <p className="text-lg font-mono font-bold text-rose-700 dark:text-rose-400 mt-1">
            ₺{metrics.totalBlocked.toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400">
            Kullanım Oranı: %{metrics.totalLimit > 0 ? ((metrics.totalBlocked / metrics.totalLimit) * 100).toFixed(1) : 0}
          </span>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 font-semibold">Serbest Limit (Boşta)</span>
          <p className="text-lg font-mono font-bold text-emerald-700 dark:text-emerald-400 mt-1">
            ₺{metrics.freeLimit.toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400">Yeni eşya çekilişi ve antrepo için hazır</span>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-amber-600 dark:text-amber-400 font-semibold">Vadesi Yaklaşanlar</span>
          <p className="text-lg font-mono font-bold text-amber-700 dark:text-amber-400 mt-1">
            {metrics.criticalCount} Adet
          </p>
          <span className="text-[11px] text-slate-400">Yenilenmesi veya fekki gereken mektuplar</span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Banka, Mektup No veya Beyanname ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-3.5 w-3.5 text-slate-500 shrink-0" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">Tüm Teminat Türleri</option>
            <option value="Antrepo Global Teminatı">Antrepo Global Teminatı</option>
            <option value="Geçici İthalat Teminatı">Geçici İthalat Teminatı</option>
            <option value="DİR Şartlı Muafiyet">DİR Şartlı Muafiyet</option>
            <option value="İtiraz / Dava Teminatı">İtiraz / Dava Teminatı</option>
          </select>
        </div>
      </div>

      {/* Guarantees Table */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="p-3">Banka & Mektup No</th>
              <th className="p-3">Teminat Türü</th>
              <th className="p-3">Toplam Tutar</th>
              <th className="p-3">Bloke / Kullanılan</th>
              <th className="p-3">Serbest Limit</th>
              <th className="p-3">Vade Bitişi</th>
              <th className="p-3">Gümrük İdaresi & Ref</th>
              <th className="p-3">Durum</th>
              <th className="p-3 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredGuarantees.map((g) => {
              const freeAmount = g.amount - g.blockedAmount;
              const isClosed = g.status === 'Fekk Edildi (Kapatıldı)';
              const isCritical = g.status === 'Kritik Vade (<30 Gün)';

              return (
                <tr key={g.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="p-3">
                    <p className="font-bold text-slate-900 dark:text-slate-100">{g.bankName}</p>
                    <p className="font-mono text-slate-500 text-[11px]">{g.guaranteeNo}</p>
                  </td>
                  <td className="p-3">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{g.guaranteeType}</span>
                  </td>
                  <td className="p-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                    ₺{g.amount.toLocaleString()}
                  </td>
                  <td className="p-3 font-mono text-rose-600 dark:text-rose-400 font-semibold">
                    ₺{g.blockedAmount.toLocaleString()}
                  </td>
                  <td className="p-3 font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    ₺{freeAmount.toLocaleString()}
                  </td>
                  <td className="p-3 font-mono">
                    <span className={isCritical ? 'text-amber-600 font-bold' : 'text-slate-700 dark:text-slate-300'}>
                      {g.expiryDate}
                    </span>
                  </td>
                  <td className="p-3">
                    <p className="text-slate-700 dark:text-slate-300 font-medium">{g.customsOffice}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{g.declarationRef}</p>
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isClosed
                          ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          : isCritical
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      }`}
                    >
                      {g.status}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFekkModalItem(g)}
                        className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                        title="Fekk Talep Dilekçesi Oluştur"
                      >
                        Fekk Yazısı
                      </button>
                      {confirmDeleteId === g.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(g.id)}
                            className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                          >
                            Sil
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded border border-slate-300 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            İptal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(g.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Sil"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* New Guarantee Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 text-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-blue-600" />
              <span>Yeni Gümrük Teminat Mektubu Kaydı</span>
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Banka Adı</label>
                <input
                  type="text"
                  value={newBank}
                  onChange={(e) => setNewBank(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Mektup No</label>
                  <input
                    type="text"
                    placeholder="TM-2026/..."
                    value={newNo}
                    onChange={(e) => setNewNo(e.target.value)}
                    className="w-full rounded border border-slate-300 p-2 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Teminat Türü</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as CustomsGuaranteeItem['guaranteeType'])}
                    className="w-full rounded border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Antrepo Global Teminatı">Antrepo Global Teminatı</option>
                    <option value="Geçici İthalat Teminatı">Geçici İthalat Teminatı</option>
                    <option value="DİR Şartlı Muafiyet">DİR Şartlı Muafiyet</option>
                    <option value="İtiraz / Dava Teminatı">İtiraz / Dava Teminatı</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Teminat Tutarı (TRY)</label>
                  <input
                    type="number"
                    min="0"
                    value={newAmount}
                    onChange={(e) => setNewAmount(Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-300 p-2 font-mono font-bold dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Vade Bitiş Tarihi</label>
                  <input
                    type="date"
                    value={newExpiry}
                    onChange={(e) => setNewExpiry(e.target.value)}
                    className="w-full rounded border border-slate-300 p-2 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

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
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">İlişkili Beyanname / Antrepo Ref</label>
                <input
                  type="text"
                  placeholder="örn. 2026/G-0129 veya Antrepo No 04"
                  value={newRef}
                  onChange={(e) => setNewRef(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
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
                onClick={handleAddGuarantee}
                className="px-4 py-1.5 rounded bg-blue-700 text-white font-semibold hover:bg-blue-800 cursor-pointer"
              >
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fekk / Release Petition Generator Modal */}
      {fekkModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 text-xs">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <FileCheck className="h-4 w-4 text-emerald-600" />
                <span>Teminat Mektubu Fekk (İade) Talep Dilekçesi</span>
              </h3>
              <button
                type="button"
                onClick={() => setFekkModalItem(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-950 font-mono text-slate-800 dark:text-slate-200 border rounded whitespace-pre-wrap leading-relaxed text-[11px] max-h-[400px] overflow-y-auto">
{`KUZEY KIBRIS TÜRK CUMHURİYETİ
MALİYE BAKANLIĞI
GÜMRÜK VE RÜSUMAT DAİRESİ MÜDÜRLÜĞÜ
${fekkModalItem.customsOffice.toUpperCase()}

TARİH: ${new Date().toLocaleDateString('tr-TR')}
KONU: Teminat Mektubu Fekki ve İadesi Talebi (Fasıl 313)
TEMİNAT MEKTUBU NO: ${fekkModalItem.guaranteeNo} (${fekkModalItem.bankName})
TUTAR: ₺${fekkModalItem.amount.toLocaleString()}
İLİŞKİLİ REJİM / DOSYA: ${fekkModalItem.declarationRef}

GÜMRÜK VE RÜSUMAT DAİRESİ MÜDÜRLÜĞÜ'NE,

Müdürlüğünüz nezdinde yukarıda bilgileri belirtilen teminat mektubu kapsamında işlem gören eşyalarımızın ithalat / ihracat / transit gümrükleme işlemleri yasal süresi dahilinde eksiksiz tamamlanmış olup, doğan tüm resmi vergiler veznenize makbuz mukabili yatırılmıştır.

Fasıl 313 Gümrük ve İstihsal Yasası'nın ilgili maddeleri gereğince, hazinenin söz konusu işlemden herhangi bir vergi ve rüsum alacağı kalmadığından; bahse konu ${fekkModalItem.guaranteeNo} sayılı kesin teminat mektubunun fekkinin yapılarak tarafımıza / ilgili banka şubesine iade edilmesini saygılarımızla arz ve talep ederiz.

Mükellef / Yetkili Komisyoncu
İmza ve Kaşe`}
            </div>

            <div className="mt-4 flex items-center justify-between pt-3 border-t">
              <span className="text-slate-500 text-[11px]">Fasıl 313 Md. 72 Teminat İadesi Prosedürü</span>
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
                  onClick={() => setFekkModalItem(null)}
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
