import {demo} from '../utils/cloud'
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  CheckCircle2,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Globe2,
  HelpCircle,
  Percent,
  Printer,
  Scale,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ExportOriginCertificateData } from '../types/tariff';

export function OriginCertificateModule() {
  const [docType, setDocType] = useState<'kktc_mense' | 'eur1'>('kktc_mense');
  const [chamberAuthority, setChamberAuthority] = useState<'KTTO' | 'KTSO'>('KTTO');
  const [certSerialSuffix] = useState<number>(() => Math.floor(1000 + Math.random() * 9000));

  // Exporter & Importer Info
  const [exporterName, setExporterName] = useState<string>(demo?('Ada Narenciye & İhracat Kollektif Şti.'):'');
  const [exporterAddress, setExporterAddress] = useState<string>(demo?('Güzelyurt Sanayi Bölgesi No:28, Güzelyurt / KKTC'):'');
  const [exporterKttoNo, setExporterKttoNo] = useState<string>(demo?('KTTO-2024/7812'):'');
  const [importerName, setImporterName] = useState<string>(demo?('Anadolu Dağıtım ve Gıda San. A.Ş.'):'');
  const [importerAddress, setImporterAddress] = useState<string>(demo?('Toptancılar Hali No:45, Mersin / Türkiye'):'');
  const [destinationCountry, setDestinationCountry] = useState<string>(demo?('Türkiye (TR)'):'');
  const [transportDetails, setTransportDetails] = useState<string>(demo?('Deniz Yolu / M/V Toros Ro-Ro (Gazimağusa - Mersin)'):'');

  // Invoice & Item Info
  const [invoiceNo, setInvoiceNo] = useState<string>(demo?('EXP-2026-00412'):'');
  const [invoiceDate, setInvoiceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [gtip, setGtip] = useState<string>(demo?('0805.10.20.00.00'):'');
  const [goodsDescription, setGoodsDescription] = useState<string>(demo?('Taze Valensiya Portakalı (Güzelyurt Mahsulü)'):'');
  const [packageCount, setPackageCount] = useState<number>(demo?(1200):0);
  const [packageType, setPackageType] = useState<string>(demo?('Ahşap Sandık / Paletli'):'');
  const [grossWeightKg, setGrossWeightKg] = useState<number>(demo?(24000):0);
  const [netWeightKg, setNetWeightKg] = useState<number>(demo?(22500):0);

  // Value Added Simulator (Yerli Katma Değer Hesaplayıcı)
  const [fobTotalUsd, setFobTotalUsd] = useState<number>(demo?(18500):0);
  const [importedInputsUsd, setImportedInputsUsd] = useState<number>(demo?(3200):0); // İthal ambalaj vb.
  const [isMinimalProcessingOnly, setIsMinimalProcessingOnly] = useState<boolean>(false);

  const localAddedValueUsd = Math.max(0, fobTotalUsd - importedInputsUsd);
  const localAddedValuePct = fobTotalUsd > 0 ? (localAddedValueUsd / fobTotalUsd) * 100 : 0;

  // Rules of origin logic
  const isOriginApproved = useMemo(() => {
    if (isMinimalProcessingOnly) return false; // Yetersiz işçilik
    return localAddedValuePct >= 35.0; // KKTC menşe eşiği %35
  }, [isMinimalProcessingOnly, localAddedValuePct]);

  const certificateData: ExportOriginCertificateData = {
    documentType: docType,
    certificateNo: `${chamberAuthority}-EXP-2026-${certSerialSuffix}`,
    exporterName,
    exporterAddress,
    exporterKttoNo,
    importerName,
    importerAddress,
    destinationCountry,
    transportDetails,
    invoiceNo,
    invoiceDate,
    packageCount,
    packageType,
    gtip,
    goodsDescription,
    grossWeightKg,
    netWeightKg,
    fobTotalUsd,
    importedInputsUsd,
    localAddedValueUsd,
    localAddedValuePct,
    originRuleSatisfied: isOriginApproved,
    declarationDate: invoiceDate,
    authorizedSignatory: 'Mehmet Özkan (İhracat Müdürü)',
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Globe2 className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              KTTO / KTSO İhracat Menşe Şahadetnamesi & EUR.1 Belge Düzenleyici
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Kıbrıs Türk Ticaret Odası (KTTO) ve Sanayi Odası onaylı Menşe Şahadetnamesi, EUR.1 dolaşım sertifikası
            ve yerli katma değer (%35-%50 kuralı) simülatörü.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Resmi Belgeyi Yazdır (PDF)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Rules of Origin Simulator & Document Form */}
        <div className="lg:col-span-5 space-y-5">
          {/* Document Type Selector */}
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Belge Türü & Onay Makamı
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setChamberAuthority('KTTO')}
                  className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer ${
                    chamberAuthority === 'KTTO'
                      ? 'bg-blue-700 text-white dark:bg-blue-600'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  KTTO (Ticaret Odası)
                </button>
                <button
                  type="button"
                  onClick={() => setChamberAuthority('KTSO')}
                  className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer ${
                    chamberAuthority === 'KTSO'
                      ? 'bg-blue-700 text-white dark:bg-blue-600'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  KTSO (Sanayi Odası)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDocType('kktc_mense')}
                className={`p-2.5 rounded-lg border text-left text-xs font-semibold cursor-pointer transition-all ${
                  docType === 'kktc_mense'
                    ? 'border-blue-600 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-200'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span>KKTC Menşe Şahadetnamesi</span>
                <span className="block text-[10px] font-normal opacity-80 mt-0.5">Certificate of Origin (TC & 3. Ülke)</span>
              </button>

              <button
                type="button"
                onClick={() => setDocType('eur1')}
                className={`p-2.5 rounded-lg border text-left text-xs font-semibold cursor-pointer transition-all ${
                  docType === 'eur1'
                    ? 'border-blue-600 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-200'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span>EUR.1 Dolaşım Sertifikası</span>
                <span className="block text-[10px] font-normal opacity-80 mt-0.5">Movement Certificate (Tercihli Ticaret)</span>
              </button>
            </div>
          </div>

          {/* Value Added & Rules of Origin Simulator */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Percent className="h-4 w-4 text-blue-600" />
                <span>Yerli Katma Değer & Menşe Kuralı Simülatörü</span>
              </h3>
              <span className="text-[11px] font-mono text-slate-500">Eşik: %35</span>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Toplam FOB Satış Bedeli ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={fobTotalUsd}
                  onChange={(e) => setFobTotalUsd(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  İthal Girdi & Hammadde ($ CIF)
                </label>
                <input
                  type="number"
                  min="0"
                  value={importedInputsUsd}
                  onChange={(e) => setImportedInputsUsd(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Checkbox for Minimal Processing */}
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-4 cursor-pointer">
              <input
                type="checkbox"
                checked={isMinimalProcessingOnly}
                onChange={(e) => setIsMinimalProcessingOnly(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Yalnızca basit işçilik / paketleme / etiketleme yapıldı (Yetersiz işlem)</span>
            </label>

            {/* Simulation Result */}
            <div
              className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
                isOriginApproved
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {isOriginApproved ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-600 shrink-0" />
                )}
                <div>
                  <span className="font-bold block">
                    {isOriginApproved ? 'MENŞE STATÜSÜ KAZANILDI (KKTC MENŞELİ)' : 'MENŞE ŞARTI SAĞLANAMADI'}
                  </span>
                  <span className="text-[11px] opacity-90">
                    Yerli Katma Değer: %{localAddedValuePct.toFixed(1)} (${localAddedValueUsd.toLocaleString()})
                  </span>
                </div>
              </div>

              <span className="font-bold text-xs font-mono">
                {isOriginApproved ? 'KTTO Onayına Uygun' : 'Reddedilir'}
              </span>
            </div>
          </div>

          {/* Form Details */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3 text-xs">
            <h3 className="font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-2">
              Sevkiyat ve Belge Parametreleri
            </h3>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">İhracatçı Firma</label>
              <input
                type="text"
                value={exporterName}
                onChange={(e) => setExporterName(e.target.value)}
                className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Alıcı (İthalatçı) Firma & Ülke</label>
              <input
                type="text"
                value={importerName}
                onChange={(e) => setImporterName(e.target.value)}
                className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">GTİP Kodu</label>
                <input
                  type="text"
                  value={gtip}
                  onChange={(e) => setGtip(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Fatura No</label>
                <input
                  type="text"
                  value={invoiceNo}
                  onChange={(e) => setInvoiceNo(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Brüt Ağırlık (Kg)</label>
                <input
                  type="number"
                  min="0"
                  value={grossWeightKg}
                  onChange={(e) => setGrossWeightKg(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Net Ağırlık (Kg)</label>
                <input
                  type="number"
                  min="0"
                  value={netWeightKg}
                  onChange={(e) => setNetWeightKg(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Eşyanın Ticari Tanımı</label>
              <input
                type="text"
                value={goodsDescription}
                onChange={(e) => setGoodsDescription(e.target.value)}
                className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Authentic Certificate Layout */}
        <div className="lg:col-span-7">
          <div className="rounded-lg border-2 border-slate-400 bg-white p-6 shadow-md text-slate-900 min-h-[680px] flex flex-col justify-between">
            <div>
              {/* Certificate Official Header */}
              <div className="grid grid-cols-12 border-b-2 border-slate-400 pb-4 mb-4 gap-2">
                <div className="col-span-8">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 block">
                    KUZEY KIBRIS TÜRK CUMHURİYETİ
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                    {docType === 'kktc_mense'
                      ? 'MENŞE ŞAHADETNAMESİ (CERTIFICATE OF ORIGIN)'
                      : 'EUR.1 DOLAŞIM SERTİFİKASI (MOVEMENT CERTIFICATE)'}
                  </h3>
                  <span className="text-xs font-semibold text-blue-700">
                    Onay Makamı: {chamberAuthority === 'KTTO' ? 'Kıbrıs Türk Ticaret Odası' : 'Kıbrıs Türk Sanayi Odası'}
                  </span>
                </div>
                <div className="col-span-4 text-right">
                  <span className="text-[10px] text-slate-400 block">Sertifika No:</span>
                  <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-1 rounded inline-block">
                    {certificateData.certificateNo}
                  </span>
                </div>
              </div>

              {/* Boxed Grid Layout matching International Customs Forms */}
              <div className="grid grid-cols-2 border border-slate-400 text-xs divide-x divide-y divide-slate-400">
                {/* Box 1: Exporter */}
                <div className="p-2.5">
                  <span className="text-[10px] font-bold text-slate-500 block">1. İhracatçı (Exporter)</span>
                  <p className="font-bold text-slate-900 mt-1">{exporterName}</p>
                  <p className="text-[11px] text-slate-600">{exporterAddress}</p>
                  <p className="text-[10px] font-mono text-slate-500 mt-1">Sicil: {exporterKttoNo}</p>
                </div>

                {/* Box 2: Consignee */}
                <div className="p-2.5">
                  <span className="text-[10px] font-bold text-slate-500 block">2. Alıcı / İthalatçı (Consignee)</span>
                  <p className="font-bold text-slate-900 mt-1">{importerName}</p>
                  <p className="text-[11px] text-slate-600">{importerAddress}</p>
                  <p className="text-[10px] text-slate-500 mt-1">Varış Ülkesi: {destinationCountry}</p>
                </div>

                {/* Box 3: Origin Country */}
                <div className="p-2.5">
                  <span className="text-[10px] font-bold text-slate-500 block">3. Menşe Ülke (Country of Origin)</span>
                  <p className="font-extrabold text-blue-900 text-sm mt-1 uppercase">
                    KUZEY KIBRIS TÜRK CUMHURİYETİ (TRNC)
                  </p>
                </div>

                {/* Box 4: Transport Details */}
                <div className="p-2.5">
                  <span className="text-[10px] font-bold text-slate-500 block">4. Taşıma Bilgileri (Transport)</span>
                  <p className="font-medium text-slate-800 mt-1">{transportDetails}</p>
                </div>

                {/* Box 5 & 6: Item Details (Full width) */}
                <div className="col-span-2 p-3 bg-slate-50/50">
                  <div className="grid grid-cols-12 font-bold text-[10px] text-slate-500 border-b border-slate-300 pb-1 mb-2">
                    <span className="col-span-1">No</span>
                    <span className="col-span-3">Kap Sayısı & Türü</span>
                    <span className="col-span-5">Eşyanın Tanımı & GTİP</span>
                    <span className="col-span-3 text-right">Ağırlık (Brüt/Net)</span>
                  </div>

                  <div className="grid grid-cols-12 text-xs py-1">
                    <span className="col-span-1 font-mono font-bold">1</span>
                    <span className="col-span-3">{packageCount} {packageType}</span>
                    <div className="col-span-5">
                      <p className="font-bold text-slate-900">{goodsDescription}</p>
                      <p className="font-mono text-[11px] text-blue-700">GTİP: {gtip}</p>
                      <p className="text-[10px] text-slate-500">Fatura: {invoiceNo} ({invoiceDate})</p>
                    </div>
                    <div className="col-span-3 text-right font-mono">
                      <p className="font-bold">{grossWeightKg.toLocaleString()} kg B</p>
                      <p className="text-slate-500 text-[11px]">{netWeightKg.toLocaleString()} kg N</p>
                    </div>
                  </div>
                </div>

                {/* Box 7: Exporter Declaration */}
                <div className="p-3">
                  <span className="text-[10px] font-bold text-slate-500 block">
                    7. İhracatçı Beyanı (Declaration by Exporter)
                  </span>
                  <p className="text-[11px] text-slate-700 leading-relaxed mt-1">
                    Yukarıda ayrıntıları verilen eşyanın Kuzey Kıbrıs Türk Cumhuriyeti menşeli olduğunu ve katma değer
                    şartlarını tam sağladığını beyan ederim.
                  </p>
                  <div className="mt-4 pt-2 border-t border-slate-300 text-[10px] flex items-center justify-between">
                    <span>Tarih: {invoiceDate}</span>
                    <span>İmza / Kaşe: ____________</span>
                  </div>
                </div>

                {/* Box 8: Chamber Certification Stamp */}
                <div className="p-3 bg-blue-50/30">
                  <span className="text-[10px] font-bold text-blue-900 block">
                    8. {chamberAuthority} Onay ve Tasdik Mührü
                  </span>
                  <p className="text-[11px] text-slate-700 leading-relaxed mt-1">
                    İşbu şahadetnamenin yukarıda belirtilen eşyaya ait olduğu ve odamız sicil kayıtlarına uygunluğu tasdik
                    olunur.
                  </p>
                  <div className="mt-4 pt-2 border-t border-slate-300 text-[10px] flex items-center justify-between font-mono text-slate-600">
                    <span>Mühür / Tasdik No: {certificateData.certificateNo}</span>
                    <span>Yetkili İmza</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Print Note */}
            <div className="mt-6 pt-3 border-t border-slate-300 flex items-center justify-between text-xs text-slate-500">
              <span>Bu belge KTTO / KTSO resmi dolaşım belgesi formatındadır.</span>
              <span className="font-mono font-semibold text-slate-700">Fasıl 313 & Menşe Mevzuatı</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
