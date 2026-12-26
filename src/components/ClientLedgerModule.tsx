import {demo} from '../utils/cloud'
import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Flame,
  HelpCircle,
  Layers,
  Phone,
  Plus,
  Printer,
  Receipt,
  Search,
  Send,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ClientLedgerAccount, LedgerTransaction, LedgerTransactionType } from '../types/dossier';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';

interface ClientLedgerModuleProps {
  clients: ClientLedgerAccount[];
  transactions: LedgerTransaction[];
  onAddTransaction: (tx: LedgerTransaction) => void;
  onSelectClientDossiers?: (clientTaxNo: string) => void;
  initialSelectedTaxNo?: string;
}

export function ClientLedgerModule({
  clients,
  transactions,
  onAddTransaction,
  onSelectClientDossiers,
  initialSelectedTaxNo,
}: ClientLedgerModuleProps) {
  const [selectedClientId, setSelectedClientId] = useState<string>(() => {
    if (initialSelectedTaxNo) {
      const found = clients.find((c) => c.taxNo === initialSelectedTaxNo);
      if (found) return found.clientId;
    }
    return clients[0]?.clientId || '';
  });

  useEffect(() => {
    if (initialSelectedTaxNo) {
      const found = clients.find((c) => c.taxNo === initialSelectedTaxNo);
      if (found) {
        setSelectedClientId(found.clientId);
      }
    }
  }, [initialSelectedTaxNo, clients]);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [isAdvanceModalOpen, setIsAdvanceModalOpen] = useState(false);
  const [activeReceiptTx, setActiveReceiptTx] = useState<LedgerTransaction | null>(null);

  // New advance form state
  const [advAmount, setAdvAmount] = useState<number>(demo?(50000):0);
  const [advMethod, setAdvMethod] = useState<'banka_havale' | 'nakit' | 'kredi_karti' | 'cek'>('banka_havale');
  const [advDocRef, setAdvDocRef] = useState<string>('');
  const [advDesc, setAdvDesc] = useState<string>('Gümrükleme resmi harç ve vergi avansı tahsilatı');
  const [advDossierNo, setAdvDossierNo] = useState<string>('');

  const selectedClient = useMemo(() => {
    return clients.find((c) => c.clientId === selectedClientId) ?? clients[0];
  }, [clients, selectedClientId]);

  // Client transactions
  const clientTransactions = useMemo(() => {
    if (!selectedClient) return [];
    return transactions
      .filter((t) => t.clientId === selectedClient.clientId)
      .filter((t) => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return (
          t.description.toLowerCase().includes(q) ||
          t.documentRefNo.toLowerCase().includes(q) ||
          (t.dossierNo && t.dossierNo.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, selectedClient, typeFilter, searchQuery]);

  // Aggregate metrics across all clients
  const aggregateStats = useMemo(() => {
    let totalAdvances = 0;
    let totalDisbursed = 0;
    let totalCommissions = 0;
    let totalClientDebt = 0; // Negative balances
    let totalBrokerCredit = 0; // Positive balances

    clients.forEach((c) => {
      totalAdvances += c.totalAdvancesTry;
      totalDisbursed += c.totalDisbursementsTry;
      totalCommissions += c.totalCommissionsTry;
      if (c.currentBalanceTry < 0) {
        totalClientDebt += Math.abs(c.currentBalanceTry);
      } else {
        totalBrokerCredit += c.currentBalanceTry;
      }
    });

    return {
      totalAdvances,
      totalDisbursed,
      totalCommissions,
      totalClientDebt,
      totalBrokerCredit,
    };
  }, [clients]);

  // Handle submit new advance
  const handleCreateAdvance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || advAmount <= 0) return;

    const newTx: LedgerTransaction = {
      id: 'TX-' + Date.now(),
      clientId: selectedClient.clientId,
      clientName: selectedClient.companyName,
      dossierNo: advDossierNo || undefined,
      date: new Date().toISOString().split('T')[0],
      type: 'avans_tahsilati',
      description: advDesc,
      documentRefNo: advDocRef || `TAH-2026/${Math.floor(1000 + Math.random() * 9000)}`,
      paymentMethod: advMethod,
      debitTry: 0,
      creditTry: advAmount,
      balanceAfterTry: selectedClient.currentBalanceTry + advAmount,
    };

    onAddTransaction(newTx);
    setIsAdvanceModalOpen(false);
    setAdvAmount(50000);
    setAdvDocRef('');
  };

  // Print statement
  const handlePrintStatement = () => {
    window.print();
  };

  // Export CSV
  const handleExportCsv = () => {
    if (!selectedClient) return;
    const headers = ['Tarih', 'Dosya No', 'Islem Turu', 'Belge No', 'Aciklama', 'Odeme Kanali', 'Borc (TRY)', 'Alacak (TRY)'];
    const rows = clientTransactions.map((tx) =>
      toCsvRow([
        tx.date,
        tx.dossierNo || '-',
        tx.type,
        tx.documentRefNo,
        tx.description,
        tx.paymentMethod,
        tx.debitTry,
        tx.creditTry,
      ])
    );

    const csvText = [toCsvRow(headers), ...rows].join('\n');
    downloadTextFile(
      `Cari_Ekstre_${selectedClient.taxNo}_${new Date().toISOString().split('T')[0]}.csv`,
      csvText,
      'text/csv;charset=utf-8;'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="no-print rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white font-bold shadow-sm">
              <Wallet className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
                Müşteri Cari Hesap & Avans Defteri
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  Resmî Ekstre & Bakiye
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gümrük müşavirliği müşteri avansları, liman/gümrük vezne mahsupları ve komisyon tahsilat ekstresi.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAdvanceModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Yeni Avans Tahsilatı Gir
            </button>
            <button
              type="button"
              onClick={handlePrintStatement}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Yazdır / PDF
            </button>
          </div>
        </div>

        {/* Global Finance Metrics */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Toplam Müşteri Avansı</span>
            <div className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
              ₺{aggregateStats.totalAdvances.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Ödenen Gümrük & Liman Harcı</span>
            <div className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
              ₺{aggregateStats.totalDisbursed.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
            </div>
          </div>

          <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">Broker Kasasındaki Avans</span>
            <div className="mt-1 text-lg font-bold text-emerald-900 dark:text-emerald-100">
              +₺{aggregateStats.totalBrokerCredit.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
            </div>
          </div>

          <div className={`rounded-lg border p-3 ${
            aggregateStats.totalClientDebt > 0
              ? 'border-rose-300 bg-rose-50/60 dark:border-rose-800 dark:bg-rose-950/30'
              : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/40'
          }`}>
            <span className={`text-[11px] font-medium ${
              aggregateStats.totalClientDebt > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-slate-500 dark:text-slate-400'
            }`}>
              Toplam Müvekkil Borcu (Avans Açığı)
            </span>
            <div className={`mt-1 text-lg font-bold ${
              aggregateStats.totalClientDebt > 0 ? 'text-rose-900 dark:text-rose-100' : 'text-slate-900 dark:text-slate-100'
            }`}>
              -₺{aggregateStats.totalClientDebt.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Layout: Client Directory Sidebar + Statement View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Client Selector Directory */}
        <div className="no-print lg:col-span-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="h-4 w-4 text-emerald-600" />
              İthalatçı Müvekkiller ({clients.length})
            </h2>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[620px] pr-1">
            {clients.map((client) => {
              const isSelected = client.clientId === selectedClientId;
              const hasDebt = client.currentBalanceTry < 0;

              return (
                <button
                  key={client.clientId}
                  type="button"
                  onClick={() => setSelectedClientId(client.clientId)}
                  className={`w-full rounded-lg border p-3 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/50 shadow-xs dark:border-emerald-500 dark:bg-emerald-950/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-800 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                        {client.companyName}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">VKN: {client.taxNo}</div>
                    </div>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                        hasDebt
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          : client.currentBalanceTry > 0
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {hasDebt ? '-' : '+'}₺{Math.abs(client.currentBalanceTry).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                    <span>Açık Dosya: {client.openDossiersCount}</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Avans: ₺{client.totalAdvancesTry.toLocaleString('tr-TR')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Client Statement of Account (Printable Sheet) */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {selectedClient ? (
            <div className="space-y-6">
              {/* Official Statement Antet */}
              <div className="border-b-2 border-slate-900 pb-5 dark:border-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-blue-700 uppercase tracking-widest dark:text-blue-400">
                      DOĞU AKDENİZ GÜMRÜK MÜŞAVİRLİĞİ LTD.
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Fasıl 313 Gümrük ve İstihsal Yasası Ruhsat No: KKTC-GM-084
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Liman Yolu Cad. No:12, Gazimağusa · Tel: +90 392 366 45 80
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="inline-block rounded-md bg-slate-900 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white dark:bg-slate-100 dark:text-slate-900">
                      Resmî Cari Hesap Ekstresi
                    </span>
                    <div className="mt-1 text-xs font-medium text-slate-500">
                      Tarih: {new Date().toLocaleDateString('tr-TR')}
                    </div>
                  </div>
                </div>

                {/* Client Box in Statement */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg bg-slate-50 p-3.5 dark:bg-slate-800/60">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Müvekkil / Cari Ünvan</span>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{selectedClient.companyName}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 font-mono">Vergi No: {selectedClient.taxNo}</div>
                    <div className="text-xs text-slate-500">{selectedClient.address}</div>
                  </div>

                  <div className="sm:text-right space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Net Hesap Bakiye Durumu</span>
                    <div className={`text-xl font-bold ${
                      selectedClient.currentBalanceTry < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : selectedClient.currentBalanceTry > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}>
                      {selectedClient.currentBalanceTry < 0 ? '-' : '+'}₺{Math.abs(selectedClient.currentBalanceTry).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs font-medium text-slate-500">
                      {selectedClient.currentBalanceTry < 0
                        ? '⚠️ Müvekkil Borçlu (Avans Açığı Bulunmaktadır)'
                        : selectedClient.currentBalanceTry > 0
                        ? '✅ Müşavir Kasasında Kalan Avans Mevcuttur'
                        : 'Hesap Sıfırlandı (Borç/Alacak Yok)'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action & Filter Toolbar for Statement */}
              <div className="no-print flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <option value="all">Tüm Hareket Türleri</option>
                    <option value="avans_tahsilati">Avans Tahsilatları</option>
                    <option value="gumruk_vergisi">Gümrük Vergisi Ödemeleri</option>
                    <option value="liman_masrafi">Liman & Ordino Masrafları</option>
                    <option value="komisyon_faturasi">Komisyon Faturaları</option>
                  </select>

                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Belge no veya açıklama ara..."
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {onSelectClientDossiers && (
                    <button
                      type="button"
                      onClick={() => onSelectClientDossiers(selectedClient.taxNo)}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300 cursor-pointer"
                    >
                      📁 Dosyalarını Gör ({selectedClient.openDossiersCount})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV İndir
                  </button>
                </div>
              </div>

              {/* Statement Table */}
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-[11px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-3 py-2.5">Tarih</th>
                      <th className="px-3 py-2.5">Dosya Ref</th>
                      <th className="px-3 py-2.5">İşlem & Açıklama</th>
                      <th className="px-3 py-2.5">Belge No</th>
                      <th className="px-3 py-2.5 text-right">Borç / Masraf (₺)</th>
                      <th className="px-3 py-2.5 text-right">Alacak / Avans (₺)</th>
                      <th className="px-3 py-2.5 text-right">Bakiye (₺)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {clientTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-3 py-8 text-center text-slate-400">
                          Bu müvekkile ait cari hareket bulunamadı.
                        </td>
                      </tr>
                    ) : (
                      clientTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="px-3 py-2.5 font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {tx.date}
                          </td>

                          <td className="px-3 py-2.5 font-mono text-[11px] text-blue-600 dark:text-blue-400 whitespace-nowrap">
                            {tx.dossierNo || '-'}
                          </td>

                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">{tx.description}</div>
                            <div className="text-[10px] text-slate-400">Ödeme Kanalı: {tx.paymentMethod.toUpperCase()}</div>
                          </td>

                          <td className="px-3 py-2.5 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setActiveReceiptTx(tx)}
                              className="text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                            >
                              {tx.documentRefNo}
                            </button>
                          </td>

                          <td className="px-3 py-2.5 text-right font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {tx.debitTry > 0 ? `₺${tx.debitTry.toLocaleString('tr-TR')}` : '-'}
                          </td>

                          <td className="px-3 py-2.5 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            {tx.creditTry > 0 ? `₺${tx.creditTry.toLocaleString('tr-TR')}` : '-'}
                          </td>

                          <td className="px-3 py-2.5 text-right font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            ₺{tx.balanceAfterTry.toLocaleString('tr-TR')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {/* Totals Row */}
                  <tfoot className="border-t-2 border-slate-300 bg-slate-50 font-bold dark:border-slate-700 dark:bg-slate-800/80">
                    <tr>
                      <td colSpan={4} className="px-3 py-2.5 text-slate-800 dark:text-slate-200">
                        TOPLAMLAR:
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-900 dark:text-slate-100">
                        ₺{clientTransactions.reduce((s, t) => s + t.debitTry, 0).toLocaleString('tr-TR')}
                      </td>
                      <td className="px-3 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        ₺{clientTransactions.reduce((s, t) => s + t.creditTry, 0).toLocaleString('tr-TR')}
                      </td>
                      <td className="px-3 py-2.5 text-right text-blue-700 dark:text-blue-300">
                        ₺{selectedClient.currentBalanceTry.toLocaleString('tr-TR')}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Stamp & Signature Footer for Printing */}
              <div className="mt-8 grid grid-cols-2 gap-8 pt-6 border-t border-slate-200 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Müvekkil İthalatçı Onayı:</p>
                  <p className="mt-1 text-[11px]">Yukarıdaki bakiye ve cari hesap hareketlerini tetkik edip mutabık olduğumu beyan ederim.</p>
                  <div className="mt-8 border-b border-dashed border-slate-400 w-48" />
                  <p className="mt-1 text-[10px]">İmza / Kaşe</p>
                </div>

                <div className="text-right">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Gümrük Müşaviri Yetkilisi:</p>
                  <p className="mt-1 text-[11px]">Doğu Akdeniz Gümrük Müşavirliği Ltd.</p>
                  <div className="mt-8 border-b border-dashed border-slate-400 w-48 ml-auto" />
                  <p className="mt-1 text-[10px]">Resmî Kaşe & Mühür</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-slate-400">
              Lütfen sol menüden bir müvekkil seçiniz.
            </div>
          )}
        </div>
      </div>

      {/* Advance Payment Modal */}
      {isAdvanceModalOpen && selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Plus className="h-5 w-5 text-emerald-600" />
              Müşteri Avans Tahsilatı Makbuzu Girişi
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Müvekkil: <strong>{selectedClient.companyName}</strong>
            </p>

            <form onSubmit={handleCreateAdvance} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tahsilat Tutarı (TRY)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={advAmount || ''}
                  onChange={(e) => setAdvAmount(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ödeme Yolu / Kanalı
                </label>
                <select
                  value={advMethod}
                  onChange={(e) => setAdvMethod(e.target.value as LedgerTransaction['paymentMethod'])}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value="banka_havale">Banka Havalesi / EFT</option>
                  <option value="nakit">Nakit Tahsilat (Broker Kasası)</option>
                  <option value="kredi_karti">Kredi Kartı / Mail Order</option>
                  <option value="cek">Banka Çeki</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  İlişkili Gümrük Dosya No (İsteğe Bağlı)
                </label>
                <input
                  type="text"
                  value={advDossierNo}
                  onChange={(e) => setAdvDossierNo(e.target.value)}
                  placeholder="Örn: DOS-2026/0418"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tahsilat Makbuz / Dekont No
                </label>
                <input
                  type="text"
                  value={advDocRef}
                  onChange={(e) => setAdvDocRef(e.target.value)}
                  placeholder="Örn: TAH-2026/0410"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Açıklama
                </label>
                <input
                  type="text"
                  value={advDesc}
                  onChange={(e) => setAdvDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAdvanceModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Avansı Hesaba İşle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Transaction Receipt Viewer */}
      {activeReceiptTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Resmî İşlem Makbuzu / Dekontu
              </h3>
              <button
                type="button"
                onClick={() => setActiveReceiptTx(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Müvekkil:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{activeReceiptTx.clientName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Belge / Fiş No:</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{activeReceiptTx.documentRefNo}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">İşlem Tarihi:</span>
                <span>{activeReceiptTx.date}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">İşlem Türü:</span>
                <span className="capitalize">{activeReceiptTx.type.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Ödeme Kanalı:</span>
                <span>{activeReceiptTx.paymentMethod.toUpperCase()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Tutar:</span>
                <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                  ₺{(activeReceiptTx.creditTry || activeReceiptTx.debitTry).toLocaleString('tr-TR')}
                </span>
              </div>
              <div className="py-2 text-slate-600 dark:text-slate-300">
                <span className="text-slate-400">Açıklama:</span> {activeReceiptTx.description}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveReceiptTx(null)}
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
