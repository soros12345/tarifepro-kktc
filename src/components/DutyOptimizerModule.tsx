import {fx,quote} from '../Control';import {estimate} from '../utils/taxCalculator';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Calculator,
  CheckCircle2,
  DollarSign,
  Download,
  FileCheck2,
  FileText,
  HelpCircle,
  Info,
  Layers,
  Percent,
  Printer,
  Scale,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { OriginRegime, TariffItem } from '../types/tariff';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';
import { formatPct, formatTry, round2 } from '../utils/taxCalculator';

interface DutyOptimizerModuleProps {
  items: TariffItem[];
  onSendToCalculator: (item: TariffItem) => void;
  onOpenInExplorer: (gtip: string) => void;
}

interface RegimeScenario {
  id: string;
  regimeKey: OriginRegime | 'investment_incentive' | 'bonded_dir';
  name: string;
  badge: string;
  badgeColor: string;
  originDocument: string;
  gvRate: number;
  fifRate: number;
  gtsfRate: number;
  rihtimRate: number;
  bandrolRate: number;
  stopajRate: number;
  kdvRate: number;
  legalNote: string;
}

export function DutyOptimizerModule({
  items,
  onSendToCalculator,
  onOpenInExplorer,
}: DutyOptimizerModuleProps) {
  const [selectedGtip, setSelectedGtip] = useState<string>(
    items[0]?.gtip ?? '8507.60.00.00.00'
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Cost inputs
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'TRY'>('USD');
  const [exchangeRate, setExchangeRate] = useState<number>(fx('USD'));
  const [fobValue, setFobValue] = useState<number>(10000);
  const [freightValue, setFreightValue] = useState<number>(1200);
  const [insuranceValue, setInsuranceValue] = useState<number>(300);

  // Selected item
  const currentItem = useMemo(() => {
    return items.find((i) => i.gtip === selectedGtip) ?? items[0] ?? null;
  }, [items, selectedGtip]);

  // Sync exchange rate on currency change
  const handleCurrencyChange = (newCurr: 'USD' | 'EUR' | 'GBP' | 'TRY') => {
    setCurrency(newCurr);
    if (newCurr === 'USD') setExchangeRate(fx('USD'));
    else if (newCurr === 'EUR') setExchangeRate(fx('EUR'));
    else if (newCurr === 'GBP') setExchangeRate(fx('GBP'));
    else setExchangeRate(1.0);
  };

  // Filtered dropdown items
  const filteredCatalogItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items.slice(0, 40);
    return items
      .filter((it) => it.gtip.toLowerCase().includes(q) || it.description.toLowerCase().includes(q))
      .slice(0, 40);
  }, [items, searchQuery]);

  // CIF in Foreign Currency & TRY
  const cifForeign = Math.max(0, fobValue) + Math.max(0, freightValue) + Math.max(0, insuranceValue);
  const cifTry = round2(cifForeign * Math.max(0, exchangeRate));

  // Define 6 Scenarios
  const scenarios: RegimeScenario[] = useMemo(() => {
    if (!currentItem) return [];
    const t = currentItem.taxes;

    return [
      {
        id: 'third_country',
        regimeKey: 'third_country',
        name: 'Üçüncü Ülke (Standard MFN İthalat)',
        badge: 'Standart Tarife',
        badgeColor: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300',
        originDocument: 'Standart Ticari Fatura ve Konşimento (Menşe Belgesiz)',
        gvRate: t.gvThirdCountry,
        fifRate: t.fif,
        gtsfRate: t.gtsf,
        rihtimRate: t.rihtim,
        bandrolRate: t.bandrol,
        stopajRate: t.stopaj,
        kdvRate: t.kdv,
        legalNote: 'Herhangi bir tercihli menşe anlaşması veya muafiyet belgesi ibraz edilmediğinde uygulanan en yüksek tarife oranıdır.',
      },
      {
        id: 'tr_origin',
        regimeKey: 'tr_origin',
        name: 'Türkiye Cumhuriyeti Menşeli (TR Origin)',
        badge: 'Gümrük Resmi %0',
        badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
        originDocument: 'Türkiye Ticaret/Sanayi Odası Onaylı Menşe Şahadetnamesi',
        gvRate: 0, // TC Menşelilerde GV %0
        fifRate: t.fif,
        gtsfRate: t.gtsf,
        rihtimRate: t.rihtim,
        bandrolRate: t.bandrol,
        stopajRate: t.stopaj,
        kdvRate: t.kdv,
        legalNote: 'Onaylı Türkiye Menşe Şahadetnamesi ile Gümrük Resmi sıfırlanır. A.TR dolaşım belgesi KKTC gümrüklerinde tek başına vergiyi sıfırlamaz.',
      },
      {
        id: 'eu_eur1',
        regimeKey: 'eu_eur1',
        name: 'Avrupa Birliği (EUR.1 Tercihli Tarife)',
        badge: 'İndirimli Tarife',
        badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
        originDocument: 'EUR.1 Dolaşım Sertifikası veya Fatura Beyanı',
        gvRate: t.gvEU,
        fifRate: t.fif,
        gtsfRate: t.gtsf,
        rihtimRate: t.rihtim,
        bandrolRate: t.bandrol,
        stopajRate: t.stopaj,
        kdvRate: t.kdv,
        legalNote: 'AB ülkelerinden doğrudan gelen sanayi mallarında Ortak Gümrük Tarifesi indirimli oranları uygulanır.',
      },
      {
        id: 'sta_origin',
        regimeKey: 'sta_origin',
        name: 'Serbest Ticaret Anlaşması (STA / EFTA)',
        badge: 'STA İndirimi',
        badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
        originDocument: 'STA Menşe İspat Belgesi (Certificate of Origin)',
        gvRate: t.gvSTA,
        fifRate: t.fif,
        gtsfRate: t.gtsf,
        rihtimRate: t.rihtim,
        bandrolRate: t.bandrol,
        stopajRate: t.stopaj,
        kdvRate: t.kdv,
        legalNote: 'Tercihli ticaret anlaşması akdedilmiş ülkelerden gelen eşyalarda anlaşma oranları geçerlidir.',
      },
      {
        id: 'investment_incentive',
        regimeKey: 'investment_incentive',
        name: 'Yatırım Teşvik Belgesi Kapsamı (DPÖ 47/2000)',
        badge: 'Tam Vergi Muafiyeti',
        badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
        originDocument: 'Başbakanlık DPÖ Onaylı Yatırım Teşvik Belgesi & Makine Listesi',
        gvRate: 0,
        fifRate: 0,
        gtsfRate: 0,
        rihtimRate: 0,
        bandrolRate: 0,
        stopajRate: 0,
        kdvRate: 0, // Yatırımlarda KDV %0
        legalNote: '47/2000 Teşvik Yasası uyarınca teşvik belgeli sanayi ve turizm makineleri GV, FİF, GTSF, Stopaj ve KDV den tamamen muaftır.',
      },
      {
        id: 'bonded_dir',
        regimeKey: 'bonded_dir',
        name: 'Dahilde İşleme Rejimi (DİR / İhracat Amaçlı)',
        badge: 'Şartlı Muafiyet',
        badgeColor: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300',
        originDocument: 'Ticaret Dairesi DİR İzin Belgesi & Teminat Mektubu',
        gvRate: 0,
        fifRate: 0,
        gtsfRate: 0,
        rihtimRate: t.rihtim,
        bandrolRate: 0,
        stopajRate: 0,
        kdvRate: 0,
        legalNote: 'İşlenip tekrar ihraç edilmek üzere getirilen hammadde ve girdiler teminat karşılığı vergisiz çekilir.',
      },
    ];
  }, [currentItem]);

  // Calculations for each scenario
  const calculatedScenarios = useMemo(() => {
    return scenarios.map((sc) => {
      const {gvTry,fifTry,gtsfTry,bandrolTry,rihtimTry,stopajTry,kdvBaseTry:kdvMatrahiTry,kdvTry,totalTaxesTry,totalCostTry:totalImportCostTry}=estimate(cifTry,sc.gvRate,sc.fifRate,sc.gtsfRate,sc.bandrolRate,sc.rihtimRate,sc.stopajRate,sc.kdvRate)
      const effectiveTaxRate = cifTry > 0 ? (totalTaxesTry / cifTry) * 100 : 0;

      return {
        ...sc,
        gvTry,
        fifTry,
        gtsfTry,
        rihtimTry,
        bandrolTry,
        stopajTry,
        kdvMatrahiTry,
        kdvTry,
        totalTaxesTry,
        totalImportCostTry,
        effectiveTaxRate,
      };
    });
  }, [scenarios, cifTry]);

  // Max cost for baseline comparisons
  const baselineCost = useMemo(() => {
    const standard = calculatedScenarios.find((s) => s.id === 'third_country');
    return standard ? standard.totalTaxesTry : calculatedScenarios[0]?.totalTaxesTry ?? 0;
  }, [calculatedScenarios]);

  // Export to CSV
  const handleExportCsv = () => {
    const headers = [
      'Rejim / Menşe Senaryosu',
      'Menşe Belgesi Şartı',
      'CIF TRY',
      'GV (TRY)',
      'FİF (TRY)',
      'GTSF (TRY)',
      'Rıhtım (TRY)',
      'Bandrol (TRY)',
      'Stopaj (TRY)',
      'KDV (TRY)',
      'Toplam Vergi (TRY)',
      'Toplam Maliyet (TRY)',
      'Tasarruf (TRY)',
    ];

    const rows = calculatedScenarios.map((s) => {
      const saving = round2(baselineCost - s.totalTaxesTry);
      return toCsvRow([
        s.name,
        s.originDocument,
        cifTry.toFixed(2),
        s.gvTry.toFixed(2),
        s.fifTry.toFixed(2),
        s.gtsfTry.toFixed(2),
        s.rihtimTry.toFixed(2),
        s.bandrolTry.toFixed(2),
        s.stopajTry.toFixed(2),
        s.kdvTry.toFixed(2),
        s.totalTaxesTry.toFixed(2),
        s.totalImportCostTry.toFixed(2),
        saving.toFixed(2),
      ]);
    });

    const csvContent = [toCsvRow(headers), ...rows].join('\n');
    downloadTextFile(`KKTC_Mense_Rejim_Maliyet_Optimizasyonu_${selectedGtip}.csv`, csvContent);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              KKTC Menşe ve Gümrük Rejimi Maliyet Optimizasyon Simülatörü
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Aynı eşyanın Türkiye Menşei (TR Origin), AB EUR.1, STA, DPÖ Teşvik ve Dahilde İşleme rejimleri altındaki vergi yüklerini yan yana kıyaslayın ve en yüksek tasarrufu sağlayın.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Kıyaslama Tablosu (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Yazdır</span>
          </button>
          {currentItem && (
            <button
              type="button"
              onClick={() => onSendToCalculator(currentItem)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-sm"
            >
              <Calculator className="h-4 w-4" />
              <span>Vergi Modülüne Aktar</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Inputs on Left, Scenarios on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Cost and GTIP parameters */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <Layers className="h-4 w-4 text-blue-600" />
              Eşya ve Fatura Parametreleri
            </h2>

            {/* GTIP Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Eşya GTİP Kodu Seçimi
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="GTİP veya eşya adı ara..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 mb-2"
              />
              <select
                value={selectedGtip}
                onChange={(e) => setSelectedGtip(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 font-mono"
              >
                {filteredCatalogItems.map((it) => (
                  <option key={it.gtip} value={it.gtip}>
                    {it.gtip} - {it.description.substring(0, 40)}...
                  </option>
                ))}
              </select>
            </div>

            {/* Current Item Summary */}
            {currentItem && (
              <div className="rounded-xl bg-blue-50/60 p-3.5 text-xs dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-blue-900 dark:text-blue-300">{currentItem.gtip}</span>
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                    KDV: %{currentItem.taxes.kdv}
                  </span>
                </div>
                <div className="text-slate-700 dark:text-slate-300 line-clamp-2 font-medium">
                  {currentItem.description}
                </div>
                <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-600 dark:text-slate-400">
                  <span>3. Ülke GV: %{currentItem.taxes.gvThirdCountry}</span>
                  <span>TC Menşe GV: %0</span>
                  <span>FİF: %{currentItem.taxes.fif}</span>
                </div>
              </div>
            )}

            {/* Currency & Rates */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Fatura Döviz Cinsi
                </label>
                <select
                  value={currency}
                  onChange={(e) => handleCurrencyChange(e.target.value as 'USD' | 'EUR' | 'GBP' | 'TRY')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 font-bold"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="TRY">TRY (₺)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tescil Kuru (TRY)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={exchangeRate}
                  onChange={(e) => setExchangeRate(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 font-mono"
                />
              </div>
            </div>

            {/* FOB, Freight, Insurance */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Mal Bedeli / Fatura FOB Tutarı ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={fobValue}
                  onChange={(e) => setFobValue(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Navlun (Freight) Tutarı ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={freightValue}
                  onChange={(e) => setFreightValue(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Sigorta (Insurance) Tutarı ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={insuranceValue}
                  onChange={(e) => setInsuranceValue(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Calculated CIF Box */}
            <div className="rounded-xl bg-slate-900 p-4 text-white dark:bg-slate-950 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Toplam CIF Değeri ({currency}):</span>
                <span className="font-mono text-white font-bold">
                  {cifForeign.toLocaleString()} {currency}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Gümrük Kıymet Matrahı (CIF TRY):</span>
                <span className="font-mono text-emerald-400 font-bold text-sm">
                  {formatTry(cifTry)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Comparative Scenarios & Detailed Breakdown */}
        <div className="lg:col-span-8 space-y-4">
          {/* Top Quick Comparison Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {calculatedScenarios.slice(0, 3).map((s) => {
              const diff = baselineCost - s.totalTaxesTry;
              const isBest = diff > 0 && s.regimeKey === 'tr_origin';

              return (
                <div
                  key={s.id}
                  className={`rounded-xl border p-4 shadow-sm transition-all ${
                    isBest
                      ? 'border-emerald-400 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-slate-900 dark:text-slate-100">{s.name.split('(')[0]}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${s.badgeColor}`}>
                      {s.badge}
                    </span>
                  </div>

                  <div className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    {formatTry(s.totalTaxesTry)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Toplam Vergi Yükü: %{s.effectiveTaxRate.toFixed(1)}
                  </div>

                  {diff > 0 && (
                    <div className="mt-2 flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <TrendingDown className="h-3.5 w-3.5" />
                      <span>{formatTry(diff)} Tasarruf</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Full Scenario Cards */}
          <div className="space-y-4">
            {calculatedScenarios.map((sc, index) => {
              const diff = baselineCost - sc.totalTaxesTry;
              const isBest = diff > 0 && diff === Math.max(...calculatedScenarios.map((x) => baselineCost - x.totalTaxesTry));

              return (
                <div
                  key={sc.id}
                  className={`rounded-2xl border p-5 shadow-sm transition-all ${
                    isBest
                      ? 'border-emerald-400 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/10'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                          {index + 1}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {sc.name}
                        </h3>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${sc.badgeColor}`}>
                          {sc.badge}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                        <FileCheck2 className="h-3.5 w-3.5 text-blue-600" />
                        <span>Gerekli Belge: {sc.originDocument}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-slate-500">Toplam Ödenecek Vergi</div>
                      <div className="font-display text-lg font-bold text-blue-700 dark:text-blue-400">
                        {formatTry(sc.totalTaxesTry)}
                      </div>
                      {diff > 0 && (
                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          +{formatTry(diff)} daha az vergi
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Duty Item Breakdown Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs mb-3">
                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
                      <span className="text-[10px] text-slate-500 block">Gümrük Resmi (%{sc.gvRate})</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{formatTry(sc.gvTry)}</span>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
                      <span className="text-[10px] text-slate-500 block">FİF (%{sc.fifRate})</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{formatTry(sc.fifTry)}</span>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
                      <span className="text-[10px] text-slate-500 block">GTSF (%{sc.gtsfRate})</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{formatTry(sc.gtsfTry)}</span>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
                      <span className="text-[10px] text-slate-500 block">Bandrol (%{sc.bandrolRate})</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{formatTry(sc.bandrolTry)}</span>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
                      <span className="text-[10px] text-slate-500 block">Rıhtım (%{sc.rihtimRate})</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{formatTry(sc.rihtimTry)}</span>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
                      <span className="text-[10px] text-slate-500 block">Stopaj (%{sc.stopajRate})</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{formatTry(sc.stopajTry)}</span>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
                      <span className="text-[10px] text-slate-500 block">KDV Matrahı</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{formatTry(sc.kdvMatrahiTry)}</span>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
                      <span className="text-[10px] text-slate-500 block">KDV (%{sc.kdvRate})</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{formatTry(sc.kdvTry)}</span>
                    </div>
                  </div>

                  {/* Legal Note & Total Cost */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 text-xs">
                    <p className="text-slate-600 dark:text-slate-400 italic text-[11px] max-w-xl">
                      <Info className="inline h-3 w-3 text-blue-600 mr-1" />
                      {sc.legalNote}
                    </p>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-500 block">Toplam Mal + Vergi Maliyeti:</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {formatTry(sc.totalImportCostTry)}
                        </span>
                      </div>
                      {currentItem && (
                        <button
                          type="button"
                          onClick={() => onSendToCalculator(currentItem)}
                          className="rounded-lg bg-slate-100 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          Seç & Hesapla
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
