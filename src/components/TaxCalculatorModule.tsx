import {age76,coverageRow76,motorVehicle76} from '../utils/customs76'
import {levyKeys,missingLevyMeasurement} from '../utils/tariffEdition'
import {resolvedEditionRows,type Edition} from '../utils/tariffEdition'
import {fundKeys671,fundNames671} from '../utils/funds671'
import {demo} from '../utils/cloud'
import {fx,quote} from '../Control';import {estimate} from '../utils/taxCalculator';
import { TaxBasisPanel } from './TaxBasisPanel';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgePercent,
  Building2,
  Car,
  CheckCircle2,
  Download,
  Info,
  RotateCcw,
  Save,
  Scale,
} from 'lucide-react';
import {
  detectStatutoryItemExemptions,
  FIF_EXEMPTION_RULES,
  IMPORTER_STATUS_PRESETS,
  KDV_EXEMPTION_RULES,
  STOPAJ_EXEMPTION_RULES,
} from '../data/kktcExemptions';
import {
  CalculationHistoryEntry,
  ImporterStatus,
  OriginRegime,
  TariffItem,
  TaxCalculationInput,
} from '../types/tariff';
import { downloadTextFile } from '../utils/csvHelper';
import { getItemAuthorities } from '../utils/kktcTariffRules';
import { normalizeTr, stripGtipDots } from '../utils/searchEngine';
import {
  calculateImportTaxes,
  formatForeign,
  formatPct,
  formatTry,
  getOriginRegimeRates,
  ORIGIN_REGIME_LABELS,
} from '../utils/taxCalculator';

interface TaxCalculatorModuleProps {
  items: TariffItem[];
  editions?:Edition[];
  activeItem: TariffItem | null;
  loadedHistoryInput?: TaxCalculationInput | null;
  onSaveCalculation: (entry: CalculationHistoryEntry) => void;
  onOpenInPermits?: (query: string) => void;
}

interface VehicleProfile {
  id: string;
  label: string;
  gtip: string;
  description: string;
}

const KKTC_VEHICLE_PROFILES: VehicleProfile[] = [
  {
    id: 'under_1000',
    label: '≤ 1000 cc Binek',
    gtip: '8703.21.10.00.00',
    description: 'Binek otomobili (1000 cm³ ve altı, sağ direksiyon)',
  },
  {
    id: '1001_1600',
    label: '1001–1600 cc Binek',
    gtip: '8703.23.19.11.00',
    description: 'Binek otomobilleri (benzinli/dizel, 1001–1600 cm³, sağ direksiyon)',
  },
  {
    id: '1601_2000',
    label: '1601–2000 cc Binek',
    gtip: '8703.23.19.20.00',
    description: 'Binek otomobilleri (1601–2000 cm³, sağ direksiyon)',
  },
  {
    id: '2001_2500',
    label: '2001–2500 cc Binek',
    gtip: '8703.23.90.00.00',
    description: 'Binek otomobilleri (2001–2500 cm³, sağ direksiyon)',
  },
  {
    id: 'over_2500',
    label: '> 2500 cc Lüks / SUV',
    gtip: '8703.24.10.00.00',
    description: 'Binek otomobilleri ve SUV (2500 cm³ üzeri, sağ direksiyon)',
  },
  {
    id: 'bev_ev',
    label: 'Tam Elektrikli (BEV)',
    gtip: '8703.80.10.00.00',
    description: 'Sadece elektrik motorlu binek otomobil (KKTC çevreci teşvik)',
  },
  {
    id: 'hybrid',
    label: 'Hibrit (HEV / PHEV)',
    gtip: '8703.40.10.00.00',
    description: 'Benzin + elektrik hibrit binek otomobil (sağ direksiyon)',
  },
  {
    id: 'commercial_van',
    label: 'Ticari Kamyonet / Pick-up',
    gtip: '8704.21.91.00.00',
    description: 'Eşya taşımaya mahsus hafif ticari kamyonet / panelvan (≤ 5 ton)',
  },
  {
    id: 'motorcycle',
    label: 'Motosiklet / Scooter',
    gtip: '8711.20.92.00.00',
    description: 'İçten yanmalı motorlu motosiklet / scooter (50–250 cc)',
  },
];



export function TaxCalculatorModule({
  items,
  editions=[],
  activeItem,
  loadedHistoryInput,
  onSaveCalculation,
  onOpenInPermits,
}: TaxCalculatorModuleProps) {
  const [selectedGtip, setSelectedGtip] = useState(
    activeItem?.gtip ?? items[0]?.gtip ?? '8703.23.19.11.00'
  );
  const [customDesc, setCustomDesc] = useState(
    activeItem?.description ?? items[0]?.description ?? ''
  );
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY'>('GBP');
  const [exchangeRate, setExchangeRate] = useState<number>(fx(currency));
  const [quoteStatus, setQuoteStatus] = useState('');
  const [fetchingQuote, setFetchingQuote] = useState(false);
  async function fetchExchangeRate() {
    setFetchingQuote(true);
    try {
      const response = await fetch('/api/rates/kktc-mb');
      const data = await response.json();
      if (!response.ok || !data.effectiveDate || !(data.rates?.[currency] > 0)) {
        throw new Error(data.error || 'Kur alınamadı.');
      }
      if (data.fallback) {
        setQuoteStatus(data.source + ' · ' + data.effectiveDate + ' · Alternatif kur: ' + data.rates[currency] + '. Kullanacaksanız elle girin.');
        return;
      }
      setExchangeRate(data.rates[currency]);
      setQuoteStatus(data.source + ' · ' + data.effectiveDate);
    } catch (error) {
      setQuoteStatus(error instanceof Error ? error.message : 'Kur alınamadı.');
    } finally {
      setFetchingQuote(false);
    }
  }
  const [fobAmount, setFobAmount] = useState<number>(demo?(12000):0);
  const [freightAmount, setFreightAmount] = useState<number>(demo?(950):0);
  const [insuranceAmount, setInsuranceAmount] = useState<number>(demo?(150):0);
  const [quantity, setQuantity] = useState<number>(1);
  const [unit, setUnit] = useState<string>(activeItem?.unit ?? 'Adet');
  const [originRegime, setOriginRegime] = useState<OriginRegime>('tr_origin');
  const [importerStatus, setImporterStatus] = useState<ImporterStatus>('commercial');
  const [stopajExemptionId, setStopajExemptionId] = useState<string>('stopaj_standard');
  const [kdvExemptionId, setKdvExemptionId] = useState<string>('kdv_tariff');
  const [fifExemptionId, setFifExemptionId] = useState<string>('fif_tariff');
  const [domesticExpensesTry, setDomesticExpensesTry] = useState<number>(6500);
  const [stampDutyTry, setStampDutyTry] = useState<number>(480);

  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [showVehiclePanel, setShowVehiclePanel] = useState<boolean>(
    stripGtipDots(activeItem?.gtip ?? '').startsWith('87')
  );
  const [activeVehicleProfileId, setActiveVehicleProfileId] = useState<string | null>(null);
  const [firstRegistration,setFirstRegistration]=useState(''),[arrival,setArrival]=useState(''),[vehicleClass,setVehicleClass]=useState(''),[vehicleRegime,setVehicleRegime]=useState('normal'),[vehicleDated,setVehicleDated]=useState('');
  const [steeringSide, setSteeringSide] = useState<'rhd' | 'lhd'>('rhd');

  const isVehicleGtip = useMemo(() => {
    const raw = stripGtipDots(selectedGtip);
    return raw.startsWith('87') && !raw.startsWith('8708') && !raw.startsWith('8712');
  }, [selectedGtip]);

  const activeVehicleProfile = useMemo(
    () => KKTC_VEHICLE_PROFILES.find((p) => p.id === activeVehicleProfileId) ?? null,
    [activeVehicleProfileId]
  );

  const vehicleAgeStatus=age76(firstRegistration,arrival,Number(vehicleClass));
  const matchedItem = useMemo(() => {
    const raw = stripGtipDots(selectedGtip);
    return (
      items.find((i) => i.gtip === selectedGtip || (raw.length === 12 && i.rawCode === raw)) ??
      null
    );
  }, [items, selectedGtip]);

  const dropdownItems = useMemo(() => {
    const q = catalogSearch.trim();
    const numericQ = stripGtipDots(q);
    const normQ = normalizeTr(q);
    const tokens = normQ ? normQ.split(' ').filter((t) => t.length >= 2) : [];

    let list: TariffItem[];
    if (!q) {
      list = items.slice(0, 120);
    } else {
      list = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        let match = false;
        if (numericQ.length >= 2 && it.rawCode.includes(numericQ)) {
          match = true;
        } else if (tokens.length > 0) {
          const hay = normalizeTr(`${it.headingTitle} ${it.description}`);
          match = tokens.every((t) => hay.includes(t));
        }
        if (match) {
          list.push(it);
          if (list.length >= 120) break;
        }
      }
    }

    if (matchedItem && !list.some((it) => it.gtip === matchedItem.gtip)) {
      list = [matchedItem, ...list];
    }
    return list.sort((a, b) => (a.rawCode < b.rawCode ? -1 : a.rawCode > b.rawCode ? 1 : 0));
  }, [items, catalogSearch, matchedItem]);

  const initialRates = getOriginRegimeRates(matchedItem, originRegime);
  const [gvRate, setGvRate] = useState<number>(initialRates.gvRate);
  const [fifRate, setFifRate] = useState<number>(initialRates.fifRate);
  const [fifPerUnitTry, setFifPerUnitTry] = useState<number>(initialRates.fifPerUnitTry);
  const [gtsfRate, setGtsfRate] = useState<number>(initialRates.gtsfRate);
  const [bandrolRate, setBandrolRate] = useState<number>(initialRates.bandrolRate);
  const [rihtimRate, setRihtimRate] = useState<number>(initialRates.rihtimRate);
  const [stopajRate, setStopajRate] = useState<number>(initialRates.stopajRate);
  const [kdvRate, setKdvRate] = useState<number>(initialRates.kdvRate);
  const [savedNotice, setSavedNotice] = useState(false);
  const [fundDate,setFundDate]=useState(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia'}).format(new Date()));
  const [fundInvoice,setFundInvoice]=useState<number|undefined>();
  const [fundNet,setFundNet]=useState<number|undefined>();
  const [fundGross,setFundGross]=useState<number|undefined>();
  const [applyFunds,setApplyFunds]=useState(false);
  const fundMatch=useMemo(()=>resolvedEditionRows(editions,fundDate).get(stripGtipDots(selectedGtip)+'|'+originRegime),[editions,fundDate,selectedGtip,originRegime]);

  const getBaseRatesSnapshot = (regime: OriginRegime) => {
    if (matchedItem) {
      return getOriginRegimeRates(matchedItem, regime);
    }
    return {
      gvRate,
      fifRate,
      fifPerUnitTry,
      gtsfRate,
      bandrolRate,
      rihtimRate,
      stopajRate,
      kdvRate,
    };
  };

  const applyPresetOnBaseRates = (
    base: ReturnType<typeof getOriginRegimeRates>,
    preset: (typeof IMPORTER_STATUS_PRESETS)[number]
  ) => {
    setGvRate(preset.zeroGv ? 0 : base.gvRate);
    setFifRate(base.fifRate);
    setFifPerUnitTry(base.fifPerUnitTry);
    setGtsfRate(preset.zeroGtsf ? 0 : base.gtsfRate);
    setBandrolRate(preset.zeroBandrol ? 0 : base.bandrolRate);
    setRihtimRate(preset.zeroRihtim ? 0 : base.rihtimRate);
    setStopajRate(base.stopajRate);
    setKdvRate(base.kdvRate);
  };

  const applyVehicleProfile = (profile: VehicleProfile, regimeOverride?: OriginRegime) => {
    const regime=regimeOverride??originRegime, item=items.find(i=>i.rawCode===stripGtipDots(profile.gtip));
    if(!item){setQuoteStatus('Segmentin örnek kodu cetvelde bulunamadı. GTİP aramasını kullanın.');return}
    setActiveVehicleProfileId(profile.id);setShowVehiclePanel(true);setSelectedGtip(item.gtip);setCustomDesc(item.description);setUnit(item.unit);setQuantity(1);setVehicleDated('');setApplyFunds(false);
    applyPresetOnBaseRates(getOriginRegimeRates(item,regime),IMPORTER_STATUS_PRESETS[0]);
    setQuoteStatus('Yalnız GTİP adayı ve mevcut cetvel ön hesabı; eski araç oranları devre dışı.');
  };

  const handleToggleVehicleMode = () => {
    if (!showVehiclePanel) {
      setShowVehiclePanel(true);

    } else {
      setShowVehiclePanel(false);
    }
  };

  useEffect(() => {
    if (!activeItem) return;
    setVehicleDated('');setApplyFunds(false);
    setActiveVehicleProfileId(null);
    setSelectedGtip(activeItem.gtip);
    setCustomDesc(activeItem.description);
    setUnit(activeItem.unit);
    if (stripGtipDots(activeItem.gtip).startsWith('87')) {
      setShowVehiclePanel(true);
    }
    const rates = getOriginRegimeRates(activeItem, originRegime);
    const currentPreset =
      IMPORTER_STATUS_PRESETS.find((p) => p.id === importerStatus) ?? IMPORTER_STATUS_PRESETS[0];
    applyPresetOnBaseRates(rates, currentPreset);
  }, [activeItem]);

  useEffect(() => {
    if (!loadedHistoryInput) return;
    setVehicleDated('');
    setActiveVehicleProfileId(null);
    setApplyFunds(false);
    setSelectedGtip(loadedHistoryInput.gtip);
    setCustomDesc(loadedHistoryInput.description);
    setCurrency(loadedHistoryInput.currency);
    setExchangeRate(loadedHistoryInput.currency === 'TRY' ? 1 : loadedHistoryInput.exchangeRate);
    setFobAmount(loadedHistoryInput.fobAmount);
    setFreightAmount(loadedHistoryInput.freightAmount);
    setInsuranceAmount(loadedHistoryInput.insuranceAmount);
    setQuantity(loadedHistoryInput.quantity > 0 ? loadedHistoryInput.quantity : 1);
    setUnit(loadedHistoryInput.unit);
    setOriginRegime(loadedHistoryInput.originRegime);
    const loadedPreset =
      IMPORTER_STATUS_PRESETS.find((p) => p.id === loadedHistoryInput.importerStatus) ??
      IMPORTER_STATUS_PRESETS[0];
    setImporterStatus(loadedPreset.id);
    setStopajExemptionId(loadedHistoryInput.stopajExemptionId ?? loadedPreset.stopajExemptionId);
    setKdvExemptionId(loadedHistoryInput.kdvExemptionId ?? loadedPreset.kdvExemptionId);
    setFifExemptionId(loadedHistoryInput.fifExemptionId ?? loadedPreset.fifExemptionId);
    setDomesticExpensesTry(loadedHistoryInput.domesticExpensesTry);
    setStampDutyTry(loadedHistoryInput.stampDutyTry);
    setGvRate(loadedHistoryInput.gvRate);
    setFifRate(loadedHistoryInput.fifRate);
    setFifPerUnitTry(loadedHistoryInput.fifPerUnitTry);
    setGtsfRate(loadedHistoryInput.gtsfRate);
    setBandrolRate(loadedHistoryInput.bandrolRate ?? 0);
    setRihtimRate(loadedHistoryInput.rihtimRate);
    setStopajRate(loadedHistoryInput.stopajRate);
    setKdvRate(loadedHistoryInput.kdvRate);
    if (stripGtipDots(loadedHistoryInput.gtip).startsWith('87')) {
      setShowVehiclePanel(true);
    }
  }, [loadedHistoryInput]);

  const handleSelectCatalogGtip = (gtip: string) => {
    setVehicleDated('');setApplyFunds(false);
    setActiveVehicleProfileId(null);
    setSelectedGtip(gtip);
    if (stripGtipDots(gtip).startsWith('87')) {
      setShowVehiclePanel(true);
    }
    const found = items.find((i) => i.gtip === gtip) ?? null;
    if (found) {
      setCustomDesc(found.description);
      setUnit(found.unit);
      const rates = getOriginRegimeRates(found, originRegime);
      const currentPreset =
        IMPORTER_STATUS_PRESETS.find((p) => p.id === importerStatus) ?? IMPORTER_STATUS_PRESETS[0];
      applyPresetOnBaseRates(rates, currentPreset);
    }
  };

  const handleOriginChange = (regime: OriginRegime) => {
    setVehicleDated('');setApplyFunds(false);
    setOriginRegime(regime);
    const currentPreset =
      IMPORTER_STATUS_PRESETS.find((p) => p.id === importerStatus) ?? IMPORTER_STATUS_PRESETS[0];
    if (activeVehicleProfile) {
      applyVehicleProfile(activeVehicleProfile, regime);
      return;
    }
    if (matchedItem) {
      const rates = getOriginRegimeRates(matchedItem, regime);
      applyPresetOnBaseRates(rates, currentPreset);
    }
  };

  const handleCurrencyChange = (nextCur: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY') => {
    setCurrency(nextCur);
    setExchangeRate(fx(nextCur));
    setQuoteStatus('');
  };

  const handleImporterStatusChange = (nextStatus: ImporterStatus) => {
    const preset =
      IMPORTER_STATUS_PRESETS.find((p) => p.id === nextStatus) ?? IMPORTER_STATUS_PRESETS[0];
    setImporterStatus(nextStatus);
    setStopajExemptionId(preset.stopajExemptionId);
    setKdvExemptionId(preset.kdvExemptionId);
    setFifExemptionId(preset.fifExemptionId);

    const base = getBaseRatesSnapshot(originRegime);
    applyPresetOnBaseRates(base, preset);
  };

  const activeStatusPreset = useMemo(
    () => IMPORTER_STATUS_PRESETS.find((p) => p.id === importerStatus) ?? IMPORTER_STATUS_PRESETS[0],
    [importerStatus]
  );

  const activeStopajRule = useMemo(
    () => STOPAJ_EXEMPTION_RULES.find((r) => r.id === stopajExemptionId) ?? STOPAJ_EXEMPTION_RULES[0],
    [stopajExemptionId]
  );

  const activeKdvRule = useMemo(
    () => KDV_EXEMPTION_RULES.find((r) => r.id === kdvExemptionId) ?? KDV_EXEMPTION_RULES[0],
    [kdvExemptionId]
  );

  const activeFifRule = useMemo(
    () => FIF_EXEMPTION_RULES.find((r) => r.id === fifExemptionId) ?? FIF_EXEMPTION_RULES[0],
    [fifExemptionId]
  );

  const statutoryExemptions = useMemo(() => {
    const raw = stripGtipDots(selectedGtip).padEnd(12, '0');
    return detectStatutoryItemExemptions(
      raw,
      raw.slice(0, 2),
      raw.slice(0, 4),
      customDesc.toLowerCase(),
      { fif: fifRate, stopaj: stopajRate, kdv: kdvRate }
    );
  }, [selectedGtip, customDesc, fifRate, stopajRate, kdvRate]);

  const handleApplyStatutorySuggestions = () => {
    statutoryExemptions.forEach((ex) => {
      if (!ex.suggestedRuleId) return;
      if (ex.tax === 'Stopaj') setStopajExemptionId(ex.suggestedRuleId);
      if (ex.tax === 'KDV') setKdvExemptionId(ex.suggestedRuleId);
      if (ex.tax === 'FİF') setFifExemptionId(ex.suggestedRuleId);
    });
  };

  const activeAuthorities = useMemo(() => {
    if (matchedItem) return getItemAuthorities(matchedItem);
    const raw = stripGtipDots(selectedGtip).padEnd(12, '0');
    return getItemAuthorities({
      rawCode: raw,
      chapterCode: raw.slice(0, 2),
      headingCode: raw.slice(0, 4),
      taxes: {
        gvThirdCountry: gvRate,
        gvTR: 0,
        gvEU: 0,
        gvSTA: 0,
        fif: fifRate,
        gtsf: gtsfRate,
        bandrol: bandrolRate,
        rihtim: rihtimRate,
        stopaj: stopajRate,
        kdv: kdvRate,
      },
    });
  }, [
    matchedItem,
    selectedGtip,
    gvRate,
    fifRate,
    gtsfRate,
    bandrolRate,
    rihtimRate,
    stopajRate,
    kdvRate,
  ]);

  const vehicleCoverage=coverageRow76(fundMatch,fundDate);
  const vehicleKey=JSON.stringify([fundMatch?.edition.id,selectedGtip,originRegime,fundDate]);
  const vehicleApplied=vehicleDated===vehicleKey&&!!fundMatch&&!vehicleCoverage.issues.length;
  const applyVehicleDated=()=>{
    if(!fundMatch||vehicleCoverage.issues.length)return;
    const r=fundMatch.row.rates;
    applyPresetOnBaseRates({gvRate:r.gv!,fifRate:r.fif!,fifPerUnitTry:0,gtsfRate:r.gtsf!,bandrolRate:r.bandrol!,rihtimRate:r.rihtim!,stopajRate:r.stopaj!,kdvRate:r.kdv!},IMPORTER_STATUS_PRESETS[0]);
    setImporterStatus(IMPORTER_STATUS_PRESETS[0].id);setStopajExemptionId(IMPORTER_STATUS_PRESETS[0].stopajExemptionId);setKdvExemptionId(IMPORTER_STATUS_PRESETS[0].kdvExemptionId);setFifExemptionId(IMPORTER_STATUS_PRESETS[0].fifExemptionId);
    setApplyFunds(true);setVehicleDated(vehicleKey);
  };
  const calcInput: TaxCalculationInput = {
    ...(motorVehicle76(selectedGtip)&&vehicleApplied?{levyRules:fundMatch!.row.rules}:{}),
    ...(applyFunds&&fundMatch?.row.fundRules?{fundRules:fundMatch.row.fundRules,fundDate,invoiceTry:fundInvoice,netWeightKg:fundNet,grossWeightKg:fundGross}:{}),
    gtip: selectedGtip,
    description: customDesc,
    currency,
    exchangeRate,
    fobAmount,
    freightAmount,
    insuranceAmount,
    quantity,
    unit,
    originRegime,
    importerStatus,
    stopajExemptionId,
    kdvExemptionId,
    fifExemptionId,
    domesticExpensesTry,
    stampDutyTry,
    gvRate,
    fifRate,
    fifPerUnitTry,
    gtsfRate,
    bandrolRate,
    rihtimRate,
    stopajRate,
    kdvRate,
  };

  const result = useMemo(() => calculateImportTaxes(calcInput), [
    applyFunds,fundMatch,fundDate,fundInvoice,fundNet,fundGross,vehicleApplied,
    selectedGtip,
    customDesc,
    currency,
    exchangeRate,
    fobAmount,
    freightAmount,
    insuranceAmount,
    quantity,
    unit,
    originRegime,
    importerStatus,
    stopajExemptionId,
    kdvExemptionId,
    fifExemptionId,
    domesticExpensesTry,
    stampDutyTry,
    gvRate,
    fifRate,
    fifPerUnitTry,
    gtsfRate,
    bandrolRate,
    rihtimRate,
    stopajRate,
    kdvRate,
  ]);

  const baseValues={gv:gvRate,fif:fifRate,gtsf:gtsfRate,bandrol:bandrolRate,rihtim:rihtimRate,stopaj:stopajRate,kdv:kdvRate};
  const vehicleVerified=vehicleApplied&&applyFunds&&fundMatch&&vehicleRegime==='normal'&&stopajExemptionId===IMPORTER_STATUS_PRESETS[0].stopajExemptionId&&kdvExemptionId===IMPORTER_STATUS_PRESETS[0].kdvExemptionId&&fifExemptionId===IMPORTER_STATUS_PRESETS[0].fifExemptionId&&levyKeys.every(k=>baseValues[k]===fundMatch.row.rates[k])&&fifPerUnitTry===0&&fundMatch.row.rules.every(r=>!missingLevyMeasurement(r,calcInput))&&result.funds671?.funds.length===3&&!result.funds671.issues.length;
  const handleSave = () => {
    if(motorVehicle76(selectedGtip)&&!vehicleVerified){setQuoteStatus('Araç ön hesabı: onaylı tarihli cetvel, üç fon ve ölçüler tamamlanmadan arşive kaydedilemez.');return;}
    if (currency !== 'TRY' && !(exchangeRate > 0)) {
      setQuoteStatus('Hesabı kaydetmek için geçerli bir kur girin.');
      return;
    }
    const entry: CalculationHistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      input: calcInput,
      result,
    };
    onSaveCalculation(entry);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleExportCsv = () => {
    const lines = [
      ['Kalem', 'Açıklama / Yasal Madde', 'Tutar (TRY)'],
      ['GTİP', selectedGtip, ''],
      ['Hesap durumu', 'Ön hesap · hukuki tahakkuk değildir', ''],
      ...(motorVehicle76(selectedGtip)?[['Araç cetveli',vehicleVerified?fundMatch!.edition.name:'Teyit bekliyor','']]:[]),
      ['Menşe Rejimi', ORIGIN_REGIME_LABELS[originRegime].label, ''],
      ['İthalatçı Rejimi', activeStatusPreset.label, ''],
      ['CIF Gümrük Kıymeti', `${result.cifForeign.toFixed(2)} ${currency}`, result.cifTry.toFixed(2)],
      [`Gümrük Resmi (${formatPct(gvRate)})`, '', result.gvTry.toFixed(2)],
      [
        `Fiyat İstikrar Fonu (${formatPct(result.appliedFifRate)})`,
        `${activeFifRule.articleCode} · ${activeFifRule.shortLabel}`,
        result.fifTry.toFixed(2),
      ],
      [`GTSF / Ek Fon (${formatPct(gtsfRate)})`, '', result.gtsfTry.toFixed(2)],
      [`Bandrol Ücreti (${formatPct(bandrolRate)})`, '51/2026 BRTK', result.bandrolTry.toFixed(2)],
      [`Rıhtım Resmi (${formatPct(rihtimRate)})`, '', result.rihtimTry.toFixed(2)],
      ...fundKeys671.map(key=>{const f=result.funds671?.funds.find(f=>f.key===key);return [fundNames671[key],f?f.article:'Teyit bekliyor',f?f.amountTry.toFixed(2):''];}),
      ['Liman / Yurt İçi Giderler', 'KDV Matrahına Dahil', result.domesticExpensesTry.toFixed(2)],
      [
        `KKTC KDV (${formatPct(result.appliedKdvRate)})`,
        `${activeKdvRule.articleCode} · Matrah: ${result.kdvBaseTry.toFixed(2)}`,
        result.kdvTry.toFixed(2),
      ],
      [
        `İthalde Stopaj (${formatPct(result.appliedStopajRate)})`,
        `${activeStopajRule.articleCode} · Peşin Gelir Vergisi (KDV Matrahı Dışı)`,
        result.stopajTry.toFixed(2),
      ],
      ['Pul / Damga Harcı', '', result.stampDutyTry.toFixed(2)],
      ['Muafiyet ile Sağlanan Tasarruf', 'FİF + Stopaj + KDV', result.totalExemptionSavingsTry.toFixed(2)],
      ['Toplam Vergi ve Fon Yükü', '', result.totalTaxesTry.toFixed(2)],
      ['Genel İthalat Maliyeti', '', result.totalCostTry.toFixed(2)],
      [`Birim Maliyet (${quantity} ${unit})`, '', result.unitCostTry.toFixed(2)],
    ];
    const csv = lines.map((r) => r.map((c) => `"${c}"`).join(';')).join('\n');
    downloadTextFile(`kktc_vergi_hesabi_${selectedGtip.replace(/\./g, '')}.csv`, csv);
  };

  const handleResetRates = () => {
    const standardPreset = IMPORTER_STATUS_PRESETS[0];
    setImporterStatus(standardPreset.id);
    setStopajExemptionId(standardPreset.stopajExemptionId);
    setKdvExemptionId(standardPreset.kdvExemptionId);
    setFifExemptionId(standardPreset.fifExemptionId);

    if (matchedItem) {
      const rates = getOriginRegimeRates(matchedItem, originRegime);
      applyPresetOnBaseRates(rates, standardPreset);
    }
  };

  const parseNonNeg = (raw: string) => {
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  };
  const parseMinOne = (raw: string) => {
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(1, n) : 1;
  };

  const cifShare = result.totalCostTry > 0 ? (result.cifTry / result.totalCostTry) * 100 : 0;
  const taxShare = result.totalCostTry > 0 ? (result.totalTaxesTry / result.totalCostTry) * 100 : 0;
  const expShare =
    result.totalCostTry > 0 ? (result.domesticExpensesTry / result.totalCostTry) * 100 : 0;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
      <TaxBasisPanel input={calcInput} result={result} />
      <details className="my-3 rounded-lg border p-3"><summary className="cursor-pointer font-semibold">V67.1 · Üç ek fon (tarihli cetvel)</summary>
      <p className="my-2 text-sm">Tarihli ve onaylı kural varsa ön hesaba ekleyin. Fatura TL tutarını (FOB değilse de özgün fatura bedeli), gerekli kg/litre/adet ölçüsünü ve KDV dayanağını teyit edin. Eksik/uyumsuz kural sıfır sayılmaz.</p>
      <div className="flex flex-wrap items-end gap-3 text-sm">
      <label>Tescil tarihi<input className="block rounded border bg-transparent p-1" type="date" value={fundDate} onChange={e=>{setFundDate(e.target.value);setApplyFunds(false)}}/></label>
      <label>Fatura bedeli (TL)<input className="block rounded border bg-transparent p-1" type="number" min="0" value={fundInvoice??''} onChange={e=>setFundInvoice(e.target.value===''?undefined:Number(e.target.value))}/></label>
      <label>Net kg<input className="block rounded border bg-transparent p-1" type="number" min="0" value={fundNet??''} onChange={e=>setFundNet(e.target.value===''?undefined:Number(e.target.value))}/></label>
      <label>Brüt kg<input className="block rounded border bg-transparent p-1" type="number" min="0" value={fundGross??''} onChange={e=>setFundGross(e.target.value===''?undefined:Number(e.target.value))}/></label>
      <label><input type="checkbox" checked={applyFunds} disabled={!fundMatch?.row.fundRules} onChange={e=>setApplyFunds(e.target.checked)}/> Onaylı fon kurallarını kullan</label>
      </div>
      <p className="mt-2 text-sm">{fundMatch?.row.fundRules?fundMatch.edition.name:'GTİP ve menşe için onaylı fon kaydı bulunmadı.'} · {result.funds671?.funds.length===3?'Üç kural hesaplandı':'Ön hesap; fon teyidi bekliyor.'}</p>
      {fundKeys671.map(key=>{const f=result.funds671?.funds.find(f=>f.key===key);return <div className="flex justify-between text-sm border-t py-1" key={key}><span>{fundNames671[key]}</span><span>{f?formatTry(f.amountTry):'Teyit bekliyor'}</span></div>})}
      {result.funds671?.issues.map(i=><p className="text-sm" key={i}>{i}</p>)}
      </details>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            KKTC İthalat Vergi, FİF ve Maliyet Hesaplayıcı
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            KKTC Gümrük ve Rüsumat Dairesi matrah sırası (CIF → GV → FİF → GTSF → Bandrol → Rıhtım →
            Liman Gideri → 47/1992 KDV + 24/1982 Stopaj + Pul) üzerinden net maliyeti hesaplar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleVehicleMode}
            className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              showVehiclePanel || isVehicleGtip
                ? 'border-blue-700 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Car className="h-3.5 w-3.5" />
            <span>Araç Hesapla (Fasıl 87)</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savedNotice ? 'Geçmişe Kaydedildi' : 'Hesaplamayı Kaydet'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV İndir</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Left: Input Form */}
        <section className="lg:col-span-6 rounded-lg border border-slate-200 bg-white p-5 space-y-5 dark:border-slate-800 dark:bg-slate-900">
          {showVehiclePanel && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 space-y-3 dark:border-blue-900/70 dark:bg-blue-950/25">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Car className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                  <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    KKTC Motorlu Araç (Fasıl 87) Hızlı Segment & Mevzuat Kontrolü
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-blue-800 dark:text-blue-300">
                  Motor Hacmi / EV / Ticari
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {KKTC_VEHICLE_PROFILES.map((prof) => {
                  const selected = activeVehicleProfileId === prof.id;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => applyVehicleProfile(prof)}
                      className={`rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-700 bg-white ring-1 ring-blue-700 dark:border-blue-500 dark:bg-slate-900 dark:ring-blue-500'
                          : 'border-slate-200 bg-white/80 hover:border-blue-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-blue-700'
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                        {prof.label}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        GTİP adayı · oran hazır değil
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border bg-white p-3 text-sm text-slate-900 space-y-2">
                <b>V68 · Araç ithalatı ön incelemesi</b>
                <p>Segment düğmeleri yalnız GTİP adayı seçer. Eski sabit FİF/KDV/GTSF ön ayarları kaldırıldı.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                 <label>İlk tescil<input className="block w-full rounded border p-2" type="date" value={firstRegistration} onChange={e=>setFirstRegistration(e.target.value)}/></label>
                 <label>Limana varış<input className="block w-full rounded border p-2" type="date" value={arrival} onChange={e=>setArrival(e.target.value)}/></label>
                 <label>İnceleme sınıfı<select className="block w-full rounded border p-2" value={vehicleClass} onChange={e=>setVehicleClass(e.target.value)}><option value="">Seçin</option><option value="5">Binek / motosiklet (5 yıl adayı)</option><option value="12">İş aracı (12 yıl adayı)</option><option value="13">22+ koltuklu otobüs (13 yıl adayı)</option></select></label>
                 <label>Direksiyon<select className="block w-full rounded border p-2" value={steeringSide} onChange={e=>setSteeringSide(e.target.value as 'rhd'|'lhd')}><option value="rhd">Sağ</option><option value="lhd">Sol</option></select></label>
                 <label>Özel durum<select className="block w-full rounded border p-2" value={vehicleRegime} onChange={e=>setVehicleRegime(e.target.value)}>{[['normal','Normal'],['classic','Klasik'],['disabled','Engelli'],['zz','Geçici ZZ'],['settle','Yerleşme'],['diplomat','Diplomatik']].map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
                 <label>Tescil tarihi<input className="block w-full rounded border p-2" type="date" value={fundDate} onChange={e=>setFundDate(e.target.value)}/></label>
                </div>
                <p>{vehicleAgeStatus}. {steeringSide==='lhd'?'Sol direksiyon: istisna ve özel izin teyidi gerekli.':''} {vehicleRegime!=='normal'?'Özel durum otomatik muafiyet sağlamaz; belge ve yasal kapsam teyidi gerekli.':''}</p>
                <ul className="list-disc pl-4">{vehicleCoverage.issues.map(i=><li key={i}>{i}</li>)}</ul>
                <button className="rounded border px-3 py-2 disabled:opacity-50" disabled={!motorVehicle76(selectedGtip)||!!vehicleCoverage.issues.length} onClick={applyVehicleDated}>Onaylı tarihli cetveli uygula</button>
                <p>{vehicleVerified?'Cetvel oranı ve fon hesabı eşleşiyor; araç izin ve muafiyetleri ayrıca teyit edilmeli.':'Ön hesap · doğrulanmış araç vergi sonucu değildir.'}</p>
                <a className="underline block" href="https://mevzuat.gov.ct.tr/Portals/48/MOTORLU%20TASIT%20ARACLARI%20YAS%20SINIRLANDIRILMASI%20TUZUGU%20%281%29.pdf" target="_blank" rel="noreferrer">Resmî yaş tüzüğü · sonraki değişiklikleri kontrol edin</a>
                <a className="underline block" href="https://mevzuat.gov.ct.tr/Portals/48/2025%20Yl%20Katma%20Deger%20Vergisi%20Oranlar%20Tuzugu%2029_04_2026.pdf" target="_blank" rel="noreferrer">Resmî KDV tüzüğü · birleştirilmiş metin</a>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Cetvelden GTİP Seçin veya Arayın ({items.length.toLocaleString('tr-TR')} kayıt)
              </label>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Listede {dropdownItems.length} aday gösteriliyor
              </span>
            </div>
            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="15.700+ GTİP içinde kod veya ürün ara (ör. 8703, kahve, jeneratör)..."
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <select
              value={matchedItem ? matchedItem.gtip : '__custom__'}
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  handleSelectCatalogGtip(e.target.value);
                }
              }}
              className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {!matchedItem && (
                <option value="__custom__">Özel / AI GTİP: {selectedGtip}</option>
              )}
              {dropdownItems.map((it) => (
                <option key={it.gtip} value={it.gtip}>
                  {it.gtip} — {it.description.slice(0, 75)}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  GTİP Kodu
                </label>
                <input
                  type="text"
                  value={selectedGtip}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedGtip(val);
                    const digits = stripGtipDots(val);
                    if (digits.length === 12) {
                      const exact = items.find((i) => i.rawCode === digits);
                      if (exact) handleSelectCatalogGtip(exact.gtip);
                    }
                  }}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Eşya Açıklaması
                </label>
                <input
                  type="text"
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 dark:border-slate-800">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Menşe Ülke / Tercih Rejimi
              </label>
              <select
                value={originRegime}
                onChange={(e) => handleOriginChange(e.target.value as OriginRegime)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {(Object.keys(ORIGIN_REGIME_LABELS) as OriginRegime[]).map((key) => (
                  <option key={key} value={key}>
                    {ORIGIN_REGIME_LABELS[key].label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Belge: {ORIGIN_REGIME_LABELS[originRegime].doc}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                İthalatçı Statüsü & Muafiyet Paketi (8 Rejim)
              </label>
              <select
                value={importerStatus}
                onChange={(e) => handleImporterStatusChange(e.target.value as ImporterStatus)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {IMPORTER_STATUS_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {activeStatusPreset.legalNote}
              </p>
            </div>
          </div>

          {/* Dedicated Stopaj, KDV (47/1992) & FİF (23/1983) Legal Articles & Exemptions Panel */}
          <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-3 dark:border-emerald-900/60 dark:bg-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                <Scale className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <span>Stopaj, KDV ve FİF Yasal Muafiyet & İstisna Maddeleri</span>
              </div>
              {statutoryExemptions.some((s) => s.suggestedRuleId) && (
                <button
                  type="button"
                  onClick={handleApplyStatutorySuggestions}
                  className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300 cursor-pointer"
                >
                  <BadgePercent className="h-3 w-3" />
                  <span>GTİP Kanuni Maddesini Uygula</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  <span>1. İthalde Stopaj Maddesi (24/1982 Gelir Vergisi Yasası)</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-400">
                    {activeStopajRule.articleCode}
                  </span>
                </label>
                <select
                  value={stopajExemptionId}
                  onChange={(e) => setStopajExemptionId(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {STOPAJ_EXEMPTION_RULES.map((rule) => (
                    <option key={rule.id} value={rule.id}>
                      {rule.articleCode} — {rule.title}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Belge: {activeStopajRule.requiredDocument}
                </p>
              </div>

              <div>
                <label className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  <span>2. KKTC KDV İstisna / Oran Maddesi (47/1992 KDV Yasası)</span>
                  <span className="font-mono text-blue-700 dark:text-blue-400">
                    {activeKdvRule.articleCode}
                  </span>
                </label>
                <select
                  value={kdvExemptionId}
                  onChange={(e) => setKdvExemptionId(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {KDV_EXEMPTION_RULES.map((rule) => (
                    <option key={rule.id} value={rule.id}>
                      {rule.articleCode} — {rule.title}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Belge: {activeKdvRule.requiredDocument}
                </p>
              </div>

              <div>
                <label className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  <span>3. Fiyat İstikrar Fonu (FİF) Maddesi (23/1983 & FİF Tüzüğü)</span>
                  <span className="font-mono text-amber-700 dark:text-amber-400">
                    {activeFifRule.articleCode}
                  </span>
                </label>
                <select
                  value={fifExemptionId}
                  onChange={(e) => setFifExemptionId(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {FIF_EXEMPTION_RULES.map((rule) => (
                    <option key={rule.id} value={rule.id}>
                      {rule.articleCode} — {rule.title}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Belge: {activeFifRule.requiredDocument}
                </p>
              </div>
            </div>

            <div className="border-t border-emerald-200/70 pt-2.5 space-y-1 dark:border-emerald-900/50">
              <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Seçili GTİP ({selectedGtip}) Kanuni Durumu:
              </div>
              {statutoryExemptions.map((st) => (
                <div
                  key={`${st.tax}-${st.articleCode}`}
                  className="text-[11px] text-slate-600 dark:text-slate-400"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {st.tax} ({st.articleCode}):
                  </span>{' '}
                  {st.note}
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800 space-y-3">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Gümrük Kıymeti (FOB + Navlun + Sigorta = CIF)
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Döviz Cinsi
                </label>
                <select
                  value={currency}
                  disabled={fetchingQuote}
                  onChange={(e) =>
                    handleCurrencyChange(e.target.value as 'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY')
                  }
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="GBP">GBP (£)</option>
                    <option value="JPY">JPY (¥)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                  <option value="TRY">TRY (₺)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  1 {currency} için TRY kuru
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  disabled={currency === 'TRY' || fetchingQuote}
                  value={currency === 'TRY' ? 1 : exchangeRate}
                  onChange={(e) => { setExchangeRate(parseNonNeg(e.target.value)); setQuoteStatus('Elle girilen kur'); }}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-right font-mono text-xs tabular-nums text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {currency !== 'TRY' && <button type="button" disabled={fetchingQuote} onClick={() => void fetchExchangeRate()}
                  className="mt-1 text-xs underline">{fetchingQuote ? 'Kur alınıyor…' : 'Merkez Bankası kurunu al'}</button>}
                {quoteStatus && <p className="text-xs" role="status">{quoteStatus}</p>}
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Miktar ({unit})
                </label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(parseMinOne(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Toplam Mal Bedeli / FOB ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={fobAmount}
                  onChange={(e) => setFobAmount(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Toplam Navlun ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={freightAmount}
                  onChange={(e) => setFreightAmount(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Toplam Sigorta ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={insuranceAmount}
                  onChange={(e) => setInsuranceAmount(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                KKTC Vergi & Fon Oranları (%)
              </span>
              {matchedItem && (
                <button
                  type="button"
                  onClick={handleResetRates}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Tarife Oranlarına Dön</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Gümrük Resmi %
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={gvRate}
                  onChange={(e) => setGvRate(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-right font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{result.appliedFifRate !== fifRate ? 'Baz FİF %' : 'FİF Oranı %'}</span>
                  {result.appliedFifRate !== fifRate && (
                    <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                      Etkin: %{result.appliedFifRate}
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={fifRate}
                  onChange={(e) => setFifRate(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-right font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Maktu FİF (TRY/{unit})</span>
                  {result.appliedFifPerUnitTry !== fifPerUnitTry && (
                    <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                      Etkin: 0
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={fifPerUnitTry}
                  onChange={(e) => setFifPerUnitTry(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-right font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  GTSF / Ek Fon %
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={gtsfRate}
                  onChange={(e) => setGtsfRate(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-right font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Bandrol (BRTK) %
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={bandrolRate}
                  onChange={(e) => setBandrolRate(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-right font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Rıhtım Resmi %
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={rihtimRate}
                  onChange={(e) => setRihtimRate(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-right font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{result.appliedStopajRate !== stopajRate ? 'Baz Stopaj %' : 'İthal Stopajı %'}</span>
                  {result.appliedStopajRate !== stopajRate && (
                    <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                      Etkin: %{result.appliedStopajRate}
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={stopajRate}
                  onChange={(e) => setStopajRate(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-right font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{result.appliedKdvRate !== kdvRate ? 'Baz KDV %' : 'KKTC KDV %'}</span>
                  {result.appliedKdvRate !== kdvRate && (
                    <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                      Etkin: %{result.appliedKdvRate}
                    </span>
                  )}
                </label>
                <select
                  value={kdvRate}
                  onChange={(e) => setKdvRate(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value={0}>%0</option>
                  <option value={5}>%5</option>
                  <option value={10}>%10</option>
                  <option value={16}>%16</option>
                  <option value={20}>%20</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Liman / Tahliye / Ardiye Masrafları (TRY)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={domesticExpensesTry}
                  onChange={(e) => setDomesticExpensesTry(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-right font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Gümrük Pul / Damga Harcı (TRY)
                </label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={stampDutyTry}
                  onChange={(e) => setStampDutyTry(parseNonNeg(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-right font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Right: Step-by-Step Cascade Breakdown */}
        <section className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">Toplam İthalat Maliyeti</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {formatTry(result.totalCostTry)}
              </div>
              <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                CIF: {formatForeign(result.cifForeign, currency)}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">Toplam Vergi ve Fon</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-blue-700 dark:text-blue-400">
                {formatTry(result.totalTaxesTry)}
              </div>
              <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                CIF Oranı: {formatPct(result.effectiveTaxBurdenPct)}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Birim Maliyet ({unit})
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {formatTry(result.unitCostTry)}
              </div>
              <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                {quantity} {unit} toplam
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Maliyet Dağılımı
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                CIF %{cifShare.toFixed(1)} · Vergi/FİF %{taxShare.toFixed(1)} · Liman Masrafı %
                {expShare.toFixed(1)}
              </span>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
              <div
                style={{ width: `${cifShare}%` }}
                className="bg-slate-700 dark:bg-slate-400"
                title={`CIF Kıymet: ${formatTry(result.cifTry)}`}
              />
              <div
                style={{ width: `${taxShare}%` }}
                className="bg-blue-700 dark:bg-blue-500"
                title={`Vergi ve Fonlar: ${formatTry(result.totalTaxesTry)}`}
              />
              <div
                style={{ width: `${expShare}%` }}
                className="bg-amber-600 dark:bg-amber-500"
                title={`Liman Masrafları: ${formatTry(result.domesticExpensesTry)}`}
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                KKTC Gümrük Vergi ve Fon Zinciri Tablosu
              </h2>
            </div>

            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-2 text-left">Hesaplama Kalemi</th>
                  <th className="py-2.5 px-2 text-right">Matrah / Oran</th>
                  <th className="py-2.5 pl-2 pr-4 text-right">Tutar (TRY)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                <tr>
                  <td className="py-2.5 pl-4 pr-2 font-medium text-slate-900 dark:text-slate-100">
                    1. Gümrük Kıymeti (CIF)
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {formatForeign(result.cifForeign, currency)} ×{' '}
                    {currency === 'TRY' ? '1' : exchangeRate}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTry(result.cifTry)}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 pl-4 pr-2 text-slate-700 dark:text-slate-300">
                    2. Gümrük Resmi (GV) <span className="ml-1 font-mono text-[10px] text-slate-400">[9000]</span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    CIF × {formatPct(gvRate)}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTry(result.gvTry)}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 pl-4 pr-2 text-slate-700 dark:text-slate-300">
                    <div>
                      3. Fiyat İstikrar Fonu (FİF) <span className="ml-1 font-mono text-[10px] text-slate-400">[9040]</span>
                    </div>
                    <div className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                      {activeFifRule.articleCode} · {activeFifRule.shortLabel}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {formatPct(result.appliedFifRate)}
                    {result.appliedFifPerUnitTry > 0
                      ? ` + ${result.appliedFifPerUnitTry} TRY/${unit}`
                      : ''}
                    {result.fifExemptSavedTry > 0 && (
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400">
                        -{formatTry(result.fifExemptSavedTry)} muaf
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                    {formatTry(result.fifTry)}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 pl-4 pr-2 text-slate-700 dark:text-slate-300">
                    4. GTSF / Ek Mali Fon
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    (CIF + GV) × {formatPct(gtsfRate)}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTry(result.gtsfTry)}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 pl-4 pr-2 text-slate-700 dark:text-slate-300">
                    5. Bandrol Ücreti (BRTK / Tütün-Alkol) <span className="ml-1 font-mono text-[10px] text-slate-400">[9726]</span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    CIF × {formatPct(bandrolRate)}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400">
                    {formatTry(result.bandrolTry)}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 pl-4 pr-2 text-slate-700 dark:text-slate-300">
                    6. Rıhtım Resmi (Liman Harcı)
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    CIF × {formatPct(rihtimRate)}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTry(result.rihtimTry)}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 pl-4 pr-2 text-slate-700 dark:text-slate-300">
                    7. Liman / Tahliye Masrafları (KDV Matrahına Dahil)
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Mağusa / Girne Liman
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTry(result.domesticExpensesTry)}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 pl-4 pr-2 font-medium text-slate-900 dark:text-slate-100">
                    <div>
                      8. KKTC Katma Değer Vergisi (KDV) <span className="ml-1 font-mono text-[10px] text-slate-400">[9015]</span>
                    </div>
                    <div className="text-[10px] font-medium text-blue-700 dark:text-blue-400">
                      {activeKdvRule.articleCode} · {activeKdvRule.shortLabel}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {formatTry(result.kdvBaseTry)} × {formatPct(result.appliedKdvRate)}
                    {result.kdvExemptSavedTry > 0 && (
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400">
                        -{formatTry(result.kdvExemptSavedTry)} muaf/ind.
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTry(result.kdvTry)}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 pl-4 pr-2 text-slate-700 dark:text-slate-300">
                    <div>
                      9. İthalde Alınan Stopaj (KDV Matrahı Dışı) <span className="ml-1 font-mono text-[10px] text-slate-400">[9186]</span>
                    </div>
                    <div className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                      {activeStopajRule.articleCode} · {activeStopajRule.shortLabel}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {result.appliedStopajRate > 0
                      ? `CIF × ${formatPct(result.appliedStopajRate)}`
                      : 'Muaf (%0)'}
                    {result.stopajExemptSavedTry > 0 && (
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400">
                        -{formatTry(result.stopajExemptSavedTry)} muaf
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTry(result.stopajTry)}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 pl-4 pr-2 text-slate-700 dark:text-slate-300">
                    10. Gümrük Pul ve Damga Harcı
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Maktu
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTry(result.stampDutyTry)}
                  </td>
                </tr>

                <tr className="bg-slate-50 dark:bg-slate-950">
                  <td className="py-3 pl-4 pr-2 font-semibold text-blue-800 dark:text-blue-400">
                    Toplam Vergi, FİF ve Resimler
                  </td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {formatPct(result.effectiveTaxBurdenPct)} / CIF
                  </td>
                  <td className="py-3 pl-2 pr-4 text-right font-mono font-bold tabular-nums text-blue-800 dark:text-blue-400">
                    {formatTry(result.totalTaxesTry)}
                  </td>
                </tr>

                <tr className="bg-slate-100/80 dark:bg-slate-800/60">
                  <td className="py-3 pl-4 pr-2 font-bold text-slate-900 dark:text-slate-100">
                    Genel Toplam İthalat Maliyeti
                  </td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    Birim: {formatTry(result.unitCostTry)}
                  </td>
                  <td className="py-3 pl-2 pr-4 text-right font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTry(result.totalCostTry)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {result.totalExemptionSavingsTry > 0 && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  <Scale className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Uygulanan Muafiyet Maddeleri ile Sağlanan Toplam Tasarruf</span>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                  {formatTry(result.totalExemptionSavingsTry)}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {result.appliedExemptionNotes.map((note) => (
                  <div
                    key={`${note.tax}-${note.articleCode}`}
                    className="rounded border border-emerald-200/80 bg-white px-2.5 py-2 text-[11px] dark:border-emerald-900/50 dark:bg-slate-900"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
                      <span>{note.tax}</span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-400">
                        {note.effectLabel}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                      {note.articleCode} · {note.title}
                    </div>
                    {note.savedTry > 0 && (
                      <div className="mt-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Tasarruf: {formatTry(note.savedTry)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {isVehicleGtip && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-2 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                <Info className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                <span>KKTC Araç Gümrükleme & Trafik Dairesi Tescil Süreci</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                <li>
                  <strong>Gümrük Öncesi:</strong> Ekonomi ve Enerji Bakanlığı · Ticaret Dairesi
                  Motorlu Araç İthal İzni alınmalıdır (Fasıl 87 binek/ticari araçlar için 5 yaş
                  sınırı ve sağ direksiyon şartı aranır).
                </li>
                <li>
                  <strong>Gümrük Vergi & Fonları:</strong> Yukarıdaki tutara CIF üzerinden Gümrük
                  Resmi (AB EUR.1 / TC menşeli araçlarda %0), FİF, GTSF, 51/2026 BRTK Bandrol (%0,3),
                  Rıhtım Resmi (%4,5), Stopaj (%4 ticari / %0 şahsi) ve KDV (%10 elektrikli BEV,
                  %16 hibrit/ticari, %20 benzin/dizel) dahildir.
                </li>
                <li>
                  <strong>Gümrük Sonrası (Trafik Dairesi):</strong> Gümrük Şahadetnamesi
                  kesildikten sonra Bayındırlık ve Ulaştırma Bakanlığı · Trafik Dairesi (Araç Kayıt
                  ve Muayene Şubesi) nezdinde araç ağırlığı ve CO₂ emisyonuna göre ilk kayıt/plaka
                  harcı ayrıca ödenir.
                </li>
              </ul>
            </div>
          )}

          {/* Required KKTC Ministry & Department Permit Box for Selected GTİP */}
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Building2 className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                <span>Bu Ürün İçin İzin / Denetim Merci (KKTC Bakanlık & Daireler)</span>
              </div>
              {onOpenInPermits && (
                <button
                  type="button"
                  onClick={() => onOpenInPermits(stripGtipDots(selectedGtip).slice(0, 4))}
                  className="text-[11px] font-semibold text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                >
                  İzin & Kurum Rehberinde Aç
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {activeAuthorities.map((auth) => (
                <div
                  key={`${auth.id}-${auth.department}`}
                  className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                    {auth.ministry}
                  </div>
                  <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                    {auth.department}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Aşama: {auth.permitStage}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
