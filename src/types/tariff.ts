import type {FundRule671,calculateFunds671} from '../utils/funds671';
import type { ConsignmentWorkflow } from '../utils/consignmentWorkflow';
import type { Facts, PlanTrace } from '../utils/tariffPlan';
import type { LevyKey } from '../utils/tariffEdition';
import type { TariffApplied, TariffNote, OriginCoverage, LevyRule } from '../utils/tariffEdition';
import type { DocumentFact, TradeWorkflow } from '../utils/tradeWorkflow';
import type { AssessmentRow, Decision, Evidence, PermitTask, RegimeRecord, Revision } from '../utils/declarationReview';
export type AppModuleId =
  | 'home' | 'system50'
  | 'tariff'
  | 'calculator'
  | 'declaration'
  | 'multi_declaration'
  | 'goods_index'
  | 'permits'
  | 'legislation'
  | 'office'
  | 'lawdesk'
  | 'gtip360'
  | 'expert'
  | 'ai'
  | 'saved'
  | 'audit'
  | 'warehouse'
  | 'penalties'
  | 'optimizer'
  | 'valuation'
  | 'preflight'
  | 'demurrage'
  | 'petitions'
  | 'export_origin'
  | 'currency_risk'
  | 'voucher'
  | 'guarantees'
  | 'customs_lab'
  | 'btb'
  | 'aeo'
  | 'comparator'
  | 'letter_of_credit'
  | 'manifest'
  | 'logistics_fleet'
  | 'auto_dealership'
  | 'dossiers'
  | 'ledger'
  | 'accounting_export'
  | 'gbs_portal'
  | 'user_profile'
  | 'notification'
  | 'payment_gateway'
  | 'transit_procedures'
  | 'sanctions_screening'
  | 'rules_of_origin'
  | 'multi_tenant'
  | 'document_archive'
  | 'cost_profitability'
  | 'report_center'
  | 'fx_rate_center'
  | 'alert_center'
  | 'access_control'
  | 'pwa_support'
  | 'quality_ci'
  | 'api_gateway'
  | 'legislation_archive'
  | 'tariff_compare'
  | 'origin_preference'
  | 'bans_restrictions'
  | 'tax_base_calculator'
  | 'document_requirements'
  | 'risk_audit'
  | 'tariff_updates'
  | 'legislation_search';

export interface TariffSection {
  id: string;
  number: number;
  title: string;
  chapterRange: string;
}

export interface TariffChapter {
  code: string;
  sectionId: string;
  title: string;
  notes: string;
}

export interface TariffTaxes {
  gvThirdCountry: number; // Üçüncü Ülke Gümrük Resmi (%)
  gvTR: number;           // Türkiye Cumhuriyeti Menşeli Gümrük Resmi (%)
  gvEU: number;           // Avrupa Birliği (EUR.1) Gümrük Resmi (%)
  gvSTA: number;          // Tercihli Anlaşma (STA / EFTA) Gümrük Resmi (%)
  fif: number;            // Fiyat İstikrar Fonu (FİF) (%)
  fifPerUnitTry?: number; // Birim başına maktu FİF (TRY/Birim)
  gtsf: number;           // Gelir ve Tüketimi Sınırlama Fonu (GTSF) (%)
  bandrol: number;        // Bandrol Ücreti (51/2026 BRTK / Tütün-Alkol Bandrolü) (%)
  rihtim: number;         // Rıhtım Resmi (%)
  stopaj: number;         // İthalde Alınan Stopaj (%)
  kdv: number;            // KKTC KDV Oranı (%0, %5, %10, %16, %20)
}

export interface RegulatoryControl {
  type:
    | 'Ticaret Dairesi İzni'
    | 'Tarım & Veteriner'
    | 'Sağlık / İlaç'
    | 'BTHK Tip Onayı'
    | 'Bandrol (BRTK)'
    | 'FİF Özel Tarife'
    | 'Kota / Yasak'
    | 'Çevre / Standart'
    | 'Özel Lisans';
  reference: string;
  summary: string;
  severity: 'bilgi' | 'uyari' | 'kritik';
  ministry?: string;
  department?: string;
}

export interface TariffItem {
  gtip: string;
  rawCode: string;
  sectionId: string;
  chapterCode: string;
  headingCode: string;
  headingTitle: string;
  description: string;
  unit: string;
  keywords: string[];
  taxes: TariffTaxes;
  controls: RegulatoryControl[];
  originNotes: string;
  source?: 'builtin' | 'imported';
}

export type OriginRegime =
  | 'third_country'
  | 'tr_origin'
  | 'eu_eur1'
  | 'sta_origin';

export type ImporterStatus =
  | 'commercial'
  | 'industrial_producer'
  | 'investment_incentive'
  | 'public_institution'
  | 'bonded_export'
  | 'disabled_exemption'
  | 'diplomatic'
  | 'personal';

export interface AppliedExemptionNote {
  tax: 'Stopaj' | 'KDV' | 'FİF';
  articleCode: string;
  title: string;
  effectLabel: string;
  savedTry: number;
}

export interface TaxCalculationInput {
  gtip: string;
  description: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY';
  exchangeRate: number;
  fobAmount: number;
  freightAmount: number;
  insuranceAmount: number;
  quantity: number;
  unit: string;
  netWeightKg?: number;
  grossWeightKg?: number;
  levyRules?: LevyRule[];
  fundRules?: FundRule671[];
  fundDate?:string;
  invoiceTry?:number;
  planTax?: Partial<Record<LevyKey,number>>;
  originRegime: OriginRegime;
  importerStatus: ImporterStatus;
  stopajExemptionId?: string;
  kdvExemptionId?: string;
  fifExemptionId?: string;
  domesticExpensesTry: number;
  stampDutyTry: number;
  gvRate: number;
  fifRate: number;
  fifPerUnitTry: number;
  gtsfRate: number;
  bandrolRate: number;
  rihtimRate: number;
  stopajRate: number;
  kdvRate: number;
}

export interface TaxCalculationResult {
  funds671?: ReturnType<typeof calculateFunds671>;
  cifForeign: number;
  cifTry: number;
  gvTry: number;
  fifTry: number;
  gtsfTry: number;
  bandrolTry: number;
  rihtimTry: number;
  stopajTry: number;
  kdvBaseTry: number;
  kdvTry: number;
  stampDutyTry: number;
  domesticExpensesTry: number;
  totalTaxesTry: number;
  totalCostTry: number;
  unitCostTry: number;
  effectiveTaxBurdenPct: number;
  appliedStopajRate: number;
  appliedKdvRate: number;
  appliedFifRate: number;
  appliedFifPerUnitTry: number;
  stopajExemptSavedTry: number;
  kdvExemptSavedTry: number;
  fifExemptSavedTry: number;
  totalExemptionSavingsTry: number;
  appliedExemptionNotes: AppliedExemptionNote[];
}

export interface FavoriteGtip {
  gtip: string;
  description: string;
  chapterCode: string;
  folder: string;
  note: string;
  addedAt: string;
}

export interface CalculationHistoryEntry {
  id: string;
  createdAt: string;
  input: TaxCalculationInput;
  result: TaxCalculationResult;
}

export interface SearchHistoryEntry {
  query: string;
  timestamp: string;
  resultCount: number;
}

export interface AiCandidate {
  gtipCode: string;
  chapter: string;
  title: string;
  confidenceLevel: string;
  girRule: string;
  rationale: string;
  estimatedGv: number;
  estimatedFif: number;
  estimatedGtsf: number;
  estimatedBandrol: number;
  estimatedStopaj: number;
  estimatedKdv: number;
  requiredControls: string[];
  clarifyingQuestions: string[];
}

export interface AiClassifyResponse {
  summary: string;
  candidates: AiCandidate[];
  technicalWarnings: string[];
}

export interface AiExplainResponse {
  scopeSummary: string;
  originAndDocumentTips: string[];
  inspectionChecklist: string[];
}

export type DeclarationDocCategory =
  | 'invoice'
  | 'packing_list'
  | 'transport'
  | 'delivery_order'
  | 'origin'
  | 'freight'
  | 'insurance'
  | 'bank'
  | 'importer_auth'
  | 'permit';

export type DeclarationOriginDocType =
  | 'mense_tr'
  | 'eur1'
  | 'atr'
  | 'mense_third'
  | 'none'
  | 'unknown';

export type DeclarationTransportMode = 'sea' | 'air' | 'land' | 'unknown';

export type DeclarationAllocationMethod = 'fob' | 'weight';

export type SourceRow={page:number,text:string,x:number,y:number,w:number,h:number}
export interface DeclarationDocumentFile {
  rows?:SourceRow[]
  explicitCategory?:boolean
  id: string;
  name: string;
  relativePath?: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
  category: DeclarationDocCategory;
  detectedCategory?: DeclarationDocCategory;
  categoryUnconfirmed?: boolean;
  confidenceNote?: string;
  previewUrl?: string;
  base64Data: string;
}

export interface DeclarationDocSourceMetrics {
  invoiceGrossWeightKg?: number;
  invoiceNetWeightKg?: number;
  invoicePackageCount?: number;
  invoiceTotalAmount?: number;
  packingGrossWeightKg?: number;
  packingNetWeightKg?: number;
  packingPackageCount?: number;
  blGrossWeightKg?: number;
  blPackageCount?: number;
  blFreightAmount?: number;
}

export type ConsistencyStatus = 'uyumlu' | 'fark_var' | 'kritik' | 'eksik_veri';

export interface ConsistencyCheckRow {
  id: string;
  dimension: 'Ağırlık' | 'Kap / Koli' | 'CIF & Kıymet';
  metricLabel: string;
  invoiceValue: string;
  packingListValue: string;
  billOfLadingValue: string;
  deltaSummary: string;
  status: ConsistencyStatus;
  explanation: string;
}

export interface ConsistencyReportData {
  overallStatus: 'uyumlu' | 'uyari' | 'kritik';
  matchedCount: number;
  discrepancyCount: number;
  criticalCount: number;
  missingCount: number;
  rows: ConsistencyCheckRow[];
  cifBreakdown: {
    fobForeign: number;
    freightForeign: number;
    insuranceForeign: number;
    cifForeign: number;
    cifTry: number;
    currency: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY';
    incoterm: string;
    invoiceHeaderTotal: number;
    bankTransferAmount: number;
    bankTransferCurrency: string;
  };
}

export type PermitReview = { state: 'missing' | 'added' | 'verified' | 'inapplicable'; reference: string };
export type TaxReference = { source: string; effectiveDate: string };

export interface DeclarationHeaderData {
  caseId?:string
  legalCheck?:{url:string,from:string,until:string,article:string,reviewer:string,scope:string}

  consignmentWorkflow?: ConsignmentWorkflow;
  tradeWorkflow?: TradeWorkflow;
  exporterName: string;
  exporterCountry: string;
  importerName: string;
  importerTaxNo: string;
  invoiceNumber: string;
  invoiceDate: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY';
  exchangeRate: number;
  declarationRegistrationDate?: string;
  regimeRecord?: RegimeRecord;
  revisionHistory?: Revision[];
  assessmentRows?: AssessmentRow[];
  permitReviews?: Record<string, PermitReview>;
  taxReferences?: Record<string, Record<string, TaxReference>>;
  lawReview?: { reviewedOn: string; references: string[] };
  exchangeRateRule?: string;
  exchangeRateChecked?: boolean;
  exchangeRateSource?: string;
  exchangeRateDate?: string;
  invoiceIncludesFreight?: boolean;
  invoiceIncludesInsurance?: boolean;
  freightRateTry?: number;
  insuranceRateTry?: number;
  incoterm: string;
  transportMode: DeclarationTransportMode;
  transportDocNo: string;
  containerOrPlateNo: string;
  deliveryOrderNo: string;
  portOfEntry: string;
  originCountry: string;
  originDocType: DeclarationOriginDocType;
  paymentMethod: string;
  bankTransferAmount: number;
  bankTransferCurrency: string;
  declaredGrossWeightKg: number;
  declaredNetWeightKg: number;
  declaredPackageCount: number;
  totalFreightAmount: number;
  totalInsuranceAmount: number;
  domesticExpensesTry: number;
  stampDutyTry: number;
  originRegime: OriginRegime;
  importerStatus: ImporterStatus;
  allocationMethod: DeclarationAllocationMethod;
  docSourceMetrics?: DeclarationDocSourceMetrics;
}

export interface DeclarationLineItem {
  id: string;
  lineNo: number;
  rawDescription: string;
  hsFromInvoice: string;
  suggestedGtip: string;
  gtip: string;
  matchedDescription: string;
  isCatalogMatched: boolean;
  confirmedGtip?: string;
  productCode?: string;
  productModel?: string;
  productBrand?: string;
  productMaterial?: string;
  originCountryOverride?: string;
  originRegimeOverride?: OriginRegime;
  originProof?: string;
  originCoverage?: OriginCoverage;
  tariffApplied?: TariffApplied;
  planFacts?: Facts;
  planFactsVersion?:string;
  planTax?: TaxCalculationInput['planTax'];
  planTrace?: PlanTrace;
  tariffNotes?: TariffNote[];
  valuationAdjustment?: number;
  valuationNote?: string;
  decision?: Decision;
  evidence?: Evidence[];
  permitTasks?: PermitTask[];
  review52?:Record<string,import('../utils/preflight52').Review52>;
  quantity: number;
  unit: string;
  totalFob: number;
  grossWeightKg: number;
  netWeightKg: number;
  packageCount: number;
  stopajExemptionId: string;
  kdvExemptionId: string;
  fifExemptionId: string;
  gvRate: number;
  fifRate: number;
  fifPerUnitTry: number;
  gtsfRate: number;
  bandrolRate: number;
  rihtimRate: number;
  stopajRate: number;
  kdvRate: number;
  allocatedFreight: number;
  allocatedInsurance: number;
  allocatedDomesticTry: number;
  allocatedStampTry: number;
  calcResult: TaxCalculationResult;
  lineNote?: string;
}

export interface DeclarationAuditCheck {
  id: string;
  category: 'Menşe' | 'Tutar & Kur' | 'Ağırlık & Kap' | 'Teslim & Kıymet' | 'Evrak Eksikliği' | 'Ön İzin & Mevzuat';
  severity: 'kritik' | 'uyari' | 'bilgi';
  title: string;
  detail: string;
  recommendation: string;
}

export interface DeclarationAiExtractResponse {
  documentFacts?: Array<Omit<DocumentFact, 'id'>>;
  summary: string;
  foundDocumentTypes?: DeclarationDocCategory[];
  detectedFiles: Array<{
    fileName: string;
    detectedCategory: DeclarationDocCategory;
    confidenceNote: string;
  }>;
  header: {
    exporterName: string;
    exporterCountry: string;
    importerName: string;
    importerTaxNo: string;
    invoiceNumber: string;
    invoiceDate: string;
    currency: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY';
    incoterm: string;
    transportMode: DeclarationTransportMode;
    transportDocNo: string;
    containerOrPlateNo: string;
    deliveryOrderNo: string;
    portOfEntry: string;
    originCountry: string;
    originDocType: DeclarationOriginDocType;
    paymentMethod: string;
    bankTransferAmount: number;
    bankTransferCurrency: string;
    declaredGrossWeightKg: number;
    declaredNetWeightKg: number;
    declaredPackageCount: number;
    totalFreightAmount: number;
    totalInsuranceAmount: number;
    suggestedOriginRegime: OriginRegime;
  };
  sourceComparison?: DeclarationDocSourceMetrics;
  lines: Array<{
    rawDescription: string;
    productCode?: string;
    sourcePage?: number;
    uncertain?: boolean;
    hsFromInvoice: string;
    suggestedGtip: string;
    quantity: number;
    unit: string;
    totalFob: number;
    grossWeightKg: number;
    netWeightKg: number;
    packageCount: number;
    lineNote: string;
  }>;
  aiAuditObservations: Array<{
    severity: 'kritik' | 'uyari' | 'bilgi';
    title: string;
    detail: string;
  }>;
}

export interface SavedDeclarationDraft {
  id: string;
  title: string;
  createdAt: string;
  header: DeclarationHeaderData;
  lines: DeclarationLineItem[];
  docChecklist: Array<{ name: string; category: DeclarationDocCategory }>;
  assessment?: { reference: string; amounts: Record<string, string>; notes: Record<string, string> };
}

export interface ImporterCompanyProfile {
  id: string;
  companyName: string;
  taxNo: string;
  importerStatus: ImporterStatus;
  defaultPortOfEntry: string;
  powerOfAttorneyExpiry: string;
  phone: string;
  email: string;
  notes: string;
  updatedAt: string;
}

export interface OriginScenarioComparisonRow {
  regime: OriginRegime;
  label: string;
  gvTry: number;
  fifGtsfTry: number;
  bandrolRihtimTry: number;
  stopajTry: number;
  kdvTry: number;
  totalTaxesTry: number;
  savingsVsCurrentTry: number;
  isCurrent: boolean;
  requiredOriginNote: string;
}

export interface LiveExchangeRatesResponse {
  fallback?: boolean;
  source: string;
  effectiveDate: string | null;
  rates: Record<'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY', number>;
}

export interface BondedWarehouseWithdrawalRecord {
  id: string;
  date: string;
  drawnQuantity: number;
  destinationRegime: string; // e.g. '4000 (Serbest Dolaşıma Giriş / İthalat)'
  declarationRef: string;
  proRataCifTry: number;
  calculatedTaxesTry: number;
  officerNote: string;
}

export interface BondedWarehouseEntry {
  id: string;
  warehouseCode: string;
  warehouseName: string;
  warehouseType: 'A Tipi' | 'B Tipi' | 'C Tipi' | 'D Tipi' | 'E Tipi';
  regimeCode: string;
  declarationNumber: string;
  gtip: string;
  description: string;
  consigneeName: string;
  totalQuantity: number;
  remainingQuantity: number;
  withdrawnQuantity: number;
  unit: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY';
  cifValueOriginal: number;
  cifValueTry: number;
  guaranteeAmountTry: number;
  locationDetails: string;
  entryDate: string;
  expiryDate: string;
  status: 'Aktif' | 'Kısmi Çekildi' | 'Tamamen Çekildi' | 'Süresi Dolan / Tasfiyelik';
  notes: string;
  withdrawalHistory: BondedWarehouseWithdrawalRecord[];
}

export interface ValuationReferenceItem {
  id: string;
  gtip: string;
  category: string;
  description: string;
  standardUnit: string;
  minCifUsd: number;
  avgCifUsd: number;
  maxCifUsd: number;
  typicalFreightPct: number;
  riskFactorNotes: string;
  legalBasis: string;
}

export interface PreflightCheckItem {
  id: string;
  code: string;
  category:
    | 'Kimlik & Başlık'
    | 'Evrak & Tarih'
    | 'Kıymet & Kur'
    | 'GTİP & Tarife'
    | 'Ağırlık & Kap'
    | 'Menşe & Rejim'
    | 'FİF & Fonlar'
    | 'Bandrol (51/2026)'
    | 'İzinler & Tüzükler';
  severity: 'kritik' | 'uyari' | 'bilgi';
  title: string;
  status: 'passed' | 'warning' | 'failed';
  message: string;
  remedyAction: string;
  legalRef: string;
}

export interface DemurragePortRate {
  id: string;
  cargoType: '20_dc' | '40_dc' | '40_hc' | '40_reefer' | 'general_ton' | 'roro_vehicle';
  label: string;
  unit: string;
  carrierFreeDays: number;
  portFreeDays: number;
  carrierTier1Usd: number; // Günlük demuraj 1. Kademe
  carrierTier2Usd: number; // Günlük demuraj 2. Kademe
  carrierTier3Usd: number; // Günlük demuraj 3. Kademe
  portDailyTry: number;    // Günlük liman ardiye TRY
  reeferElectricityDailyUsd?: number;
}

export interface DisputePetitionTemplate {
  id: string;
  type:
    | 'emsal_kiymet'
    | 'tarife_uyusmazligi'
    | 'vergi_iadesi'
    | 'ceza_uzlasma'
    | 'antrepo_uzatim';
  title: string;
  legalBasis: string;
  description: string;
  requiredAttachments: string[];
}

export interface ExportOriginCertificateData {
  documentType: 'kktc_mense' | 'eur1' | 'atr';
  certificateNo: string;
  exporterName: string;
  exporterAddress: string;
  exporterKttoNo: string;
  importerName: string;
  importerAddress: string;
  destinationCountry: string;
  transportDetails: string;
  invoiceNo: string;
  invoiceDate: string;
  packageCount: number;
  packageType: string;
  gtip: string;
  goodsDescription: string;
  grossWeightKg: number;
  netWeightKg: number;
  fobTotalUsd: number;
  importedInputsUsd: number;
  localAddedValueUsd: number;
  localAddedValuePct: number;
  originRuleSatisfied: boolean;
  declarationDate: string;
  authorizedSignatory: string;
}


