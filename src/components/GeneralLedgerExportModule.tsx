import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Filter,
  Layers,
  RefreshCw,
  Scale,
  Send,
  Sparkles,
  Table,
} from 'lucide-react';
import {
  AccountingExportFormat,
  AccountingJournalEntry,
  CustomsDossier,
} from '../types/dossier';
import { copyTextToClipboard, downloadTextFile } from '../utils/csvHelper';

interface GeneralLedgerExportModuleProps {
  dossiers: CustomsDossier[];
}

export function GeneralLedgerExportModule({
  dossiers,
}: GeneralLedgerExportModuleProps) {
  const [selectedFormat, setSelectedFormat] = useState<AccountingExportFormat>('standard_csv');
  const [selectedDossierId, setSelectedDossierId] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('2026-01-01');
  const [dateTo, setDateTo] = useState<string>('2026-12-31');
  const [copied, setCopied] = useState(false);

  // Generate double-entry journal items (Yevmiye Maddeleri) from dossiers & transactions
  const journalEntries = useMemo(() => {
    const entries: AccountingJournalEntry[] = [];

    // Filter relevant dossiers
    const targetDossiers = dossiers.filter((d) => {
      if (selectedDossierId !== 'all' && d.id !== selectedDossierId) return false;
      if (d.createdAt < dateFrom || d.createdAt > dateTo) return false;
      return true;
    });

    targetDossiers.forEach((d) => {
      // 1. Advance payment journal entry (Müşteri Avansı Tahakkuku)
      if (d.advanceReceivedTry > 0) {
        entries.push({
          id: `JE-${d.dossierNo}-ADV-D`,
          dossierNo: d.dossierNo,
          date: d.createdAt,
          accountCode: '102.01.001',
          accountName: 'Banka Ticari Mevduat Hesabı',
          description: `${d.dossierNo} - ${d.clientName} Müşteri Avansı Tahsilatı`,
          debitTry: d.advanceReceivedTry,
          creditTry: 0,
          documentRef: `TAH-${d.dossierNo.replace(/[^0-9]/g, '')}`,
        });

        entries.push({
          id: `JE-${d.dossierNo}-ADV-C`,
          dossierNo: d.dossierNo,
          date: d.createdAt,
          accountCode: '340.01.001',
          accountName: 'Alınan Sipariş & Gümrük Avansları',
          description: `${d.dossierNo} - ${d.clientName} Avans Hesabı`,
          debitTry: 0,
          creditTry: d.advanceReceivedTry,
          documentRef: `TAH-${d.dossierNo.replace(/[^0-9]/g, '')}`,
        });
      }

      // 2. Customs Taxes paid on behalf of client (Gümrük Veznesi GV + FİF + KDV)
      if (d.totalTaxesPaidTry > 0) {
        entries.push({
          id: `JE-${d.dossierNo}-TAX-D`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '120.01.001',
          accountName: `Alıcılar - ${d.clientName}`,
          description: `${d.dossierNo} - Gümrük Vergileri ve Harçları Ödemesi`,
          debitTry: d.totalTaxesPaidTry,
          creditTry: 0,
          documentRef: d.declarationNo || 'VEZ-GUMRUK',
        });

        entries.push({
          id: `JE-${d.dossierNo}-TAX-C`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '102.01.001',
          accountName: 'Banka Ticari Mevduat Hesabı',
          description: `${d.dossierNo} - Gümrük Veznesi Banka Mahsubu`,
          debitTry: 0,
          creditTry: d.totalTaxesPaidTry,
          documentRef: d.declarationNo || 'VEZ-GUMRUK',
        });
      }

      // 3. Port & Demurrage charges (Liman ve Ardiye Masrafları)
      if (d.totalPortFeesPaidTry > 0) {
        entries.push({
          id: `JE-${d.dossierNo}-PORT-D`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '120.01.001',
          accountName: `Alıcılar - ${d.clientName}`,
          description: `${d.dossierNo} - Liman Tahliye, Ordino ve Ardiye Gideri`,
          debitTry: d.totalPortFeesPaidTry,
          creditTry: 0,
          documentRef: 'ORD-LIMAN',
        });

        entries.push({
          id: `JE-${d.dossierNo}-PORT-C`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '102.01.001',
          accountName: 'Banka Ticari Mevduat Hesabı',
          description: `${d.dossierNo} - Liman Başkanlığı Tahsilatı`,
          debitTry: 0,
          creditTry: d.totalPortFeesPaidTry,
          documentRef: 'ORD-LIMAN',
        });
      }

      // 3b. Other disbursement expenses (Diğer Harçlar / Tahlil / Laboratuvar)
      if (d.otherExpensesPaidTry > 0) {
        entries.push({
          id: `JE-${d.dossierNo}-OTH-D`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '120.01.001',
          accountName: `Alıcılar - ${d.clientName}`,
          description: `${d.dossierNo} - Diğer Gümrük Harç & Tahlil Giderleri`,
          debitTry: d.otherExpensesPaidTry,
          creditTry: 0,
          documentRef: 'HRC-DIGER',
        });

        entries.push({
          id: `JE-${d.dossierNo}-OTH-C`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '102.01.001',
          accountName: 'Banka Ticari Mevduat Hesabı',
          description: `${d.dossierNo} - Diğer Harç & Tahlil Ödemesi`,
          debitTry: 0,
          creditTry: d.otherExpensesPaidTry,
          documentRef: 'HRC-DIGER',
        });
      }

      // 4. Brokerage Commission Invoice (Gümrük Müşavirliği Komisyon Geliri & KDV)
      if (d.commissionFeeTry > 0) {
        const vatAmount = d.commissionFeeTry * (d.commissionVatRate / 100);
        const totalInvoice = d.commissionFeeTry + vatAmount;

        entries.push({
          id: `JE-${d.dossierNo}-COMM-D`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '120.01.001',
          accountName: `Alıcılar - ${d.clientName}`,
          description: `${d.dossierNo} - Gümrük Müşavirliği Hizmet Faturası`,
          debitTry: totalInvoice,
          creditTry: 0,
          documentRef: `FAT-${d.dossierNo.replace(/[^0-9]/g, '')}`,
        });

        entries.push({
          id: `JE-${d.dossierNo}-COMM-REV-C`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '600.01.001',
          accountName: 'Yurtiçi Hizmet Gelirleri (Müşavirlik)',
          description: `${d.dossierNo} - Hizmet Bedeli Matrahı`,
          debitTry: 0,
          creditTry: d.commissionFeeTry,
          documentRef: `FAT-${d.dossierNo.replace(/[^0-9]/g, '')}`,
        });

        entries.push({
          id: `JE-${d.dossierNo}-COMM-VAT-C`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '391.01.016',
          accountName: `Hesaplanan KDV (%${d.commissionVatRate})`,
          description: `${d.dossierNo} - Hizmet Bedeli KDV Tahakkuku`,
          debitTry: 0,
          creditTry: vatAmount,
          documentRef: `FAT-${d.dossierNo.replace(/[^0-9]/g, '')}`,
        });
      }

      // 5. Advance netting entry (Avans Mahsubu - Fiş Kapanışı)
      const totalDisbursed =
        d.totalTaxesPaidTry +
        d.totalPortFeesPaidTry +
        d.otherExpensesPaidTry +
        d.commissionFeeTry * (1 + d.commissionVatRate / 100);

      const netOffAmount = Math.min(d.advanceReceivedTry, totalDisbursed);
      if (netOffAmount > 0) {
        entries.push({
          id: `JE-${d.dossierNo}-NET-D`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '340.01.001',
          accountName: 'Alınan Sipariş & Gümrük Avansları',
          description: `${d.dossierNo} - ${d.clientName} Avans Mahsubu`,
          debitTry: netOffAmount,
          creditTry: 0,
          documentRef: `MAH-${d.dossierNo.replace(/[^0-9]/g, '')}`,
        });

        entries.push({
          id: `JE-${d.dossierNo}-NET-C`,
          dossierNo: d.dossierNo,
          date: d.updatedAt,
          accountCode: '120.01.001',
          accountName: `Alıcılar - ${d.clientName}`,
          description: `${d.dossierNo} - Masraf Dekontu Mahsup Kapanışı`,
          debitTry: 0,
          creditTry: netOffAmount,
          documentRef: `MAH-${d.dossierNo.replace(/[^0-9]/g, '')}`,
        });
      }
    });

    return entries;
  }, [dossiers, selectedDossierId, dateFrom, dateTo]);

  // Total balance checks
  const totalDebit = useMemo(() => journalEntries.reduce((s, e) => s + e.debitTry, 0), [journalEntries]);
  const totalCredit = useMemo(() => journalEntries.reduce((s, e) => s + e.creditTry, 0), [journalEntries]);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

  // Generate text for selected accounting format
  const exportFileContent = useMemo(() => {
    if (selectedFormat === 'logo') {
      const escXml = (val: string) =>
        String(val ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&apos;');

      // Logo Go3 / Tiger XML Journal Voucher structure
      return `<?xml version="1.0" encoding="utf-8"?>
<GL_TRANSACTIONS>
  <TRANSACTION>
    <NUMBER>KKTC-GUMRUK-${new Date().toISOString().split('T')[0]}</NUMBER>
    <DATE>${new Date().toISOString().split('T')[0]}</DATE>
    <TYPE>1</TYPE>
    <DESCRIPTION>KKTC Gumruk ve Masraf Dekontu Yevmiye Fisi</DESCRIPTION>
    <LINES>
${journalEntries
  .map(
    (e, idx) => `      <LINE index="${idx + 1}">
        <ACCOUNT_CODE>${escXml(e.accountCode)}</ACCOUNT_CODE>
        <SIGN>${e.debitTry > 0 ? 0 : 1}</SIGN>
        <AMOUNT>${(e.debitTry || e.creditTry).toFixed(2)}</AMOUNT>
        <DESCRIPTION>${escXml(e.description)}</DESCRIPTION>
        <DOC_NUMBER>${escXml(e.documentRef)}</DOC_NUMBER>
      </LINE>`
  )
  .join('\n')}
    </LINES>
  </TRANSACTION>
</GL_TRANSACTIONS>`;
    }

    if (selectedFormat === 'mikro') {
      // Mikro V16 Standard CSV Delimited format
      const header = 'YevmiyeTarihi;HesapKodu;HesapAdi;Borc;Alacak;EvrakNo;Aciklama;DosyaRef';
      const rows = journalEntries.map((e) =>
        [
          e.date,
          e.accountCode,
          `"${e.accountName}"`,
          e.debitTry.toFixed(2),
          e.creditTry.toFixed(2),
          e.documentRef,
          `"${e.description.replace(/"/g, '""')}"`,
          e.dossierNo,
        ].join(';')
      );
      return [header, ...rows].join('\n');
    }

    if (selectedFormat === 'netsis') {
      // Netsis Standard CSV
      const header = 'FIS_NO,TARIH,HESAP_KODU,BORC,ALACAK,ACIKLAMA,BELGE_NO';
      const rows = journalEntries.map((e, idx) =>
        [
          `YEV-${e.date.replace(/-/g, '')}`,
          e.date,
          e.accountCode,
          e.debitTry.toFixed(2),
          e.creditTry.toFixed(2),
          `"${e.description.replace(/"/g, '""')}"`,
          e.documentRef,
        ].join(',')
      );
      return [header, ...rows].join('\n');
    }

    // Default Standard CSV
    const header = 'Tarih,Yevmiye No,Hesap Kodu,Hesap Adi,Borc (TRY),Alacak (TRY),Belge No,Dosya Ref,Aciklama';
    const rows = journalEntries.map((e) =>
      [
        e.date,
        'YEV-2026',
        e.accountCode,
        `"${e.accountName}"`,
        e.debitTry.toFixed(2),
        e.creditTry.toFixed(2),
        e.documentRef,
        e.dossierNo,
        `"${e.description.replace(/"/g, '""')}"`,
      ].join(',')
    );
    return [header, ...rows].join('\n');
  }, [journalEntries, selectedFormat]);

  // Handle Download File
  const handleDownload = () => {
    const ext = selectedFormat === 'logo' ? 'xml' : 'csv';
    const mime = selectedFormat === 'logo' ? 'text/xml;charset=utf-8;' : 'text/csv;charset=utf-8;';
    downloadTextFile(
      `Gumruk_Muhasebe_Aktarim_${selectedFormat}_${new Date().toISOString().split('T')[0]}.${ext}`,
      exportFileContent,
      mime
    );
  };

  // Handle Copy to clipboard
  const handleCopy = async () => {
    const ok = await copyTextToClipboard(exportFileContent);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold shadow-sm">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
                Gümrük Muhasebe & ERP Entegrasyon Köprüsü
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300">
                  Logo / Mikro / Netsis
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gümrük dosyalarını, vezne ödemelerini, liman ardiye makbuzlarını ve komisyon faturalarını Tek Düzen Hesap Planı Yevmiye Fişine dönüştürün.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Kopyalandı!' : 'Metni Kopyala'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Muhasebe Dosyasını İndir
            </button>
          </div>
        </div>

        {/* Filter Controls & Format Picker */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Hedef Muhasebe Yazılımı
            </label>
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value as AccountingExportFormat)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="standard_csv">Standart Genel Muhasebe (Excel / CSV)</option>
              <option value="logo">Logo Yazılım (Tiger / Go 3 - XML)</option>
              <option value="mikro">Mikro Yazılım (V16 / Jump - CSV)</option>
              <option value="netsis">Netsis ERP (Wings / Standard - CSV)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Dosya Filtresi
            </label>
            <select
              value={selectedDossierId}
              onChange={(e) => setSelectedDossierId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Tüm Gümrük Dosyaları</option>
              {dossiers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.dossierNo} - {d.clientName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Başlangıç Tarihi
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Bitiş Tarihi
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>
        </div>

        {/* Verification Check & Balance Banner */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Çift Taraflı Kayıt Dengesi (Borç = Alacak Kontrolü):
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                isBalanced
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
              }`}
            >
              {isBalanced ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mükemmel Dengede (₺{totalDebit.toLocaleString('tr-TR', { maximumFractionDigits: 2 })})
                </>
              ) : (
                <>
                  <AlertCircle className="h-3.5 w-3.5" />
                  Dengesizlik Var! Fark: ₺{Math.abs(totalDebit - totalCredit).toLocaleString('tr-TR')}
                </>
              )}
            </span>
          </div>

          <div className="text-xs text-slate-500">
            Aktarılacak Toplam Yevmiye Satırı: <strong>{journalEntries.length} satır</strong>
          </div>
        </div>
      </div>

      {/* Journal Entries Preview Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Table className="h-4 w-4 text-indigo-600" />
            Yevmiye Defteri Satır Önizlemesi (Tek Düzen Hesap Planı)
          </h2>
          <span className="text-[11px] text-slate-500">
            Biçim: <strong>{selectedFormat.toUpperCase()}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-100/60 text-[10px] uppercase font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2.5">Tarih</th>
                <th className="px-3 py-2.5">Hesap Kodu</th>
                <th className="px-3 py-2.5">Hesap Adı</th>
                <th className="px-3 py-2.5">Belge Ref</th>
                <th className="px-3 py-2.5">Açıklama</th>
                <th className="px-3 py-2.5 text-right">Borç (₺)</th>
                <th className="px-3 py-2.5 text-right">Alacak (₺)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {journalEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Seçilen kriterlere uygun muhasebe kaydı bulunamadı.
                  </td>
                </tr>
              ) : (
                journalEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{entry.date}</td>
                    <td className="px-3 py-2 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      {entry.accountCode}
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">{entry.accountName}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {entry.documentRef}
                    </td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{entry.description}</td>
                    <td className="px-3 py-2 text-right font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {entry.debitTry > 0 ? `₺${entry.debitTry.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}` : '-'}
                    </td>
                    <td className="px-3 py-2 text-right font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {entry.creditTry > 0 ? `₺${entry.creditTry.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}` : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="border-t-2 border-slate-300 bg-slate-50 font-bold dark:border-slate-700 dark:bg-slate-800">
              <tr>
                <td colSpan={5} className="px-3 py-2.5 text-slate-800 dark:text-slate-200">
                  GENEL TOPLAM:
                </td>
                <td className="px-3 py-2.5 text-right text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  ₺{totalDebit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                </td>
                <td className="px-3 py-2.5 text-right text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                  ₺{totalCredit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
