import type { TariffPlan } from './tariffPlan';
import { evaluateDeclarationTariff } from './tariffPlanDeclaration';
import {
  detectStatutoryItemExemptions,
  FIF_EXEMPTION_RULES,
  IMPORTER_STATUS_PRESETS,
  KDV_EXEMPTION_RULES,
  STOPAJ_EXEMPTION_RULES,
} from '../data/kktcExemptions';
import {
  ConsistencyCheckRow,
  ConsistencyReportData,
  ConsistencyStatus,
  DeclarationAuditCheck,
  DeclarationDocCategory,
  DeclarationDocumentFile,
  DeclarationHeaderData,
  DeclarationLineItem,
  ImporterStatus,
  OriginRegime,
  OriginScenarioComparisonRow,
  TariffItem,
  TaxCalculationInput,
} from '../types/tariff';
import {
  getItemAuthorities,
  hydrateOfficialTariffRow,
  ItemAuthoritySummary,
} from './kktcTariffRules';
import { formatGtip12, normalizeTr, stripGtipDots } from './searchEngine';
import {
  calculateImportTaxes,
  getOriginRegimeRates,
  ORIGIN_REGIME_LABELS,
} from './taxCalculator';

export interface DeclarationDocCategoryMeta {
  id: DeclarationDocCategory;
  label: string;
  shortLabel: string;
  gbsDocCode?: string;
  required: boolean;
  hint: string;
}

export const DECLARATION_DOC_CATEGORIES: DeclarationDocCategoryMeta[] = [
  {
    id: 'invoice',
    label: '1. Ticari Fatura (BLG0022)',
    shortLabel: 'Ticari Fatura',
    gbsDocCode: 'BLG0022',
    required: true,
    hint: 'Alıcı/satıcı, GTİP/HS, miktar, FOB/CIF birim ve toplam tutar (GBS Kodu: BLG0022)',
  },
  {
    id: 'packing_list',
    label: '2. Çeki Listesi (BLGRK12)',
    shortLabel: 'Çeki Listesi',
    gbsDocCode: 'BLGRK12',
    required: true,
    hint: 'Kap adedi, koli/palet dökümü, brüt ve net ağırlık kg (GBS Kodu: BLGRK12)',
  },
  {
    id: 'transport',
    label: '3. Konşimento / AWB / CMR (BLGRK02)',
    shortLabel: 'Konşimento / AWB / CMR',
    gbsDocCode: 'BLGRK02',
    required: true,
    hint: 'Denizyolu B/L, havayolu AWB veya karayolu CMR taşıma senedi (GBS Kodu: BLGRK02)',
  },
  {
    id: 'delivery_order',
    label: '4. Ordino / Teslim Emri (BLG0067)',
    shortLabel: 'Ordino',
    gbsDocCode: 'BLG0067',
    required: true,
    hint: 'Gemi acentesi veya nakliyeci mal teslim talimatı (GBS Kodu: BLG0067)',
  },
  {
    id: 'origin',
    label: '5. Menşe Şahadetnamesi / EUR.1 (BLG0001)',
    shortLabel: 'Menşe / EUR.1',
    gbsDocCode: 'BLG0001',
    required: true,
    hint: 'TC Menşe Şahadetnamesi (A.TR geçersiz), AB EUR.1 veya D.Ü. Menşe (GBS Kodu: BLG0001)',
  },
  {
    id: 'freight',
    label: '6. Navlun Faturası',
    shortLabel: 'Navlun Faturası',
    required: false,
    hint: 'FOB / EXW / FCA teslimlerde CIF kıymete eklenecek navlun bedeli',
  },
  {
    id: 'insurance',
    label: '7. Emtea Nakliyat Sigorta Poliçesi',
    shortLabel: 'Sigorta Poliçesi',
    required: false,
    hint: 'Nakliye sigorta primi (poliçe yoksa gümrük emsal sigorta ekler)',
  },
  {
    id: 'bank',
    label: '8. Banka Swift / Ödeme Dekontu',
    shortLabel: 'Banka Dekontu',
    required: false,
    hint: 'Kıymet teyidi için döviz transfer / akreditif / ödeme makbuzu',
  },
  {
    id: 'importer_auth',
    label: '9. İthalatçı Sicil & Müşavir Vekaletnamesi',
    shortLabel: 'İthalatçı Sicil / Vekalet',
    required: false,
    hint: 'Ticaret Dairesi İthalatçı Kayıt Belgesi ve gümrük vekaletnamesi',
  },
  {
    id: 'permit',
    label: '10. Ön İzin / Muafiyet (BLGIMBTHOI · BLGIMEMOOI)',
    shortLabel: 'Ön İzin / Muafiyet',
    gbsDocCode: 'BLGIMBTHOI / BLGIMEMOOI',
    required: false,
    hint: 'BTHK (BLGIMBTHOI), EMO (BLGIMEMOOI), Ticaret, Tarım, Veteriner veya Teşvik yazısı',
  },
];

export interface DeclarationSummaryTotals {
  lineCount: number;
  totalQuantity: number;
  totalGrossWeightKg: number;
  totalNetWeightKg: number;
  totalPackageCount: number;
  totalFobForeign: number;
  totalFreightForeign: number;
  totalInsuranceForeign: number;
  totalCifForeign: number;
  totalCifTry: number;
  totalGvTry: number;
  totalFifTry: number;
  totalGtsfTry: number;
  totalBandrolTry: number;
  totalRihtimTry: number;
  totalStopajTry: number;
  totalKdvBaseTry: number;
  totalKdvTry: number;
  totalDomesticTry: number;
  totalStampTry: number;
  totalTaxesTry: number;
  grandTotalCostTry: number;
  totalExemptionSavingsTry: number;
  effectiveTaxBurdenPct: number;
}

export interface AggregatedAuthorityItem extends ItemAuthoritySummary {
  lineNumbers: number[];
}

const roundKg=(n:number)=>Math.round(n*1000)/1000;
const round2 = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

const nonNeg = (value: unknown): number => {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
};

export function createInitialDeclarationHeader(): DeclarationHeaderData {
  return {
    caseId:'case-'+crypto.randomUUID(),exporterName: '',
    exporterCountry: '',
    importerName: '',
    importerTaxNo: '',
    invoiceNumber: '',
    invoiceDate: '',
    currency: 'USD',
    exchangeRate: 0,
    incoterm: 'FOB',
    transportMode: 'sea',
    transportDocNo: '',
    containerOrPlateNo: '',
    deliveryOrderNo: '',
    portOfEntry: '020000 - Gazimağusa Liman Gümrük Şube Amirliği',
    originCountry: '',
    originDocType: 'unknown',
    paymentMethod: 'Banka Havalesi (T/T)',
    bankTransferAmount: 0,
    bankTransferCurrency: '',
    declaredGrossWeightKg: 0,
    declaredNetWeightKg: 0,
    declaredPackageCount: 0,
    totalFreightAmount: 0,
    totalInsuranceAmount: 0,
    domesticExpensesTry: 0,
    stampDutyTry: 450,
    originRegime: 'third_country',
    importerStatus: 'commercial',
    allocationMethod: 'fob',
  };
}

export function matchCatalogItemForLine(
  suggestedGtip: string,
  hsFromInvoice: string,
  rawDescription: string,
  items: TariffItem[]
): { item: TariffItem | null; isCatalogMatched: boolean } {
  const sugDigits = stripGtipDots(suggestedGtip || '');
  const invDigits = stripGtipDots(hsFromInvoice || '');

  // 1. Exact 12-digit match on AI suggestion or invoice HS code
  if (sugDigits.length === 12) {
    const exact = items.find((it) => it.rawCode === sugDigits);
    if (exact) return { item: exact, isCatalogMatched: true };
  }
  if (invDigits.length === 12) {
    const exactInv = items.find((it) => it.rawCode === invDigits);
    if (exactInv) return { item: exactInv, isCatalogMatched: true };
  }

  // 2. Prefix match (8 -> 6 -> 4 digits) scored by Turkish description tokens
  const queryTokens = normalizeTr(rawDescription || '')
    .split(' ')
    .filter((t) => t.length >= 3);

  const scorePrefixCandidates = (prefix: string): TariffItem | null => {
    if (prefix.length < 4) return null;
    const candidates = items.filter((it) => it.rawCode.startsWith(prefix));
    if (candidates.length === 0) return null;
    if (candidates.length === 1 || queryTokens.length === 0) return candidates[0];

    let best = candidates[0];
    let bestScore = -1;
    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      const hay = normalizeTr(`${cand.headingTitle} ${cand.description} ${cand.keywords.join(' ')}`);
      let s = 0;
      for (const tok of queryTokens) {
        if (hay.includes(tok)) s += 2;
      }
      if (s > bestScore) {
        bestScore = s;
        best = cand;
      }
    }
    return best;
  };

  for (const digits of [sugDigits, invDigits]) {
    for (const len of [8, 6, 4]) {
      if (digits.length >= len) {
        const hit = scorePrefixCandidates(digits.slice(0, len));
        if (hit) return { item: hit, isCatalogMatched: false };
      }
    }
  }

  return { item: null, isCatalogMatched: false };
}

function resolveLineExemptionIds(
  matchedItem: TariffItem | null,
  importerStatus: ImporterStatus
): {
  stopajExemptionId: string;
  kdvExemptionId: string;
  fifExemptionId: string;
} {
  const preset =
    IMPORTER_STATUS_PRESETS.find((p) => p.id === importerStatus) ?? IMPORTER_STATUS_PRESETS[0];

  let stopajExemptionId = preset.stopajExemptionId;
  let kdvExemptionId = preset.kdvExemptionId;
  let fifExemptionId = preset.fifExemptionId;

  if (importerStatus === 'commercial' && matchedItem) {
    const statutory = detectStatutoryItemExemptions(
      matchedItem.rawCode,
      matchedItem.chapterCode,
      matchedItem.headingCode,
      `${matchedItem.headingTitle} ${matchedItem.description}`.toLowerCase(),
      matchedItem.taxes
    );
    const stRule = statutory.find((s) => s.tax === 'Stopaj')?.suggestedRuleId;
    const kdvRule = statutory.find((s) => s.tax === 'KDV')?.suggestedRuleId;
    const fifRule = statutory.find((s) => s.tax === 'FİF')?.suggestedRuleId;
    if (stRule) stopajExemptionId = stRule;
    if (kdvRule) kdvExemptionId = kdvRule;
    if (fifRule) fifExemptionId = fifRule;
  }

  return { stopajExemptionId, kdvExemptionId, fifExemptionId };
}

function getEffectiveRatesForItem(
  matchedItem: TariffItem | null,
  originRegime: OriginRegime,
  importerStatus: ImporterStatus
) {
  const base = getOriginRegimeRates(matchedItem, originRegime);
  const preset =
    IMPORTER_STATUS_PRESETS.find((p) => p.id === importerStatus) ?? IMPORTER_STATUS_PRESETS[0];

  return {
    gvRate: preset.zeroGv ? 0 : base.gvRate,
    fifRate: base.fifRate,
    fifPerUnitTry: base.fifPerUnitTry,
    gtsfRate: preset.zeroGtsf ? 0 : base.gtsfRate,
    bandrolRate: preset.zeroBandrol ? 0 : base.bandrolRate,
    rihtimRate: preset.zeroRihtim ? 0 : base.rihtimRate,
    stopajRate: base.stopajRate,
    kdvRate: base.kdvRate,
  };
}

export function buildDeclarationLine(params: {
  id: string;
  lineNo: number;
  rawDescription: string;
  hsFromInvoice: string;
  suggestedGtip: string;
  quantity: number;
  unit: string;
  totalFob: number;
  grossWeightKg: number;
  netWeightKg: number;
  packageCount: number;
  lineNote?: string;
  header: DeclarationHeaderData;
  items: TariffItem[];
}): DeclarationLineItem {
  const { item, isCatalogMatched } = matchCatalogItemForLine(
    params.suggestedGtip,
    params.hsFromInvoice,
    params.rawDescription,
    params.items
  );

  const rates = getEffectiveRatesForItem(
    item,
    params.header.originRegime,
    params.header.importerStatus
  );
  const exemptions = resolveLineExemptionIds(item, params.header.importerStatus);

  const gtip = item?.gtip ?? '';
  const safeQty = nonNeg(params.quantity);
  const safeFob = round2(nonNeg(params.totalFob));

  const emptyCalc = calculateImportTaxes({
    gtip,
    description: params.rawDescription || item?.description || 'Tanımsız eşya',
    currency: params.header.currency,
    exchangeRate: params.header.exchangeRate,
    fobAmount: safeFob,
    freightAmount: 0,
    insuranceAmount: 0,
    quantity: safeQty,
    unit: params.unit || item?.unit || 'Adet',
    originRegime: params.header.originRegime,
    importerStatus: params.header.importerStatus,
    stopajExemptionId: exemptions.stopajExemptionId,
    kdvExemptionId: exemptions.kdvExemptionId,
    fifExemptionId: exemptions.fifExemptionId,
    domesticExpensesTry: 0,
    stampDutyTry: 0,
    ...rates,
  });

  return {
    id: params.id,
    lineNo: params.lineNo,
    rawDescription: params.rawDescription || item?.description || 'Yeni beyanname kalemi',
    hsFromInvoice: params.hsFromInvoice || '',
    suggestedGtip: params.suggestedGtip || gtip,
    gtip,
    matchedDescription: item?.description || params.rawDescription || 'Eşleşen cetvel kalemi yok',
    isCatalogMatched,
    quantity: safeQty,
    unit: params.unit || item?.unit || 'Adet',
    totalFob: safeFob,
    grossWeightKg: roundKg(nonNeg(params.grossWeightKg)),
    netWeightKg: roundKg(nonNeg(params.netWeightKg)),
    packageCount: Math.max(0, Math.round(nonNeg(params.packageCount))),
    stopajExemptionId: exemptions.stopajExemptionId,
    kdvExemptionId: exemptions.kdvExemptionId,
    fifExemptionId: exemptions.fifExemptionId,
    ...rates,
    allocatedFreight: 0,
    allocatedInsurance: 0,
    allocatedDomesticTry: 0,
    allocatedStampTry: 0,
    calcResult: emptyCalc,
    lineNote: params.lineNote,
  };
}

export function applyCatalogItemToLine(
  line: DeclarationLineItem,
  catalogItem: TariffItem,
  header: DeclarationHeaderData
): DeclarationLineItem {
  const rates = getEffectiveRatesForItem(
    catalogItem,
    line.originRegimeOverride ?? header.originRegime,
    header.importerStatus
  );
  const exemptions = resolveLineExemptionIds(catalogItem, header.importerStatus);

  return {
    ...line,
    gtip: catalogItem.gtip,
    matchedDescription: catalogItem.description,
    isCatalogMatched: true,
    confirmedGtip: catalogItem.gtip,
    unit: line.unit || catalogItem.unit || 'Adet',
    stopajExemptionId: exemptions.stopajExemptionId,
    kdvExemptionId: exemptions.kdvExemptionId,
    fifExemptionId: exemptions.fifExemptionId,
    ...rates,
  };
}

export function applyHeaderRegimeToLines(
  header: DeclarationHeaderData,
  lines: DeclarationLineItem[],
  items: TariffItem[]
): { lines: DeclarationLineItem[]; totals: DeclarationSummaryTotals } {
  const updated = lines.map((line) => {
    const { item } = matchCatalogItemForLine(line.gtip, line.hsFromInvoice, line.rawDescription, items);
    const rates = getEffectiveRatesForItem(item, line.originRegimeOverride ?? header.originRegime, header.importerStatus);
    const exemptions = resolveLineExemptionIds(item, header.importerStatus);
    return {
      ...line,
      ...rates,
      stopajExemptionId: exemptions.stopajExemptionId,
      kdvExemptionId: exemptions.kdvExemptionId,
      fifExemptionId: exemptions.fifExemptionId,
    };
  });

  return recalculateDeclaration(header, updated);
}

function distributeUnits(total: number, weights: number[]): number[] {
  if (!weights.length) return [];
  const sum = weights.reduce((acc, weight) => acc + weight, 0);
  const shares = weights.map((weight, index) => {
    const exact = total * (sum > 0 ? weight / sum : 1 / weights.length);
    return { index, units: Math.floor(exact), remainder: exact % 1 };
  });
  const remaining = total - shares.reduce((acc, share) => acc + share.units, 0);
  const ranked = [...shares].sort((left, right) => right.remainder - left.remainder || left.index - right.index);
  for (let index = 0; index < remaining; index++) ranked[index].units++;
  return shares.map((share) => share.units);
}

function distributeProportional(total: number, weights: number[]): number[] {
  return distributeUnits(Math.round(nonNeg(total) * 100), weights).map((units) => units / 100);
}

export function invoiceCostFlags(incoterm: string) {
  const term = incoterm.trim().toUpperCase();
  return {
    invoiceIncludesFreight: ['CIF', 'CIP', 'CFR', 'C&F', 'CPT', 'DAP', 'DPU', 'DDP'].includes(term),
    invoiceIncludesInsurance: ['CIF', 'CIP'].includes(term),
  };
}

export function buildTaxInputForLine(
  header: DeclarationHeaderData,
  line: DeclarationLineItem
): TaxCalculationInput {
  const originRegime=line.originRegimeOverride ?? header.originRegime;
  const applied=line.tariffApplied;
  const tariff=applied&&applied.code===stripGtipDots(line.gtip)&&applied.regime===originRegime&&
    applied.date===header.declarationRegistrationDate?applied:undefined;
  return {
    gtip: line.gtip,
    description: line.rawDescription || line.matchedDescription,
    currency: header.currency,
    exchangeRate: header.currency === 'TRY' ? 1 : nonNeg(header.exchangeRate),
    fobAmount: nonNeg(line.totalFob + (line.valuationAdjustment ?? 0)),
    freightAmount: nonNeg(line.allocatedFreight),
    insuranceAmount: nonNeg(line.allocatedInsurance),
    quantity: nonNeg(line.quantity),
    unit: line.unit || 'Adet',
    netWeightKg:line.netWeightKg,
    grossWeightKg:line.grossWeightKg,
    levyRules:tariff?.rules,
    fundRules:tariff?.fundRules,
    fundDate:header.declarationRegistrationDate,
    invoiceTry:round2(nonNeg(line.totalFob)*(header.currency==='TRY'?1:nonNeg(header.exchangeRate))),
    planTax:line.planTax,
    originRegime,
    importerStatus: header.importerStatus,
    stopajExemptionId: line.stopajExemptionId,
    kdvExemptionId: line.kdvExemptionId,
    fifExemptionId: line.fifExemptionId,
    domesticExpensesTry: nonNeg(line.allocatedDomesticTry),
    stampDutyTry: nonNeg(line.allocatedStampTry),
    gvRate: nonNeg(tariff?.rates.gv ?? line.gvRate),
    fifRate: nonNeg(tariff?.rates.fif ?? line.fifRate),
    fifPerUnitTry: nonNeg(tariff?.rates.fif === undefined ? line.fifPerUnitTry : 0),
    gtsfRate: nonNeg(tariff?.rates.gtsf ?? line.gtsfRate),
    bandrolRate: nonNeg(tariff?.rates.bandrol ?? line.bandrolRate),
    rihtimRate: nonNeg(tariff?.rates.rihtim ?? line.rihtimRate),
    stopajRate: nonNeg(tariff?.rates.stopaj ?? line.stopajRate),
    kdvRate: nonNeg(tariff?.rates.kdv ?? line.kdvRate),
  };
}

export function recalculateDeclaration(
  header: DeclarationHeaderData,
  lines: DeclarationLineItem[],
  plan?: TariffPlan, simulationWeights?: number[]
): { lines: DeclarationLineItem[]; totals: DeclarationSummaryTotals } {
  const safeLines = lines.map((l, idx) => ({ ...l, lineNo: idx + 1 }));

  const weights = safeLines.map((line) => nonNeg(line.grossWeightKg));
  const finalWeights = simulationWeights ?? (header.allocationMethod === 'weight' && weights.every((weight) => weight > 0)
    ? weights
    : safeLines.map((line) => nonNeg(line.totalFob + (line.valuationAdjustment ?? 0))));

  const flags = invoiceCostFlags(header.incoterm);
  const invoiceRate = header.currency === 'TRY' ? 1 : nonNeg(header.exchangeRate);
  const convert = (amount: number, rate?: number) =>
    rate === undefined ? amount : invoiceRate > 0 ? amount * rate / invoiceRate : 0;
  const freightShares = distributeProportional(
    (header.invoiceIncludesFreight ?? flags.invoiceIncludesFreight) ? 0 : convert(header.totalFreightAmount, header.freightRateTry),
    finalWeights,
  );
  const insuranceShares = distributeProportional(
    (header.invoiceIncludesInsurance ?? flags.invoiceIncludesInsurance) ? 0 : convert(header.totalInsuranceAmount, header.insuranceRateTry),
    finalWeights,
  );
  const domesticShares = distributeProportional(header.domesticExpensesTry, finalWeights);
  const stampShares = distributeProportional(header.stampDutyTry, finalWeights);

  const computedLines = safeLines.map((line, idx) => {
    const draftLine: DeclarationLineItem = {
      ...line,
      planTax:undefined,
      planTrace:undefined,
      allocatedFreight: freightShares[idx] ?? 0,
      allocatedInsurance: insuranceShares[idx] ?? 0,
      allocatedDomesticTry: domesticShares[idx] ?? 0,
      allocatedStampTry: stampShares[idx] ?? 0,
    };
    const input = buildTaxInputForLine(header, draftLine);
    const calcResult = calculateImportTaxes(input);
    if(!plan)return {...draftLine,calcResult};
    const planTrace=evaluateDeclarationTariff(plan,header,draftLine,input,calcResult);
    const planTax=planTrace.problems.length?undefined:planTrace.taxes;
    return {...draftLine,planTrace:{...planTrace,trace:planTrace.trace.filter(rule=>rule.matched)},planTax,calcResult:planTax?calculateImportTaxes({...input,planTax}):calcResult};
  });

  const totals: DeclarationSummaryTotals = {
    lineCount: computedLines.length,
    totalQuantity: 0,
    totalGrossWeightKg: 0,
    totalNetWeightKg: 0,
    totalPackageCount: 0,
    totalFobForeign: 0,
    totalFreightForeign: 0,
    totalInsuranceForeign: 0,
    totalCifForeign: 0,
    totalCifTry: 0,
    totalGvTry: 0,
    totalFifTry: 0,
    totalGtsfTry: 0,
    totalBandrolTry: 0,
    totalRihtimTry: 0,
    totalStopajTry: 0,
    totalKdvBaseTry: 0,
    totalKdvTry: 0,
    totalDomesticTry: 0,
    totalStampTry: 0,
    totalTaxesTry: 0,
    grandTotalCostTry: 0,
    totalExemptionSavingsTry: 0,
    effectiveTaxBurdenPct: 0,
  };

  for (const line of computedLines) {
    totals.totalQuantity = roundKg(totals.totalQuantity + nonNeg(line.quantity));
    totals.totalGrossWeightKg = roundKg(totals.totalGrossWeightKg + nonNeg(line.grossWeightKg));
    totals.totalNetWeightKg = roundKg(totals.totalNetWeightKg + nonNeg(line.netWeightKg));
    totals.totalPackageCount += Math.max(0, Math.round(nonNeg(line.packageCount)));
    totals.totalFobForeign = round2(totals.totalFobForeign + nonNeg(line.totalFob + (line.valuationAdjustment ?? 0)));
    totals.totalFreightForeign = round2(totals.totalFreightForeign + line.allocatedFreight);
    totals.totalInsuranceForeign = round2(totals.totalInsuranceForeign + line.allocatedInsurance);
    totals.totalCifForeign = round2(totals.totalCifForeign + line.calcResult.cifForeign);
    totals.totalCifTry = round2(totals.totalCifTry + line.calcResult.cifTry);
    totals.totalGvTry = round2(totals.totalGvTry + line.calcResult.gvTry);
    totals.totalFifTry = round2(totals.totalFifTry + line.calcResult.fifTry);
    totals.totalGtsfTry = round2(totals.totalGtsfTry + line.calcResult.gtsfTry);
    totals.totalBandrolTry = round2(totals.totalBandrolTry + line.calcResult.bandrolTry);
    totals.totalRihtimTry = round2(totals.totalRihtimTry + line.calcResult.rihtimTry);
    totals.totalStopajTry = round2(totals.totalStopajTry + line.calcResult.stopajTry);
    totals.totalKdvBaseTry = round2(totals.totalKdvBaseTry + line.calcResult.kdvBaseTry);
    totals.totalKdvTry = round2(totals.totalKdvTry + line.calcResult.kdvTry);
    totals.totalDomesticTry = round2(totals.totalDomesticTry + line.calcResult.domesticExpensesTry);
    totals.totalStampTry = round2(totals.totalStampTry + line.calcResult.stampDutyTry);
    totals.totalTaxesTry = round2(totals.totalTaxesTry + line.calcResult.totalTaxesTry);
    totals.grandTotalCostTry = round2(totals.grandTotalCostTry + line.calcResult.totalCostTry);
    totals.totalExemptionSavingsTry = round2(
      totals.totalExemptionSavingsTry + line.calcResult.totalExemptionSavingsTry
    );
  }

  totals.effectiveTaxBurdenPct =
    totals.totalCifTry > 0 ? round2((totals.totalTaxesTry / totals.totalCifTry) * 100) : 0;

  return { lines: computedLines, totals };
}

export function collectDeclarationAuthorities(
  lines: DeclarationLineItem[],
  items: TariffItem[]
): AggregatedAuthorityItem[] {
  const map = new Map<string, AggregatedAuthorityItem>();

  for (const line of lines) {
    const { item } = matchCatalogItemForLine(line.gtip, line.hsFromInvoice, line.rawDescription, items);
    const fallbackRaw = stripGtipDots(line.gtip).padEnd(12, '0').slice(0, 12);
    const targetItem =
      item ??
      hydrateOfficialTariffRow(
        fallbackRaw,
        line.rawDescription,
        line.unit,
        line.gvRate,
        line.rawDescription
      );
    const authorities = getItemAuthorities(targetItem);
    for (const auth of authorities) {
      const key = `${auth.id}::${auth.department}`;
      const existing = map.get(key);
      if (existing) {
        if (!existing.lineNumbers.includes(line.lineNo)) {
          existing.lineNumbers.push(line.lineNo);
        }
        if (auth.severity === 'kritik') {
          existing.severity = 'kritik';
        } else if (auth.severity === 'uyari' && existing.severity === 'bilgi') {
          existing.severity = 'uyari';
        }
      } else {
        map.set(key, {
          ...auth,
          lineNumbers: [line.lineNo],
        });
      }
    }
  }

  const order: Record<'kritik' | 'uyari' | 'bilgi', number> = {
    kritik: 0,
    uyari: 1,
    bilgi: 2,
  };

  return Array.from(map.values()).sort((a, b) => order[a.severity] - order[b.severity]);
}

export function runDeclarationAudit(
  header: DeclarationHeaderData,
  lines: DeclarationLineItem[],
  documents: DeclarationDocumentFile[],
  items: TariffItem[],
  aiObservations: Array<{ severity: 'kritik' | 'uyari' | 'bilgi'; title: string; detail: string }> = [],
  extraDocCategories: DeclarationDocCategory[] = []
): DeclarationAuditCheck[] {
  const checks: DeclarationAuditCheck[] = [];
  const docCategories = new Set<DeclarationDocCategory>([
    ...documents.map((d) => d.category),
    ...extraDocCategories,
  ]);
  const totals = recalculateDeclaration(header, lines).totals;

  // 1. A.TR & Türkiye Menşe Kontrolü
  const originLower = normalizeTr(`${header.originCountry} ${header.exporterCountry}`);
  const isTurkeyOriginMentioned = originLower.split(/\s+/).some((token) => ['turkiye', 'turkey', 'tr'].includes(token));

  if (header.originDocType === 'atr') {
    checks.push({
      id: 'audit-atr-warning',
      category: 'Menşe',
      severity: 'kritik',
      title: 'A.TR Dolaşım Belgesi KKTC’de Tek Başına %0 Gümrük Resmi Sağlamaz',
      detail:
        'Dosyada veya beyan başında A.TR belgesi tespit edildi. KKTC Gümrük Mevzuatı uyarınca AB-TR Gümrük Birliği belgesi olan A.TR ile %0 TC menşeli gümrük vergisi indirimi uygulanmaz.',
      recommendation:
        'Türkiye’deki Ticaret/Sanayi Odasından onaylı "Menşe Şahadetnamesi" temin edilmeli veya menşe rejimi "Üçüncü Ülke (Ortak Tarife)" seçilmelidir.',
    });
  } else if (
    header.originRegime === 'tr_origin' &&
    header.originDocType !== 'mense_tr' &&
    (documents.length > 0 || isTurkeyOriginMentioned)
  ) {
    checks.push({
      id: 'audit-tr-mense-missing',
      category: 'Menşe',
      severity: 'kritik',
      title: 'TC Menşeli Tercihli Rejim İçin TC Menşe Şahadetnamesi Doğrulanmadı',
      detail:
        'Beyanname "Türkiye Cumhuriyeti (TC Menşeli %0 GV)" rejiminde hazırlanıyor ancak evrak setinde onaylı TC Menşe Şahadetnamesi işaretlenmedi.',
      recommendation:
        'İhracatçı odası onaylı TC Menşe Şahadetnamesini evraklara ekleyin (A.TR veya yalnızca faturada menşe beyanı geçerli kabul edilmez).',
    });
  }

  if (header.originRegime === 'eu_eur1' && header.originDocType !== 'eur1') {
    checks.push({
      id: 'audit-eur1-missing',
      category: 'Menşe',
      severity: 'uyari',
      title: 'AB Tercihli Tarife İçin EUR.1 / Fatura Beyanı Teyidi Gerekli',
      detail:
        'AB (EUR.1) menşe rejimi seçili fakat menşe belgesi türü EUR.1 olarak teyit edilmedi.',
      recommendation:
        'Çıkış gümrüğünden vize edilmiş ıslak/elektronik EUR.1 Dolaşım Belgesini veya onaylı ihracatçı fatura beyanını dosyaya ekleyin.',
    });
  }

  // 2. Incoterms FOB / EXW / FCA Navlun & Sigorta Kontrolü
  const incotermUpper = (header.incoterm || '').trim().toUpperCase();
  const isNonCifIncoterm =
    incotermUpper === 'FOB' || incotermUpper === 'EXW' || incotermUpper === 'FCA';

  if (isNonCifIncoterm && lines.length > 0 && nonNeg(header.totalFreightAmount) === 0) {
    checks.push({
      id: 'audit-missing-freight',
      category: 'Teslim & Kıymet',
      severity: 'kritik',
      title: `${incotermUpper} Teslim Şeklinde Navlun Bedeli Sıfır Görünüyor`,
      detail:
        'KKTC Gümrük ve İstihsal Yasası uyarınca ithalat vergileri CIF kıymet üzerinden hesaplanır. Teslim şekli FOB/EXW/FCA iken navlun eklenmezse eksik kıymet beyanı oluşur.',
      recommendation:
        'Navlun faturasındaki taşıma bedelini "Toplam Navlun" alanına girin veya navlun faturasını dosyaya yükleyin.',
    });
  }

  if (
    (isNonCifIncoterm || incotermUpper === 'CFR' || incotermUpper === 'C&F' || incotermUpper === 'CPT') &&
    lines.length > 0 &&
    nonNeg(header.totalInsuranceAmount) === 0
  ) {
    checks.push({
      id: 'audit-missing-insurance',
      category: 'Teslim & Kıymet',
      severity: 'uyari',
      title: `${incotermUpper} Teslimde Emtea Nakliyat Sigortası Girilmedi`,
      detail:
        'Sigorta poliçesi ibraz edilmediğinde KKTC Gümrük Dairesi CIF matrahına emsal sigorta (%0,5–%1 oranında) ilave edebilir.',
      recommendation:
        'Sigorta poliçesindeki prim tutarını girin ya da gümrük emsal sigorta uygulamasını göz önünde bulundurun.',
    });
  }

  // 3. Banka Dekontu vs Fatura Kıymet & Döviz Tutarsızlığı
  if (nonNeg(header.bankTransferAmount) > 0 && lines.length > 0) {
    const bankCur = (header.bankTransferCurrency || header.currency).trim().toUpperCase();
    if (bankCur && bankCur !== header.currency) {
      checks.push({
        id: 'audit-bank-currency-mismatch',
        category: 'Tutar & Kur',
        severity: 'kritik',
        title: `Fatura Döviz Cinsi (${header.currency}) ile Banka Dekontu (${bankCur}) Uyuşmuyor`,
        detail:
          'Ticari fatura döviz cinsi ile banka transfer/swift belgesindeki döviz cinsi farklı tespit edildi.',
        recommendation:
          'KKTC Merkez Bankası çapraz kur teyidini hazırlayın veya beyanname döviz cinsini faturaya göre düzeltin.',
      });
    } else {
      const referenceTotal =
        incotermUpper === 'CIF' || incotermUpper === 'CIP' || incotermUpper === 'DAP' || incotermUpper === 'DDP'
          ? totals.totalCifForeign
          : totals.totalFobForeign;
      const diff = Math.abs(nonNeg(header.bankTransferAmount) - referenceTotal);
      const ratio = referenceTotal > 0 ? diff / referenceTotal : 0;
      const diffFromCif = Math.abs(nonNeg(header.bankTransferAmount) - totals.totalCifForeign);
      const cifRatio = totals.totalCifForeign > 0 ? diffFromCif / totals.totalCifForeign : 0;

      if (ratio > 0.02 && cifRatio > 0.02) {
        checks.push({
          id: 'audit-bank-amount-mismatch',
          category: 'Tutar & Kur',
          severity: 'uyari',
          title: 'Banka Ödeme Tutarı ile Fatura Toplamı Arasında Fark Var',
          detail: `Fatura kalemleri toplamı ${totals.totalFobForeign.toFixed(2)} ${header.currency} (CIF: ${totals.totalCifForeign.toFixed(2)}), banka dekontu tutarı ${nonNeg(header.bankTransferAmount).toFixed(2)} ${bankCur} olarak görünüyor.`,
          recommendation:
            'Kısmi avans, bakiye ödemesi, iskonto veya banka masrafı kesintisi varsa beyanname ekinde yazılı ödeme mutabakatı sunun.',
        });
      }
    }
  }

  // 4. Çeki Listesi / Konşimento Ağırlık & Kap Adedi Kontrolü
  if (nonNeg(header.declaredGrossWeightKg) > 0 && nonNeg(header.declaredNetWeightKg) > 0) {
    if (nonNeg(header.declaredNetWeightKg) > nonNeg(header.declaredGrossWeightKg)) {
      checks.push({
        id: 'audit-net-gt-gross',
        category: 'Ağırlık & Kap',
        severity: 'kritik',
        title: 'Net Ağırlık Brüt Ağırlıktan Büyük Olamaz',
        detail: `Beyan edilen net ağırlık (${header.declaredNetWeightKg} kg), brüt ağırlıktan (${header.declaredGrossWeightKg} kg) yüksek girilmiş.`,
        recommendation:
          'Çeki listesi ve konşimento üzerindeki brüt/net kg değerlerini kontrol edip düzeltin.',
      });
    }
  }

  if (
    nonNeg(header.declaredGrossWeightKg) > 0 &&
    totals.totalGrossWeightKg > 0 &&
    Math.abs(header.declaredGrossWeightKg - totals.totalGrossWeightKg) /
      header.declaredGrossWeightKg >
      0.03
  ) {
    checks.push({
      id: 'audit-gross-weight-mismatch',
      category: 'Ağırlık & Kap',
      severity: 'uyari',
      title: 'Konşimento/Üst Brüt Ağırlık ile Kalem Ağırlıkları Toplamı Uyuşmuyor',
      detail: `Konşimento/Üst brüt ağırlık ${header.declaredGrossWeightKg.toFixed(3)} kg iken kalemlerin brüt toplamı ${totals.totalGrossWeightKg.toFixed(3)} kg görünüyor.`,
      recommendation:
        'Ağırlık bazlı navlun dağıtımı veya liman tartım farkı yaşamamak için kalem brüt ağırlıklarını eşitleyin.',
    });
  }

  if (
    nonNeg(header.declaredPackageCount) > 0 &&
    totals.totalPackageCount > 0 &&
    header.declaredPackageCount !== totals.totalPackageCount
  ) {
    checks.push({
      id: 'audit-package-mismatch',
      category: 'Ağırlık & Kap',
      severity: 'uyari',
      title: 'Kap / Koli Adedi Evraklar Arasında Farklı',
      detail: `Konşimento/Çeki listesinde ${header.declaredPackageCount} kap, ürün satırları toplamında ${totals.totalPackageCount} kap bulunuyor.`,
      recommendation:
        'Palet içi koli birleştirmelerini konşimento kap adedine göre beyanname notunda belirtin.',
    });
  }

  // 5. 10 Evrak Seti Eksiklik Kontrolü
  const missingCore = DECLARATION_DOC_CATEGORIES.filter(
    (c) => c.required && !docCategories.has(c.id)
  );
  if (documents.length > 0 && missingCore.length > 0) {
    checks.push({
      id: 'audit-missing-core-docs',
      category: 'Evrak Eksikliği',
      severity: missingCore.some((m) => m.id === 'invoice' || m.id === 'transport')
        ? 'kritik'
        : 'uyari',
      title: `Temel Gümrük Dosyasında ${missingCore.length} Eksik Evrak Türü`,
      detail: `Yüklenen dosyalar arasında şu temel evrak türleri işaretlenmemiş: ${missingCore.map((m) => m.shortLabel).join(', ')}.`,
      recommendation:
        'Gümrük tescili öncesi eksik evrakları tarayıp yükleyin veya birleşik PDF içinde geliyorsa dosya türünü güncelleyin.',
    });
  }

  if (isNonCifIncoterm && documents.length > 0 && !docCategories.has('freight')) {
    checks.push({
      id: 'audit-missing-freight-doc',
      category: 'Evrak Eksikliği',
      severity: 'uyari',
      title: `${incotermUpper} Teslimde Navlun Faturası Yüklenmedi`,
      detail: 'Dosyada ayrı bir Navlun Faturası kategorisi bulunmuyor.',
      recommendation:
        'Taşıyıcı acenteden alınan navlun faturasını yükleyin veya navlun konşimento üzerinde gösteriliyorsa tutarı manuel teyit edin.',
    });
  }

  // 6. Bakanlık / Daire Ön İzinleri & Fasıl 87 / Özel Kurallar
  const authorities = collectDeclarationAuthorities(lines, items);
  const criticalAuths = authorities.filter((a) => a.severity === 'kritik');
  if (criticalAuths.length > 0) {
    checks.push({
      id: 'audit-critical-authorities',
      category: 'Ön İzin & Mevzuat',
      severity: 'kritik',
      title: `${criticalAuths.length} Kurum İçin Beyanname Öncesi Ön İzin / Özel Denetim Zorunlu`,
      detail: criticalAuths
        .map((a) => `${a.department} (Kalem ${a.lineNumbers.join(', ')})`)
        .join(' · '),
      recommendation:
        'Yükleme veya liman çekimi öncesinde ilgili KKTC bakanlık/daire ön izinlerini temin edip "Ön İzin / Muafiyet" alanına yükleyin.',
    });
  }

  const vehicleLines = lines.filter((l) => {
    const raw = stripGtipDots(l.gtip);
    const ch = raw.slice(0, 2);
    const hd = raw.slice(0, 4);
    return ch === '87' && hd !== '8708' && hd !== '8712' && hd !== '8713';
  });
  if (vehicleLines.length > 0) {
    checks.push({
      id: 'audit-chapter-87',
      category: 'Ön İzin & Mevzuat',
      severity: 'kritik',
      title: 'Fasıl 87 Motorlu Araç Kuralları (5 Yaş · Sağ Direksiyon · Araç İzni)',
      detail: `Kalem ${vehicleLines.map((v) => v.lineNo).join(', ')} motorlu araç pozisyonundadır.`,
      recommendation:
        'Ticaret Dairesi yükleme öncesi Araç İthal İzni, üretim yılına göre azami 5 yaş ve sağ direksiyon uygunluğunu doğrulayın.',
    });
  }

  const usedTireLines = lines.filter((l) => stripGtipDots(l.gtip).startsWith('4012'));
  if (usedTireLines.length > 0) {
    checks.push({
      id: 'audit-used-tires-ban',
      category: 'Ön İzin & Mevzuat',
      severity: 'kritik',
      title: 'Kullanılmış / Çıkma Lastik İthalat Yasağı (GTİP 4012)',
      detail: `Kalem ${usedTireLines.map((v) => v.lineNo).join(', ')} kullanılmış veya kaplanmış lastik pozisyonunda görünüyor.`,
      recommendation:
        'KKTC Çevre Mevzuatı uyarınca çıkma oto lastiği ithalatı yasaktır; sıfır lastik ise GTİP 4011 olarak düzeltin.',
    });
  }

  // 7. Muafiyet Seçilmişse Gerekli Belge Hatırlatması
  const exemptReqDocs = new Set<string>();
  for (const line of lines) {
    if (line.stopajExemptionId !== 'stopaj_standard') {
      const r = STOPAJ_EXEMPTION_RULES.find((x) => x.id === line.stopajExemptionId);
      if (r) exemptReqDocs.add(r.requiredDocument);
    }
    if (line.kdvExemptionId !== 'kdv_tariff') {
      const r = KDV_EXEMPTION_RULES.find((x) => x.id === line.kdvExemptionId);
      if (r) exemptReqDocs.add(r.requiredDocument);
    }
    if (line.fifExemptionId !== 'fif_tariff') {
      const r = FIF_EXEMPTION_RULES.find((x) => x.id === line.fifExemptionId);
      if (r) exemptReqDocs.add(r.requiredDocument);
    }
  }
  if (exemptReqDocs.size > 0 && !docCategories.has('permit')) {
    checks.push({
      id: 'audit-exemption-docs',
      category: 'Ön İzin & Mevzuat',
      severity: 'uyari',
      title: 'Uygulanan Muafiyet Maddeleri İçin Dayanak Belgesi İbrazı Gereklidir',
      detail: `Seçili muafiyetler nedeniyle şu belgeler beyannameye eklenmelidir: ${Array.from(exemptReqDocs).join(' | ')}`,
      recommendation:
        'Muafiyet/teşvik yazısını "Ön İzin / Muafiyet" kategorisinde dosyaya ekleyin.',
    });
  }

  // 8. Gemini Evrak Okuma Gözlemleri
  aiObservations.forEach((obs, idx) => {
    const titleLower = normalizeTr(obs.title);
    const alreadyATR =
      header.originDocType === 'atr' && (titleLower.includes('atr') || titleLower.includes('a tr'));
    if (alreadyATR) return;
    checks.push({
      id: `audit-ai-${idx}`,
      category: 'Tutar & Kur',
      severity: obs.severity,
      title: obs.title,
      detail: obs.detail,
      recommendation: 'Evrak üzerindeki ilgili alanı kontrol ederek beyanname satırlarında teyit edin.',
    });
  });

  if (checks.length === 0 && lines.length > 0) {
    checks.push({
      id: 'audit-all-clean',
      category: 'Ön İzin & Mevzuat',
      severity: 'bilgi',
      title: 'Beyanname Verileri Ön Denetimden Sorunsuz Geçti',
      detail:
        'Menşe, teslim şekli, banka tutarı, kap/ağırlık ve tarife oranları arasında kritik tutarsızlık tespit edilmedi.',
      recommendation:
        'Resmi taslak çıktısını ve Excel dökümünü alarak tescil öncesi son gümrükçü kontrolünü tamamlayın.',
    });
  }

  const sevRank: Record<'kritik' | 'uyari' | 'bilgi', number> = {
    kritik: 0,
    uyari: 1,
    bilgi: 2,
  };
  return checks.sort((a, b) => sevRank[a.severity] - sevRank[b.severity]);
}

export function buildDeclarationCsv(
  header: DeclarationHeaderData,
  lines: DeclarationLineItem[],
  totals: DeclarationSummaryTotals
): string {
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;

  const rows: Array<Array<string | number>> = [
    ['KKTC GÜMRÜK VE RÜSUMAT DAİRESİ — İTHALAT BEYANNAMESİ TASLAĞI'],
    ['İhracatçı', header.exporterName, 'Menşe Ülkesi', header.originCountry],
    ['İthalatçı', header.importerName, 'Vergi / Sicil No', header.importerTaxNo],
    ['Fatura No', header.invoiceNumber, 'Fatura Tarihi', header.invoiceDate],
    ['Döviz', header.currency, 'Kur (TRY)', header.exchangeRate],
    ['Teslim Şekli', header.incoterm, 'Gümrük Kapısı', header.portOfEntry],
    ['Taşıma Senedi', header.transportDocNo, 'Ordino No', header.deliveryOrderNo],
    [],
    [
      'Kalem No',
      'GTİP (12 Hane)',
      'Eşya Tanımı',
      'Miktar',
      'Birim',
      `FOB (${header.currency})`,
      `Dağıtılan Navlun (${header.currency})`,
      `Dağıtılan Sigorta (${header.currency})`,
      `CIF (${header.currency})`,
      'CIF (TRY)',
      'GV %',
      'Gümrük Resmi (TRY)',
      'FİF %',
      'FİF (TRY)',
      'GTSF %',
      'GTSF (TRY)',
      'Bandrol %',
      'Bandrol (TRY)',
      'Rıhtım %',
      'Rıhtım (TRY)',
      'Stopaj %',
      'Stopaj (TRY)',
      'Liman/Tahliye Gideri (TRY)',
      'KDV Matrahı (TRY)',
      'KDV %',
      'KDV (TRY)',
      'Pul / Damga (TRY)',
      'Toplam Vergi (TRY)',
      'Toplam İthalat Maliyeti (TRY)',
      'GKKP (TRY)','Genel Tarım Sigorta Fonu (TRY)','Turizm Teşvik Fonu (TRY)','V67.1 fon teyidi',
    ],
  ];

  for (const line of lines) {
    const c = line.calcResult;
    rows.push([
      line.lineNo,
      line.gtip,
      line.rawDescription,
      line.quantity,
      line.unit,
      line.totalFob.toFixed(2),
      line.allocatedFreight.toFixed(2),
      line.allocatedInsurance.toFixed(2),
      c.cifForeign.toFixed(2),
      c.cifTry.toFixed(2),
      line.gvRate,
      c.gvTry.toFixed(2),
      c.appliedFifRate,
      c.fifTry.toFixed(2),
      line.gtsfRate,
      c.gtsfTry.toFixed(2),
      line.bandrolRate,
      c.bandrolTry.toFixed(2),
      line.rihtimRate,
      c.rihtimTry.toFixed(2),
      c.appliedStopajRate,
      c.stopajTry.toFixed(2),
      c.domesticExpensesTry.toFixed(2),
      c.kdvBaseTry.toFixed(2),
      c.appliedKdvRate,
      c.kdvTry.toFixed(2),
      c.stampDutyTry.toFixed(2),
      c.totalTaxesTry.toFixed(2),
      c.totalCostTry.toFixed(2),
      ...(['gkkp','agriculturalInsurance','tourismFund'] as const).map(k=>c.funds671?.funds.find(f=>f.key===k)?.amountTry.toFixed(2)??''),c.funds671?.funds.length===3?'Teyitli kural':'Teyit bekliyor',
    ]);
  }

  rows.push([
    'TOPLAM',
    `${totals.lineCount} Kalem`,
    '',
    totals.totalQuantity,
    '',
    totals.totalFobForeign.toFixed(2),
    totals.totalFreightForeign.toFixed(2),
    totals.totalInsuranceForeign.toFixed(2),
    totals.totalCifForeign.toFixed(2),
    totals.totalCifTry.toFixed(2),
    '',
    totals.totalGvTry.toFixed(2),
    '',
    totals.totalFifTry.toFixed(2),
    '',
    totals.totalGtsfTry.toFixed(2),
    '',
    totals.totalBandrolTry.toFixed(2),
    '',
    totals.totalRihtimTry.toFixed(2),
    '',
    totals.totalStopajTry.toFixed(2),
    totals.totalDomesticTry.toFixed(2),
    totals.totalKdvBaseTry.toFixed(2),
    '',
    totals.totalKdvTry.toFixed(2),
    totals.totalStampTry.toFixed(2),
    totals.totalTaxesTry.toFixed(2),
    totals.grandTotalCostTry.toFixed(2),
    ...(['gkkp','agriculturalInsurance','tourismFund'] as const).map(k=>lines.length&&lines.every(l=>l.calcResult.funds671?.funds.some(f=>f.key===k))?lines.reduce((n,l)=>n+(l.calcResult.funds671?.funds.find(f=>f.key===k)?.amountTry??0),0).toFixed(2):''),lines.length&&lines.every(l=>l.calcResult.funds671?.funds.length===3)?'Teyitli kural':'Teyit bekliyor',
  ]);

  return rows.map((r) => r.map(esc).join(';')).join('\n');
}

export function buildConsistencyReport(
  header: DeclarationHeaderData,
  lines: DeclarationLineItem[],
  totals: DeclarationSummaryTotals,
  _documents: DeclarationDocumentFile[] = [],
  _extraDocCategories: DeclarationDocCategory[] = []
): ConsistencyReportData {
  const sc = header.docSourceMetrics;
  const rows: ConsistencyCheckRow[] = [];
  const present = (value: number | undefined): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

  const invGross = nonNeg(sc?.invoiceGrossWeightKg);
  const pkgGross = nonNeg(sc?.packingGrossWeightKg);
  const blGross = nonNeg(sc?.blGrossWeightKg);

  // 1. Gross Weight Cross-Check
  const grossValues = [sc?.invoiceGrossWeightKg, sc?.packingGrossWeightKg, sc?.blGrossWeightKg].filter(present);
  let grossStatus: ConsistencyStatus = 'eksik_veri';
  let grossDelta = 'Eksik veri';
  let grossExplanation = 'Karşılaştırma için en az iki belgede brüt ağırlık (kg) verisi bulunmalıdır.';

  if (grossValues.length >= 2) {
    const minG = Math.min(...grossValues);
    const maxG = Math.max(...grossValues);
    const diffG = roundKg(maxG - minG);
    const pctG = maxG > 0 ? round2((diffG / maxG) * 100) : 0;
    if (pctG <= 1) {
      grossStatus = 'uyumlu';
      grossDelta = diffG === 0 ? '0.00 kg fark' : `±${diffG.toFixed(3)} kg (≤%1)`;
      grossExplanation = 'Fatura, Çeki Listesi ve Konşimento brüt ağırlıkları uyumlu.';
    } else if (pctG <= 5) {
      grossStatus = 'fark_var';
      grossDelta = `${diffG.toFixed(3)} kg (%${pctG.toFixed(1)})`;
      grossExplanation = `Belgeler arasında ${diffG.toFixed(3)} kg brüt ağırlık farkı var; ağırlık bazlı navlun dağıtımı ve kantar kontrolü etkilenebilir.`;
    } else {
      grossStatus = 'kritik';
      grossDelta = `${diffG.toFixed(3)} kg (%${pctG.toFixed(1)})`;
      grossExplanation = `Belgeler arasında %${pctG.toFixed(1)} oranında kritik brüt ağırlık uyuşmazlığı tespit edildi.`;
    }
  } else if (grossValues.length === 1) {
    grossDelta = 'Tek belge verisi';
    grossExplanation = 'Sadece tek belgede brüt ağırlık tespit edildi; çeki listesi ve konşimento ile çapraz teyit önerilir.';
  }

  rows.push({
    id: 'cr-gross-weight',
    dimension: 'Ağırlık',
    metricLabel: 'Toplam Brüt Ağırlık (kg)',
    invoiceValue: present(sc?.invoiceGrossWeightKg) ? `${invGross.toFixed(3)} kg` : '—',
    packingListValue: present(sc?.packingGrossWeightKg) ? `${pkgGross.toFixed(3)} kg` : '—',
    billOfLadingValue: present(sc?.blGrossWeightKg) ? `${blGross.toFixed(3)} kg` : '—',
    deltaSummary: grossDelta,
    status: grossStatus,
    explanation: grossExplanation,
  });

  // 2. Net Weight & Net vs Gross Sanity Cross-Check
  const invNet = nonNeg(sc?.invoiceNetWeightKg);
  const pkgNet = nonNeg(sc?.packingNetWeightKg);
  const netGtGrossViolation =
    (invNet > 0 && invGross > 0 && invNet > invGross + 0.0000001) ||
    (pkgNet > 0 && pkgGross > 0 && pkgNet > pkgGross + 0.0000001) ||
    (nonNeg(header.declaredNetWeightKg) > 0 &&
      nonNeg(header.declaredGrossWeightKg) > 0 &&
      nonNeg(header.declaredNetWeightKg) > nonNeg(header.declaredGrossWeightKg) + 0.0000001);

  let netStatus: ConsistencyStatus = 'eksik_veri';
  let netDelta = 'Eksik veri';
  let netExplanation = 'Net ağırlık verisi Fatura/Çeki Listesi üzerinden doğrulanır.';

  if (netGtGrossViolation) {
    netStatus = 'kritik';
    netDelta = 'Net > Brüt hatası';
    netExplanation = 'Net ağırlık toplam brüt ağırlıktan büyük görünüyor. Brüt/Net alanlarını düzeltin.';
  } else if (present(sc?.invoiceNetWeightKg) && present(sc?.packingNetWeightKg)) {
    const diffN = roundKg(Math.abs(invNet - pkgNet));
    const pctN = Math.max(invNet, pkgNet) > 0 ? round2((diffN / Math.max(invNet, pkgNet)) * 100) : 0;
    if (pctN <= 1) {
      netStatus = 'uyumlu';
      netDelta = diffN === 0 ? '0.00 kg fark' : `±${diffN.toFixed(3)} kg`;
      netExplanation = 'Fatura kalemleri ve Çeki Listesi net ağırlık toplamları uyumlu.';
    } else {
      netStatus = pctN > 5 ? 'kritik' : 'fark_var';
      netDelta = `${diffN.toFixed(3)} kg (%${pctN.toFixed(1)})`;
      netExplanation = `Fatura (${invNet.toFixed(3)} kg) ile Çeki Listesi (${pkgNet.toFixed(3)} kg) net ağırlıkları arasında fark var.`;
    }
  }

  rows.push({
    id: 'cr-net-weight',
    dimension: 'Ağırlık',
    metricLabel: 'Toplam Net Ağırlık (kg)',
    invoiceValue: present(sc?.invoiceNetWeightKg) ? `${invNet.toFixed(3)} kg` : '—',
    packingListValue: present(sc?.packingNetWeightKg) ? `${pkgNet.toFixed(3)} kg` : '—',
    billOfLadingValue: 'Konşimentoda yer almaz',
    deltaSummary: netDelta,
    status: netStatus,
    explanation: netExplanation,
  });

  // 3. Package Count Cross-Check
  const invPkg = Math.round(nonNeg(sc?.invoicePackageCount));
  const pkgPkg = Math.round(nonNeg(sc?.packingPackageCount));
  const blPkg = Math.round(nonNeg(sc?.blPackageCount));

  const pkgValues = [sc?.invoicePackageCount, sc?.packingPackageCount, sc?.blPackageCount].filter(present).map(Math.round);
  let pkgStatus: ConsistencyStatus = 'eksik_veri';
  let pkgDelta = 'Eksik veri';
  let pkgExplanation = 'En az iki belgede kap/koli/palet adedi girildiğinde çapraz sayım yapılır.';

  if (pkgValues.length >= 2) {
    const minP = Math.min(...pkgValues);
    const maxP = Math.max(...pkgValues);
    const diffP = maxP - minP;
    if (diffP === 0) {
      pkgStatus = 'uyumlu';
      pkgDelta = '0 kap fark (Tam)';
      pkgExplanation = `Tüm belgelerde toplam ${maxP} kap/koli olarak birebir uyuşuyor.`;
    } else if (diffP / maxP <= 0.1 && diffP < 3) {
      pkgStatus = 'fark_var';
      pkgDelta = `${diffP} kap fark`;
      pkgExplanation = 'Palet/koli birleştirmesinden kaynaklı olabilecek kap adedi farkı mevcut; beyanname notuna ekleyin.';
    } else {
      pkgStatus = 'kritik';
      pkgDelta = `${diffP} kap fark`;
      pkgExplanation = `Evraklar arasında ${diffP} kap/koli farkı var; konşimento ve ordino kap adedi uyumsuzluğu liman çekimini durdurabilir.`;
    }
  } else if (pkgValues.length === 1) {
    pkgDelta = 'Tek belge verisi';
    pkgExplanation = 'Kap adedi yalnızca tek kaynakta görünüyor.';
  }

  rows.push({
    id: 'cr-package-count',
    dimension: 'Kap / Koli',
    metricLabel: 'Toplam Kap / Koli Adedi',
    invoiceValue: present(sc?.invoicePackageCount) ? `${invPkg} Kap` : '—',
    packingListValue: present(sc?.packingPackageCount) ? `${pkgPkg} Kap` : '—',
    billOfLadingValue: present(sc?.blPackageCount) ? `${blPkg} Kap` : '—',
    deltaSummary: pkgDelta,
    status: pkgStatus,
    explanation: pkgExplanation,
  });

  // 4. Invoice Total vs Line Sum & Bank Payment Cross-Check
  const invDocTotal = nonNeg(sc?.invoiceTotalAmount);
  const fobSum = totals.totalFobForeign;
  const cifForeign = totals.totalCifForeign;
  const bankAmt = nonNeg(header.bankTransferAmount);
  const bankCur = (header.bankTransferCurrency || header.currency).trim().toUpperCase();
  const incotermUpper = (header.incoterm || 'FOB').trim().toUpperCase();

  let valStatus: ConsistencyStatus = 'eksik_veri';
  let valDelta = 'Veri bekleniyor';
  let valExplanation = 'Kalem tutarları girildiğinde fatura toplamı ve banka teyidi ile karşılaştırılır.';

  if (lines.length > 0 && invDocTotal > 0) {
    const compareTarget =
      incotermUpper === 'CIF' || incotermUpper === 'CIP' || incotermUpper === 'DDP'
        ? cifForeign
        : fobSum;
    const invDiff =
      invDocTotal > 0 && compareTarget > 0 ? round2(Math.abs(invDocTotal - compareTarget)) : 0;
    const invPct =
      invDocTotal > 0 && compareTarget > 0
        ? round2((invDiff / Math.max(invDocTotal, compareTarget)) * 100)
        : 0;

    if (bankAmt > 0 && bankCur !== header.currency) {
      valStatus = 'kritik';
      valDelta = `Döviz uyumsuz (${header.currency} / ${bankCur})`;
      valExplanation = `Fatura dövizi (${header.currency}) ile banka dekontu dövizi (${bankCur}) farklı.`;
    } else if (invDocTotal > 0 && invPct > 2) {
      valStatus = invPct > 5 ? 'kritik' : 'fark_var';
      valDelta = `${invDiff.toFixed(2)} ${header.currency} (%${invPct.toFixed(1)})`;
      valExplanation = `Fatura üst toplamı (${invDocTotal.toFixed(2)}) ile ayrıştırılan satır toplamı (${fobSum.toFixed(2)}) arasında fark var (iskonto/ek masraf olabilir).`;
    } else if (bankAmt > 0) {
      const bDiffFob = Math.abs(bankAmt - fobSum);
      const bDiffCif = Math.abs(bankAmt - cifForeign);
      const minRatio = Math.min(
        fobSum > 0 ? bDiffFob / fobSum : 1,
        cifForeign > 0 ? bDiffCif / cifForeign : 1
      );
      if (minRatio > 0.02) {
        valStatus = 'fark_var';
        valDelta = `Banka farkı (${bankAmt.toFixed(2)} ${bankCur})`;
        valExplanation = 'Banka ödeme tutarı ile fatura/CIF kıymeti arasında %2 üzerinde fark görünüyor.';
      } else {
        valStatus = 'uyumlu';
        valDelta = 'Fatura & Banka uyumlu';
        valExplanation = 'Kalem toplamları, fatura bedeli ve banka transfer tutarı mutabık.';
      }
    } else {
      valStatus = 'uyumlu';
      valDelta = invDocTotal > 0 ? 'Kalem = Fatura (Tam)' : `${fobSum.toFixed(2)} ${header.currency}`;
      valExplanation = 'Ayrıştırılan kalem FOB toplamı fatura beyanıyla tutarlı.';
    }
  }

  rows.push({
    id: 'cr-invoice-value',
    dimension: 'CIF & Kıymet',
    metricLabel: `Mal Bedeli (FOB / Fatura Toplamı · ${header.currency})`,
    invoiceValue:
      invDocTotal > 0
        ? `${invDocTotal.toFixed(2)} (Kalem: ${fobSum.toFixed(2)})`
        : fobSum > 0
          ? `${fobSum.toFixed(2)} ${header.currency}`
          : '—',
    packingListValue: 'Fiyat içermez',
    billOfLadingValue:
      bankAmt > 0
        ? `Banka: ${bankAmt.toFixed(2)} ${bankCur}`
        : sc?.blFreightAmount
          ? `B/L Navlun: ${sc.blFreightAmount.toFixed(2)} ${header.currency}`
          : 'Kıymet yer almaz',
    deltaSummary: valDelta,
    status: valStatus,
    explanation: valExplanation,
  });

  // 5. CIF Value & Incoterm Freight/Insurance Cross-Check
  const isNonCifIncoterm =
    incotermUpper === 'FOB' || incotermUpper === 'EXW' || incotermUpper === 'FCA';
  const blFreight = nonNeg(sc?.blFreightAmount);
  const declaredFreight = nonNeg(header.totalFreightAmount);
  const declaredInsurance = nonNeg(header.totalInsuranceAmount);

  let cifStatus: ConsistencyStatus = 'eksik_veri';
  let cifDelta = 'Hesaplanmadı';
  let cifExplanation = 'CIF vergi matrahı kontrolü için kalem ve teslim şekli verisi bekleniyor.';

  if (lines.length > 0) {
    if (isNonCifIncoterm && declaredFreight === 0) {
      cifStatus = 'kritik';
      cifDelta = `${incotermUpper} navlun eksik`;
      cifExplanation = `Teslim şekli ${incotermUpper} olduğu halde navlun 0 girilmiş; KKTC CIF matrahı eksik kalır.`;
    } else if (blFreight > 0 && declaredFreight > 0 && Math.abs(blFreight - declaredFreight) > 1) {
      cifStatus = 'fark_var';
      cifDelta = `Navlun farkı: ${Math.abs(blFreight - declaredFreight).toFixed(2)} ${header.currency}`;
      cifExplanation = `Konşimentoda yazan navlun (${blFreight.toFixed(2)}) ile beyannamedeki navlun (${declaredFreight.toFixed(2)}) uyuşmuyor.`;
    } else if (
      (isNonCifIncoterm || incotermUpper === 'CFR' || incotermUpper === 'C&F' || incotermUpper === 'CPT') &&
      declaredInsurance === 0
    ) {
      cifStatus = 'fark_var';
      cifDelta = 'Sigorta girilmedi';
      cifExplanation = `${incotermUpper} teslimde emtea sigortası 0; gümrük emsal sigorta ekleyebilir.`;
    } else {
      cifStatus = 'uyumlu';
      cifDelta = `CIF: ${cifForeign.toFixed(2)} ${header.currency}`;
      cifExplanation = `Teslim şekli (${incotermUpper}), navlun ve sigorta bileşenleriyle CIF kıymet bütünlüğü tam.`;
    }
  }

  rows.push({
    id: 'cr-cif-integrity',
    dimension: 'CIF & Kıymet',
    metricLabel: `CIF Kıymet Bütünlüğü (${incotermUpper} → CIF)`,
    invoiceValue:
      lines.length > 0 ? `FOB ${fobSum.toFixed(2)} ${header.currency}` : '—',
    packingListValue:
      declaredInsurance > 0
        ? `Sigorta: ${declaredInsurance.toFixed(2)} ${header.currency}`
        : 'Sigorta: 0.00',
    billOfLadingValue:
      declaredFreight > 0 || blFreight > 0
        ? `Navlun: ${(declaredFreight || blFreight).toFixed(2)} ${header.currency}`
        : 'Navlun: 0.00',
    deltaSummary: cifDelta,
    status: cifStatus,
    explanation: cifExplanation,
  });

  const matchedCount = rows.filter((r) => r.status === 'uyumlu').length;
  const criticalCount = rows.filter((r) => r.status === 'kritik').length;
  const discrepancyCount = rows.filter((r) => r.status === 'fark_var' || r.status === 'kritik').length;
  const missingCount = rows.filter((r) => r.status === 'eksik_veri').length;

  const overallStatus: ConsistencyReportData['overallStatus'] =
    criticalCount > 0 ? 'kritik' : discrepancyCount > 0 ? 'uyari' : 'uyumlu';

  return {
    overallStatus,
    matchedCount,
    discrepancyCount,
    criticalCount,
    missingCount,
    rows,
    cifBreakdown: {
      fobForeign: fobSum,
      freightForeign: totals.totalFreightForeign,
      insuranceForeign: totals.totalInsuranceForeign,
      cifForeign,
      cifTry: totals.totalCifTry,
      currency: header.currency,
      incoterm: incotermUpper,
      invoiceHeaderTotal: invDocTotal,
      bankTransferAmount: bankAmt,
      bankTransferCurrency: bankCur,
    },
  };
}

export function scaleLineWeightsToTarget(
  lines: DeclarationLineItem[],
  targetGrossKg: number
): DeclarationLineItem[] {
  const cleanTarget = roundKg(nonNeg(targetGrossKg));
  if (lines.length === 0 || cleanTarget <= 0) return lines;

  const basis = lines.map((l) => {
    const w = nonNeg(l.grossWeightKg);
    return w > 0 ? w : nonNeg(l.totalFob) > 0 ? nonNeg(l.totalFob) : 1;
  });
  const allocatedGross=distributeUnits(Math.round(cleanTarget*1000),basis).map(g=>g/1000);
  return lines.map((line, idx) => {
    const nextGross = allocatedGross[idx] ?? line.grossWeightKg;
    const prevGross = nonNeg(line.grossWeightKg);
    const prevNet = nonNeg(line.netWeightKg);
    const nextNet =
      prevGross > 0 && prevNet > 0
        ? Math.min(nextGross, roundKg(nextGross * (prevNet / prevGross)))
        : prevNet > nextGross
          ? nextGross
          : prevNet;
    return {
      ...line,
      grossWeightKg: nextGross,
      netWeightKg: nextNet,
    };
  });
}

export function scaleLinePackagesToTarget(
  lines: DeclarationLineItem[],
  targetPackages: number
): DeclarationLineItem[] {
  const cleanTarget = Math.max(0, Math.round(nonNeg(targetPackages)));
  if (lines.length === 0 || cleanTarget <= 0) return lines;

  const basis = lines.map((l) => {
    const p = nonNeg(l.packageCount);
    return p > 0 ? p : nonNeg(l.totalFob) > 0 ? nonNeg(l.totalFob) : 1;
  });
  const allocated = distributeUnits(cleanTarget, basis);

  return lines.map((line, idx) => ({
    ...line,
    packageCount: allocated[idx] ?? line.packageCount,
  }));
}

const SCENARIO_ORIGIN_NOTES: Record<OriginRegime, string> = {
  third_country: 'Menşe Şahadetnamesi (Ortak Tarife)',
  tr_origin: 'TC Oda Onaylı Menşe Şahadetnamesi (A.TR geçersiz)',
  eu_eur1: 'EUR.1 Dolaşım Belgesi / Fatura Beyanı',
  sta_origin: 'İlgili STA Menşe İspat Belgesi',
};

export function computeOriginScenarioComparisons(
  header: DeclarationHeaderData,
  lines: DeclarationLineItem[],
  items: TariffItem[]
): OriginScenarioComparisonRow[] {
  if (lines.length === 0) return [];

  const regimes: OriginRegime[] = ['third_country', 'tr_origin', 'eu_eur1', 'sta_origin'];
  const currentTotals = recalculateDeclaration(header, lines).totals;

  return regimes.map((regime) => {
    const simHeader: DeclarationHeaderData = { ...header, originRegime: regime };
    const { totals } = applyHeaderRegimeToLines(simHeader, lines, items);
    const savingsVsCurrentTry = round2(currentTotals.totalTaxesTry - totals.totalTaxesTry);

    return {
      regime,
      label: ORIGIN_REGIME_LABELS[regime].label,
      gvTry: totals.totalGvTry,
      fifGtsfTry: round2(totals.totalFifTry + totals.totalGtsfTry),
      bandrolRihtimTry: round2(totals.totalBandrolTry + totals.totalRihtimTry),
      stopajTry: totals.totalStopajTry,
      kdvTry: totals.totalKdvTry,
      totalTaxesTry: totals.totalTaxesTry,
      savingsVsCurrentTry,
      isCurrent: header.originRegime === regime,
      requiredOriginNote: SCENARIO_ORIGIN_NOTES[regime],
    };
  });
}


