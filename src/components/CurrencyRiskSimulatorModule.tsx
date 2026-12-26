import {fx,quote} from '../Control';import {estimate} from '../utils/taxCalculator';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Banknote,
  Calculator,
  CheckCircle2,
  DollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Info,
  Percent,
  Printer,
  Scale,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';

export function CurrencyRiskSimulatorModule() {
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP'>('USD');
  const [fobAmountForeign, setFobAmountForeign] = useState<number>(35000);
  const [freightForeign, setFreightForeign] = useState<number>(2800);
  const [insuranceForeign, setInsuranceForeign] = useState<number>(450);

  // Baseline Customs Exchange Rates (KKTC Central Bank official customs rates)
  const baseRates = {
    USD: fx('USD'),
    EUR: fx('EUR'),
    GBP: fx('GBP'),
  };

  const [customBaseRate, setCustomBaseRate] = useState<number>(baseRates[currency]);
  const [customSimulatedRate, setCustomSimulatedRate] = useState<number>(baseRates[currency] * 1.08);

  // Taxes
  const [gvRate, setGvRate] = useState<number>(10);
  const [fifRate, setFifRate] = useState<number>(10);
  const [rihtimRate, setRihtimRate] = useState<number>(0);
  const [stopajRate, setStopajRate] = useState<number>(4);
  const [kdvRate, setKdvRate] = useState<number>(16);

  // Keep rate in sync when currency toggles
  const handleCurrencyChange = (newCurr: 'USD' | 'EUR' | 'GBP') => {
    setCurrency(newCurr);
    const r = baseRates[newCurr];
    setCustomBaseRate(r);
    setCustomSimulatedRate(Number((r * 1.08).toFixed(2)));
  };

  const totalCifForeign = fobAmountForeign + freightForeign + insuranceForeign;

  // Calculation function for a specific exchange rate
  const calculateTaxesAtRate = (rate: number) => {
    const cifTry = totalCifForeign * rate;
    const {gvTry,fifTry,rihtimTry,stopajTry,kdvBaseTry,kdvTry,totalTaxesTry,totalCostTry:grandTotalCostTry}=estimate(cifTry,gvRate,fifRate,0,0,rihtimRate,stopajRate,kdvRate)
    return {
      cifTry,
      gvTry,
      fifTry,
      rihtimTry,
      stopajTry,
      kdvTry,
      totalTaxesTry,
      grandTotalCostTry,
    };
  };

  const safeBaseRate = customBaseRate > 0 ? customBaseRate : baseRates[currency];
  const safeSimulatedRate = customSimulatedRate > 0 ? customSimulatedRate : safeBaseRate;

  // Base scenario
  const baseResult = useMemo(() => calculateTaxesAtRate(safeBaseRate), [safeBaseRate, totalCifForeign, gvRate, fifRate, rihtimRate, stopajRate, kdvRate]);
  const simulatedResult = useMemo(() => calculateTaxesAtRate(safeSimulatedRate), [safeSimulatedRate, totalCifForeign, gvRate, fifRate, rihtimRate, stopajRate, kdvRate]);

  // Currency Elasticity: Impact of exactly +1.00 TRY rate increase
  const plusOneRateResult = useMemo(() => calculateTaxesAtRate(safeBaseRate + 1.0), [safeBaseRate, totalCifForeign, gvRate, fifRate, rihtimRate, stopajRate, kdvRate]);
  const taxIncreasePerTry = plusOneRateResult.totalTaxesTry - baseResult.totalTaxesTry;
  const costIncreasePerTry = plusOneRateResult.grandTotalCostTry - baseResult.grandTotalCostTry;

  // Multi-scenario matrix
  const scenarios = useMemo(() => {
    const list = [
      {
        name: '-5% Erken Tescil / Kur Düşüşü',
        rate: Number((safeBaseRate * 0.95).toFixed(2)),
        deltaPct: -5,
      },
      {
        name: 'Güncel Tescil Kuru (Baz Senaryo)',
        rate: safeBaseRate,
        deltaPct: 0,
      },
      {
        name: '+5% Kur Artışı (Hafif Dalgalanma)',
        rate: Number((safeBaseRate * 1.05).toFixed(2)),
        deltaPct: 5,
      },
      {
        name: '+10% Kur Artışı (Gecikme Şoku)',
        rate: Number((safeBaseRate * 1.1).toFixed(2)),
        deltaPct: 10,
      },
      {
        name: '+20% Devalüasyon / Kur Sıçraması',
        rate: Number((safeBaseRate * 1.2).toFixed(2)),
        deltaPct: 20,
      },
    ];

    return list.map((sc) => {
      const res = calculateTaxesAtRate(sc.rate);
      const taxDeltaTry = res.totalTaxesTry - baseResult.totalTaxesTry;
      const totalCostDeltaTry = res.grandTotalCostTry - baseResult.grandTotalCostTry;
      return {
        ...sc,
        ...res,
        taxDeltaTry,
        totalCostDeltaTry,
      };
    });
  }, [safeBaseRate, baseResult, totalCifForeign, gvRate, fifRate, rihtimRate, stopajRate, kdvRate]);

  const handleExportCsv = () => {
    const csvContent = [
      'KKTC Gümrük İthalatta Kur Uygulanması ve Döviz Riski Simülatörü',
      `Para Birimi: ${currency}`,
      `FOB: ${fobAmountForeign}`,
      `Navlun: ${freightForeign}`,
      `Sigorta: ${insuranceForeign}`,
      `Toplam CIF (${currency}): ${totalCifForeign}`,
      `Baz Kur: ${safeBaseRate} TL`,
      '',
      toCsvRow(['Senaryo', 'Uygulanan Kur (TL)', 'CIF Matrahı (TRY)', 'Toplam Vergi (TRY)', 'Toplam Maliyet (TRY)', 'Vergi Farkı (TRY)'], ','),
      ...scenarios.map((s) =>
        toCsvRow(
          [
            s.name,
            s.rate.toFixed(2),
            s.cifTry.toFixed(0),
            s.totalTaxesTry.toFixed(0),
            s.grandTotalCostTry.toFixed(0),
            s.taxDeltaTry.toFixed(0),
          ],
          ','
        )
      ),
    ].join('\n');

    downloadTextFile(`kktc_kur_riski_simulasyonu_${currency}.csv`, csvContent);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Banknote className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Döviz / Kur Riski ve Tescil Kuru Simülatörü
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            İthalatta Kur Uygulanması Tüzüğü uyarınca tescil tarihindeki döviz kuru dalgalanmasının CIF matrahına,
            ithalat vergilerine ve birim maliyete bileşik (çarpan) etkisi.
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
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" />
            <span>Yazdır</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Input Form & Currency Elasticity */}
        <div className="lg:col-span-5 space-y-5">
          {/* Main Inputs */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Calculator className="h-4 w-4 text-blue-600" />
              <span>Döviz Tutarları ve Tescil Kurları</span>
            </h2>

            {/* Currency Selector */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Fatura Para Birimi
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['USD', 'EUR', 'GBP'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => handleCurrencyChange(curr)}
                    className={`py-2 px-3 rounded-md border text-xs font-bold text-center cursor-pointer transition-all ${
                      currency === curr
                        ? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300 shadow-xs'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {curr} ({baseRates[curr]} TL)
                  </button>
                ))}
              </div>
            </div>

            {/* Foreign Currency Amounts */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  FOB Tutar ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={fobAmountForeign}
                  onChange={(e) => setFobAmountForeign(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Navlun ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={freightForeign}
                  onChange={(e) => setFreightForeign(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Sigorta ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={insuranceForeign}
                  onChange={(e) => setInsuranceForeign(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Rates Adjustment */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Baz Tescil Kuru (TL)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={customBaseRate}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setCustomBaseRate(Number.isFinite(v) && v >= 0 ? v : 0);
                  }}
                  onBlur={() => setCustomBaseRate((r) => (r > 0 ? r : baseRates[currency]))}
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono font-bold dark:border-slate-700 dark:bg-slate-800 text-blue-700 dark:text-blue-400"
                />
                <span className="text-[10px] text-slate-400">Merkez Bankası Gümrük Kuru</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Simüle Edilen Kur (TL)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={customSimulatedRate}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setCustomSimulatedRate(Number.isFinite(v) && v >= 0 ? v : 0);
                  }}
                  onBlur={() => setCustomSimulatedRate((r) => (r > 0 ? r : safeBaseRate))}
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono font-bold dark:border-slate-700 dark:bg-slate-800 text-rose-700 dark:text-rose-400"
                />
                <span className="text-[10px] text-slate-400">Olası tescil tarihindeki kur</span>
              </div>
            </div>

            {/* Tax Rates Inputs */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                Uygulanan Vergi Oranları (%)
              </span>
              <div className="grid grid-cols-5 gap-1.5 text-center">
                <div>
                  <span className="text-[10px] text-slate-500 block">GV %</span>
                  <input
                    type="number"
                    value={gvRate}
                    onChange={(e) => setGvRate(Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-200 py-1 text-center font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">FİF %</span>
                  <input
                    type="number"
                    value={fifRate}
                    onChange={(e) => setFifRate(Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-200 py-1 text-center font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Rıhtım %</span>
                  <input
                    type="number"
                    value={rihtimRate}
                    onChange={(e) => setRihtimRate(Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-200 py-1 text-center font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Stopaj %</span>
                  <input
                    type="number"
                    value={stopajRate}
                    onChange={(e) => setStopajRate(Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-200 py-1 text-center font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">KDV %</span>
                  <input
                    type="number"
                    value={kdvRate}
                    onChange={(e) => setKdvRate(Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-200 py-1 text-center font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Elasticity Metric Banner */}
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
            <div className="flex items-start gap-2">
              <Sparkles className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-sm block">Kur Duyarlılık (Esneklik) Katsayısı</span>
                <p className="mt-1 leading-relaxed">
                  Döviz kurundaki <strong>her 1.00 TL'lik artış</strong> bu beyannamede:
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-mono font-bold">
                  <div className="p-2 rounded bg-white/70 dark:bg-slate-900/60">
                    <span className="text-[10px] font-normal block text-slate-500">İlave Vergi Borcu:</span>
                    +₺{taxIncreasePerTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </div>
                  <div className="p-2 rounded bg-white/70 dark:bg-slate-900/60">
                    <span className="text-[10px] font-normal block text-slate-500">Toplam Maliyet Artışı:</span>
                    +₺{costIncreasePerTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Comparative Simulation Matrix */}
        <div className="lg:col-span-7 space-y-5">
          {/* Active Comparison Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Döviz Kuru Değişim Simülasyonu
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  Toplam CIF: {currency} {totalCifForeign.toLocaleString()}
                </h3>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-500">Olası Vergi Farkı</span>
                <p
                  className={`text-lg font-mono font-black ${
                    simulatedResult.totalTaxesTry >= baseResult.totalTaxesTry
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {simulatedResult.totalTaxesTry >= baseResult.totalTaxesTry ? '+' : ''}₺
                  {(simulatedResult.totalTaxesTry - baseResult.totalTaxesTry).toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </p>
              </div>
            </div>

            {/* Quick 2-Column Comparison */}
            <div className="grid grid-cols-2 gap-4 mb-5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs">
              <div>
                <span className="text-slate-500 block">Baz Tescil Kuru ({customBaseRate} TL)</span>
                <p className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200 mt-0.5">
                  ₺{baseResult.cifTry.toLocaleString(undefined, { maximumFractionDigits: 0 })} CIF
                </p>
                <div className="mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                  <p>Toplam Vergi: ₺{baseResult.totalTaxesTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                  <p>Toplam Maliyet: ₺{baseResult.grandTotalCostTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                </div>
              </div>

              <div className="border-l border-slate-200 dark:border-slate-700 pl-3">
                <span className="text-slate-500 block">Simüle Kur ({customSimulatedRate} TL)</span>
                <p className="text-sm font-bold font-mono text-rose-700 dark:text-rose-400 mt-0.5">
                  ₺{simulatedResult.cifTry.toLocaleString(undefined, { maximumFractionDigits: 0 })} CIF
                </p>
                <div className="mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                  <p>Toplam Vergi: ₺{simulatedResult.totalTaxesTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                  <p>Toplam Maliyet: ₺{simulatedResult.grandTotalCostTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                </div>
              </div>
            </div>

            {/* Multi-Scenario Sensitivity Table */}
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-2">
              Kademeli Kur Dalgalanma Senaryoları Matrisi
            </h4>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 dark:border-slate-800 rounded-lg">
                <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-2.5">Senaryo</th>
                    <th className="p-2.5">Kur</th>
                    <th className="p-2.5">CIF TL</th>
                    <th className="p-2.5">Toplam Vergi</th>
                    <th className="p-2.5 text-right">Vergi Farkı (TL)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {scenarios.map((sc, idx) => {
                    const isBase = sc.deltaPct === 0;
                    return (
                      <tr
                        key={idx}
                        className={`transition-colors ${
                          isBase
                            ? 'bg-blue-50/60 dark:bg-blue-950/30 font-semibold'
                            : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="p-2.5 font-medium">{sc.name}</td>
                        <td className="p-2.5 font-mono">{sc.rate.toFixed(2)} TL</td>
                        <td className="p-2.5 font-mono">₺{sc.cifTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                        <td className="p-2.5 font-mono">₺{sc.totalTaxesTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                        <td className="p-2.5 text-right font-mono font-bold">
                          {isBase ? (
                            <span className="text-slate-400">Baz</span>
                          ) : sc.taxDeltaTry > 0 ? (
                            <span className="text-rose-600 dark:text-rose-400">
                              +₺{sc.taxDeltaTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              ₺{sc.taxDeltaTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Legal Recommendation */}
            <div className="mt-5 p-3 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                İthalatta Kur Uygulanması Tüzüğü Önerisi:
              </span>
              <span>
                Kur artış riskine karşı KKTC Gümrük Yasası Md. 41 uyarınca gemi limana yanaşmadan önce ön tescil
                yapılabilir veya eşya 7100 rejim koduyla genel antrepoya alınarak vergilerin tahakkuku fiili çekiliş
                anına kadar ertelenebilir.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
