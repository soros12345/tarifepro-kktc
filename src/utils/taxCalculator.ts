import {calculateFunds671} from './funds671';
import { levyAmount,type LevyKey } from './tariffEdition';
import {
  FIF_EXEMPTION_RULES,
  IMPORTER_STATUS_PRESETS,
  KDV_EXEMPTION_RULES,
  STOPAJ_EXEMPTION_RULES,
} from '../data/kktcExemptions';
import {
  AppliedExemptionNote,
  OriginRegime,
  TariffItem,
  TaxCalculationInput,
  TaxCalculationResult,
} from '../types/tariff';

export const ORIGIN_REGIME_LABELS: Record<OriginRegime, { label: string; doc: string }> = {
  third_country: { label: 'Üçüncü Ülke (Ortak Tarife)', doc: 'Menşe Şahadetnamesi' },
  tr_origin: {
    label: 'Türkiye Cumhuriyeti (TC Menşeli)',
    doc: 'TC Odalar Birliği Menşe Şahadetnamesi (A.TR geçersizdir)',
  },
  eu_eur1: { label: 'Avrupa Birliği (AB)', doc: 'EUR.1 Dolaşım Belgesi / Fatura Beyanı' },
  sta_origin: { label: 'Tercihli Anlaşmalı Ülkeler', doc: 'EUR.1 / STA Menşe Beyanı' },
};

export function getOriginRegimeRates(
  item: TariffItem | null,
  regime: OriginRegime
): {
  gvRate: number;
  fifRate: number;
  fifPerUnitTry: number;
  gtsfRate: number;
  bandrolRate: number;
  rihtimRate: number;
  stopajRate: number;
  kdvRate: number;
} {
  if (!item) {
    return {
      gvRate: 0,
      fifRate: 0,
      fifPerUnitTry: 0,
      gtsfRate: 0,
      bandrolRate: 0,
      rihtimRate: 0,
      stopajRate: 4,
      kdvRate: 16,
    };
  }

  let gvRate = item.taxes.gvThirdCountry;
  if (regime === 'tr_origin') {
    gvRate = item.taxes.gvTR;
  } else if (regime === 'eu_eur1') {
    gvRate = item.taxes.gvEU;
  } else if (regime === 'sta_origin') {
    gvRate = item.taxes.gvSTA;
  }

  return {
    gvRate,
    fifRate: item.taxes.fif,
    fifPerUnitTry: item.taxes.fifPerUnitTry ?? 0,
    gtsfRate: item.taxes.gtsf,
    bandrolRate: item.taxes.bandrol,
    rihtimRate: item.taxes.rihtim,
    stopajRate: item.taxes.stopaj,
    kdvRate: item.taxes.kdv,
  };
}

const nonNeg = (value: unknown): number => {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
};

export const round2 = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

export function calculateImportTaxes(input: TaxCalculationInput): TaxCalculationResult {
  const rate = input.currency === 'TRY' ? 1 : nonNeg(input.exchangeRate);
  const cifForeign = round2(
    nonNeg(input.fobAmount) +
      nonNeg(input.freightAmount) +
      nonNeg(input.insuranceAmount)
  );
  const cifTry = round2(cifForeign * rate);
  const rawQty = nonNeg(input.quantity);
  const safeQty = rawQty;

  const statusPreset =
    IMPORTER_STATUS_PRESETS.find((p) => p.id === input.importerStatus) ??
    IMPORTER_STATUS_PRESETS[0];

  const stopajRuleId = input.stopajExemptionId ?? statusPreset.stopajExemptionId;
  const kdvRuleId = input.kdvExemptionId ?? statusPreset.kdvExemptionId;
  const fifRuleId = input.fifExemptionId ?? statusPreset.fifExemptionId;

  const stopajRule =
    STOPAJ_EXEMPTION_RULES.find((r) => r.id === stopajRuleId) ?? STOPAJ_EXEMPTION_RULES[0];
  const kdvRule = KDV_EXEMPTION_RULES.find((r) => r.id === kdvRuleId) ?? KDV_EXEMPTION_RULES[0];
  const fifRule = FIF_EXEMPTION_RULES.find((r) => r.id === fifRuleId) ?? FIF_EXEMPTION_RULES[0];

  const levy=(tax:LevyKey,base:number,ordinary:number)=>round2(levyAmount(input.levyRules?.find(rule=>rule.tax===tax),input,base,ordinary));

  // 1. Gümrük Resmi (GV) - CIF kıymeti üzerinden
  const gvTry = input.planTax?.gv ?? (levy('gv', cifTry, cifTry * (nonNeg(input.gvRate) / 100)));

  // 2. Fiyat İstikrar Fonu (FİF): Tarife oranı + Birim Maktu FİF vs muafiyet maddesi
  const baseFifRate = nonNeg(input.fifRate);
  const baseFifPerUnitTry = nonNeg(input.fifPerUnitTry);
  const baselineFifTry = levy('fif', cifTry, cifTry * (baseFifRate / 100) + safeQty * baseFifPerUnitTry);

  const appliedFifRate = fifRule.effectType === 'exempt_zero' ? 0 : baseFifRate;
  const appliedFifPerUnitTry = fifRule.effectType === 'exempt_zero' ? 0 : baseFifPerUnitTry;
  const fifTry = input.planTax?.fif ?? (fifRule.effectType === 'exempt_zero' ? 0 : baselineFifTry);
  const fifExemptSavedTry = round2(Math.max(0, baselineFifTry - fifTry));

  // 3. Gelir ve Tüketimi Sınırlama Fonu (GTSF) - (CIF + GV) üzerinden
  const gtsfTry = input.planTax?.gtsf ?? (levy('gtsf', cifTry + gvTry, (cifTry + gvTry) * (nonNeg(input.gtsfRate) / 100)));

  // 4. Bandrol Ücreti (51/2026 BRTK / Tütün-Alkol Bandrolü) - CIF üzerinden
  const bandrolTry = input.planTax?.bandrol ?? (levy('bandrol', cifTry, cifTry * (nonNeg(input.bandrolRate) / 100)));

  // 5. Rıhtım Resmi - CIF üzerinden
  const rihtimTry = input.planTax?.rihtim ?? (levy('rihtim', cifTry, cifTry * (nonNeg(input.rihtimRate) / 100)));

  // 6. İthalde Alınan Stopaj (24/1982 Gelir Vergisi Yasası & Stopaj Tüzüğü)
  // Peşin gelir vergisi tevkifatı olup doğrudan CIF kıymeti üzerinden hesaplanır; KDV matrahına girmez.
  const baseStopajRate = nonNeg(input.stopajRate);
  const baselineStopajTry = levy('stopaj', cifTry, cifTry * (baseStopajRate / 100));
  const appliedStopajRate = stopajRule.effectType === 'exempt_zero' ? 0 : baseStopajRate;
  const stopajTry = input.planTax?.stopaj ?? (stopajRule.effectType === 'exempt_zero' ? 0 : baselineStopajTry);
  const stopajExemptSavedTry = round2(Math.max(0, baselineStopajTry - stopajTry));

  const domesticExpensesTry = round2(nonNeg(input.domesticExpensesTry));
  const stampDutyTry = round2(nonNeg(input.stampDutyTry));

  const fundInputs={date:input.fundDate,invoiceTry:input.invoiceTry,cifTry,quantity:input.quantity,unit:input.unit,netWeightKg:input.netWeightKg,grossWeightKg:input.grossWeightKg,taxes:{gv:gvTry,fif:fifTry,gtsf:gtsfTry,bandrol:bandrolTry,rihtim:rihtimTry,stopaj:stopajTry,stamp:stampDutyTry}};
  const funds671=calculateFunds671(input.fundRules,fundInputs);
  const baselineFunds671=calculateFunds671(input.fundRules,{...fundInputs,taxes:{...fundInputs.taxes,fif:baselineFifTry,stopaj:baselineStopajTry}});
  // 7. KKTC KDV Matrahı (47/1992 KDV Yasası Md. 20):
  // CIF + GV + FİF + GTSF + Bandrol + Rıhtım + Liman/Tahliye Masrafları (Stopaj hariç)
  const kdvBaseTry = round2(
    cifTry +
      gvTry +
      fifTry +
      gtsfTry +
      bandrolTry +
      rihtimTry +
      domesticExpensesTry + funds671.kdvAdditionTry
  );

  const baseKdvRate = nonNeg(input.kdvRate);
  let appliedKdvRate = baseKdvRate;
  if (kdvRule.effectType === 'exempt_zero') {
    appliedKdvRate = 0;
  } else if (kdvRule.effectType === 'cap_rate' && kdvRule.fixedRate !== undefined) {
    appliedKdvRate = Math.min(baseKdvRate, kdvRule.fixedRate);
  }

  const kdvTry = input.planTax?.kdv ?? (kdvRule.effectType === 'exempt_zero' ? 0 : kdvRule.effectType === 'cap_rate' ?
    round2(kdvBaseTry * (appliedKdvRate / 100)) : levy('kdv',kdvBaseTry,kdvBaseTry * (appliedKdvRate / 100)));
  const baselineKdvBase = round2(
    cifTry +
      gvTry +
      baselineFifTry +
      gtsfTry +
      bandrolTry +
      rihtimTry +
      domesticExpensesTry + baselineFunds671.kdvAdditionTry
  );
  const baselineKdvTry = levy('kdv', baselineKdvBase, baselineKdvBase * (baseKdvRate / 100));
  const kdvExemptSavedTry = round2(Math.max(0, baselineKdvTry - kdvTry));

  const totalTaxesTry = round2(
    gvTry + fifTry + gtsfTry + bandrolTry + rihtimTry + stopajTry + kdvTry + stampDutyTry + funds671.totalTry
  );
  const totalCostTry = round2(cifTry + totalTaxesTry + domesticExpensesTry);
  const unitCostTry = round2(totalCostTry / safeQty);
  const effectiveTaxBurdenPct = cifTry > 0 ? round2((totalTaxesTry / cifTry) * 100) : 0;
  const totalExemptionSavingsTry = round2(
    fifExemptSavedTry + stopajExemptSavedTry + kdvExemptSavedTry
  );

  const appliedExemptionNotes: AppliedExemptionNote[] = [
    {
      tax: 'FİF',
      articleCode: fifRule.articleCode,
      title: fifRule.shortLabel,
      effectLabel:
        fifRule.effectType === 'exempt_zero'
          ? 'Muaf (%0 FİF)'
          : appliedFifPerUnitTry > 0
            ? `Tarife (%${appliedFifRate} + ${appliedFifPerUnitTry} TL)`
            : `Tarife (%${appliedFifRate})`,
      savedTry: fifExemptSavedTry,
    },
    {
      tax: 'Stopaj',
      articleCode: stopajRule.articleCode,
      title: stopajRule.shortLabel,
      effectLabel:
        appliedStopajRate === 0 ? 'Muaf (%0 Stopaj)' : `Tahakkuk (%${appliedStopajRate})`,
      savedTry: stopajExemptSavedTry,
    },
    {
      tax: 'KDV',
      articleCode: kdvRule.articleCode,
      title: kdvRule.shortLabel,
      effectLabel:
        appliedKdvRate === 0
          ? 'İstisna (%0 KDV)'
          : appliedKdvRate < baseKdvRate
            ? `İndirimli (%${appliedKdvRate})`
            : `Tarife (%${appliedKdvRate})`,
      savedTry: kdvExemptSavedTry,
    },
  ];

  return {
    ...(input.fundRules?{funds671}:{}),
    cifForeign,
    cifTry,
    gvTry,
    fifTry,
    gtsfTry,
    bandrolTry,
    rihtimTry,
    stopajTry,
    kdvBaseTry,
    kdvTry,
    stampDutyTry,
    domesticExpensesTry,
    totalTaxesTry,
    totalCostTry,
    unitCostTry,
    effectiveTaxBurdenPct,
    appliedStopajRate,
    appliedKdvRate,
    appliedFifRate,
    appliedFifPerUnitTry,
    stopajExemptSavedTry,
    kdvExemptSavedTry,
    fifExemptSavedTry,
    totalExemptionSavingsTry,
    appliedExemptionNotes,
  };
}

export function formatTry(value: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatForeign(
  value: number,
  currency: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY'
): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatPct(value: number): string {
  return `%${new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0)}`;
}

export function estimate(cif:number,gv:number,fif:number,gtsf:number,bandrol:number,rihtim:number,stopaj:number,kdv:number){
 return calculateImportTaxes({gtip:'',description:'Ön hesap',currency:'TRY',exchangeRate:1,fobAmount:cif,freightAmount:0,insuranceAmount:0,quantity:1,unit:'adet',originRegime:'third_country',importerStatus:'commercial',domesticExpensesTry:0,stampDutyTry:0,gvRate:gv,fifRate:fif,fifPerUnitTry:0,gtsfRate:gtsf,bandrolRate:bandrol,rihtimRate:rihtim,stopajRate:stopaj,kdvRate:kdv})
}
