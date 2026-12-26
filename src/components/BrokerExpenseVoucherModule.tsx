import {demo} from '../utils/cloud'
import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calculator,
  CheckCircle2,
  Coins,
  Copy,
  DollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Percent,
  Plus,
  Printer,
  Receipt,
  Scale,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { GBS_CUSTOMS_OFFICES } from '../data/gbsCodes';
import { TariffItem } from '../types/tariff';
import { CustomsDossier } from '../types/dossier';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';

interface BrokerExpenseVoucherModuleProps {
  items: TariffItem[];
  initialDossier?: CustomsDossier | null;
  onOpenInExplorer?: (query: string) => void;
  onSendToCalculator?: (item: TariffItem) => void;
}

interface ExpenseLine {
  id: string;
  category: 'vergi' | 'liman' | 'resmi_harc' | 'lojistik';
  title: string;
  amountTry: number;
  officialReceiptNo: string;
  isVatSubject: boolean;
}

export function BrokerExpenseVoucherModule({
  items,
  initialDossier,
  onOpenInExplorer,
}: BrokerExpenseVoucherModuleProps) {
  // Broker details
  const [brokerCompany, setBrokerCompany] = useState<string>(demo?('Doğu Akdeniz Gümrük Müşavirliği Ltd.'):'');
  const [brokerLicenseNo, setBrokerLicenseNo] = useState<string>(demo?('KKTC-GM-084'):'');
  const [brokerAddress, setBrokerAddress] = useState<string>(demo?('Liman Yolu Caddesi No:12, Gazimağusa / KKTC'):'');
  const [brokerPhone, setBrokerPhone] = useState<string>(demo?('+90 392 366 45 80'):'');

  // Client details
  const [clientCompany, setClientCompany] = useState<string>(demo?('Kıbrıs Teknoloji & Dağıtım Şti.'):'');
  const [clientTaxNo, setClientTaxNo] = useState<string>(demo?('05-891234-M'):'');
  const [clientAddress, setClientAddress] = useState<string>(demo?('Organize Sanayi Bölgesi 3. Sokak No:8, Lefkoşa'):'');

  // Declaration Reference
  const [declarationNo, setDeclarationNo] = useState<string>(demo?('26DB020000IM005912'):'');
  const [declarationDate, setDeclarationDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [customsOffice, setCustomsOffice] = useState<string>('020000 - Gazimağusa Liman Gümrük Şube Amirliği');
  const [goodsDescription, setGoodsDescription] = useState<string>(demo?('Bilgisayar Parçaları & Elektronik Cihazlar (2x40ft Konteyner)'):'');

  // Advance Payment
  const [advancePaidTry, setAdvancePaidTry] = useState<number>(demo?(350000):0);

  // Agency Fee (Komisyonluk)
  const [commissionFeeTry, setCommissionFeeTry] = useState<number>(demo?(14500):0);
  const [commissionVatRate, setCommissionVatRate] = useState<number>(demo?(16):0);

  // Dynamic Expense Lines
  const [expenseLines, setExpenseLines] = useState<ExpenseLine[]>(!demo?[]:[
    { id: '1', category: 'vergi', title: 'Gümrük Vergisi (GV · Kod: 9000)', amountTry: 82500, officialReceiptNo: '26THK020000049120', isVatSubject: false },
    { id: '2', category: 'vergi', title: 'Fiyat İstikrar Fonu (FİF · Kod: 9040)', amountTry: 45000, officialReceiptNo: '26THK020000049120', isVatSubject: false },
    { id: '3', category: 'resmi_harc', title: 'Gümrük İstatistik & Tescil Harcı', amountTry: 4500, officialReceiptNo: '26THK020000049120', isVatSubject: false },
    { id: '4', category: 'vergi', title: 'İthalde Alınan Stopaj Vergisi (Kod: 9186)', amountTry: 18200, officialReceiptNo: '26THK020000049120', isVatSubject: false },
    { id: '5', category: 'vergi', title: 'İthalat KDV (%16 Matrahı · Kod: 9015)', amountTry: 135800, officialReceiptNo: '26THK020000049120', isVatSubject: false },
    { id: '6', category: 'liman', title: 'Liman Tahliye & Ordino Bedeli', amountTry: 12400, officialReceiptNo: 'ORD-8921', isVatSubject: false },
    { id: '7', category: 'liman', title: 'Liman Ardiye & Sahası İşgaliye', amountTry: 8600, officialReceiptNo: 'ARD-1029', isVatSubject: false },
    { id: '8', category: 'resmi_harc', title: 'Gümrük Mühür & Fazla Mesai', amountTry: 3200, officialReceiptNo: 'HARC-774', isVatSubject: false },
    { id: '9', category: 'lojistik', title: 'Kantar / Çeki ve Liman İçi Taşıma', amountTry: 2500, officialReceiptNo: 'KNT-041', isVatSubject: false },
  ]);

  useEffect(() => {
    if (!initialDossier) return;
    setClientCompany(initialDossier.clientName);
    setClientTaxNo(initialDossier.clientTaxNo);
    setDeclarationNo(initialDossier.declarationNo || initialDossier.dossierNo);
    setDeclarationDate(initialDossier.registeredDate || new Date().toISOString().split('T')[0]);
    setCustomsOffice(initialDossier.customsOffice);
    setGoodsDescription(`${initialDossier.goodsDescription} (GTİP: ${initialDossier.primaryGtip})`);
    setAdvancePaidTry(initialDossier.advanceReceivedTry);
    setCommissionFeeTry(initialDossier.commissionFeeTry);
    setCommissionVatRate(initialDossier.commissionVatRate);

    if (initialDossier.expenses.length > 0) {
      setExpenseLines(
        initialDossier.expenses.flatMap((e): ExpenseLine[] => {
          if (e.category === 'komisyon') return [];
          const cat: ExpenseLine['category'] =
            e.category === 'harc' ? 'resmi_harc' : e.category;
          return [
            {
              id: e.id,
              category: cat,
              title: e.title,
              amountTry: e.amountTry,
              officialReceiptNo: e.receiptNo,
              isVatSubject: false,
            },
          ];
        })
      );
    } else {
      const fallbackLines: ExpenseLine[] = [];
      if (initialDossier.totalTaxesPaidTry > 0) {
        fallbackLines.push({
          id: `${initialDossier.id}-tax`,
          category: 'vergi',
          title: 'Resmî Gümrük Vergileri (GV / FİF / KDV / Stopaj)',
          amountTry: initialDossier.totalTaxesPaidTry,
          officialReceiptNo: initialDossier.declarationNo || 'VEZNE',
          isVatSubject: false,
        });
      }
      if (initialDossier.totalPortFeesPaidTry > 0) {
        fallbackLines.push({
          id: `${initialDossier.id}-port`,
          category: 'liman',
          title: 'Liman Ardiye, Ordino & Tahliye Masrafları',
          amountTry: initialDossier.totalPortFeesPaidTry,
          officialReceiptNo: 'LIMAN',
          isVatSubject: false,
        });
      }
      if (initialDossier.otherExpensesPaidTry > 0) {
        fallbackLines.push({
          id: `${initialDossier.id}-other`,
          category: 'resmi_harc',
          title: 'Diğer Resmi Harç & Lojistik Giderler',
          amountTry: initialDossier.otherExpensesPaidTry,
          officialReceiptNo: 'HARC',
          isVatSubject: false,
        });
      }
      setExpenseLines(fallbackLines);
    }
  }, [initialDossier]);

  // Calculations
  const totalTaxesTry = useMemo(() => {
    return expenseLines
      .filter((l) => l.category === 'vergi')
      .reduce((sum, l) => sum + l.amountTry, 0);
  }, [expenseLines]);

  const totalOtherExpensesTry = useMemo(() => {
    return expenseLines
      .filter((l) => l.category !== 'vergi')
      .reduce((sum, l) => sum + l.amountTry, 0);
  }, [expenseLines]);

  const commissionVatTry = commissionFeeTry * (commissionVatRate / 100);
  const totalCommissionWithVat = commissionFeeTry + commissionVatTry;

  const grandTotalDisbursements = totalTaxesTry + totalOtherExpensesTry + totalCommissionWithVat;
  const netBalanceDueTry = grandTotalDisbursements - advancePaidTry;

  const handleAddLine = () => {
    const newLine: ExpenseLine = {
      id: Date.now().toString(),
      category: 'resmi_harc',
      title: 'Yeni Masraf Kalemi',
      amountTry: 1000,
      officialReceiptNo: '',
      isVatSubject: false,
    };
    setExpenseLines([...expenseLines, newLine]);
  };

  const handleRemoveLine = (id: string) => {
    setExpenseLines(expenseLines.filter((l) => l.id !== id));
  };

  const handleUpdateLine = (id: string, patch: Partial<ExpenseLine>) => {
    setExpenseLines(expenseLines.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleExportCsv = () => {
    const csvRows = [
      toCsvRow(['KKTC GÜMRÜK MÜŞAVİRLİĞİ İŞ VE MASRAF DEKONTU']),
      toCsvRow([`Müşavir: ${brokerCompany} (${brokerLicenseNo})`]),
      toCsvRow([`Müşteri: ${clientCompany} (Vergi No: ${clientTaxNo})`]),
      toCsvRow([`Beyanname No: ${declarationNo} (Tescil: ${declarationDate})`]),
      toCsvRow([`Gümrük Dairesi: ${customsOffice}`]),
      '',
      toCsvRow(['Kategori', 'Masraf / Vergi Kalemi', 'Makbuz No', 'Tutar (TRY)']),
      ...expenseLines.map((l) => toCsvRow([l.category, l.title, l.officialReceiptNo, l.amountTry])),
      toCsvRow(['komisyon', 'Müşavirlik Hizmet Bedeli', '', commissionFeeTry]),
      toCsvRow(['komisyon', `Komisyon KDV (%${commissionVatRate})`, '', commissionVatTry]),
      '',
      toCsvRow(['TOPLAM VERGİLER', '', '', totalTaxesTry]),
      toCsvRow(['TOPLAM MASRAFLAR', '', '', totalOtherExpensesTry]),
      toCsvRow(['MÜŞAVİRLİK BEDELİ (KDV DAHİL)', '', '', totalCommissionWithVat]),
      toCsvRow(['GENEL TOPLAM MASRAF', '', '', grandTotalDisbursements]),
      toCsvRow(['ALINAN AVANS', '', '', advancePaidTry]),
      toCsvRow(['NET ÖDENECEK / İADE BAKİYE', '', '', netBalanceDueTry]),
    ];

    downloadTextFile(
      `gumruk_dekontu_${declarationNo.replace(/[/\\]/g, '_')}.csv`,
      csvRows.join('\n'),
      'text/csv;charset=utf-8;'
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Receipt className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Gümrük Komisyoncusu Masraf Dekontu & Fatura Sihirbazı
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Fasıl 313 Gümrük ve İstihsal Yasası uyarınca ithalatçı adına ödenen resmi vergiler, liman ardiye/ordino
            masrafları ve komisyon bedelini resmi dekont formatında hesaplayıp yazdırın.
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
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Resmi Dekontu Yazdır (A4 PDF)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form Settings & Expense Item Manager */}
        <div className="lg:col-span-5 space-y-5">
          {/* Header Info Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3 text-xs">
            <h2 className="font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-blue-600" />
              <span>Müşavir & Müşteri Bilgileri</span>
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Gümrük Müşaviri</label>
                <input
                  type="text"
                  value={brokerCompany}
                  onChange={(e) => setBrokerCompany(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Müşavir Ruhsat No</label>
                <input
                  type="text"
                  value={brokerLicenseNo}
                  onChange={(e) => setBrokerLicenseNo(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">İthalatçı Müşteri</label>
                <input
                  type="text"
                  value={clientCompany}
                  onChange={(e) => setClientCompany(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Müşteri Vergi No</label>
                <input
                  type="text"
                  value={clientTaxNo}
                  onChange={(e) => setClientTaxNo(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Beyanname No</label>
                <input
                  type="text"
                  value={declarationNo}
                  onChange={(e) => setDeclarationNo(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold text-blue-700 dark:text-blue-400"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Tescil Tarihi</label>
                <input
                  type="date"
                  value={declarationDate}
                  onChange={(e) => setDeclarationDate(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Gümrük Şube Amirliği</label>
              <input
                type="text"
                list="voucher-gbs-offices"
                value={customsOffice}
                onChange={(e) => setCustomsOffice(e.target.value)}
                className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
              <datalist id="voucher-gbs-offices">
                {GBS_CUSTOMS_OFFICES.map((o) => (
                  <option key={o.code} value={o.gbsLabel} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Expense Items Editor */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-blue-600" />
                <span>Masraf & Vergi Kalemleri ({expenseLines.length})</span>
              </h3>
              <button
                type="button"
                onClick={handleAddLine}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Kalem Ekle</span>
              </button>
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1 text-xs">
              {expenseLines.map((line) => (
                <div
                  key={line.id}
                  className="p-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={line.title}
                      onChange={(e) => handleUpdateLine(line.id, { title: e.target.value })}
                      className="flex-1 font-semibold text-slate-900 dark:text-slate-100 bg-transparent border-b border-dashed border-slate-300 dark:border-slate-700 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(line.id)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer p-0.5"
                      title="Sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-5">
                      <select
                        value={line.category}
                        onChange={(e) => handleUpdateLine(line.id, { category: e.target.value as ExpenseLine['category'] })}
                        className="w-full text-[11px] rounded border border-slate-300 bg-white py-1 px-1.5 dark:border-slate-700 dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                      >
                        <option value="vergi">Resmi Vergi (GV/KDV)</option>
                        <option value="liman">Liman / Ardiye</option>
                        <option value="resmi_harc">Harç / Mesai / Mühür</option>
                        <option value="lojistik">Kantar / Nakliye</option>
                      </select>
                    </div>

                    <div className="col-span-4">
                      <input
                        type="text"
                        placeholder="Makbuz No"
                        value={line.officialReceiptNo}
                        onChange={(e) => handleUpdateLine(line.id, { officialReceiptNo: e.target.value })}
                        className="w-full text-[11px] font-mono rounded border border-slate-300 bg-white py-1 px-1.5 dark:border-slate-700 dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                      />
                    </div>

                    <div className="col-span-3 text-right">
                      <input
                        type="number"
                        min="0"
                        value={line.amountTry}
                        onChange={(e) => handleUpdateLine(line.id, { amountTry: Number(e.target.value) || 0 })}
                        className="w-full text-xs font-mono font-bold text-right rounded border border-slate-300 bg-white py-1 px-1.5 dark:border-slate-700 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Advance and Commission settings */}
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    Müşavirlik Hizmet Bedeli (Komisyon)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={commissionFeeTry}
                    onChange={(e) => setCommissionFeeTry(Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-300 p-1.5 font-mono text-slate-900 dark:text-slate-100 font-bold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    Alınan Avans (TRY)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={advancePaidTry}
                    onChange={(e) => setAdvancePaidTry(Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-300 p-1.5 font-mono text-emerald-700 dark:text-emerald-400 font-bold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Authentic Printed A4 Dekont Layout */}
        <div className="lg:col-span-7">
          <div className="rounded-lg border-2 border-slate-400 bg-white p-6 shadow-md text-slate-900 min-h-[680px] flex flex-col justify-between">
            <div>
              {/* Header Letterhead */}
              <div className="grid grid-cols-12 border-b-2 border-slate-800 pb-4 mb-4 gap-2">
                <div className="col-span-8">
                  <h3 className="text-base font-extrabold text-slate-900 uppercase">
                    {brokerCompany}
                  </h3>
                  <span className="text-xs text-blue-800 font-semibold block">
                    Gümrük Müşavirliği ve Dış Ticaret Hizmetleri (Ruhsat: {brokerLicenseNo})
                  </span>
                  <p className="text-[11px] text-slate-600 mt-0.5">{brokerAddress} · Tel: {brokerPhone}</p>
                </div>
                <div className="col-span-4 text-right">
                  <span className="text-[10px] font-bold tracking-widest uppercase bg-slate-900 text-white px-2 py-0.5 inline-block">
                    İŞ VE MASRAF DEKONTU
                  </span>
                  <p className="text-xs font-mono font-bold text-slate-800 mt-1.5">No: DKT-{declarationNo.replace('/', '-')}</p>
                  <p className="text-[11px] text-slate-500">Tarih: {declarationDate}</p>
                </div>
              </div>

              {/* Client & Declaration Info Box */}
              <div className="grid grid-cols-2 border border-slate-400 text-xs mb-4 divide-x divide-slate-400 bg-slate-50/50">
                <div className="p-2.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Sayın Mükellef (İthalatçı):</span>
                  <p className="font-bold text-slate-900 mt-0.5">{clientCompany}</p>
                  <p className="text-[11px] text-slate-600">{clientAddress}</p>
                  <p className="text-[10px] font-mono text-slate-500 mt-1">Vergi No: {clientTaxNo}</p>
                </div>
                <div className="p-2.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Gümrükleme Referansları:</span>
                  <p className="font-bold text-blue-900 mt-0.5 font-mono">Beyanname: {declarationNo}</p>
                  <p className="text-[11px] text-slate-700">{customsOffice}</p>
                  <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">Eşya: {goodsDescription}</p>
                </div>
              </div>

              {/* Detailed Expense Table */}
              <table className="w-full text-xs border border-slate-300 divide-y divide-slate-200 mb-4">
                <thead className="bg-slate-100 text-[11px] font-bold text-slate-700 uppercase">
                  <tr>
                    <th className="p-2 text-left">S.No</th>
                    <th className="p-2 text-left">Masraf / Vergi Açıklaması</th>
                    <th className="p-2 text-left">Makbuz / Fiş No</th>
                    <th className="p-2 text-right">Tutar (TRY)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expenseLines.map((line, idx) => (
                    <tr key={line.id} className={line.category === 'vergi' ? 'bg-white' : 'bg-slate-50/30'}>
                      <td className="p-2 font-mono text-slate-500">{idx + 1}</td>
                      <td className="p-2 font-medium text-slate-900">
                        {line.title}
                        {line.category === 'vergi' && (
                          <span className="ml-1 text-[10px] text-blue-700 font-semibold">(Devlet Tahsilatı)</span>
                        )}
                      </td>
                      <td className="p-2 font-mono text-slate-500">{line.officialReceiptNo || '-'}</td>
                      <td className="p-2 text-right font-mono font-bold text-slate-800">
                        ₺{line.amountTry.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  {/* Commission Row */}
                  <tr className="bg-blue-50/40 font-medium">
                    <td className="p-2 font-mono text-slate-500">{expenseLines.length + 1}</td>
                    <td className="p-2 text-blue-900 font-semibold">
                      Gümrük Müşavirlik Hizmet Komisyonu (+%{commissionVatRate} KDV)
                    </td>
                    <td className="p-2 font-mono text-slate-500">MŞV-FATURA</td>
                    <td className="p-2 text-right font-mono font-bold text-blue-900">
                      ₺{totalCommissionWithVat.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Financial Bottom Summary Blocks */}
              <div className="grid grid-cols-2 gap-4 text-xs pt-2 border-t-2 border-slate-800">
                <div className="space-y-1 text-slate-600 text-[11px]">
                  <p>• İşbu masraf dekontu KKTC Gümrük ve İstihsal Yasası gereğince tanzim edilmiştir.</p>
                  <p>• Resmi vergi makbuzları asılları dekont ekinde teslim edilmiştir.</p>
                  <p className="font-semibold text-slate-800 mt-4">Yetkili Gümrük Müşaviri İmza / Kaşe:</p>
                  <div className="h-10 border-b border-dashed border-slate-400 mt-2"></div>
                </div>

                <div className="space-y-1.5 text-right font-mono text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Toplam Gümrük Vergileri:</span>
                    <span className="font-bold">₺{totalTaxesTry.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Liman & Diğer Harcamalar:</span>
                    <span className="font-bold">₺{totalOtherExpensesTry.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-blue-800">
                    <span>Müşavirlik Komisyonu (KDV Dahil):</span>
                    <span className="font-bold">₺{totalCommissionWithVat.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-slate-900 font-extrabold border-t border-slate-300 pt-1 text-sm">
                    <span>GENEL TOPLAM:</span>
                    <span>₺{grandTotalDisbursements.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Alınan Müşteri Avansı:</span>
                    <span>-₺{advancePaidTry.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div
                    className={`flex justify-between font-black text-sm p-2 rounded ${
                      netBalanceDueTry > 0
                        ? 'bg-rose-50 text-rose-900 border border-rose-200'
                        : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    }`}
                  >
                    <span>{netBalanceDueTry >= 0 ? 'ÖDENECEK KALAN BAKİYE:' : 'MÜŞTERİYE İADE EDİLECEK:'}</span>
                    <span>₺{Math.abs(netBalanceDueTry).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-2 border-t border-slate-300 text-[10px] text-slate-500 flex justify-between items-center">
              <span>TarifePro · KKTC Gümrük Müşaviri Otomasyon Sistemi</span>
              <span className="font-mono">Fasıl 313 & Vergi Usul Mevzuatı</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
