import {appliedMatches762} from '../utils/law762'
import {Declaration762} from '../Declaration762'
import {Customs76} from '../Customs76'
import {coverageRow76} from '../utils/customs76'
import {Fragment} from 'react'
import {fundIssues671,fundKeys671,fundNames671} from '../utils/funds671'
import {Guide66} from './Guide66'
import {guideStages} from '../utils/guide66'
import {Gbs64} from '../Gbs64'
import {Operations63} from '../Operations63'
import {taxes58} from '../utils/operations63'
import {stats53} from '../utils/prepare53'
import {Preflight52} from '../Preflight52'
import {audit52,gbsIssues52,gbsDraft52} from '../utils/preflight52'
import {prevent46} from '../utils/prevent46'
import {Flow43} from '../Flow43'
import {Permit42} from "../Permit42"
import {Gbs41} from "../Gbs41"
import {fields41} from "../utils/gbs41"
import {Memory38} from '../Memory38'
import type {Replay as MemoryReplay} from '../utils/tariffEdition'
import {Audit37} from '../Audit37'
import {inspect37,pair37} from '../utils/audit37'
import {LawMatches34} from '../LawMatches34'
import {Cost30} from '../Cost30'
import {ReferenceTax,Guide,useProof,conflicts,audit27} from '../Review27'
import {role,demo,writeSlot} from '../utils/cloud'
import {fx,quote} from '../Control'
import {officialSource,validDate} from '../utils/tariffEdition'
import {records} from '../utils/cloud';
import { ConsignmentWorkflowPanel } from './ConsignmentWorkflowPanel';
import { TariffPlanPanel } from './TariffPlanPanel';
import { DeclarationTariffTrace } from './DeclarationTariffTrace';
import { planForDate,type TariffPlan } from '../utils/tariffPlan';
import { DeclarationAdvancedPanel } from './DeclarationAdvancedPanel';
import { TariffEditionPanel } from './TariffEditionPanel';
import { resolvedEditionRows,coverageIssue,missingLevyMeasurement,type Edition } from '../utils/tariffEdition';
import { addArchive,readArchive } from '../utils/tariffArchiveStorage';
import { buildReplay } from '../utils/declarationReplay';
import { hydrateOfficialTariffRow } from '../utils/kktcTariffRules';
import { DeclarationGrowthPanel } from './DeclarationGrowthPanel';
import { TradeWorkflowPanel } from './TradeWorkflowPanel';
import { DeclarationReviewPanel } from './DeclarationReviewPanel';
import { makeRevision, productHistoryKey, regimes, type BulkLine, type Decision } from '../utils/declarationReview';
import type { TradeRequest } from '../../tradeIntake';
import { TradeIntakePanel } from './TradeIntakePanel';
import { DeclarationEvidencePanel } from './DeclarationEvidencePanel';
import { TaxBasisPanel } from './TaxBasisPanel';
import { currencyLaw, rateArchive, lawChanges, lawReviewedOn, matchLawChange } from '../data/customsLaw';
import { isoRateDate } from '../../exchangeRates';
import { emptyAssessment, TahakkukPanel } from './TahakkukPanel';
import { SharedDeclarationPanel } from './SharedDeclarationPanel';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Calculator,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Scale,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  GBS_CUSTOMS_OFFICES,
  GBS_TAX_CODES,
  mapUnitToGbsCode,
} from '../data/gbsCodes';
import {
  FIF_EXEMPTION_RULES,
  IMPORTER_STATUS_PRESETS,
  KDV_EXEMPTION_RULES,
  STOPAJ_EXEMPTION_RULES,
} from '../data/kktcExemptions';
import {
  DeclarationAllocationMethod,
  DeclarationDocCategory,
  DeclarationDocumentFile,
  DeclarationHeaderData,
  DeclarationLineItem,
  DeclarationOriginDocType,
  DeclarationTransportMode,
  ImporterCompanyProfile,
  ImporterStatus,
  LiveExchangeRatesResponse,
  OriginRegime,
  SavedDeclarationDraft,
  TariffItem,
  TaxCalculationInput,
} from '../types/tariff';
import { downloadTextFile } from '../utils/csvHelper';
import {
  applyCatalogItemToLine,
  applyHeaderRegimeToLines,
  buildConsistencyReport,
  buildDeclarationCsv,
  buildDeclarationLine,
  buildTaxInputForLine,
  collectDeclarationAuthorities,
  computeOriginScenarioComparisons,
  createInitialDeclarationHeader,
  DECLARATION_DOC_CATEGORIES,
  invoiceCostFlags,
  recalculateDeclaration,
  runDeclarationAudit,
  scaleLinePackagesToTarget,
  scaleLineWeightsToTarget,
} from '../utils/declarationEngine';
import { stripGtipDots, TariffSearchEngine } from '../utils/searchEngine';
import { loadDeclarationDrafts, saveDeclarationDrafts } from '../utils/storage';
import {
  formatForeign,
  formatPct,
  formatTry,
  ORIGIN_REGIME_LABELS,
} from '../utils/taxCalculator';
import { ConsistencyReportPanel } from './ConsistencyReportPanel';
import { DocumentLettersModal } from './DocumentLettersModal';
import { ReviewDesk } from './ReviewDesk';
import { memoryKey, DocumentParserPanel, ParsedDeclarationTransfer } from './DocumentParserPanel';
import { ImporterDirectoryModal } from './ImporterDirectoryModal';

interface DeclarationModuleProps {
  routeRequest?: {id:string;seq:number};
  items: TariffItem[];
  editions: Edition[];
  plans:TariffPlan[];
  onSavePlan:(plan:TariffPlan)=>void;
  onApproveEdition:(edition:Edition)=>void;
  onSendLineToCalculator: (input: TaxCalculationInput) => void;
  onOpenInPermits: (query: string) => void;
  onOpenInExplorer: (queryOrGtip: string) => void;
  onOpenPreflight?: () => void;
  onOpenDemurrage?: () => void;
  onOpenValuation?: () => void;
  onOpenPetitions?: () => void;
  onOpenCurrencyRisk?: () => void;
}

export function DeclarationModule({
  routeRequest,
  items:baseItems,
  editions,
  plans,
  onSavePlan,
  onApproveEdition,
  onSendLineToCalculator,
  onOpenInPermits,
  onOpenInExplorer,
  onOpenPreflight,
  onOpenDemurrage,
  onOpenValuation,
  onOpenPetitions,
  onOpenCurrencyRisk,
}: DeclarationModuleProps) {
  const prepareRef=useRef<()=>void>(null);
  const [prepareBusy,setPrepareBusy]=useState(false);
  const linesSectionRef = useRef<HTMLElement | null>(null);
  const [documents, setDocuments] = useState<DeclarationDocumentFile[]>([]);
  const [foundContentTypes, setFoundContentTypes] = useState<DeclarationDocCategory[]>([]);
  const [activeFolderName, setActiveFolderName] = useState<string>('');
  const [aiError, setAiError] = useState<string>('');
  const [aiSummary, setAiSummary] = useState<string>('');
  const [aiObservations, setAiObservations] = useState<
    Array<{ severity: 'kritik' | 'uyari' | 'bilgi'; title: string; detail: string }>
  >([]);

  const [tradeDossier,setTradeDossier]=useState<string>();
  const [header, setHeader] = useState<DeclarationHeaderData>(() => createInitialDeclarationHeader());
  const activePlan=planForDate(plans,header.declarationRegistrationDate??'');
  const datedRows=useMemo(()=>resolvedEditionRows(editions,header.declarationRegistrationDate??''),[editions,header.declarationRegistrationDate]);
  const items=useMemo(()=>{
    if(!datedRows.size)return baseItems;
    const extras=new Map<string,TariffItem>();
    const existing=new Set(baseItems.map(item=>item.rawCode));
    for(const {row} of datedRows.values()){
      if(!existing.has(row.code)&&!extras.has(row.code))
        extras.set(row.code,hydrateOfficialTariffRow(row.code,row.description,'',row.rates.gv??0,row.description));
    }
    return [...baseItems,...extras.values()];
  },[datedRows,baseItems]);
  const [archiveVersion,setArchiveVersion]=useState(0);
  const [memory,setMemory]=useState<MemoryReplay[]|null>()
  useEffect(()=>{
    if((header.regimeRecord?.type??'import')!=='import')return
    let live=true
    readArchive('replays').then(rows=>{if(live)setMemory(rows)}).catch(()=>{if(live)setMemory(null)})
    return ()=>{live=false}
  },[archiveVersion,(header.regimeRecord?.type??'import')!=='import'])
  const [archiving,setArchiving]=useState(false);
  const [lines, setLines] = useState<DeclarationLineItem[]>([]);

  const [savedDrafts, setSavedDrafts] = useState<SavedDeclarationDraft[]>(() => loadDeclarationDrafts());
  const [draftStatusMsg, setDraftStatusMsg] = useState<string>('');

  const [pickerLineId, setPickerLineId] = useState<string | null>(null);
  const [pickerQuery, setPickerQuery] = useState<string>('');
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);

  const [tradeRequest, setTradeRequest] = useState<Pick<TradeRequest, 'id' | 'estimate'>>();
  const [assessment, setAssessment] = useState(emptyAssessment);
  const [approvedSnapshot, setApprovedSnapshot] = useState('');
  const [signedInReviewer, setSignedInReviewer] = useState('');
  const [namedReviewer, setNamedReviewer] = useState('');
  useEffect(() => {
    let active = true;
    fetch('/api/declaration-review-user', { cache: 'no-store' }).then((response) => response.ok ? response.json() : null)
      .then((value) => { if (active && typeof value?.name === 'string') setSignedInReviewer(value.name); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const reviewActor = signedInReviewer || namedReviewer.trim();
  const [liveRates, setLiveRates] = useState<LiveExchangeRatesResponse | null>(null);
  const [historicalQuote, setHistoricalQuote] = useState<LiveExchangeRatesResponse>();
  const [historicalError, setHistoricalError] = useState('');
  const [historicalBusy, setHistoricalBusy] = useState(false);
  const [isFetchingRates, setIsFetchingRates] = useState(false);
  const [rateError, setRateError] = useState('');

  const [importerModalOpen, setImporterModalOpen] = useState(false);
  const [lettersModalOpen, setLettersModalOpen] = useState(false);
  const [lettersInitialTab, setLettersInitialTab] = useState<'petition' | 'missing_docs'>('petition');

  const searchEngine = useMemo(() => new TariffSearchEngine(items), [items]);

  const pickerResults = useMemo(() => {
    if (!pickerLineId) return [];
    const q = pickerQuery.trim();
    if (!q) return items.slice(0, 25);
    return searchEngine.search(q).results.slice(0, 35).map((r) => r.item);
  }, [pickerLineId, pickerQuery, items, searchEngine]);

  const { lines: computedLines, totals } = useMemo(
    () => recalculateDeclaration(header, lines,activePlan),
    [header, lines,activePlan]
  );

  const consistencyReport = useMemo(
    () =>
      buildConsistencyReport(
        header,
        computedLines,
        totals,
        documents,
        foundContentTypes
      ),
    [header, computedLines, totals, documents, foundContentTypes]
  );

  const auditChecks = useMemo(
    () =>
      runDeclarationAudit(
        header,
        computedLines,
        documents,
        items,
        aiObservations,
        foundContentTypes
      ),
    [header, computedLines, documents, items, aiObservations, foundContentTypes]
  );

  const auditCounts = useMemo(
    () => ({
      kritik: auditChecks.filter((c) => c.severity === 'kritik').length,
      uyari: auditChecks.filter((c) => c.severity === 'uyari').length,
      bilgi: auditChecks.filter((c) => c.severity === 'bilgi').length,
    }),
    [auditChecks]
  );

  const lawAlerts = lawChanges.filter((change) => computedLines.some((line) =>
    matchLawChange(change, line.gtip, 'ithalat', header.declarationRegistrationDate)));
  const workType = header.regimeRecord?.type ?? 'import';
  const specialWork = workType !== 'import';
  const missingRegimeFields = specialWork ? regimes[workType].fields
    .filter(([key, label]) => !label.startsWith('Varsa') && !header.regimeRecord?.fields[key]?.trim())
    .map(([,label])=>label) : [];
  const requiredDocs=[['invoice','Fatura'],['packing_list','Çeki listesi'],['origin','Menşe belgesi'],['transport','Konşimento']]
  const missingDocs=requiredDocs.filter(([key])=>!documents.some(d=>!d.categoryUnconfirmed&&d.category===key))
  const [checkedDraft,checkDraft]=useState('')
  const scope=JSON.stringify([header.declarationRegistrationDate,header.originRegime,header.originCountry,header.importerStatus,computedLines.map(l=>[l.gtip,l.rawDescription,l.originRegimeOverride,l.originCountryOverride,l.tariffApplied,l.gvRate,l.kdvRate,l.fifRate,l.rihtimRate,l.stopajRate,l.gtsfRate,l.bandrolRate,l.fifPerUnitTry])])
  const legal=header.legalCheck||{url:'',from:'',until:'',article:'',scope:'',reviewer:''}
  const date=header.declarationRegistrationDate||''
  const sourceOk=validDate(date)&&validDate(legal.from)&&date>=legal.from&&(!legal.until||(validDate(legal.until)&&date<=legal.until))&&officialSource(legal.url)&&new URL(legal.url).pathname.length>1&&legal.article.trim().length>=3
  const proof=useProof(documents)
  const taxIssues=audit27(computedLines,totals.totalTaxesTry)
  const differences=conflicts(documents)
  const alerts46=useMemo(()=>specialWork?[]:prevent46(header,computedLines,memory||[]),[specialWork,header,computedLines,memory])
  const review37=useMemo(()=>inspect37(computedLines),[computedLines])
  const pair=useMemo(()=>pair37(documents),[documents])
  const v52=useMemo(()=>specialWork?undefined:audit52(header,computedLines,documents,proof.ids,reviewActor,consistencyReport.rows),[specialWork,header,computedLines,documents,proof.ids.join('|'),reviewActor,consistencyReport.rows]);
  const gbs52=useMemo(()=>specialWork?[]:gbsIssues52(header,computedLines,documents),[specialWork,header,computedLines,documents]);
  const independentTax=useMemo(()=>specialWork?[]:taxes58(header,computedLines),[specialWork,header,computedLines]);
  const blockingReasons = [
    ...(!specialWork&&date>='2026-12-26'?computedLines.flatMap(line=>{
      const match=datedRows.get(stripGtipDots(line.gtip)+'|'+(line.originRegimeOverride??header.originRegime));
      const checks=coverageRow76(match,date).issues;
      if(match&&!appliedMatches762(header,line,match))checks.push('Tarih, menşe, kaynak, oran ve formül için onaylı cetvel kaleme yeniden uygulanmalı.');
      return checks.map(i=>'V69 · Kalem '+line.lineNo+' · '+i)
    }):[]),
    ...(!specialWork?computedLines.flatMap(line=>{
      if(!line.gtip||(!line.tariffApplied?.fundRules&&date<'2026-12-26'))return [];
      const match=datedRows.get(stripGtipDots(line.gtip)+'|'+(line.originRegimeOverride??header.originRegime));
      return [...fundIssues671(date,line.tariffApplied?.fundRules,match?.row.fundRules,line.calcResult.funds671),
        ...(line.planTax?.kdv!==undefined&&(line.calcResult.funds671?.kdvAdditionTry??0)>0?['V67.1 · Özel KDV planı fon matrahını ayrıca doğrulamalı.']:[])
      ].map(i=>'Kalem '+line.lineNo+' · '+i);
    }):[]),
    ...independentTax.filter(t=>t.state==='Fark').flatMap(t=>t.issues.map(i=>'V58 · Kalem '+t.line+' · '+i)),
    ...(v52?.blocks.map(i=>'V52 · '+i.label)||[]),
    ...(!specialWork?review37.critical:[]),
    ...proof.errors,...taxIssues,
    ...(role==='reader'?['Görüntüleyici onay veremez.']:[]),
    ...(demo?['Örnek ortamda onay ve GBS çıktısı kapalı.']:[]),
    ...(!specialWork&&(!sourceOk||legal.scope!==scope||!legal.reviewer||legal.reviewer!==reviewActor)?['Tescil tarihi, resmî kaynak ve GTİP dayanağı teyidi gerekli.']:[]),
    ...(!specialWork&&header.currency!=='TRY'&&quote().date===date&&fx(header.currency)>0&&Math.abs(header.exchangeRate-fx(header.currency))>0.000001?['Ortak kurla beyan kuru farklı. Kaynağı kontrol edin.']:[]),
    ...(!specialWork&&!header.incoterm.trim()?['Teslim şeklini faturadan doğrulayın.']:[]),
    ...(!specialWork?missingDocs.map(([,label])=>label+' yükleyin.'):[]),
    ...(!specialWork&&!header.transportDocNo?.trim()?['Konşimento numarası eksik.']:[]),
    ...(!specialWork&&!(header.declaredPackageCount>0&&header.declaredGrossWeightKg>0&&header.declaredNetWeightKg>0)?['Kap sayısını, brüt ve net ağırlığı tamamlayın.']:[]),

    ...(!reviewActor ? ['İç incelemeyi kaydeden kullanıcı adını girin.'] : []),
    ...(missingRegimeFields.length ? ['Rejim alanları eksik: ' + missingRegimeFields.join(', ')] : []),

    ...(tradeRequest && tradeRequest.estimate.mode !== 'import' && !specialWork ? ['Bu rehber kaydı ticari ithalat beyannamesi iş akışından farklı bir işlem türüdür.'] : []),
    ...(!computedLines.length ? ['En az bir beyan kalemi gerekli.'] : []),
    ...(!specialWork && (!header.importerName.trim() || !header.importerTaxNo.trim() || !header.invoiceNumber.trim() || !header.invoiceDate || (!header.originCountry.trim() && computedLines.some((line) => !line.originCountryOverride?.trim())))
      ? ['İthalatçı, vergi numarası, fatura numarası/tarihi ve menşe ülkesi zorunlu.'] : []),
    ...(!specialWork && ![...documents.filter(document=>!document.categoryUnconfirmed).map(document=>document.category), ...foundContentTypes].includes('invoice') ? ['Fatura ekleyin veya evrak ayrıştırma ile tanımlayın.'] : []),
    ...(!specialWork && header.currency !== 'TRY' && (!(header.exchangeRate > 0) || !header.exchangeRateSource || !header.exchangeRateDate)
      ? ['Tarihi ve kaynağı belirli geçerli döviz kuru gerekli.'] : []),
    ...(!specialWork && header.currency !== 'TRY' && header.declarationRegistrationDate &&
      (!header.exchangeRateChecked || !header.exchangeRateRule || header.exchangeRateDate !== header.declarationRegistrationDate)
      ? ['Tescil tarihine ait kuru ve uygulanabilir kur dayanağını teyit edin.'] : []),
    ...(!specialWork && (header.freightRateTry !== undefined && header.totalFreightAmount > 0 && !(header.freightRateTry > 0)
      || header.insuranceRateTry !== undefined && header.totalInsuranceAmount > 0 && !(header.insuranceRateTry > 0))
      ? ['Ayrı dövizle girilen masraf için geçerli kur gerekli.'] : []),
    ...computedLines.flatMap(line=>{
      const match=datedRows.get(stripGtipDots(line.gtip)+'|'+(line.originRegimeOverride??header.originRegime))
      if(specialWork)return []
      if(stripGtipDots(line.gtip).startsWith('1905')&&match?.row.rates.kdv===undefined)return ['Kalem '+line.lineNo+' · 1905 pozisyonunda ürün türüne göre KDV farklılaşabilir. Onay için tescil tarihinde geçerli, KDV içeren cetvel satırı gerekli.']
      if(!match)return []
      const t=buildTaxInputForLine(header,line)
      const rates:Record<string,number>={gv:t.gvRate,fif:t.fifRate,gtsf:t.gtsfRate,bandrol:t.bandrolRate,rihtim:t.rihtimRate,stopaj:t.stopajRate,kdv:t.kdvRate}
      const diff=Object.entries(match.row.rates).filter(([key,val])=>val!==undefined&&rates[key]!==val).map(([k])=>k)
      return diff.length?['Kalem '+line.lineNo+' · Tarihli cetvel ile farklı oranlar: '+diff.join(', ')+' · '+match.edition.name]:[]
    }),
    ...computedLines.flatMap((line) => [
      ...(!mapUnitToGbsCode(line.unit)?['Kalem '+line.lineNo+' · '+line.unit+' için GBS birimi doğrulanmadı. Miktarı uygun birime çevirin.']:[]),
      ...(line.planTrace?.problems??[]).map(problem=>'Kalem '+line.lineNo+' · Tarife formülü · '+problem),
      ...(line.planTrace?.notices??[]).filter(row=>row.pending).map(row=>'Kalem '+line.lineNo+' · '+row.detail),
      ...(line.tariffApplied&&(line.tariffApplied.edition!==datedRows.get(stripGtipDots(line.gtip)+'|'+(line.originRegimeOverride??header.originRegime))?.edition.id||line.tariffApplied.date!==header.declarationRegistrationDate||
        line.tariffApplied.code!==stripGtipDots(line.gtip)||line.tariffApplied.regime!==(line.originRegimeOverride??header.originRegime))
        ? ['Kalem '+line.lineNo+' · Tarih veya rejim değişti. Cetvel oranlarını yeniden uygulayın ya da eski bağlantıyı kaldırın.']:[]),
      ...(!specialWork&&coverageIssue(line,header)?['Kalem '+line.lineNo+' · '+coverageIssue(line,header)]:[]),
      ...(line.netWeightKg>line.grossWeightKg?['Kalem '+line.lineNo+' · Net ağırlık brüt ağırlığı aşıyor.']:[]),
      ...(buildTaxInputForLine(header,line).levyRules?.some(rule=>missingLevyMeasurement(rule,buildTaxInputForLine(header,line)))
        ? ['Kalem '+line.lineNo+' · Maktu kuralın hesap birimi veya miktarı eksik.']:[]),
      ...(!line.gtip || line.gtip !== line.confirmedGtip || !items.some((item) => item.rawCode === stripGtipDots(line.gtip))
        ? ['Kalem ' + line.lineNo + ' · GTİP’i cetvelden seçerek doğrulayın.'] : []),
      ...(!line.decision || line.decision.code !== line.gtip
        ? ['Kalem ' + line.lineNo + ' · GTİP karar gerekçesini kaydedin.'] : []),
      ...(!specialWork && line.originRegimeOverride && line.originRegimeOverride !== 'third_country' && (!line.originCountryOverride?.trim() || !line.originProof?.trim())
        ? ['Kalem ' + line.lineNo + ' · Tercihli menşe ülkesi ve belge dayanağı gerekli.'] : []),
      ...(!specialWork && line.valuationAdjustment && (!line.valuationNote?.trim() || line.totalFob + line.valuationAdjustment <= 0)
        ? ['Kalem ' + line.lineNo + ' · Kıymet düzeltmesi, gerekçesi ve net tutarı kontrol edilmeli.'] : []),
      ...(line.permitTasks?.some((task) => task.state !== 'verified' || Boolean(task.validUntil && header.declarationRegistrationDate && task.validUntil < header.declarationRegistrationDate))
        ? ['Kalem ' + line.lineNo + ' · Açık veya süresi geçmiş izin görevi var.'] : []),
      ...(!(line.quantity > 0) || !line.unit.trim() || (!specialWork && !(line.totalFob > 0))
        ? ['Kalem ' + line.lineNo + ' · Miktar, birim ve mal bedelini tamamlayın.'] : []),
    ]),
    ...(!specialWork ? auditChecks.filter((check) => check.severity === 'kritik').map((check) => check.title) : []),
    ...consistencyReport.rows.filter((row) => row.status === 'kritik').map((row) => row.metricLabel + ' · ' + row.deltaSummary),
  ];
  const snapshot = JSON.stringify({ hashes:proof.ids,differences, reviewer:reviewActor,header: { ...header, revisionHistory: undefined, consignmentWorkflow: undefined }, lines: computedLines, documents: documents.map(({ id, name, category, categoryUnconfirmed }) => ({ id, name, category, categoryUnconfirmed })), foundContentTypes });
  useEffect(() => { setApprovedSnapshot(''); checkDraft('') }, [snapshot]);
  if(!specialWork&&checkedDraft!==snapshot)blockingReasons.push('Taslağı belgelerle karşılaştırıp kontrol kutusunu işaretleyin.')
  const [stage,setStage]=useState('docs')
  const [guided,setGuided]=useState(demo)
  const jump=(key:string)=>{
    if(key==='guide66'){setGuided(true);setStage('docs');requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById('guide66')?.scrollIntoView({block:'start'})));return}
    const target=document.getElementById(key)
    if(!target)return
    const group=target.closest<HTMLElement>('[data-decl-stage]')
    if(group?.dataset.declStage){setStage(group.dataset.declStage);if(group.dataset.declStage==='expert')setGuided(false)}
    for(let el:HTMLElement|null=target;el;el=el.parentElement)if(el instanceof HTMLDetailsElement)el.open=true
    requestAnimationFrame(()=>requestAnimationFrame(()=>target.scrollIntoView({block:'center'})))
  }
  useEffect(()=>{if(routeRequest)jump(routeRequest.id)},[routeRequest])
  const stages=[['docs','Belgeler',documents.length+' dosya'],['header','Üst bilgiler','Firma, kur, taşıma'],['lines','GTİP ve kalemler',computedLines.length+' kalem'],['review','Vergi ve kontroller',blockingReasons.length+' kontrol'],['approval','Onay ve GBS','İç inceleme'],['expert','Uzman araçları','Arşiv ve işlemler']]
  const visibleStages=guided?stages.filter(x=>guideStages.includes(x[0] as typeof guideStages[number])):stages
  const stageIndex=visibleStages.findIndex(x=>x[0]===stage)
  const moveStage=(key:string)=>{if(key==='expert')setGuided(false);setStage(key);requestAnimationFrame(()=>document.getElementById('declaration-stages')?.scrollIntoView({block:'start'}))}


  const approved = !demo && snapshot === approvedSnapshot && blockingReasons.length === 0;
  const gbsReady52=approved&&!specialWork&&!gbs52.length;
  const reviewedHeader = { ...header, lawReview: {
    reviewedOn: new Date().toISOString().slice(0,10),
    references: [legal.url,legal.article,header.exchangeRateRule, ...lawAlerts.map((change) => change.id)].filter((value): value is string => Boolean(value)),
  } };
  const headerToSave=approved?reviewedHeader:{...header,lawReview:undefined};

  const itemsByCode = useMemo(() => new Map(items.map((item) => [item.rawCode, item])), [items]);
  const [basisLineId, setBasisLineId] = useState('');
  const basisLine = computedLines.find((line) => line.id === basisLineId) ?? computedLines[0];
  const basisKey = basisLine ? [basisLine.id, basisLine.gtip, basisLine.originRegimeOverride ?? header.originRegime, header.importerStatus].join('|') : '';

  const aggregatedAuthorities = useMemo(
    () => collectDeclarationAuthorities(computedLines, items),
    [computedLines, items]
  );

  const originScenarios = useMemo(
    () => computeOriginScenarioComparisons(header, computedLines, items),
    [header, computedLines, items]
  );

  useEffect(() => {
    if (!draftStatusMsg) return;
    const timer = window.setTimeout(() => setDraftStatusMsg(''), 3500);
    return () => window.clearTimeout(timer);
  }, [draftStatusMsg]);

  const handleStartFolderReplace = (folderName: string): DeclarationHeaderData => {
    const freshHeader = createInitialDeclarationHeader();
    const layout = header.tradeWorkflow?.supplierLayout;
    if (layout) freshHeader.tradeWorkflow = {supplierLayout:layout};
    setTradeDossier(undefined);
    setTradeRequest(undefined);
    setAssessment(emptyAssessment);
    setApprovedSnapshot('');
    setActiveFolderName(folderName);
    setFoundContentTypes([]);
    setHeader(freshHeader);
    setLines([]);
    setAiSummary('');
    setAiObservations([]);
    return freshHeader;
  };

  const handleApplyParsedDeclaration = (transfer: ParsedDeclarationTransfer) => {
    const nextHeader = { ...transfer.nextHeader };
    setApprovedSnapshot('');
    setAssessment(emptyAssessment);setTradeDossier(undefined);setTradeRequest(undefined);
    setHeader(nextHeader);
    setLines(transfer.builtLines);
    setFoundContentTypes(transfer.foundContentTypes);
    setAiSummary(transfer.summary);
    setAiObservations(transfer.observations);
    setDraftStatusMsg('Taslak oluşturuldu. Vergi ön hesabı, izinler ve denetimler güncellendi; iç onay bekliyor.');
    if(guided)moveStage('header');
  };

  const handleFetchLiveRates = async () => {
    setIsFetchingRates(true);
    setRateError('');
    try {
      const res = await fetch('/api/rates/kktc-mb');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Güncel kur verisi alınamadı.');
      }
      const typed = data as LiveExchangeRatesResponse;
      setLiveRates(typed);
      if (typed.fallback || !typed.effectiveDate) {
        setRateError(typed.source + ' · Kur otomatik uygulanmadı. Uygulanabilir kuru ve tarihini elle girin.');
        return;
      }
      if (header.currency !== 'TRY' && typed.rates[header.currency] > 0) {
        setHeader((prev) => ({
          ...prev,
          exchangeRate: typed.rates[prev.currency],
          exchangeRateSource: typed.source,
          exchangeRateDate: typed.effectiveDate ? isoRateDate(typed.effectiveDate) : undefined,
          exchangeRateChecked: false,
          exchangeRateRule: undefined,
        }));
      }
      setDraftStatusMsg(typed.source + ' · ' + typed.effectiveDate);
    } catch (err) {
      setRateError(
        err instanceof Error ? err.message : 'Merkez Bankası kuru çekilirken hata oluştu.'
      );
    } finally {
      setIsFetchingRates(false);
    }
  };

  const handleFetchHistoricalRate = async () => {
    if (!header.declarationRegistrationDate) return;
    setHistoricalQuote(undefined);
    setHistoricalError('');
    setHistoricalBusy(true);
    try {
      const response = await fetch('/api/rates/kktc-mb/history?' + new URLSearchParams({ date: header.declarationRegistrationDate }));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Tarihsel kur alınamadı.');
      setHistoricalQuote(data);
    } catch (error) {
      setHistoricalError(error instanceof Error ? error.message : 'Tarihsel kur alınamadı.');
    } finally {
      setHistoricalBusy(false);
    }
  };

  const handleHeaderFieldChange = <K extends keyof DeclarationHeaderData>(
    key: K,
    value: DeclarationHeaderData[K]
  ) => {
    const next: DeclarationHeaderData = { ...header, [key]: value };
    if (key === 'currency') {
      next.exchangeRate = value === 'TRY' ? 1 : 0;
      next.exchangeRateSource = undefined;
      next.exchangeRateDate = undefined;
      next.freightRateTry = undefined;
      next.insuranceRateTry = undefined;
    }
    if (key === 'exchangeRate') next.exchangeRateSource = 'Elle girildi';
    if (['currency', 'exchangeRate', 'exchangeRateDate', 'declarationRegistrationDate', 'exchangeRateRule'].includes(key)) {
      next.exchangeRateChecked = false;
    }
    if (key === 'declarationRegistrationDate') {
      setHistoricalQuote(undefined);
      setHistoricalError('');
    }
    if (key === 'incoterm') Object.assign(next, invoiceCostFlags(String(value)));
    setHeader(next);
    if (key === 'originRegime' || key === 'importerStatus') {
      const synced = applyHeaderRegimeToLines(next, lines, items);
      setLines(synced.lines);
    }
  };

  const handleSelectImporterProfile = (profile: ImporterCompanyProfile) => {
    const next: DeclarationHeaderData = {
      ...header,
      importerName: profile.companyName,
      importerTaxNo: profile.taxNo,
      importerStatus: profile.importerStatus,
      portOfEntry: profile.defaultPortOfEntry || header.portOfEntry,
    };
    setHeader(next);
    const synced = applyHeaderRegimeToLines(next, lines, items);
    setLines(synced.lines);
    setDraftStatusMsg(`"${profile.companyName}" bilgileri ve muafiyet statüsü beyannameye aktarıldı.`);
  };

  const blFreightAmount = header.docSourceMetrics?.blFreightAmount ?? 0;
  const estimatedInsuranceAmount =
    Math.round((totals.totalFobForeign + header.totalFreightAmount) * 0.005 * 100) / 100;
  const canScaleWeights =
    header.declaredGrossWeightKg > 0 &&
    computedLines.length > 0 &&
    Math.abs(header.declaredGrossWeightKg - totals.totalGrossWeightKg) > 0.5;
  const canSyncHeaderWeight =
    totals.totalGrossWeightKg > 0 &&
    Math.abs(header.declaredGrossWeightKg - totals.totalGrossWeightKg) > 0.5;
  const canScalePackages =
    header.declaredPackageCount > 0 &&
    computedLines.length > 0 &&
    header.declaredPackageCount !== totals.totalPackageCount;
  const canSyncHeaderPackages =
    totals.totalPackageCount > 0 &&
    header.declaredPackageCount !== totals.totalPackageCount;
  const canAddEstimatedInsurance =
    computedLines.length > 0 &&
    header.totalInsuranceAmount === 0 &&
    estimatedInsuranceAmount > 0;

  const handleScaleLineWeightsToHeader = () => {
    setLines((prev) => scaleLineWeightsToTarget(prev, header.declaredGrossWeightKg));
    setDraftStatusMsg(
      `Kalem brüt ağırlıkları ${header.declaredGrossWeightKg.toFixed(3)} kg toplamına orantılandı.`
    );
  };

  const handleSyncHeaderWeightToLines = () => {
    setHeader((prev) => ({
      ...prev,
      declaredGrossWeightKg: totals.totalGrossWeightKg,
      declaredNetWeightKg:
        prev.declaredNetWeightKg > 0 ? prev.declaredNetWeightKg : totals.totalNetWeightKg,
    }));
    setDraftStatusMsg(
      `Üst brüt ağırlık kalem toplamı olan ${totals.totalGrossWeightKg.toFixed(3)} kg ile eşitlendi.`
    );
  };

  const handleScaleLinePackagesToHeader = () => {
    setLines((prev) => scaleLinePackagesToTarget(prev, header.declaredPackageCount));
    setDraftStatusMsg(
      `Kalem kap adetleri ${header.declaredPackageCount} kap toplamına orantılandı.`
    );
  };

  const handleSyncHeaderPackagesToLines = () => {
    setHeader((prev) => ({
      ...prev,
      declaredPackageCount: totals.totalPackageCount,
    }));
    setDraftStatusMsg(`Üst kap adedi ${totals.totalPackageCount} olarak güncellendi.`);
  };

  const handleApplyBlFreight = () => {
    if (blFreightAmount <= 0) return;
    setHeader((prev) => ({
      ...prev,
      totalFreightAmount: blFreightAmount,
    }));
    setDraftStatusMsg(
      `Konşimentodaki ${blFreightAmount.toFixed(2)} ${header.currency} navlun beyannameye aktarıldı.`
    );
  };

  const handleApplyEstimatedInsurance = () => {
    if (estimatedInsuranceAmount <= 0) return;
    setHeader((prev) => ({
      ...prev,
      totalInsuranceAmount: estimatedInsuranceAmount,
    }));
    setDraftStatusMsg(
      `%0.5 gümrük emsal sigortası (${estimatedInsuranceAmount.toFixed(2)} ${header.currency}) eklendi.`
    );
  };

  const openLettersModal = (tab: 'petition' | 'missing_docs') => {
    setLettersInitialTab(tab);
    setLettersModalOpen(true);
  };

  const handleAddManualLine = () => {
    const newLine = buildDeclarationLine({
      id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      lineNo: lines.length + 1,
      rawDescription: 'Yeni ithalat kalemi',
      hsFromInvoice: '',
      suggestedGtip: '',
      quantity: 0,
      unit: '',
      totalFob: 0,
      grossWeightKg: 0,
      netWeightKg: 0,
      packageCount: 0,
      header,
      items,
    });
    setLines((prev) => [...prev, newLine]);
  };

  const handleUpdateLine = (id: string, patch: Partial<DeclarationLineItem>) => {
    setLines((previous) => previous.map((line) => {
      if (line.id !== id) return line;
      const updated = { ...line, ...patch };
      const facts = ['rawDescription','unit','productCode','productBrand','productModel','productMaterial','originCountryOverride'] as const;
      if (facts.some((field) => line[field] !== updated[field])) updated.decision = undefined;
      const item = itemsByCode.get(stripGtipDots(updated.gtip));
      if (item && Object.hasOwn(patch, 'originRegimeOverride')) {
        return { ...applyCatalogItemToLine(updated,item,header), confirmedGtip: updated.confirmedGtip };
      }
      return updated;
    }));
  };

  function addBulkRows(rows: BulkLine[],source?:string) {
    let history: Record<string,string> = {};
    try { history = JSON.parse(records.getItem('tarifepro_verified_product_codes_v1') || '{}') ?? {}; } catch {}
    setLines((previous) => {
      if (previous.length + rows.length > 500) return previous;
      return [...previous, ...rows.map((row, index) => {
        const recent = history[productHistoryKey(header.importerTaxNo, row)];
        const line = buildDeclarationLine({
          id: crypto.randomUUID(), lineNo: previous.length + index + 1, rawDescription: row.description,
          hsFromInvoice: row.gtip, suggestedGtip: row.gtip || recent || '', quantity: row.quantity,
          unit: row.unit, totalFob: row.amount, grossWeightKg: 0, netWeightKg: 0, packageCount: 0,
          header, items, lineNote: (source?source+' · ':'') + 'Tablo satırı ' + row.row + (recent && !row.gtip ? ' · Firma ürün geçmişinden GTİP adayı' : ''),
        });
        return { ...line, productCode: row.sku, productModel: row.model, productMaterial: row.material, originCountryOverride: row.origin || undefined };
      })];
    });
  }

  async function approveReview() {
    if (blockingReasons.length||archiving) return;
    setArchiving(true);
    try {
      if(!demo){
        if(!header.caseId)throw Error('Beyan kimliği eksik; taslağı yeniden açın.')
        await writeSlot(header.caseId,[activeFolderName,header.importerName,header.invoiceNumber].filter(Boolean).join(' · ')||'Taslak',{header:reviewedHeader,lines:computedLines,docs:documents,name:activeFolderName,summary:aiSummary})
      }
    }catch(e){setDraftStatusMsg((e as Error).message||'Mükerrerlik kontrolü tamamlanamadı. Onay durduruldu.');setArchiving(false);return}
    try {
      const references:{name:string;category:string}[]=documents.map(doc=>({name:doc.name,category:doc.categoryUnconfirmed?'unclassified':doc.category}));
      for(const line of computedLines)for(const entry of line.evidence??[]){
        if(!references.some(doc=>doc.name===entry.fileName))references.push({name:entry.fileName,category:'other'});
      }
      await addArchive('replays',buildReplay(reviewedHeader,computedLines,references,reviewActor));
      setArchiveVersion(count=>count+1);
    } catch {
      setDraftStatusMsg('Onay arşivi kaydedilemedi. Tarayıcı depolamasını kontrol edin.');
      return;
    } finally {setArchiving(false);}

    const version = makeRevision(reviewedHeader, computedLines, documents.map((doc,i)=>doc.name+' SHA-256 '+proof.ids[i]), reviewActor, ['İç inceleme onayı',...differences,...(v52?['V52 kapsam teyidi: '+v52.results.length+' kalem, '+v52.results.reduce((n,r)=>n+r.candidates.length,0)+' aday']:[])].join(' · '), 'approved');
    setHeader((previous) => ({ ...previous, revisionHistory: [version,...(previous.revisionHistory ?? [])].slice(0,5) }));
    setApprovedSnapshot(snapshot);
    try {
      if(header.importerTaxNo.trim()&&header.importerName.trim())records.setItem('tp28companies',JSON.stringify({...JSON.parse(records.getItem('tp28companies')||'{}'),[header.importerTaxNo.trim()]:header.importerName.trim()}))
      const previous=JSON.parse(records.getItem('tp24history')||'{}')
      for(const l of computedLines)if(header.importerTaxNo&&l.confirmedGtip&&l.decision?.code===l.confirmedGtip)
        previous[memoryKey(header,l.rawDescription,l.unit)]=stripGtipDots(l.confirmedGtip)
      records.setItem('tp24history',JSON.stringify(Object.fromEntries(Object.entries(previous).slice(-2000))))
    }catch{setDraftStatusMsg('Ürün geçmişi kaydedilemedi.')}
    const history: Record<string,string> = {};
    try { Object.assign(history, JSON.parse(records.getItem('tarifepro_verified_product_codes_v1') || '{}')); } catch {}
    for (const line of computedLines) {
      const key = productHistoryKey(header.importerTaxNo, {sku:line.productCode,model:line.productModel,
        material:line.productMaterial,origin:line.originCountryOverride || header.originCountry,unit:line.unit});
      if (key && line.confirmedGtip && line.decision?.code === line.confirmedGtip) history[key] = line.confirmedGtip;
    }
    try { records.setItem('tarifepro_verified_product_codes_v1',JSON.stringify(Object.fromEntries(Object.entries(history).slice(-2000)))); } catch {}
  }

  const handleDeleteLine = (id: string) => {
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const handlePickCatalogItem = (catalogItem: TariffItem) => {
    if (!pickerLineId) return;
    setLines((prev) =>
      prev.map((l) =>
        l.id === pickerLineId ? { ...applyCatalogItemToLine(l, catalogItem, header), decision: l.decision?.code === catalogItem.gtip ? l.decision : undefined } : l
      )
    );
    setPickerLineId(null);
    setPickerQuery('');
  };

  const handleResetWorkspace = () => {
    setTradeDossier(undefined);
    setTradeRequest(undefined);
    setAssessment(emptyAssessment);
    setApprovedSnapshot('');
    setDocuments([]);
    setFoundContentTypes([]);
    setActiveFolderName('');
    setHeader(createInitialDeclarationHeader());
    setLines([]);
    setAiSummary('');
    setAiObservations([]);
    setAiError('');
  };

  const handleSaveDraft = () => {
    if (computedLines.length === 0 && !header.invoiceNumber && !header.importerName) {
      setDraftStatusMsg('Kaydetmek için en az bir fatura bilgisi veya ürün kalemi girin.');
      return;
    }
    const titleParts = [
      header.invoiceNumber ? `Fatura #${header.invoiceNumber}` : 'Taslak Beyanname',
      header.importerName || header.exporterName || `${computedLines.length} Kalem`,
    ];
    const draft: SavedDeclarationDraft = {
      id: `draft-${Date.now()}`,
      title: titleParts.join(' · '),
      createdAt: new Date().toISOString(),
      header: headerToSave,
      lines: computedLines,
      assessment,
      docChecklist: [
        ...documents.filter(d=>!d.categoryUnconfirmed).map(d=>({name:d.name,category:d.category})),
        ...foundContentTypes.filter(category=>!documents.some(doc=>!doc.categoryUnconfirmed&&doc.category===category))
          .map(category=>({name:'Beyanda tanımlanan evrak',category})),
      ],
    };
    const next = [draft, ...savedDrafts].slice(0, 20);
    setSavedDrafts(next);
    saveDeclarationDrafts(next);
    setDraftStatusMsg('Beyanname taslağı tarayıcı hafızasına kaydedildi.');
  };

  const handleLoadDraft = (draft: SavedDeclarationDraft) => {
    setTradeDossier(undefined);
    setTradeRequest(undefined);
    setAssessment(draft.assessment ?? emptyAssessment);
    setApprovedSnapshot('');
    setHeader({...draft.header,caseId:draft.header.caseId||('case-'+crypto.randomUUID())});
    setLines(draft.lines);
    setDocuments([]);
    setFoundContentTypes(draft.docChecklist.map((d) => d.category));
    setAiSummary(`"${draft.title}" taslağı yüklendi (${draft.docChecklist.length} evrak kaydı).`);
    setAiObservations([]);
  };

  const handleDeleteDraft = (id: string) => {
    const next = savedDrafts.filter((d) => d.id !== id);
    setSavedDrafts(next);
    saveDeclarationDrafts(next);
  };

  const handleExportCsv = () => {
    const csv = buildDeclarationCsv(header, computedLines, totals);
    const invSlug = (header.invoiceNumber || 'taslak').replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadTextFile(`kktc_beyanname_${invSlug}.csv`, csv);
  };

  const handleExportGbsJson = () => {
    if(!gbsReady52)return;
    const payload=gbsDraft52(header,computedLines,documents,approved,proof.ids);
    downloadTextFile('TarifePro-V52-GBS-taslak.json',JSON.stringify(payload,null,2),'application/json;charset=utf-8');
    setDraftStatusMsg('Doğrulanmış yerel GBS alan taslağı indirildi. Canlı GBS şeması ve tescil işlemi değildir.');
  };
  const handleExportGbsXml = () => {
    if(!gbsReady52)return;
    const payload=gbsDraft52(header,computedLines,documents,approved,proof.ids);
    const esc=(v:unknown)=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
    const xml='<?xml version="1.0" encoding="UTF-8"?>\n<TarifeProDraft version="52" submit="false" requiresHumanReview="true">'+payload.fields.map(f=>'<Field group="'+esc(f.group)+'" key="'+esc(f.key)+'">'+esc(f.value)+'</Field>').join('')+'</TarifeProDraft>';
    downloadTextFile('TarifePro-V52-GBS-taslak.xml',xml,'application/xml;charset=utf-8');
    setDraftStatusMsg('Yerel alan XML taslağı indirildi. Canlı GBS şeması değildir.');
  };

  const uploadedCategories = useMemo(
    () => new Set<DeclarationDocCategory>([...documents.filter(d=>!d.categoryUnconfirmed).map((d) => d.category), ...foundContentTypes]),
    [documents, foundContentTypes]
  );

  const selectedOriginInfo = ORIGIN_REGIME_LABELS[header.originRegime];
  const selectedStatusPreset =
    IMPORTER_STATUS_PRESETS.find((p) => p.id === header.importerStatus) ??
    IMPORTER_STATUS_PRESETS[0];

  const prepared=stats53(computedLines,header,blockingReasons,totals.totalTaxesTry);
  return (
    <div className="tp-declaration-workspace mx-auto max-w-[1600px] px-4 py-4 sm:px-6">
      {/* Main interactive workspace (hidden during window.print when print modal is active) */}
      <div className={printPreviewOpen || lettersModalOpen ? 'no-print space-y-4' : 'space-y-4'}>
        {/* Top Module Header & Export Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Beyanname hazırla
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Belgelerinizi ekleyin, taslağı hazırlayın ve doğrulayın. Nihai tescil yetkili kullanıcının kontrolündedir.
            </p>
          </div>

          <details className="w-full tp-corporate-toolbar" open={!guided||undefined}><summary className="cursor-pointer py-2 font-semibold text-blue-700 dark:text-blue-300">Taslak işlemleri ve dışa aktarma</summary><div className="flex flex-wrap items-center gap-2">
            <button className="inline-flex h-9 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white" onClick={()=>jump("beyan-evrak-klasoru")}>Klasörden hazırla</button>
            <button
              type="button"
              onClick={()=>{if((lines.length||documents.length||header.invoiceNumber||header.importerName)&&!window.confirm("Açık taslağı temizle? Önceden kaydedilen taslaklar silinmez."))return;handleResetWorkspace();moveStage("docs")}}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Temizle</span>
            </button>

            <button
              type="button"
              onClick={()=>{handleAddManualLine();moveStage("lines")}}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Kalem Ekle</span>
            </button>

            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Taslağı Kaydet</span>
            </button>

            <button
              type="button"
              onClick={() => openLettersModal('petition')}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Dilekçe / Talep Yazısı</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={computedLines.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>CSV / Excel İndir</span>
            </button>

            <button
              type="button"
              onClick={handleExportGbsJson}
              disabled={!gbsReady52}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
              title="Yerel alan eşleştirme taslağı; canlı GBS şeması doğrulanmadı"
            >
              <Download className="h-3.5 w-3.5" />
              <span>GBS Alan JSON İndir</span>
            </button>

            <button
              type="button"
              onClick={handleExportGbsXml}
              disabled={!gbsReady52}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300 whitespace-nowrap shrink-0 cursor-pointer"
              title="İç inceleme için XML taslağı"
            >
              <Download className="h-3.5 w-3.5" />
              <span>XML Taslağı İndir</span>
            </button>

            {onOpenPreflight && (
              <button
                type="button"
                onClick={onOpenPreflight}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-blue-300 bg-blue-50 px-3 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <span>Pre-Flight Denetimi</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setPrintPreviewOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>İç Kullanım Taslağı / PDF</span>
            </button>
          </div></details>
        </div>

        <div className="tp-mode-switch no-print" aria-label="Çalışma görünümü"><strong>Çalışma görünümü</strong><div role="group" aria-label="Görünüm seçimi"><button type="button" aria-pressed={guided} onClick={()=>{setGuided(true);if(stage==='expert')moveStage('docs')}}>Rehberli</button><button type="button" aria-pressed={!guided} onClick={()=>setGuided(false)}>Uzman</button></div></div>
        {guided&&<div className="tp-draft-strip no-print"><button className="tp-outline" disabled={(!demo&&role!=='admin'&&role!=='editor')||(!computedLines.length&&!header.invoiceNumber&&!header.importerName)} onClick={handleSaveDraft}><Save size={17}/> Taslağı kaydet</button><details><summary>Kayıtlı taslak aç ({savedDrafts.length})</summary><p>Kaydedilen taslaklarda alanlar ve evrak listesi bulunur. Belge dosyalarını tekrar yükleyip teyit edin.</p>{savedDrafts.length?savedDrafts.map(d=><button key={d.id} className="tp-outline" onClick={()=>{if((lines.length||documents.length||header.invoiceNumber||header.importerName)&&!window.confirm('Açık taslak değişecek. Kayıtlı taslak açılsın mı?'))return;handleLoadDraft(d);moveStage('docs')}}>{d.title} · {new Date(d.createdAt).toLocaleDateString('tr-TR')}</button>):<p>Henüz kaydedilmiş taslak yok.</p>}</details></div>}
        <nav id="declaration-stages" className="tp-stage-nav tp-corporate-stage-nav no-print" aria-label="Beyanname adımları">
          {visibleStages.map(([key,label,detail])=><button key={key} className="tp-stage-tab" aria-current={stage===key?'step':undefined} onClick={()=>moveStage(key)}><strong>{label}</strong><small>{detail}</small></button>)}
        </nav>
        {guided&&<Guide66 stage={stage} header={header} docs={documents} lines={computedLines} blocks={blockingReasons} issues={v52?.blocks||[]} gbsIssues={gbs52} approved={approved} ready={gbsReady52} estimate={prepared.estimate} readOnly={!demo&&role!=='admin'&&role!=='editor'} busy={prepareBusy} demo={demo} special={specialWork} move={moveStage} jump={jump} upload={()=>document.getElementById('upload43')?.click()} prepare={()=>document.getElementById('prepare66')?.click()} preview={()=>setPrintPreviewOpen(true)} save={handleSaveDraft} change={handleHeaderFieldChange} addLine={()=>{handleAddManualLine();jump('declaration-lines')}} pick={id=>{setPickerLineId(id);setPickerQuery(computedLines.find(l=>l.id===id)?.rawDescription||'')}} sample={()=>{
          if(!demo||((lines.length||documents.length||header.invoiceNumber||header.importerName)&&!window.confirm('Örnek ortamındaki açık taslak değişecek. Devam edilsin mi?')))return
          handleResetWorkspace()
          const example={...createInitialDeclarationHeader(),importerName:'Örnek Alıcı (kurgusal)',exporterName:'Örnek Satıcı (kurgusal)',invoiceNumber:'ORNEK-001',currency:'TRY' as const,exchangeRate:1}
          setHeader(example)
          setLines([buildDeclarationLine({id:crypto.randomUUID(),lineNo:1,rawDescription:'Örnek plastik saklama kutusu',hsFromInvoice:'',suggestedGtip:'',quantity:10,unit:'adet',totalFob:1000,grossWeightKg:0,netWeightKg:0,packageCount:0,header:example,items})])
          setDraftStatusMsg('Kurgusal eğitim kalemi oluşturuldu. Gerçek belge ve GTİP dayanağı yok; örnek ortamda onay ve GBS kapalıdır.')
          moveStage('header')
        }}/>}
        <div className="tp-stage" data-decl-stage="docs" hidden={stage!=="docs"}>
        <section hidden={guided&&!specialWork} className="tp-flow-summary no-print rounded-lg border border-blue-200 bg-blue-50 p-3 text-slate-900 dark:bg-slate-900 dark:text-white">
          {!specialWork?<><Flow43 lines={computedLines} origin={header.originCountry} date={date}
            missing={missingDocs.map(x=>x[1])} unknown={documents.filter(d=>d.categoryUnconfirmed).length}
            checked={checkedDraft===snapshot} blocks={blockingReasons} reviewPending={v52?.blocks.filter(i=>i.module==='permit'||i.module==='origin').length||0} approved={approved}
            total={prepared.estimate}
            preview={()=>setPrintPreviewOpen(true)} save={handleSaveDraft} go={jump} prepare={()=>prepareRef.current?.()} prepareDisabled={!documents.length||prepareBusy||(!demo&&role!=='admin'&&role!=='editor')} preparing={prepareBusy}/>
          {aiSummary&&computedLines.length>0&&<div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">{[['Kalem',computedLines.length],['GTİP teyidi bekleyen',prepared.pending],['Vergi ön hesabı',prepared.estimate===null?'Eksik veri':prepared.estimate.toLocaleString('tr-TR',{maximumFractionDigits:2})+' TL'],['Onay engeli',prepared.blocks]].map(([label,value])=><div key={label} className="rounded-lg border bg-white p-3 text-slate-900"><p>{label}</p><strong>{value}</strong></div>)}</div>}
          {aiError&&<p role="alert" className="mt-2 font-medium text-red-700 dark:text-red-300">{aiError}</p>}
          {draftStatusMsg&&<p role="status">{draftStatusMsg}</p>}</>:<>
          <div className="flex flex-wrap justify-between gap-2"><h2 className="font-bold text-lg">Evraktan beyannameye</h2><span className="text-sm">{approved?'İç onay verildi':'İç kullanım taslağı · GBS’ye gönderilmez'}</span></div>
          <nav className="mt-3 grid grid-cols-2 gap-2 text-left text-sm md:grid-cols-3 xl:grid-cols-6">
          {['Belgeler','GTİP önerileri','Vergi hesabı','Eksikler','Taslak','İç onay'].map((title,i)=><button key={title} className="rounded-lg bg-white p-3 text-left shadow-sm hover:ring-2 hover:ring-blue-500 dark:bg-slate-800" onClick={()=>i===1?jump("declaration-lines"):i===4?setPrintPreviewOpen(true):jump(['beyan-evrak-klasoru','','tax-summary','approval','','approval'][i])}>
          <span className="font-semibold text-blue-700 dark:text-blue-300">{i+1}. {title}</span><span className="mt-1 block text-xs">{[(4-missingDocs.length)+'/4 yüklendi',computedLines.filter(l=>l.gtip).length+' / '+computedLines.length+' kalem',computedLines.length&&header.exchangeRate>0&&computedLines.every(l=>l.gtip)?totals.totalTaxesTry.toLocaleString('tr-TR',{maximumFractionDigits:2})+' ₺ · ön hesap':'Veri bekleniyor',blockingReasons.length+' kontrol', 'Önizle / PDF',approved?'Onaylandı':'İncele'][i]}</span></button>)}
          </nav></>}
          {(aiSummary||computedLines.length>0)&&<div className="mt-3 text-sm"><p>{aiSummary}</p>
          <div className="max-h-44 overflow-auto">{computedLines.map(l=><button key={l.id} className="block py-1 text-left underline" onClick={()=>jump('declaration-line-'+l.id)}>{l.lineNo}. {l.rawDescription} · {l.gtip||'GTİP seçin'} · {l.totalFob} {header.currency}</button>)}</div>
          <button className="mr-4 font-semibold underline" onClick={()=>jump('trade-header')}>Üst bilgileri ve kuru düzenle</button><button className="underline" onClick={()=>jump('approval')}>Eksikleri incele</button></div>}
        </section>
        <DocumentParserPanel
          prepareRef={prepareRef} onPrepareBusy={setPrepareBusy} readOnly={!demo&&role!=='admin'&&role!=='editor'}
          items={items}
          documents={documents}
          foundContentTypes={foundContentTypes}
          uploadedCategories={uploadedCategories}
          header={header}
          computedLines={computedLines}
          activeFolderName={activeFolderName}
          aiSummary={aiSummary}
          aiError={aiError}
          onDocumentsChange={setDocuments}
          onStartFolderReplace={handleStartFolderReplace}
          onFolderName={setActiveFolderName}
          onFolderInvoice={(rows,source)=>{addBulkRows(rows,source);setFoundContentTypes(previous=>[...new Set<DeclarationDocCategory>([...previous,'invoice'])]);}}
          onApplyParsedDeclaration={handleApplyParsedDeclaration}
          onSetAiError={setAiError}
          onOpenLineCatalogPicker={(lineId) => {
            const target = computedLines.find((l) => l.id === lineId);
            setPickerLineId(lineId);
            setPickerQuery(
              target ? target.rawDescription.split(' ').slice(0, 3).join(' ') : ''
            );
          }}
          onScrollToLinesTable={() =>
            jump('declaration-lines')
          }
        />
        </div>
        <div className="tp-stage" data-decl-stage="review" hidden={stage!=="review"}>
        {!specialWork&&v52&&<Preflight52 header={header} lines={computedLines} docs={documents} hashes={proof.ids} result={v52} engine={searchEngine} datedRows={datedRows} reviewer={reviewActor} readOnly={!demo&&role!=='admin'&&role!=='editor'} gbsIssues={gbs52} approved={approved} blocks={blockingReasons} jump={jump} patch={handleUpdateLine} onSuggest={(id,code)=>handleUpdateLine(id,{suggestedGtip:code})}/>}
        </div>
        <div className="tp-stage" data-decl-stage="expert" hidden={stage!=="expert"}>
        {!specialWork&&v52&&<Customs76 header={header} lines={computedLines} docs={documents} hashes={proof.ids} editions={editions} blocks={blockingReasons} gbsIssues={gbs52} approved={approved} ready={gbsReady52} jump={jump}/>}
        {!specialWork&&v52&&<Declaration762 header={header} lines={computedLines} docs={documents} editions={editions} engine={searchEngine} approved={approved} ready={gbsReady52} blocks={blockingReasons} jump={jump} onSuggest={(id,code)=>handleUpdateLine(id,{suggestedGtip:code})} readOnly={!demo&&role!=='admin'&&role!=='editor'}/>}
        {!specialWork&&v52&&<Operations63 header={header} lines={computedLines} docs={documents} hashes={proof.ids} archive={memory} items={items} editions={editions} plan={activePlan} reviewer={reviewActor} audit={v52} independentTax={independentTax} blocks={blockingReasons} gbsReady={gbsReady52} readOnly={!demo&&role!=='admin'&&role!=='editor'} total={totals.totalTaxesTry} cost={totals.grandTotalCostTry} jump={jump} onSuggest={(id,code)=>handleUpdateLine(id,{suggestedGtip:code})}/>}
        </div>
        <div className="tp-stage" data-decl-stage="review" hidden={stage!=="review"}>
        {!specialWork&&<Permit42 lines={computedLines} items={itemsByCode} date={date} patch={handleUpdateLine}/>}
        </div>
        <div className="tp-stage" data-decl-stage="review" hidden={stage!=="review"}>
        {!specialWork&&<details className="rounded-xl border border-amber-400 bg-white p-4 text-sm text-slate-900">
        <summary className="cursor-pointer font-bold">V46 · Beyanname hata önleme · {alerts46.length} uyarı</summary>
        <p className="py-2">Uyarıya dokunarak kaynağı inceleyin. Geçmiş fiyat karşılaştırması aynı ithalatçı, tedarikçi, ürün, menşe, birim ve döviz için son iç onaya göre yapılır. Yarıdan düşük veya iki katı aşan değerler gösterilir.</p>
        {!memory&&<p>Geçmiş fiyatlar {memory===null?'okunamadı':'yükleniyor'}.</p>}
        <div className="max-h-64 overflow-auto">{alerts46.map((a,j)=><button type="button" className="block w-full border-t py-2 text-left underline" key={j} onClick={()=>jump(a.id)}>{a.label}</button>)}</div></details>}
        {!specialWork&&<Audit37 bill={[header.invoiceNumber,header.importerTaxNo,header.exporterName]}
          drafts={savedDrafts.map(({header:h})=>[h.invoiceNumber,h.importerTaxNo,h.exporterName])}
          archive={memory?.map(r=>[r.reference,r.importer,r.supplier])??(memory===null?null:undefined)} blocks={blockingReasons} hasLines={!!computedLines.length}
          sections={[
          ['Fatura, çeki listesi ve taşıma',consistencyReport.rows.filter(r=>r.status!=='uyumlu').map(r=>r.metricLabel+' · '+r.invoiceValue+' / '+r.packingListValue+' / '+r.billOfLadingValue+' · '+r.deltaSummary)],
          ['Menşe ve konşimento · '+pair.filter(v=>v.endsWith('aynı')).length+' ortak referans türü',pair.filter(v=>!v.endsWith('aynı'))],
          ['Belge ve izinler',[...missingDocs.map(x=>x[1]+' eksik'),...differences,...blockingReasons.filter(x=>x.toLowerCase().includes('izin görevi'))]],
          ['GTİP riskleri',review37.risk],
          ['Birim fiyat · '+header.currency+' · '+review37.groups+' karşılaştırılabilir grup',review37.groups?review37.price:['Karşılaştırma için yeterli kalem yok.']],
          ['Vergi ve maliyet toplamları',computedLines.length?taxIssues:['Kalem bekleniyor.']],
          ['V46 hata önleme',[...alerts46.map(a=>a.label),...(!memory?['Geçmiş karşılaştırması tamamlanmadı.']:[])]],
          ['Diğer denetim uyarıları',auditChecks.filter(x=>x.severity==='uyari').map(x=>x.title)]
          ]}/>}
        </div>
        <div className="tp-stage" data-decl-stage="lines" hidden={stage!=="lines"}>
        {!specialWork&&<Memory38 archive={memory} h={header} lines={computedLines} items={itemsByCode} patch={handleUpdateLine}
          pick={(id,code)=>{setPickerLineId(id);setPickerQuery(code)}}/>}
        </div>
        <div className="tp-stage" data-decl-stage="review" hidden={stage!=="review"}>
        <LawMatches34 date={date} lines={computedLines}/>
        </div>
        <div className="tp-stage" data-decl-stage="expert" hidden={stage!=="expert"}>
        <Cost30 key={header.caseId} h={header} lines={computedLines} plan={activePlan}/>
        <Guide items={items}/>
        <details className="rounded-xl border p-3 text-sm" open={!!(differences.length||taxIssues.length||proof.errors.length)}>
        <summary className="cursor-pointer font-semibold">Belge ve vergi kontrolü · {computedLines.length} kalem · {taxIssues.length?'Toplam hatası':computedLines.length?'Vergi ve maliyet toplamları tutarlı':'Kalem bekleniyor'}</summary>
        <ReferenceTax total={totals.totalTaxesTry}/>
        <p>Bu kontrol oranların mevzuata uygunluğunu doğrulamaz. Belge numaraları okunabilen satırlarda karşılaştırılır.</p>
        {[...differences,...proof.errors,...taxIssues].map((x,i)=><p className="font-bold text-amber-700" key={i}>{x}</p>)}
        {proof.ids.map((id,i)=><p className="break-all text-xs" key={i}>{documents[i].name} · SHA-256 {id}</p>)}
        </details>
        <ReviewDesk plan={activePlan} work={{header,lines,docs:documents,name:activeFolderName,summary:aiSummary}} items={items} computed={computedLines} checks={consistencyReport.rows}
          edit={patch=>setHeader(old=>({...old,...patch}))} editLine={handleUpdateLine}
          restore={w=>{handleResetWorkspace();setHeader(w.header);setDocuments(w.docs);setLines(w.lines);setActiveFolderName(w.name);setAiSummary(w.summary);setFoundContentTypes(w.docs.filter(d=>!d.categoryUnconfirmed).map(d=>d.category))}}/>

        </div>
        {draftStatusMsg && (
          <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
            <span>{draftStatusMsg}</span>
          </div>
        )}

        <div className="tp-stage" data-decl-stage="approval" hidden={stage!=="approval"}>
        <section className="rounded-lg border border-slate-300 p-4 dark:border-slate-700">
          <h2 id="approval" className="font-semibold">Eksikler ve iç onay</h2>
          {!specialWork&&<div className="my-3 space-y-2 rounded-lg border p-3 text-sm">
          <strong>Tarife ve mevzuat dayanağı · kullanıcı teyidi</strong>
          <p>Her kalemin kodunu ve oranını işlem tarihinde geçerli cetvelle karşılaştırın. Sistem resmî alan adını ve tarih aralığını denetler. Belge içeriğini inceleyen kişi doğrular.</p>
          <a className="underline" target="_blank" rel="noreferrer" href="https://basimevi.gov.ct.tr/">Resmî Gazete</a> · <a className="underline" target="_blank" rel="noreferrer" href="https://mevzuat.gov.ct.tr/">Mevzuat</a>
          <div><a className="underline" target="_blank" rel="noreferrer" href="https://basimevi.gov.ct.tr/Portals/6/2026/97.pdf#page=77">97/2026 · Tarife cetveli</a> · Sonraki değişiklikleri ayrıca inceleyin.</div>
          <div className="max-h-36 overflow-auto">{computedLines.map(l=>{
            const match=datedRows.get(stripGtipDots(l.gtip)+'|'+(l.originRegimeOverride??header.originRegime))
            return <p key={l.id}>{l.lineNo}. {l.gtip||'Kod bekleniyor'} · {match?<a className="underline" href={match.row.source||match.edition.source} target="_blank" rel="noreferrer">{match.edition.name} · {match.edition.from} / {match.edition.until}</a>:'Tarihli sürüm eşleşmesi yok · belgeyi elle karşılaştırın'}</p>
          })}</div>
          <div className="grid gap-2 md:grid-cols-2">{(['url','article','from','until'] as const).map((key,i)=><label key={key}>{['Resmî belge URL (https, gov.ct.tr)','GTİP, sayfa ve madde','Yürürlük başlangıcı','Bitiş (varsa)'][i]}<input type={i>=2?'date':'text'} className="block w-full rounded border p-2" value={legal[key]} onChange={e=>setHeader({...header,legalCheck:{...legal,[key]:e.target.value,scope:'',reviewer:''}})}/></label>)}</div>
          <label>Tescil tarihi <input type="date" value={date} onChange={e=>handleHeaderFieldChange('declarationRegistrationDate',e.target.value)}/></label>
          {header.currency!=='TRY'&&fx(header.currency)>0&&<button className="mx-3 underline" onClick={()=>setHeader({...header,exchangeRate:fx(header.currency),exchangeRateSource:quote().source,exchangeRateDate:quote().date,exchangeRateChecked:false})}>Ortak kuru uygula · {quote().date} / {fx(header.currency)}</button>}
          <label className="block"><input type="checkbox" disabled={!sourceOk||!reviewActor||!computedLines.length} checked={sourceOk&&legal.scope===scope&&legal.reviewer===reviewActor} onChange={e=>setHeader({...header,legalCheck:{...legal,scope:e.target.checked?scope:'',reviewer:reviewActor}})}/> GTİP ve oranları bu kaynakla karşılaştırdım</label>
          </div>}
          {!specialWork&&<label className="my-2 block text-sm"><input type="checkbox" checked={checkedDraft===snapshot} disabled={!computedLines.length||!!missingDocs.length} onChange={e=>checkDraft(e.target.checked?snapshot:'')}/> Belgeleri, tüm kalemleri, GTİP kararlarını, kuru ve vergi hesabını kontrol ettim.</label>}
          {header.lawReview && <p className="text-xs">Yüklenen kayıttaki mevzuat incelemesi {header.lawReview.reviewedOn} · {header.lawReview.references.join(' · ') || 'Genel inceleme'}</p>}
          {!signedInReviewer && <label className="block text-xs">İncelemeyi kaydeden
            <input className="ml-2 rounded border px-2 py-1" maxLength={100} value={namedReviewer} onChange={(event)=>setNamedReviewer(event.target.value)} />
          </label>}
          {blockingReasons.length > 0 ? <ul className="my-2 list-disc pl-5 text-sm" aria-label="Onayı engelleyen bulgular">
            {blockingReasons.map((reason, index) => <li key={index}>{reason}</li>)}
          </ul> : <p className="my-2 text-sm">{approved ? 'Bu sürüm iç inceleme için onaylandı.' : 'Engelleyici bulgu yok. İç inceleme için onaylayabilirsiniz.'}</p>}
          <button type="button" disabled={blockingReasons.length > 0 || approved || archiving}
            className="rounded bg-blue-700 px-3 py-2 text-white disabled:opacity-50"
            onClick={approveReview}>İç onay ver</button>
        </section>
        </div>
        <div className="tp-stage" data-decl-stage="approval" hidden={stage!=="approval"}>
        {!specialWork&&<Gbs64 header={header} lines={computedLines} docs={documents} hashes={proof.ids} ready={gbsReady52} readOnly={!demo&&role!=='admin'&&role!=='editor'} jump={jump}/>}
        </div>
        <div className="tp-stage" data-decl-stage="approval" hidden={stage!=="approval"}>
        {!specialWork&&<Gbs41 rows={fields41(header,computedLines)} ok={gbsReady52}/>}
        </div>
        <div className="tp-stage" data-decl-stage="review" hidden={stage!=="review"}>
        {lawAlerts.length > 0 && <section className="rounded border border-amber-300 p-3 text-xs">
          <h2 className="font-semibold">Mevzuat değişikliği incelemesi</h2>
          <ul>{lawAlerts.map((change) => <li key={change.id}>
            <a href={change.url} target="_blank" rel="noreferrer" className="underline">{change.id} · {change.title}</a>
            {change.until && ' · Geçici son gün ' + change.until}
          </li>)}</ul>
          <p>GTİP eşleşmesi kapsam kontrolü içindir. Bu bildirim hesaplanan oranları değiştirmez.</p>
        </section>}
        </div>
        <div className="tp-stage" data-decl-stage="expert" hidden={stage!=="expert"}>
        {/* 1. Döküman Ayrıştırıcı (Fatura · Konşimento · Menşe OCR Alt Bileşeni) */}
        <TariffPlanPanel plans={plans} onSave={onSavePlan}/>
        {activePlan&&<DeclarationTariffTrace plan={activePlan} lines={computedLines}
          onFacts={(id,planFacts)=>handleUpdateLine(id,{planFacts,planFactsVersion:activePlan.id})}/>}
        <TariffEditionPanel editions={editions} onApprove={onApproveEdition} drafts={savedDrafts} items={items} lines={computedLines}/>
        <DeclarationAdvancedPanel header={header} lines={computedLines} items={items} editions={editions} archiveVersion={archiveVersion}
          onLine={handleUpdateLine}
          onApply={(id,tariffApplied,notes)=>setLines(previous=>previous.map(line=>line.id===id?{...line,tariffApplied,
            tariffNotes:[...new Map([...(line.tariffNotes??[]),...notes].map(note=>[note.level+'|'+note.reference,note])).values()].slice(0,24)}:line))}
          onBatch={(ids,patch)=>setLines(previous=>{
            const selected=new Set(ids);
            return previous.map(line=>selected.has(line.id)&&Object.entries(patch).some(([key,value])=>line[key as keyof DeclarationLineItem]!==value)?
              {...line,...patch,decision:undefined}:line);
          })}
          onJump={id=>jump('declaration-line-'+id)} />
        </div>
        <div className="tp-stage" data-decl-stage="lines" hidden={stage!=="lines"}>
        <DeclarationReviewPanel header={header} lines={computedLines} documents={documents} items={items}
          onHeader={(patch) => setHeader((previous) => ({ ...previous, ...patch }))}
          onLine={handleUpdateLine} onBulk={addBulkRows}
          onDecision={(id: string, item: TariffItem, decision: Decision) => setLines((previous) =>
            previous.map((line) => line.id === id ? { ...applyCatalogItemToLine(line, item, header), decision } : line))} />
        </div>
        <div className="tp-stage" data-decl-stage="expert" hidden={stage!=="expert"}>
        <TradeWorkflowPanel header={header} lines={computedLines} totals={totals} documents={documents} dossier={tradeDossier} approved={approved}
          onChange={(patch)=>setHeader((previous)=>({...previous,tradeWorkflow:{...previous.tradeWorkflow,...patch}}))}
          onSuggest={(lineId,code)=>handleUpdateLine(lineId,{suggestedGtip:code})}
          onDocument={(file)=>setDocuments((previous)=>previous.some((doc)=>doc.id===file.id)?previous:[...previous,file])} />
        <DeclarationGrowthPanel header={header} lines={computedLines} />
        <TradeIntakePanel onImport={(entry) => {
          if ((lines.length || documents.length || header.invoiceNumber || header.importerName) &&
              !window.confirm('Açık taslak değişecek. İnceleme talebini açmak istiyor musunuz?')) return;
          handleResetWorkspace();
          const estimate = entry.estimate;
          setTradeRequest({ id: entry.id, estimate });
          const next = { ...createInitialDeclarationHeader(), currency: estimate.currency,
            exchangeRate: estimate.currency === 'TRY' ? 1 : estimate.rate ?? 0,
            exchangeRateSource: estimate.rate ? 'Ticaret Rehberi ön hesabı · teyit gerekli' : undefined,
            domesticExpensesTry: estimate.localExpenses ?? 0,
            totalFreightAmount: estimate.freight ?? 0, totalInsuranceAmount: estimate.insurance ?? 0,
          };
          setHeader(next);
          if (estimate.mode === 'import') setLines(estimate.lines.map((line, index) => buildDeclarationLine({
            id: crypto.randomUUID(), lineNo: index + 1, rawDescription: line.description,
            hsFromInvoice: '', suggestedGtip: line.gtip, quantity: line.quantity, unit: line.unit,
            totalFob: line.amount ?? 0, grossWeightKg: 0, netWeightKg: 0, packageCount: 0, header: next, items,
            lineNote: 'Ticaret Rehberi talebi · ' + entry.id,
          })));
          setDraftStatusMsg(estimate.mode === 'import'
            ? 'Talep aktarıldı. GTİP, kur ve belge bilgilerini teyit edin, ardından firma dosyasına kaydedin.'
            : 'İşlem özeti aktarıldı. Firma adını girip ortak dosya olarak kaydedebilirsiniz.');
        }} />
        <ConsignmentWorkflowPanel header={header} lines={computedLines} hasInvoice={uploadedCategories.has('invoice')} actor={reviewActor}
          onChange={consignmentWorkflow=>setHeader(previous=>({...previous,consignmentWorkflow}))}/>
        <SharedDeclarationPanel snapshot={{
          company: header.importerName, reference: header.invoiceNumber,
          header: headerToSave, lines, assessment, tradeRequest,
          documents: [...new Set([...documents.filter(doc=>!doc.categoryUnconfirmed).map((doc) => doc.category), ...foundContentTypes])],
        }} onLoad={(shared,id) => {
          setTradeDossier(id);
          setHeader(shared.header);
          setTradeRequest(shared.tradeRequest);
          setLines(shared.lines);
          setAssessment(shared.assessment ?? emptyAssessment);
          setDocuments([]);
          setFoundContentTypes(shared.documents);
          setAiObservations([]);
          setApprovedSnapshot('');
          setActiveFolderName('');
          setAiSummary('');
        }} />
        </div>
        <div className="tp-stage" data-decl-stage="review" hidden={stage!=="review"}>
        <DeclarationEvidencePanel lines={computedLines} items={itemsByCode} context={[selectedOriginInfo.label, header.originCountry, header.importerStatus].filter(Boolean).join(' · ')}
          reviews={header.permitReviews ?? {}} onReview={(key, review) =>
            setHeader((previous) => ({ ...previous, permitReviews: { ...previous.permitReviews, [key]: review } }))} />
        {basisLine && <section className="space-y-2">
          <label className="block text-xs">Vergi dökümü için kalem
            <select className="ml-2 rounded border bg-transparent px-2 py-1" value={basisLine.id}
              onChange={(event) => setBasisLineId(event.target.value)}>
              {computedLines.map((line) => <option key={line.id} value={line.id}>{line.lineNo} · {line.gtip || 'GTİP eksik'} · {line.rawDescription}</option>)}
            </select>
          </label>
          <TaxBasisPanel input={buildTaxInputForLine(header, basisLine)} result={basisLine.calcResult}
            references={header.taxReferences?.[basisKey]}
            onReference={(id, reference) => {
              setHeader((previous) => ({ ...previous, taxReferences: { ...previous.taxReferences,
                [basisKey]: { ...previous.taxReferences?.[basisKey], [id]: reference } } }));
            }} />
        </section>}
        {computedLines.length > 0 && <TahakkukPanel totals={totals} assessment={assessment} onChange={setAssessment} />}


        {/* 2. Consistency Report (Invoice vs Packing List vs B/L) & KKTC Audit */}
        <div id="consistency66"><ConsistencyReportPanel
          report={consistencyReport}
          auditChecks={auditChecks}
          hasContent={documents.length > 0 || computedLines.length > 0}
          onScaleLineWeightsToHeader={handleScaleLineWeightsToHeader}
          onSyncHeaderWeightToLines={handleSyncHeaderWeightToLines}
          onScaleLinePackagesToHeader={handleScaleLinePackagesToHeader}
          onSyncHeaderPackagesToLines={handleSyncHeaderPackagesToLines}
          onApplyBlFreight={handleApplyBlFreight}
          onApplyEstimatedInsurance={handleApplyEstimatedInsurance}
          onOpenMissingDocsLetter={() => openLettersModal('missing_docs')}
          canScaleWeights={canScaleWeights}
          canSyncHeaderWeight={canSyncHeaderWeight}
          canScalePackages={canScalePackages}
          canSyncHeaderPackages={canSyncHeaderPackages}
          blFreightAmount={blFreightAmount}
          canAddEstimatedInsurance={canAddEstimatedInsurance}
          estimatedInsuranceAmount={estimatedInsuranceAmount}
        /></div>

        </div>
        <div className="tp-stage" data-decl-stage="header" hidden={stage!=="header"}>
        {/* 3. Declaration Header & Logistics + Tax Regime Controls */}
        <details className="tp-guide-full" open={!guided||specialWork?true:undefined}><summary>Tüm üst bilgiler, kur ve lojistik alanları</summary>
        <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <h2 id="trade-header" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Beyanname üst bilgileri, lojistik ve rejim
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Navlun, sigorta, liman gideri ve pul tutarları seçilen dağıtım anahtarına göre tüm ürün kalemlerine otomatik paylaştırılır.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleFetchLiveRates}
                disabled={isFetchingRates}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 disabled:opacity-60 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-900/50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isFetchingRates ? 'animate-spin' : ''}`} />
                <span>{isFetchingRates ? 'Kur Çekiliyor...' : 'KKTC MB Güncel Kur'}</span>
              </button>

              <button
                type="button"
                onClick={() => setImporterModalOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>Rehberden Seç / Kaydet</span>
              </button>
            </div>
          </div>

          {(liveRates || rateError) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-950/50">
              {rateError ? (
                <span className="font-medium text-rose-700 dark:text-rose-400">{rateError}</span>
              ) : liveRates ? (
                <>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Resmi Kur Kaynağı: {liveRates.source}
                    {liveRates.effectiveDate ? ` · Geçerlilik: ${liveRates.effectiveDate}` : ''}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    USD: {liveRates.rates.USD.toFixed(4)} · EUR: {liveRates.rates.EUR.toFixed(4)} · GBP:{' '}
                    {liveRates.rates.GBP.toFixed(4)} TRY
                  </span>
                </>
              ) : null}
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left Group: Parties, Invoice, Value & Weights */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">İhracatçı (Gönderen Firma)</span>
                  <input
                    type="text"
                    value={header.exporterName}
                    onChange={(e) => handleHeaderFieldChange('exporterName', e.target.value)}
                    placeholder="Örn. Anadolu Dış Ticaret A.Ş."
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">İhracatçı Ülke / Çıkış</span>
                  <input
                    type="text"
                    value={header.exporterCountry}
                    onChange={(e) => handleHeaderFieldChange('exporterCountry', e.target.value)}
                    placeholder="Örn. Türkiye / Mersin"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">KKTC İthalatçı Firma</span>
                  <input
                    type="text"
                    value={header.importerName}
                    onChange={(e) => handleHeaderFieldChange('importerName', e.target.value)}
                    placeholder="Örn. Kıbrıs Yapı Market Ltd."
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Vergi / İthalatçı Sicil No</span>
                  <input
                    type="text"
                    value={header.importerTaxNo}
                    onChange={(e) => handleHeaderFieldChange('importerTaxNo', e.target.value)}
                    placeholder="Örn. MS-123456"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Ticari Fatura No</span>
                  <input
                    type="text"
                    value={header.invoiceNumber}
                    onChange={(e) => handleHeaderFieldChange('invoiceNumber', e.target.value)}
                    placeholder="INV-2026-001"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Fatura Tarihi</span>
                  <input
                    type="text"
                    value={header.invoiceDate}
                    onChange={(e) => handleHeaderFieldChange('invoiceDate', e.target.value)}
                    placeholder="2026-05-12"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Döviz Cinsi</span>
                  <select
                    value={header.currency}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'currency',
                        e.target.value as DeclarationHeaderData['currency']
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="JPY">JPY (¥)</option>
                    <option value="TRY">TRY (₺)</option>
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Gümrük Kuru (TRY)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={header.currency === 'TRY'}
                    value={header.currency === 'TRY' ? 1 : header.exchangeRate}
                    onChange={(e) =>
                      handleHeaderFieldChange('exchangeRate', Math.max(0, Number(e.target.value) || 0))
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-sm tabular-nums text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Teslim Şekli</span>
                  <select
                    value={header.incoterm}
                    onChange={(e) => handleHeaderFieldChange('incoterm', e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">Teslim şeklini seçin</option>
                    {['FOB', 'CIF', 'CFR', 'EXW', 'FCA', 'CPT', 'CIP', 'DAP', 'DDP', 'DPU'].map((inc) => (
                      <option key={inc} value={inc}>
                        {inc}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Dağıtım Anahtarı</span>
                  <select
                    value={header.allocationMethod}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'allocationMethod',
                        e.target.value as DeclarationAllocationMethod
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="fob">FOB Değer Payı</option>
                    <option value="weight">Brüt Ağırlık Payı</option>
                  </select>
                </label>
              </div>

              <section className="space-y-2 rounded border p-3 text-xs">
                <h3 className="font-semibold">Beyan tescil tarihine göre kur</h3>
                <label>Beyan tescil tarihi <input type="date" className="rounded border p-1" disabled={historicalBusy}
                  value={header.declarationRegistrationDate || ''}
                  onChange={(event) => handleHeaderFieldChange('declarationRegistrationDate', event.target.value)} /></label>
                {header.currency !== 'TRY' && <>
                  <button type="button" className="ml-2 rounded border px-2 py-1" disabled={!header.declarationRegistrationDate || historicalBusy}
                    onClick={() => void handleFetchHistoricalRate()}>{historicalBusy ? 'Sorgulanıyor…' : 'Tarihsel KKTC kurunu getir'}</button>
                  {historicalError && <p role="alert">{historicalError}</p>}
                  {historicalQuote?.effectiveDate === header.declarationRegistrationDate && historicalQuote &&
                    <div>
                      <p>{historicalQuote.source} · {historicalQuote.effectiveDate} · 1 {header.currency} = {historicalQuote.rates[header.currency]} TRY</p>
                      <button type="button" className="rounded border px-2 py-1" onClick={() => setHeader((previous) => ({
                        ...previous, exchangeRate: historicalQuote.rates[previous.currency],
                        exchangeRateSource: historicalQuote.source, exchangeRateDate: historicalQuote.effectiveDate || undefined,
                        exchangeRateChecked: false, exchangeRateRule: undefined,
                      }))}>Bu kuru taslağa uygula</button>
                    </div>}
                  <label className="block">Uygulanan kur kuralı / belge referansı
                    <input className="ml-2 rounded border p-1" value={header.exchangeRateRule ?? ''} maxLength={160}
                      onChange={(event) => handleHeaderFieldChange('exchangeRateRule', event.target.value)} />
                  </label>
                  <label><input type="checkbox" disabled={!header.exchangeRateRule?.trim() || !header.exchangeRateDate || !(header.exchangeRate > 0)}
                    checked={header.exchangeRateChecked ?? false}
                    onChange={(event) => handleHeaderFieldChange('exchangeRateChecked', event.target.checked)} /> Kur türünü, tarihini ve varsa çapraz kur kuralını kontrol ettim</label>
                </>}
                <p>Bankanın efektif satış tablosu karşılaştırma içindir. Dosyaya uygulanacak kur türünü, çapraz dönüşümü ve rejimi tüzükten kontrol edin.</p>
                <a className="mr-3 underline" href={currencyLaw} target="_blank" rel="noreferrer">Kur uygulaması tüzüğü</a>
                <a className="underline" href={rateArchive} target="_blank" rel="noreferrer">Bankada tarih sorgula</a>
              </section>
              <div className="grid gap-3 text-xs sm:grid-cols-3">
                {header.currency !== 'TRY' && <label>Kur tarihi ve kaynak
                  <input className="block rounded border p-1" type="date" value={header.exchangeRateDate?.match(/^\d{4}-\d{2}-\d{2}$/) ? header.exchangeRateDate : ''}
                    onChange={(e) => handleHeaderFieldChange('exchangeRateDate', e.target.value)} />
                  <span>{header.exchangeRateSource || 'Kur girilmedi'} {header.exchangeRateDate}</span>
                </label>}
                <label><input type="checkbox" checked={header.invoiceIncludesFreight ?? invoiceCostFlags(header.incoterm).invoiceIncludesFreight}
                  onChange={(e) => handleHeaderFieldChange('invoiceIncludesFreight', e.target.checked)} /> Navlun faturaya dahil</label>
                <label><input type="checkbox" checked={header.invoiceIncludesInsurance ?? invoiceCostFlags(header.incoterm).invoiceIncludesInsurance}
                  onChange={(e) => handleHeaderFieldChange('invoiceIncludesInsurance', e.target.checked)} /> Sigorta faturaya dahil</label>
                <label>Navlun için ayrı TRY kuru
                  <input className="block rounded border p-1" type="number" min="0" step="any" value={header.freightRateTry ?? ''}
                    onChange={(e) => handleHeaderFieldChange('freightRateTry', e.target.value === '' ? undefined : Number(e.target.value))} />
                </label>
                <label>Sigorta için ayrı TRY kuru
                  <input className="block rounded border p-1" type="number" min="0" step="any" value={header.insuranceRateTry ?? ''}
                    onChange={(e) => handleHeaderFieldChange('insuranceRateTry', e.target.value === '' ? undefined : Number(e.target.value))} />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Toplam Navlun ({header.freightRateTry === undefined ? header.currency : "masraf dövizi"})
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={header.totalFreightAmount}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'totalFreightAmount',
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Toplam Sigorta ({header.insuranceRateTry === undefined ? header.currency : "masraf dövizi"})
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={header.totalInsuranceAmount}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'totalInsuranceAmount',
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Liman / Tahliye (TRY)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={header.domesticExpensesTry}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'domesticExpensesTry',
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Pul / Damga (TRY)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={header.stampDutyTry}
                    onChange={(e) =>
                      handleHeaderFieldChange('stampDutyTry', Math.max(0, Number(e.target.value) || 0))
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>
            </div>

            {/* Right Group: Logistics, Origin, Bank, Tax Regime */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Taşıma Modu</span>
                  <select
                    value={header.transportMode}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'transportMode',
                        e.target.value as DeclarationTransportMode
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="sea">Denizyolu (B/L)</option>
                    <option value="air">Havayolu (AWB)</option>
                    <option value="land">Karayolu / Ro-Ro (CMR)</option>
                    <option value="unknown">Belirsiz</option>
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Konşimento / AWB / CMR No</span>
                  <input
                    type="text"
                    value={header.transportDocNo}
                    onChange={(e) => handleHeaderFieldChange('transportDocNo', e.target.value)}
                    placeholder="Örn. MSCU-998811"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Ordino No</span>
                  <input
                    type="text"
                    value={header.deliveryOrderNo}
                    onChange={(e) => handleHeaderFieldChange('deliveryOrderNo', e.target.value)}
                    placeholder="Örn. ORD-2026-441"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Konteyner / Araç Plaka</span>
                  <input
                    type="text"
                    value={header.containerOrPlateNo}
                    onChange={(e) => handleHeaderFieldChange('containerOrPlateNo', e.target.value)}
                    placeholder="MSKU1234567"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Giriş Gümrük Kapısı (GBS Şube Kodu)</span>
                  <input
                    type="text"
                    list="gbs-customs-offices"
                    value={header.portOfEntry}
                    onChange={(e) => handleHeaderFieldChange('portOfEntry', e.target.value)}
                    placeholder="020000 - Gazimağusa Liman Gümrük Şube Amirliği"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <datalist id="gbs-customs-offices">
                    {GBS_CUSTOMS_OFFICES.map((o) => (
                      <option key={o.code} value={o.gbsLabel} />
                    ))}
                  </datalist>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Menşe Ülkesi</span>
                  <input
                    type="text"
                    value={header.originCountry}
                    onChange={(e) => handleHeaderFieldChange('originCountry', e.target.value)}
                    placeholder="Örn. Türkiye / Almanya / Çin"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Menşe Belge Türü</span>
                  <select
                    value={header.originDocType}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'originDocType',
                        e.target.value as DeclarationOriginDocType
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="unknown">Belirtilmedi</option>
                    <option value="mense_tr">TC Menşe Şahadetnamesi</option>
                    <option value="eur1">EUR.1 / AB Fatura Beyanı</option>
                    <option value="atr">A.TR (KKTC’de Geçersiz!)</option>
                    <option value="mense_third">Üçüncü Ülke Menşe</option>
                    <option value="none">Menşe Belgesi Yok</option>
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Dekont Tutarı</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={header.bankTransferAmount}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'bankTransferAmount',
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Üst Brüt (kg)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    value={header.declaredGrossWeightKg}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'declaredGrossWeightKg',
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Üst Net (kg)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    value={header.declaredNetWeightKg}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'declaredNetWeightKg',
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Üst Kap Adedi</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={header.declaredPackageCount}
                    onChange={(e) =>
                      handleHeaderFieldChange(
                        'declaredPackageCount',
                        Math.max(0, Math.round(Number(e.target.value) || 0))
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    KKTC Menşe Rejimi (Gümrük Resmi)
                  </span>
                  <select
                    value={header.originRegime}
                    onChange={(e) =>
                      handleHeaderFieldChange('originRegime', e.target.value as OriginRegime)
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {(Object.keys(ORIGIN_REGIME_LABELS) as OriginRegime[]).map((r) => (
                      <option key={r} value={r}>
                        {ORIGIN_REGIME_LABELS[r].label}
                      </option>
                    ))}
                  </select>
                  <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                    Belge: {selectedOriginInfo.doc}
                  </span>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    İthalatçı Statüsü & Muafiyet Ön Ayarı
                  </span>
                  <select
                    value={header.importerStatus}
                    onChange={(e) =>
                      handleHeaderFieldChange('importerStatus', e.target.value as ImporterStatus)
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {IMPORTER_STATUS_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedStatusPreset.shortDesc}
                  </span>
                </label>
              </div>
            </div>
          </div>
        </section></details>

        </div>
        <div className="tp-stage" data-decl-stage="lines" hidden={stage!=="lines"}>
        {/* 4. Multi-Line Declaration Items Table */}
        <section
          id="declaration-lines" ref={linesSectionRef}
          className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Beyanname kalemleri ({computedLines.length} Satır)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Her kalem için GTİP kodunu cetvelden doğrulayabilir, FOB/miktar/ağırlık ile Stopaj, KDV ve FİF muafiyet maddelerini satır bazında düzenleyebilirsiniz.
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddManualLine}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Satır Ekle</span>
            </button>
          </div>

          {computedLines.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Henüz beyanname kalemi yok.
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Yukarıdan evraklarınızı yükleyip &quot;Evrakları Oku ve Beyannameyi Hazırla&quot; butonuna basın veya &quot;Kalem Ekle&quot; ile manuel oluşturun.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {computedLines.map((line) => {
                const c = line.calcResult;
                return (
                  <div
                    key={line.id}
                    id={'declaration-line-'+line.id}
                    tabIndex={-1}
                    className="rounded-md border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    {/* Top Row: Line No, GTİP + Picker, Description, Quick Actions */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                          #{line.lineNo}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {line.gtip}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setPickerLineId(line.id);
                              setPickerQuery(line.rawDescription.split(' ').slice(0, 3).join(' '));
                            }}
                            className="inline-flex h-6 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Search className="h-3 w-3" />
                            <span>GTİP Değiştir</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenInExplorer(line.gtip)}
                            title="Tarife Cetvelinde Aç"
                            className="inline-flex h-6 items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] text-slate-600 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 cursor-pointer"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {line.gtip && line.confirmedGtip === line.gtip ? 'Cetvelden doğrulandı' : line.isCatalogMatched ? 'Tam kod eşleşti · onay bekliyor' : line.gtip ? 'GTİP adayı' : 'GTİP eksik'}
                          {line.hsFromInvoice ? ` · Fatura HS: ${line.hsFromInvoice}` : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSendLineToCalculator(buildTaxInputForLine(header, line))}
                          className="inline-flex h-7 items-center gap-1.5 rounded border border-blue-200 bg-blue-50 px-2.5 text-[11px] font-semibold text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-900/40 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Calculator className="h-3 w-3" />
                          <span>Hesaplayıcıda Aç</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLine(line.id)}
                          aria-label={`Kalem #${line.lineNo} sil`}
                          className="inline-flex h-7 items-center rounded border border-slate-200 bg-white px-2 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Editable Item Description & Quantities */}
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                      <label className="block text-xs sm:col-span-4">
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          Eşya Tanımı (Beyan Metni)
                        </span>
                        <input
                          type="text"
                          value={line.rawDescription}
                          onChange={(e) => handleUpdateLine(line.id, { rawDescription: e.target.value })}
                          className="mt-0.5 h-8 w-full rounded border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                        <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                          {line.matchedDescription}
                        </span>
                      </label>

                      <label className="block text-xs sm:col-span-1">
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Miktar</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.quantity}
                          onChange={(e) =>
                            handleUpdateLine(line.id, {
                              quantity: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-0.5 h-8 w-full rounded border border-slate-200 bg-white px-2 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </label>

                      <label className="block text-xs sm:col-span-1">
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Birim</span>
                        <input
                          type="text"
                          value={line.unit}
                          onChange={(e) => handleUpdateLine(line.id, { unit: e.target.value })}
                          className="mt-0.5 h-8 w-full rounded border border-slate-200 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </label>

                      <label className="block text-xs sm:col-span-2">
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          FOB ({header.currency})
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.totalFob}
                          onChange={(e) =>
                            handleUpdateLine(line.id, {
                              totalFob: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-0.5 h-8 w-full rounded border border-slate-200 bg-white px-2 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </label>

                      <label className="block text-xs sm:col-span-2">
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          Brüt / Net (kg)
                        </span>
                        <div className="mt-0.5 flex gap-1">
                          <input
                            type="number"
                            min="0"
                            step="0.001"
                            aria-label="Brüt ağırlık kg"
                            value={line.grossWeightKg}
                            onChange={(e) =>
                              handleUpdateLine(line.id, {
                                grossWeightKg: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-8 w-1/2 rounded border border-slate-200 bg-white px-2 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                          <input
                            type="number"
                            min="0"
                            step="0.001"
                            aria-label="Net ağırlık kg"
                            value={line.netWeightKg}
                            onChange={(e) =>
                              handleUpdateLine(line.id, {
                                netWeightKg: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-8 w-1/2 rounded border border-slate-200 bg-white px-2 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>
                      </label>

                      <label className="block text-xs sm:col-span-2">
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          Kap Adedi & Oranlar
                        </span>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={line.packageCount}
                            onChange={(e) =>
                              handleUpdateLine(line.id, {
                                packageCount: Math.max(0, Math.round(Number(e.target.value) || 0)),
                              })
                            }
                            className="h-8 w-16 rounded border border-slate-200 bg-white px-2 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                          <span className="font-mono text-[11px] tabular-nums text-slate-500">
                            GV {formatPct(buildTaxInputForLine(header,line).gvRate)} · FİF {formatPct(c.appliedFifRate)}
                          </span>
                        </div>
                      </label>
                    </div>

                    {/* Exemption Selectors + Tax Breakdown Strip */}
                    <div className="mt-2.5 grid grid-cols-1 gap-2.5 border-t border-slate-200 pt-2.5 sm:grid-cols-3 dark:border-slate-800">
                      <label className="block text-[11px]">
                        <span className="font-medium text-slate-600 dark:text-slate-400">
                          Stopaj Maddesi (Etkin: {formatPct(c.appliedStopajRate)})
                        </span>
                        <select
                          value={line.stopajExemptionId}
                          onChange={(e) =>
                            handleUpdateLine(line.id, { stopajExemptionId: e.target.value })
                          }
                          className="mt-0.5 h-7 w-full rounded border border-slate-200 bg-white px-2 text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          {STOPAJ_EXEMPTION_RULES.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.articleCode} · {r.shortLabel}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-[11px]">
                        <span className="font-medium text-slate-600 dark:text-slate-400">
                          KDV Maddesi (Etkin: {formatPct(c.appliedKdvRate)})
                        </span>
                        <select
                          value={line.kdvExemptionId}
                          onChange={(e) =>
                            handleUpdateLine(line.id, { kdvExemptionId: e.target.value })
                          }
                          className="mt-0.5 h-7 w-full rounded border border-slate-200 bg-white px-2 text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          {KDV_EXEMPTION_RULES.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.articleCode} · {r.shortLabel}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-[11px]">
                        <span className="font-medium text-slate-600 dark:text-slate-400">
                          FİF Maddesi (Etkin: {formatPct(c.appliedFifRate)})
                        </span>
                        <select
                          value={line.fifExemptionId}
                          onChange={(e) =>
                            handleUpdateLine(line.id, { fifExemptionId: e.target.value })
                          }
                          className="mt-0.5 h-7 w-full rounded border border-slate-200 bg-white px-2 text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          {FIF_EXEMPTION_RULES.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.articleCode} · {r.shortLabel}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {/* Calculated Row Metrics */}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-slate-200 pt-2 text-[11px] dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        <span>
                          Navlun+Sig: {formatForeign(line.allocatedFreight + line.allocatedInsurance, header.currency)}
                        </span>
                        <span>CIF: {formatTry(c.cifTry)}</span>
                        <span>GV: {formatTry(c.gvTry)}</span>
                        <span>FİF: {formatTry(c.fifTry)}</span>
                        <span>GTSF: {formatTry(c.gtsfTry)}</span>
                        <span>Bandrol: {formatTry(c.bandrolTry)}</span>
                        <span>Rıhtım: {formatTry(c.rihtimTry)}</span>
                        <span>Stopaj: {formatTry(c.stopajTry)}</span>
                        <span>KDV: {formatTry(c.kdvTry)}</span>
                      </div>

                      <div className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        Vergi: {formatTry(c.totalTaxesTry)} · Maliyet: {formatTry(c.totalCostTry)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        </div>
        <div className="tp-stage" data-decl-stage="review" hidden={stage!=="review"}>
        {/* 5. Grand Totals Tax Waterfall & Aggregated KKTC Authorities */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Tax Waterfall Summary */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 id="tax-summary" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                5. Toplam KKTC Gümrük Vergi Tahakkuk Özeti
              </h2>
              <span className="font-mono text-xs font-medium tabular-nums text-slate-500">
                Efektif Vergi Yükü: {formatPct(totals.effectiveTaxBurdenPct)}
              </span>
            </div>

            <div className="mt-3 divide-y divide-slate-100 text-sm dark:divide-slate-800/80">
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-600 dark:text-slate-400">
                  Toplam FOB ({header.currency}) + Navlun + Sigorta
                </span>
                <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                  {formatForeign(totals.totalFobForeign, header.currency)} +{' '}
                  {formatForeign(totals.totalFreightForeign + totals.totalInsuranceForeign, header.currency)} ={' '}
                  {formatForeign(totals.totalCifForeign, header.currency)}
                </span>
              </div>

              <div className="flex items-center justify-between py-2">
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  1. Toplam CIF Gümrük Kıymeti (TRY)
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalCifTry)}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  2. Gümrük Resmi (GV) <span className="ml-1 font-mono text-[10px] text-slate-400">[{GBS_TAX_CODES.gv.code}]</span>
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalGvTry)}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  3. Fiyat İstikrar Fonu (FİF) <span className="ml-1 font-mono text-[10px] text-slate-400">[{GBS_TAX_CODES.fif.code}]</span>
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalFifTry)}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  4. Gelir ve Tüketimi Sınırlama Fonu (GTSF)
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalGtsfTry)}
                </span>
              </div>

              {fundKeys671.map(key=><div key={key} className="flex items-center justify-between py-1.5 text-xs"><span className="text-slate-600 dark:text-slate-400">{fundNames671[key]}</span><span className="font-mono tabular-nums">{computedLines.length&&computedLines.every(l=>l.calcResult.funds671?.funds.some(f=>f.key===key))?formatTry(computedLines.reduce((sum,l)=>sum+(l.calcResult.funds671?.funds.find(f=>f.key===key)?.amountTry??0),0)):'Teyit bekliyor'}</span></div>)}
              <div className="flex items-center justify-between py-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  5. Bandrol Ücreti (51/2026 BRTK / Tütün-Alkol) <span className="ml-1 font-mono text-[10px] text-slate-400">[{GBS_TAX_CODES.bandrol.code}]</span>
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalBandrolTry)}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400">6. Rıhtım Resmi</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalRihtimTry)}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400">7. Liman / Tahliye Giderleri</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalDomesticTry)}
                </span>
              </div>

              <div className="flex items-center justify-between py-2 text-xs font-medium">
                <span className="text-slate-700 dark:text-slate-300">
                  8. KDV Matrahı (47/1992 Md. 20 · Stopaj Hariç)
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalKdvBaseTry)}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  9. Katma Değer Vergisi (KDV) <span className="ml-1 font-mono text-[10px] text-slate-400">[{GBS_TAX_CODES.kdv.code}]</span>
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalKdvTry)}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  10. İthalde Alınan Stopaj (24/1982 Gelir Vergisi Tevkifatı) <span className="ml-1 font-mono text-[10px] text-slate-400">[{GBS_TAX_CODES.stopaj.code}]</span>
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalStopajTry)}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400">11. Pul / Damga Resmi</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTry(totals.totalStampTry)}
                </span>
              </div>

              {totals.totalExemptionSavingsTry > 0 && (
                <div className="flex items-center justify-between py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <span>Uygulanan Muafiyetlerden Sağlanan Vergi Tasarrufu</span>
                  <span className="font-mono tabular-nums">
                    -{formatTry(totals.totalExemptionSavingsTry)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 text-sm font-bold text-slate-900 dark:text-slate-100">
                <span>TOPLAM GÜMRÜK VERGİ VE RESİMLERİ</span>
                <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                  {formatTry(totals.totalTaxesTry)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 text-base font-bold text-slate-900 dark:text-slate-100">
                <span>GENEL İTHALAT MALİYETİ (CIF + VERGİ + LİMAN)</span>
                <span className="font-mono tabular-nums">
                  {formatTry(totals.grandTotalCostTry)}
                </span>
              </div>
            </div>
          </div>

          {/* Required KKTC Ministries & Departments Across All Lines */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-slate-500" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  İlgili KKTC Bakanlık & Daire Onayları
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => openLettersModal('petition')}
                  className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                >
                  Dilekçe Hazırla
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenInPermits(
                      computedLines[0]?.gtip.slice(0, 4) || ''
                    )
                  }
                  className="text-xs font-medium text-slate-600 hover:underline dark:text-slate-400 cursor-pointer"
                >
                  İzin Rehberini Aç
                </button>
              </div>
            </div>

            {aggregatedAuthorities.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                Kalem eklendikçe ilgili KKTC bakanlık ve gümrük izin birimleri burada toplanır.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {aggregatedAuthorities.map((auth) => (
                  <div
                    key={`${auth.id}-${auth.department}`}
                    className="rounded-md border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {auth.department}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {auth.ministry}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[11px] font-semibold uppercase ${
                          auth.severity === 'kritik'
                            ? 'text-rose-600 dark:text-rose-400'
                            : auth.severity === 'uyari'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {auth.permitStage}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                      <span>İlgili Kalemler: #{auth.lineNumbers.join(', #')}</span>
                      <button
                        type="button"
                        onClick={() => onOpenInPermits(auth.department.split(' ')[0])}
                        className="font-medium text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                      >
                        Detay
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        </div>
        <div className="tp-stage" data-decl-stage="expert" hidden={stage!=="expert"}>
        {/* 5B. Origin Regime What-If Comparison (#5) */}
        {originScenarios.length > 0 && (
          <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    5B. Menşe Senaryosu Karşılaştırması (What-If Vergi Simülasyonu)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Aynı kalem ve CIF değerleri için 4 farklı KKTC menşe rejimi altında ödenecek Gümrük Resmi ve toplam vergi farkları canlı hesaplanır.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <th className="px-3 py-2.5">Menşe Rejimi &amp; Gerekli Belge</th>
                    <th className="px-3 py-2.5 text-right">Gümrük Resmi (GV)</th>
                    <th className="px-3 py-2.5 text-right">FİF + GTSF</th>
                    <th className="px-3 py-2.5 text-right">Stopaj</th>
                    <th className="px-3 py-2.5 text-right">KDV</th>
                    <th className="px-3 py-2.5 text-right">Toplam Vergi</th>
                    <th className="px-3 py-2.5 text-right">Mevcuta Göre Fark</th>
                    <th className="px-3 py-2.5 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {originScenarios.map((row) => (
                    <tr
                      key={row.regime}
                      className={
                        row.isCurrent
                          ? 'bg-blue-50/60 dark:bg-blue-950/25'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-950/40'
                      }
                    >
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {row.label}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {row.requiredOriginNote}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatTry(row.gvTry)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatTry(row.fifGtsfTry)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatTry(row.stopajTry)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatTry(row.kdvTry)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatTry(row.totalTaxesTry)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums">
                        {row.isCurrent ? (
                          <span className="text-blue-700 dark:text-blue-400">Seçili Rejim</span>
                        ) : row.savingsVsCurrentTry > 0 ? (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            -{formatTry(row.savingsVsCurrentTry)} (Tasarruf)
                          </span>
                        ) : row.savingsVsCurrentTry < 0 ? (
                          <span className="text-rose-700 dark:text-rose-400">
                            +{formatTry(Math.abs(row.savingsVsCurrentTry))}
                          </span>
                        ) : (
                          <span className="text-slate-500">0,00 ₺</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {row.isCurrent ? (
                          <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                            Aktif
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleHeaderFieldChange('originRegime', row.regime)}
                            className="inline-flex h-7 items-center rounded border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                          >
                            Bu Rejimi Uygula
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 6. Saved Declaration Drafts */}
        {savedDrafts.length > 0 && (
          <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Kayıtlı Beyanname Taslakları ({savedDrafts.length})
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {savedDrafts.map((draft) => (
                <div
                  key={draft.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-900 dark:text-slate-100">
                      {draft.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {new Date(draft.createdAt).toLocaleString('tr-TR')} · {draft.lines.length} kalem ·{' '}
                      {draft.header.currency}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {handleLoadDraft(draft);moveStage("header")}}
                      className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                    >
                      Yükle
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDraft(draft.id)}
                      aria-label="Taslağı sil"
                      className="rounded p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        </div>
        <div className="tp-stage-actions no-print">
          <button className="rounded-lg border px-4 py-3" disabled={stageIndex<=0} onClick={()=>moveStage(visibleStages[stageIndex-1][0])}>← Önceki adım</button>
          {stageIndex>=0&&stageIndex<visibleStages.length-1&&<button className="rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white" onClick={()=>moveStage(visibleStages[stageIndex+1][0])}>Sonraki: {visibleStages[stageIndex+1][1]} →</button>}
        </div>
      </div>

      {/* Inline GTİP Catalog Picker Modal */}
      {pickerLineId && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="GTİP Cetvelinden Seç"
        >
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Resmi 12 Haneli KKTC Tarife Cetvelinden GTİP Seç
              </h3>
              <button
                type="button"
                onClick={() => setPickerLineId(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-slate-200 px-5 py-3 dark:border-slate-800">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="GTİP kodu (ör. 8507, 9403) veya ürün adı yazın..."
                  className="h-9 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5 py-2 dark:divide-slate-800">
              {pickerResults.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Aramanızla eşleşen GTİP pozisyonu bulunamadı.
                </p>
              ) : (
                pickerResults.map((cand) => (
                  <button
                    key={cand.gtip}
                    type="button"
                    onClick={() => handlePickCatalogItem(cand)}
                    className="flex w-full items-start justify-between gap-4 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                        {cand.gtip}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-800 dark:text-slate-200">
                        {cand.description}
                      </div>
                    </div>
                    <div className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500">
                      GV %{cand.taxes.gvThirdCountry} · FİF %{cand.taxes.fif} · KDV %{cand.taxes.kdv}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Printable Official A4 KKTC Customs Declaration Draft Modal */}
      {printPreviewOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 p-4 print:static print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
          aria-label="Resmi KKTC Gümrük Beyannamesi Taslağı"
        >
          {/* Floating Modal Controls (hidden on print) */}
          <div className="no-print mx-auto mb-3 flex max-w-[920px] flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-white shadow-lg">
            <div className="text-xs">
              <span className="font-semibold">
                KKTC Gümrük ve Rüsumat Dairesi — İthalat Beyannamesi (SAD / Tek İdari Belge)
              </span>
              {computedLines.length === 0 && (
                <span className="ml-2 text-[11px] text-amber-300">
                  · Şablon önizlemesi (evrak klasörü yüklendiğinde kutular otomatik dolar)
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={computedLines.length === 0}
                className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-600 bg-slate-800 px-3 text-xs font-medium text-slate-100 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Excel/CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-8 items-center gap-1.5 rounded bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Yazdır / PDF Kaydet</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintPreviewOpen(false)}
                className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* A4 Printable SAD-Numbered Sheet */}
          <div className="print-only-sheet mx-auto max-w-[920px] rounded bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  KUZEY KIBRIS TÜRK CUMHURİYETİ · MALİYE BAKANLIĞI
                </div>
                <h2 className="font-display text-lg font-bold text-slate-950">
                  GÜMRÜK VE RÜSUMAT DAİRESİ — İTHALAT BEYANNAMESİ (TEK İDARİ BELGE / SAD)
                </h2>
                <div className="mt-0.5 text-[10px] text-slate-600">
                  Fasıl 313 Gümrük ve İstihsal Yasası · 47/1992 KDV · 23/1983 FİF · 24/1982 Stopaj · 51/2026 Bandrol
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 border border-slate-400 bg-slate-50 px-2.5 py-1.5 font-mono text-[10px] tabular-nums">
                <span className="font-bold text-slate-600">1. BEYAN / REJİM:</span>
                <span className="text-right font-bold">IM 4 (İthalat)</span>
                <span className="font-bold text-slate-600">3. FORMLAR:</span>
                <span className="text-right">1 / 1</span>
                <span className="font-bold text-slate-600">5. KALEM / 6. KAP:</span>
                <span className="text-right">
                  {computedLines.length} Kalem / {header.declaredPackageCount || totals.totalPackageCount} Kap
                </span>
                <span className="font-bold text-slate-600">GİRİŞ KAPISI:</span>
                <span className="text-right">{header.portOfEntry || 'Gazimağusa / Girne / Ercan'}</span>
              </div>
            </div>

            {/* SAD Boxes 2 & 8 */}
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-[11px]">
              <div className="border border-slate-400 p-2.5">
                <div className="flex items-center justify-between font-bold uppercase text-slate-600">
                  <span>2. Gönderici / İhracatçı</span>
                  <span className="font-mono text-[10px] font-normal">
                    Fatura: {header.invoiceNumber || '—'} ({header.invoiceDate || new Date().toLocaleDateString('tr-TR')})
                  </span>
                </div>
                <div className="mt-1 font-semibold text-slate-900">
                  {header.exporterName || 'Yurtdışı Gönderici / Üretici Firma Unvanı'}
                </div>
                <div className="text-slate-600">
                  15. Sevk / Çıkış Ülkesi: {header.exporterCountry || '—'}
                </div>
              </div>
              <div className="border border-slate-400 p-2.5">
                <div className="font-bold uppercase text-slate-600">8. Alıcı / İthalatçı</div>
                <div className="mt-1 font-semibold text-slate-900">
                  {header.importerName || 'KKTC Kayıtlı İthalatçı Firma / Kişi Unvanı'}
                </div>
                <div className="font-mono text-[10px] text-slate-600">
                  Sicil / Vergi No: {header.importerTaxNo || '—'} · Statü: {selectedStatusPreset.shortDesc}
                </div>
              </div>
            </div>

            {/* SAD Boxes 15, 16, 18/25, 20, 22, 24 */}
            <div className="mt-2 grid grid-cols-3 gap-2 border border-slate-400 p-2 text-[10px]">
              <div className="border-r border-slate-200 pr-2">
                <span className="block text-[9px] font-bold uppercase text-slate-500">
                  16. Menşe Ülkesi & Rejim
                </span>
                <span className="font-semibold">
                  {header.originCountry || '—'} · {selectedOriginInfo.label}
                </span>
              </div>
              <div className="border-r border-slate-200 pr-2">
                <span className="block text-[9px] font-bold uppercase text-slate-500">
                  18 / 25. Sınırda Taşıma Şekli & Taşıt
                </span>
                <span className="font-mono font-semibold">
                  {header.transportMode === 'sea'
                    ? 'Denizyolu (10)'
                    : header.transportMode === 'air'
                      ? 'Havayolu (40)'
                      : header.transportMode === 'land'
                        ? 'Karayolu (30)'
                        : 'Belirtilmedi'}{' '}
                  {header.containerOrPlateNo ? `· ${header.containerOrPlateNo}` : ''}
                </span>
              </div>
              <div>
                <span className="block text-[9px] font-bold uppercase text-slate-500">
                  20. Teslim Şekli (Incoterm)
                </span>
                <span className="font-mono font-semibold">
                  {header.incoterm} · {header.portOfEntry || 'KKTC Varış Limanı'}
                </span>
              </div>

              <div className="border-t border-r border-slate-200 pt-1.5 pr-2">
                <span className="block text-[9px] font-bold uppercase text-slate-500">
                  22. Döviz & Toplam Fatura Bedeli
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {header.currency} {totals.totalFobForeign.toFixed(2)} (Kur: {header.exchangeRate.toFixed(4)} TRY)
                </span>
              </div>
              <div className="border-t border-r border-slate-200 pt-1.5 pr-2">
                <span className="block text-[9px] font-bold uppercase text-slate-500">
                  24. Ödeme Şekli & Banka Teyidi
                </span>
                <span className="font-mono font-semibold">
                  {header.paymentMethod || 'Peşin / Mal Mukabili / Akreditif'}
                  {header.bankTransferAmount > 0
                    ? ` · ${header.bankTransferAmount.toFixed(2)} ${header.bankTransferCurrency || header.currency}`
                    : ''}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-1.5">
                <span className="block text-[9px] font-bold uppercase text-slate-500">
                  40. Özet Beyan / Konşimento & Ordino
                </span>
                <span className="font-mono font-semibold">
                  B/L: {header.transportDocNo || '—'} · Ordino: {header.deliveryOrderNo || '—'}
                </span>
              </div>
            </div>

            {/* SAD Line Items Table (Boxes 31, 32, 33, 35, 38, 46, 47) */}
            <table className="mt-2.5 w-full border-collapse border border-slate-400 text-[10px]">
              <thead>
                <tr className="bg-slate-100 text-left font-bold text-slate-800">
                  <th className="border border-slate-400 px-1.5 py-1">32. Kalem</th>
                  <th className="border border-slate-400 px-1.5 py-1">33. GTİP (12 Hane)</th>
                  <th className="border border-slate-400 px-1.5 py-1">31. Kaplar ve Eşya Tanımı</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-right">35/38. Brüt/Net kg</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-right">Miktar</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-right">46. CIF (TRY)</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-right">GV</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-right">FİF+GTSF</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-right">Bnd+Rıh</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-right">Stopaj</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-right">KDV</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-right">47. Vergi</th>
                </tr>
              </thead>
              <tbody>
                {computedLines.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="border border-slate-400 px-3 py-5 text-center text-[11px] italic text-slate-500"
                    >
                      Henüz kalem eklenmedi — sevkiyat klasörü yüklediğinizde veya &ldquo;Kalem Ekle&rdquo; butonunu kullandığınızda 31–47 no&apos;lu kalem ve vergi satırları otomatik doldurulacaktır.
                    </td>
                  </tr>
                ) : (
                  computedLines.map((line) => {
                    const c = line.calcResult;
                    return (
                      <tr key={line.id}>
                        <td className="border border-slate-400 px-1.5 py-1 font-mono tabular-nums">
                          {line.lineNo}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 font-mono whitespace-nowrap">
                          {line.gtip}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1">
                          {line.rawDescription}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
                          {line.grossWeightKg.toFixed(3)} / {line.netWeightKg.toFixed(3)}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
                          {line.quantity} {line.unit}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatTry(c.cifTry)}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatTry(c.gvTry)}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatTry(c.fifTry + c.gtsfTry)}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatTry(c.bandrolTry + c.rihtimTry)}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatTry(c.stopajTry)}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatTry(c.kdvTry)}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                          {formatTry(c.totalTaxesTry)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* SAD Boxes 44, 46/47 & 54 */}
            <div className="mt-3 grid grid-cols-2 gap-3 text-[11px]">
              <div className="border border-slate-400 p-2.5">
                <div className="flex items-center justify-between font-bold uppercase text-slate-700">
                  <span>47. Vergilerin Hesaplanması (TRY)</span>
                  <span className="font-mono text-[10px]">46. Top. CIF: {formatTry(totals.totalCifTry)}</span>
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-y-1 font-mono text-[10px] tabular-nums">
                  <span>[9000] Gümrük Resmi (GV):</span>
                  <span className="text-right">{formatTry(totals.totalGvTry)}</span>
                  <span>[9040] Fiyat İstikrar Fonu (FİF):</span>
                  <span className="text-right">{formatTry(totals.totalFifTry)}</span>
                  <span>GTSF:</span>
                  <span className="text-right">{formatTry(totals.totalGtsfTry)}</span>
                  {fundKeys671.map(key=><Fragment key={key}><span>{fundNames671[key]}:</span><span className="text-right">{computedLines.length&&computedLines.every(l=>l.calcResult.funds671?.funds.some(f=>f.key===key))?formatTry(computedLines.reduce((sum,l)=>sum+(l.calcResult.funds671?.funds.find(f=>f.key===key)?.amountTry??0),0)):'Teyit bekliyor'}</span></Fragment>)}
                  <span>[9726] Bandrol (51/2026 BRTK):</span>
                  <span className="text-right">{formatTry(totals.totalBandrolTry)}</span>
                  <span>Rıhtım Resmi:</span>
                  <span className="text-right">{formatTry(totals.totalRihtimTry)}</span>
                  <span>[9186] İthalde Stopaj (24/1982):</span>
                  <span className="text-right">{formatTry(totals.totalStopajTry)}</span>
                  <span>[9015] Katma Değer Vergisi (KDV):</span>
                  <span className="text-right">{formatTry(totals.totalKdvTry)}</span>
                  <span>Pul / Damga Resmi:</span>
                  <span className="text-right">{formatTry(totals.totalStampTry)}</span>
                  <span className="border-t border-slate-300 pt-1 font-bold">TOPLAM VERGİ:</span>
                  <span className="border-t border-slate-300 pt-1 text-right font-bold">
                    {formatTry(totals.totalTaxesTry)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between border border-slate-400 p-2.5">
                <div>
                  <div className="font-bold uppercase text-slate-700">
                    44. Ek Bilgiler, Sunulan Belgeler & Ön İzinler
                  </div>
                  <div className="mt-1 text-[10px] text-slate-700">
                    <div className="font-medium text-slate-800">
                      Ekli Evraklar (GBS Kodlu):{' '}
                      {uploadedCategories.size > 0
                        ? DECLARATION_DOC_CATEGORIES.filter((c) => uploadedCategories.has(c.id))
                            .map((c) => `${c.shortLabel}${c.gbsDocCode ? ` (${c.gbsDocCode})` : ''}`)
                            .join(', ')
                        : 'Fatura (BLG0022), Çeki Listesi (BLGRK12), Konşimento (BLGRK02), Ordino (BLG0067), Menşe (BLG0001)'}
                    </div>
                    {aggregatedAuthorities.slice(0, 4).map((a) => (
                      <div key={a.department} className="mt-0.5">
                        • {a.department} ({a.permitStage})
                      </div>
                    ))}
                    {auditCounts.kritik > 0 && (
                      <div className="pt-1 font-semibold text-rose-700">
                        Dikkat: Tam Denetimde {auditCounts.kritik} adet kritik bulgu mevcuttur.
                      </div>
                    )}
                  </div>
                </div>
                <div className="mt-4 border-t border-slate-300 pt-2 text-[10px] text-slate-600">
                  <div>54. Yer ve Tarih · Beyan Sahibi / Gümrük Müşaviri İmza & Mühür:</div>
                  <div className="mt-5 text-slate-400">______________________________</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* #7 Importer Company Directory Modal */}
      <ImporterDirectoryModal
        isOpen={importerModalOpen}
        onClose={() => setImporterModalOpen(false)}
        currentHeader={{
          importerName: header.importerName,
          importerTaxNo: header.importerTaxNo,
          importerStatus: header.importerStatus,
          portOfEntry: header.portOfEntry,
        }}
        onSelectProfile={handleSelectImporterProfile}
      />

      {/* #8 Official Petition & Missing Document Request Letter Modal */}
      <DocumentLettersModal
        isOpen={lettersModalOpen}
        onClose={() => setLettersModalOpen(false)}
        initialTab={lettersInitialTab}
        header={header}
        lines={computedLines}
        authorities={aggregatedAuthorities}
        consistencyReport={consistencyReport}
        auditChecks={auditChecks}
        uploadedCategories={uploadedCategories}
      />
    </div>
  );
}
