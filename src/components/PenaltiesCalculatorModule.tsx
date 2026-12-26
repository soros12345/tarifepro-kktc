import {demo} from '../utils/cloud'
import { useState } from 'react';
import {
   AlertTriangle,
  Calculator,
  FileText,
  HelpCircle,
  Scale,
  ShieldAlert,
} from 'lucide-react';

interface PenaltyRule {
  id: string;
  code: string;
  title: string;
  legalArticle: string;
  baseFineTry: number;
  multiplierType: 'cif_or_tax_pct' | 'fixed_try' | 'delay_daily';
  defaultRatePct: number;
  description: string;
}

const PENALTY_RULES: PenaltyRule[] = [
  {
    id: 'p_1',
    code: 'KABAHAT-01',
    title: 'Beyanname Süresinde Tescil Edilmemesi (Gecikme)',
    legalArticle: 'Fasıl 313 Gümrük ve İstihsal Yasası Md. 45',
    baseFineTry: 2500,
    multiplierType: 'delay_daily',
    defaultRatePct: 0.5, // %0.5 günlük gecikme zammı
    description: 'Yasal antrepo veya gümrükleme süresi içinde beyannamesi verilmeyen mallar için günlük gecikme cezası.',
  },
  {
    id: 'p_2',
    code: 'KABAHAT-02',
    title: 'Eksik veya Yanlış Kıymet Beyanı (Düşük Fatura)',
    legalArticle: 'Fasıl 313 Kıymetlendirme Usulleri Md. 62',
    baseFineTry: 5000,
    multiplierType: 'cif_or_tax_pct',
    defaultRatePct: 20, // Eksik ödenen verginin %20'si veya fark tutarı
    description: 'Gerçek CIF kıymetinden düşük beyan edilen veya sahte fatura tespit edilen ithalatlarda vergi kaybı cezası.',
  },
  {
    id: 'p_3',
    code: 'KABAHAT-03',
    title: 'İzinsiz Antremodan Mal Çekme / Kaçakçılık Teşebbüsü',
    legalArticle: 'Fasıl 313 Gümrük Suçları Md. 118',
    baseFineTry: 15000,
    multiplierType: 'cif_or_tax_pct',
    defaultRatePct: 100, // Eşya gümrük değerinin %100'ü para cezası
    description: 'Gümrük izni ve mühür olmaksızın antrepodan çıkarılan mallar için uygulanan ağır idari para cezası.',
  },
  {
    id: 'p_4',
    code: 'KABAHAT-04',
    title: 'Ön İzin / Lisans Olmaksızın Eşya İthali',
    legalArticle: 'İthalat Denetim Tüzüğü & Fasıl 313',
    baseFineTry: 7500,
    multiplierType: 'fixed_try',
    defaultRatePct: 0,
    description: 'Ticaret Dairesi, Sağlık veya Tarım ön izni alınmadan gümrüğe sunulan kontrollü eşyalar için maktu ceza.',
  },
];

export function PenaltiesCalculatorModule() {
  const [selectedRuleId, setSelectedRuleId] = useState<string>(PENALTY_RULES[0].id);
  const [cifValue, setCifValue] = useState<number>(demo?(500000):0);
  const [unpaidTaxValue, setUnpaidTaxValue] = useState<number>(demo?(75000):0);
  const [delayDays, setDelayDays] = useState<number>(demo?(14):0);

  const selectedRule = PENALTY_RULES.find((r) => r.id === selectedRuleId) ?? PENALTY_RULES[0];

  const safeUnpaidTax = Math.max(0, Number.isFinite(unpaidTaxValue) ? unpaidTaxValue : 0);
  const safeDelayDays = Math.max(0, Number.isFinite(delayDays) ? delayDays : 0);

  const calculatedFine = (() => {
    if (selectedRule.multiplierType === 'delay_daily') {
      return selectedRule.baseFineTry + safeUnpaidTax * (selectedRule.defaultRatePct / 100) * safeDelayDays;
    }
    if (selectedRule.multiplierType === 'cif_or_tax_pct') {
      return selectedRule.baseFineTry + safeUnpaidTax * (selectedRule.defaultRatePct / 100);
    }
    return selectedRule.baseFineTry;
  })();

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-rose-600 dark:text-rose-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              KKTC Gümrük Kabahatleri ve Cezaları Hesaplayıcı (Fasıl 313)
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Gümrük beyannamesi gecikmeleri, eksik kıymet beyanları ve izinsiz antrepo çıkışları için yasal para cezası tahakkuku.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Rule Selector */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Scale className="h-4 w-4 text-blue-600" />
              Kabahat veya İhlal Türünü Seçiniz
            </h2>

            <div className="space-y-3">
              {PENALTY_RULES.map((rule) => {
                const isSelected = rule.id === selectedRuleId;
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => setSelectedRuleId(rule.id)}
                    className={`w-full text-left rounded-xl border p-4 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/70 dark:border-blue-600 dark:bg-blue-950/40'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded bg-rose-100 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-300 mb-1">
                          {rule.code}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {rule.title}
                        </h3>
                        <div className="text-xs text-slate-500 mt-0.5">{rule.legalArticle}</div>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                      {rule.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Calculator Inputs & Result */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <Calculator className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Ceza Matrahı ve Parametreleri
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Eşya CIF Gümrük Kıymeti (TRY)
                </label>
                <input
                  type="number"
                  min={0}
                  value={cifValue}
                  onChange={(e) => setCifValue(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              {selectedRule.multiplierType !== 'fixed_try' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Eksik Ödenen / Tahakkuk Eden Vergi Farkı (TRY)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={unpaidTaxValue}
                    onChange={(e) => setUnpaidTaxValue(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              )}

              {selectedRule.multiplierType === 'delay_daily' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Gecikme Süresi (Gün Sayısı)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={delayDays}
                    onChange={(e) => setDelayDays(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              )}
            </div>

            {/* Calculation Result Box */}
            <div className="mt-6 rounded-xl bg-slate-900 p-5 text-white dark:bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Yasal Dayanak</span>
                <span className="font-mono text-amber-400">{selectedRule.legalArticle}</span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-sm font-semibold">Toplam Tahakkuk Eden İdari Para Cezası:</span>
                <span className="font-display text-2xl font-bold text-emerald-400">
                  ₺{calculatedFine.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="pt-2 text-[11px] text-slate-400">
                * Fasıl 313 hükümleri gereği uzlaşma veya erken ödeme indirimleri (genellikle %50) gümrük müdürlüğü takdirinde uygulanabilir.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
