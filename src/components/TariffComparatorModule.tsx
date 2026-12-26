import {fx,quote} from '../Control';import {estimate} from '../utils/taxCalculator';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Columns,
  Download,
  FileSpreadsheet,
  HelpCircle,
  Plus,
  Scale,
  Search,
  Sparkles,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import { TariffItem } from '../types/tariff';

interface TariffComparatorModuleProps {
  items: TariffItem[];
  onOpenInExplorer?: (gtip: string) => void;
  onSendToCalculator?: (item: TariffItem) => void;
}

export function TariffComparatorModule({
  items,
  onOpenInExplorer,
  onSendToCalculator,
}: TariffComparatorModuleProps) {
  // Preset default items to compare
  const [selectedGtips, setSelectedGtips] = useState<string[]>([
    '8517.62.00.00.00',
    '8517.13.00.00.00',
    '8471.30.00.00.00',
  ]);
  const [searchPickerQuery, setSearchPickerQuery] = useState<string>('');
  const [pickerModalOpen, setPickerModalOpen] = useState<boolean>(false);
  const [limitNotice, setLimitNotice] = useState<string | null>(null);

  // Simulation CIF baseline
  const [simulatedCifUsd, setSimulatedCifUsd] = useState<number>(10000);
  const usdRate = fx('USD');

  const comparedItems = useMemo(() => {
    return selectedGtips
      .map((g) => items.find((it) => it.gtip === g))
      .filter((it): it is TariffItem => Boolean(it));
  }, [selectedGtips, items]);

  const searchFilteredItems = useMemo(() => {
    const q = searchPickerQuery.trim().toLowerCase();
    if (!q) return items.slice(0, 30);
    return items.filter((it) => it.gtip.includes(q) || it.description.toLowerCase().includes(q)).slice(0, 30);
  }, [items, searchPickerQuery]);

  const handleAddGtip = (gtip: string) => {
    if (selectedGtips.length >= 4) {
      setLimitNotice('En fazla 4 adet GTİP kodunu aynı anda karşılaştırabilirsiniz.');
      setPickerModalOpen(false);
      return;
    }
    if (!selectedGtips.includes(gtip)) {
      setSelectedGtips([...selectedGtips, gtip]);
    }
    setLimitNotice(null);
    setPickerModalOpen(false);
  };

  const handleRemoveGtip = (gtip: string) => {
    if (selectedGtips.length <= 2) {
      setLimitNotice('Karşılaştırma matrisi için en az 2 adet GTİP kodu seçili olmalıdır.');
      return;
    }
    setLimitNotice(null);
    setSelectedGtips(selectedGtips.filter((g) => g !== gtip));
  };

  // Tax calculations per item for simulated CIF
  const comparisonCalculations = useMemo(() => {
    const safeCifUsd = simulatedCifUsd > 0 ? simulatedCifUsd : 0;
    const cifTry = safeCifUsd * usdRate;

    return comparedItems.map((item) => {
      const t=item.taxes
      const {gvTry,fifTry,gtsfTry,bandrolTry,rihtimTry,stopajTry,kdvBaseTry,kdvTry,totalTaxesTry,totalCostTry}=estimate(cifTry,t.gvThirdCountry,t.fif,t.gtsf,t.bandrol,t.rihtim,t.stopaj,t.kdv)
      const effectiveTaxRatePct = cifTry > 0 ? (totalTaxesTry / cifTry) * 100 : 0;

      return {
        item,
        cifTry,
        gvTry,
        fifTry,
        gtsfTry,
        bandrolTry,
        rihtimTry,
        stopajTry,
        kdvTry,
        totalTaxesTry,
        totalCostTry,
        effectiveTaxRatePct,
      };
    });
  }, [comparedItems, simulatedCifUsd, usdRate]);

  // Find lowest tax item
  const lowestTaxItem = useMemo(() => {
    if (comparisonCalculations.length === 0) return null;
    return [...comparisonCalculations].sort((a, b) => a.totalTaxesTry - b.totalTaxesTry)[0];
  }, [comparisonCalculations]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Columns className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Çoklu GTİP Yan Yana Karşılaştırma Matrisi
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Sınıflandırılması şüpheli veya alternatif pozisyonlardaki GTİP kodlarını vergi oranları, FİF, bandrol,
            izinler ve landed cost bazında yan yana kıyaslayın.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Simülasyon CIF ($):</span>
            <input
              type="number"
              min={0}
              step="1000"
              value={simulatedCifUsd}
              onChange={(e) => setSimulatedCifUsd(Math.max(0, Number(e.target.value) || 0))}
              onBlur={() => {
                if (simulatedCifUsd <= 0) setSimulatedCifUsd(1000);
              }}
              className="w-24 rounded border border-slate-300 p-1 font-mono font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 text-center"
            />
          </div>

          <button
            type="button"
            onClick={() => setPickerModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>GTİP Ekle ({selectedGtips.length}/4)</span>
          </button>
        </div>
      </div>

      {/* Inline Notice Banner */}
      {limitNotice && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>{limitNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setLimitNotice(null)}
            className="text-amber-700 hover:text-amber-950 dark:text-amber-300 cursor-pointer"
            aria-label="Uyarıyı kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Comparison Matrix Table */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left text-xs divide-y divide-slate-200 dark:divide-slate-800">
          <thead className="bg-slate-50 dark:bg-slate-800/80">
            <tr>
              <th className="p-3.5 w-56 font-bold text-slate-700 dark:text-slate-300 text-xs uppercase tracking-wider">
                Karşılaştırma Kriteri
              </th>
              {comparisonCalculations.map(({ item, totalTaxesTry, effectiveTaxRatePct }) => {
                const isWinner = lowestTaxItem?.item.gtip === item.gtip;
                return (
                  <th key={item.gtip} className="p-3.5 min-w-[280px] max-w-[320px] align-top">
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <span className="font-mono font-bold text-blue-700 dark:text-blue-400 text-sm block">
                          {item.gtip}
                        </span>
                        <p className="font-semibold text-slate-900 dark:text-slate-100 text-xs mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveGtip(item.gtip)}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                        title="Kaldır"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {isWinner && (
                      <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        <Sparkles className="h-3 w-3" />
                        En Düşük Vergi Yükü (%{effectiveTaxRatePct.toFixed(1)})
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {/* GV (Üçüncü Ülke) */}
            <tr>
              <td className="p-3 font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50">
                Gümrük Resmi (Üçüncü Ülke)
              </td>
              {comparisonCalculations.map(({ item }) => (
                <td key={item.gtip} className="p-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                  %{item.taxes.gvThirdCountry}
                </td>
              ))}
            </tr>

            {/* GV (TR Menşe) */}
            <tr>
              <td className="p-3 font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50">
                Gümrük Resmi (TR Menşe / KTTO)
              </td>
              {comparisonCalculations.map(({ item }) => (
                <td key={item.gtip} className="p-3 font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                  %{item.taxes.gvTR}
                </td>
              ))}
            </tr>

            {/* FİF */}
            <tr>
              <td className="p-3 font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50">
                23/1983 Fiyat İstikrar Fonu (FİF)
              </td>
              {comparisonCalculations.map(({ item }) => (
                <td key={item.gtip} className="p-3 font-mono font-bold text-amber-700 dark:text-amber-400">
                  %{item.taxes.fif}
                </td>
              ))}
            </tr>

            {/* BRTK Bandrol */}
            <tr>
              <td className="p-3 font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50">
                51/2026 BRTK Bandrol Harcı
              </td>
              {comparisonCalculations.map(({ item }) => (
                <td key={item.gtip} className="p-3 font-mono">
                  {item.taxes.bandrol > 0 ? (
                    <span className="font-bold text-rose-700 dark:text-rose-400">%{item.taxes.bandrol}</span>
                  ) : (
                    <span className="text-slate-400">%0 (Muaf)</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Rıhtım & Stopaj */}
            <tr>
              <td className="p-3 font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50">
                Rıhtım & İthalde Stopaj
              </td>
              {comparisonCalculations.map(({ item }) => (
                <td key={item.gtip} className="p-3 font-mono text-slate-700 dark:text-slate-300">
                  Rıhtım: %{item.taxes.rihtim} · Stopaj: %{item.taxes.stopaj}
                </td>
              ))}
            </tr>

            {/* KDV Oranı */}
            <tr>
              <td className="p-3 font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50">
                47/1992 KDV Oranı
              </td>
              {comparisonCalculations.map(({ item }) => (
                <td key={item.gtip} className="p-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                  %{item.taxes.kdv}
                </td>
              ))}
            </tr>

            {/* Controls / Permits */}
            <tr>
              <td className="p-3 font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50">
                Bakanlık Ön İzinleri
              </td>
              {comparisonCalculations.map(({ item }) => (
                <td key={item.gtip} className="p-3">
                  {item.controls.length > 0 ? (
                    <div className="space-y-1">
                      {item.controls.map((ctrl, i) => (
                        <span
                          key={i}
                          className="inline-block text-[10px] font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200 px-1.5 py-0.5 rounded mr-1 mb-1 border border-amber-200 dark:border-amber-900"
                        >
                          {ctrl.type}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-emerald-700 text-[11px] font-medium flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Özel Ön İzin Yok
                    </span>
                  )}
                </td>
              ))}
            </tr>

            {/* Total Tax Calculation Row */}
            <tr className="bg-slate-50 dark:bg-slate-800/40">
              <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100 text-xs">
                Toplam Vergi Tutarı (${simulatedCifUsd.toLocaleString()} CIF)
              </td>
              {comparisonCalculations.map(({ item, totalTaxesTry, effectiveTaxRatePct }) => (
                <td key={item.gtip} className="p-3.5 font-mono">
                  <p className="text-base font-black text-slate-900 dark:text-slate-100">
                    ₺{totalTaxesTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </p>
                  <span className="text-[11px] text-slate-500 font-bold">
                    Efektif Vergi: %{effectiveTaxRatePct.toFixed(1)}
                  </span>
                </td>
              ))}
            </tr>

            {/* Actions */}
            <tr>
              <td className="p-3 bg-slate-50/50 dark:bg-slate-900/50 font-semibold text-slate-500">
                Hızlı Eylemler
              </td>
              {comparisonCalculations.map(({ item }) => (
                <td key={item.gtip} className="p-3">
                  <div className="flex gap-2">
                    {onOpenInExplorer && (
                      <button
                        type="button"
                        onClick={() => onOpenInExplorer(item.gtip)}
                        className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-medium hover:bg-slate-50 cursor-pointer"
                      >
                        Tarife
                      </button>
                    )}
                    {onSendToCalculator && (
                      <button
                        type="button"
                        onClick={() => onSendToCalculator(item)}
                        className="px-2.5 py-1 rounded bg-blue-700 text-white text-[11px] font-semibold hover:bg-blue-800 cursor-pointer"
                      >
                        Vergi Hesapla
                      </button>
                    )}
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Picker Modal */}
      {pickerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 text-xs">
            <div className="flex items-center justify-between border-b pb-3 mb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Karşılaştırmak İçin GTİP Seçiniz
              </h3>
              <button
                type="button"
                onClick={() => setPickerModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <input
              type="text"
              placeholder="GTİP veya Eşya ara..."
              value={searchPickerQuery}
              onChange={(e) => setSearchPickerQuery(e.target.value)}
              className="w-full rounded border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 mb-3"
            />

            <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
              {searchFilteredItems.map((it) => (
                <button
                  key={it.gtip}
                  type="button"
                  onClick={() => handleAddGtip(it.gtip)}
                  className="w-full text-left p-2.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <span className="font-mono font-bold text-blue-700 dark:text-blue-400">{it.gtip}</span>
                    <p className="line-clamp-1 text-slate-800 dark:text-slate-200 font-medium">{it.description}</p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">GV: %{it.taxes.gvThirdCountry}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
