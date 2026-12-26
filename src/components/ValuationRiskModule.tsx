import {fx,quote} from '../Control';import {estimate} from '../utils/taxCalculator';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  DollarSign,
  Download,
  FileCheck,
  FileText,
  HelpCircle,
  Percent,
  Printer,
  Scale,
  Search,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { TariffItem, ValuationReferenceItem } from '../types/tariff';

interface ValuationRiskModuleProps {
  items: TariffItem[];
  onSendToCalculator?: (item: TariffItem) => void;
  onOpenInExplorer?: (queryOrGtip: string) => void;
  onSendToPetitions?: (gtip: string, differenceTry: number) => void;
}

export const KKTC_VALUATION_REFERENCES: ValuationReferenceItem[] = [
  {
    id: 'val_8703_sedan',
    gtip: '8703.22.90.00.00',
    category: 'Motorlu Taşıtlar',
    description: 'Binek Otomobil (1000cc - 1500cc Benzinli Sedan/Hatchback, Yeni/Kullanılmış)',
    standardUnit: 'Adet',
    minCifUsd: 12500,
    avgCifUsd: 18400,
    maxCifUsd: 36000,
    typicalFreightPct: 8,
    riskFactorNotes: 'KKTC Gümrük Dairesi ikinci el ve sıfır araçlarda Eurotax / Glass’s Guide kılavuz değerlerini baz alır.',
    legalBasis: 'Fasıl 313 Md. 44 & İthal Vergileri (Malların Kıymetlendirilmesi) Tüzüğü',
  },
  {
    id: 'val_8703_ev',
    gtip: '8703.80.00.00.00',
    category: 'Motorlu Taşıtlar',
    description: 'Sadece Elektrik Motorlu Binek Taşıt (EV Sedan / SUV)',
    standardUnit: 'Adet',
    minCifUsd: 21000,
    avgCifUsd: 34500,
    maxCifUsd: 72000,
    typicalFreightPct: 9,
    riskFactorNotes: 'Batarya kapasitesi (kWh) ve donanım paketi fatura değerini doğrudan etkiler; batarya faturası ayrı ise birleştirilir.',
    legalBasis: 'Fasıl 313 Md. 44 & Motorlu Araçlar İthalat Tüzüğü',
  },
  {
    id: 'val_8517_phone',
    gtip: '8517.13.00.00.00',
    category: 'Telekomünikasyon',
    description: 'Akıllı Telefonlar (5G Hücresel Ağ Cihazları, Dokunmatik)',
    standardUnit: 'Adet',
    minCifUsd: 220,
    avgCifUsd: 580,
    maxCifUsd: 1450,
    typicalFreightPct: 3,
    riskFactorNotes: 'BTHK IMEI kayıt kontrolü ve %1 BRTK bandrolü uygulanır; distribütör fiyatı altı beyanlar şüpheli kabul edilir.',
    legalBasis: '51/2026 BRTK Yasası & Fasıl 313 Kıymet Tüzüğü',
  },
  {
    id: 'val_8471_laptop',
    gtip: '8471.30.00.00.00',
    category: 'Bilgi İşlem',
    description: 'Taşınabilir Otomatik Bilgi İşlem Makineleri (Dizüstü Bilgisayar / Laptop)',
    standardUnit: 'Adet',
    minCifUsd: 320,
    avgCifUsd: 760,
    maxCifUsd: 2400,
    typicalFreightPct: 4,
    riskFactorNotes: 'İşlemci nesli, RAM ve GPU özellikleri gümrük muayenesinde kontrol edilir.',
    legalBasis: 'İthal Olunan Mallar (Kıymet Kavramı) Tüzüğü',
  },
  {
    id: 'val_2203_beer',
    gtip: '2203.00.01.00.00',
    category: 'Alkollü İçecekler',
    description: 'Arpa Maltından Bira (Kutu/Şişe 50 cl Ambalajlı)',
    standardUnit: 'Litre',
    minCifUsd: 0.65,
    avgCifUsd: 1.20,
    maxCifUsd: 2.85,
    typicalFreightPct: 12,
    riskFactorNotes: 'Bira Tüzüğü ve %35-60 FİF (Fiyat İstikrar Fonu) tabi olduğundan düşük faturalar doğrudan tahlile ve kıymet araştırmasına gider.',
    legalBasis: 'Bira Tüzüğü & 23/1983 FİF Yasası',
  },
  {
    id: 'val_2208_whiskey',
    gtip: '2208.30.11.00.00',
    category: 'Alkollü İçecekler',
    description: 'İskoç Viskisi (Bourbon / Single Malt / Blended 70 cl)',
    standardUnit: 'Litre',
    minCifUsd: 7.50,
    avgCifUsd: 19.50,
    maxCifUsd: 95.00,
    typicalFreightPct: 6,
    riskFactorNotes: 'Bandrol zorunluluğu ve yüksek FİF/GTSF nedeniyle uluslararası serbest piyasa FOB fiyat listeleri ile kıyaslanır.',
    legalBasis: 'Gümrük (Vergisiz Satış) Tüzüğü & Fasıl 313',
  },
  {
    id: 'val_0201_beef',
    gtip: '0201.20.20.00.00',
    category: 'Gıda & Tarım',
    description: 'Taze veya Soğutulmuş Kemikli Sığır Eti (Karkas / Çeyrek Karkas)',
    standardUnit: 'Kg',
    minCifUsd: 4.30,
    avgCifUsd: 6.90,
    maxCifUsd: 12.00,
    typicalFreightPct: 14,
    riskFactorNotes: 'Tarım ve Veteriner Dairesi ithal izni şarttır; dünya borsa fiyatı altındaki etlerde kaçakçılık ve damping incelemesi başlatılır.',
    legalBasis: 'Veteriner Hizmetleri Yasası & FİF Tarım Tüzüğü',
  },
  {
    id: 'val_6109_tshirt',
    gtip: '6109.10.00.00.00',
    category: 'Tekstil & Konfeksiyon',
    description: 'Pamuklu Tişörtler ve Fanilalar (Örme veya Tığ İşi)',
    standardUnit: 'Adet',
    minCifUsd: 1.60,
    avgCifUsd: 4.10,
    maxCifUsd: 18.00,
    typicalFreightPct: 7,
    riskFactorNotes: 'Uzak Doğu menşeli tekstilde ağırlık/adet oranı ve kumaş gramajı gümrük laboratuvarında teyit edilir.',
    legalBasis: 'Fasıl 313 Md. 47 İthal Vergileri Tüzüğü',
  },
  {
    id: 'val_6907_tile',
    gtip: '6907.21.00.00.00',
    category: 'Yapı Malzemeleri',
    description: 'Sırlı Seramik ve Porselen Zemin/Duvar Karoları',
    standardUnit: 'M²',
    minCifUsd: 4.80,
    avgCifUsd: 9.60,
    maxCifUsd: 28.00,
    typicalFreightPct: 18,
    riskFactorNotes: 'Ağır yük grubu olduğundan navlun payı yüksektir; navlunsuz beyanlarda gümrük re’sen emsal navlun ekler.',
    legalBasis: 'İthal Vergileri (Malların Kıymetlendirilmesi) Tüzüğü Md. 8',
  },
  {
    id: 'val_7214_rebar',
    gtip: '7214.20.00.00.00',
    category: 'Yapı Malzemeleri',
    description: 'İnşaat Nervürlü Çelik Donatı Çubuğu (Betonarme Demiri)',
    standardUnit: 'Ton',
    minCifUsd: 540,
    avgCifUsd: 690,
    maxCifUsd: 920,
    typicalFreightPct: 15,
    riskFactorNotes: 'Londra Metal Borsası (LME) ve Türkiye Çelik İhracatçıları Birliği haftalık endeksleri altındaki beyanlar reddedilir.',
    legalBasis: 'Fasıl 313 Md. 44 ve İthalatta Kur Uygulanması Tüzüğü',
  },
  {
    id: 'val_8528_tv',
    gtip: '8528.72.40.00.00',
    category: 'Elektronik & Görsel',
    description: 'Smart LED/OLED Televizyon (50 - 65 inç UHD Alıcılı)',
    standardUnit: 'Adet',
    minCifUsd: 190,
    avgCifUsd: 440,
    maxCifUsd: 1350,
    typicalFreightPct: 8,
    riskFactorNotes: '51/2026 BRTK Bandrol Yasası kapsamında ekran boyutuna göre bandrol harcına tabidir.',
    legalBasis: '51/2026 BRTK Bandrol Yasası & Fasıl 313',
  },
  {
    id: 'val_3920_plastic',
    gtip: '3920.10.25.00.00',
    category: 'Kimya & Plastik',
    description: 'Polietilen Plastik Rulo Film (Ambalaj ve Sanayi Tipi)',
    standardUnit: 'Kg',
    minCifUsd: 1.40,
    avgCifUsd: 2.15,
    maxCifUsd: 3.60,
    typicalFreightPct: 10,
    riskFactorNotes: 'ICIS petrokimya hammadde endeksi kontrol edilir; sanayici ithalatında teşvik indirimi sorgulanır.',
    legalBasis: 'Geçici İthaller (Ambalaj Malzemesi) Tüzüğü & Fasıl 313',
  },
];

export function ValuationRiskModule({
  items,
  onSendToCalculator,
  onOpenInExplorer,
  onSendToPetitions,
}: ValuationRiskModuleProps) {
  const [selectedRefId, setSelectedRefId] = useState<string>(KKTC_VALUATION_REFERENCES[0].id);
  const [declaredUnitPrice, setDeclaredUnitPrice] = useState<number>(11200);
  const [quantity, setQuantity] = useState<number>(1);
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'TRY'>('USD');
  const [freightAmount, setFreightAmount] = useState<number>(850);
  const [insuranceAmount, setInsuranceAmount] = useState<number>(120);
  const [searchGtipFilter, setSearchGtipFilter] = useState<string>('');

  // Exchange rates
  const rates = {
    USD: fx('USD'),
    EUR: fx('EUR'),
    GBP: fx('GBP'),
    TRY: 1.0,
  };

  const selectedRef = useMemo(() => {
    return KKTC_VALUATION_REFERENCES.find((r) => r.id === selectedRefId) || KKTC_VALUATION_REFERENCES[0];
  }, [selectedRefId]);

  // Find matching catalog item if any
  const matchedCatalogItem = useMemo(() => {
    return items.find((i) => i.gtip === selectedRef.gtip);
  }, [items, selectedRef.gtip]);

  // Currency normalizations
  const effectiveQty = Math.max(1, quantity);
  const safeUnitPrice = Math.max(0, declaredUnitPrice);
  const safeFreight = Math.max(0, freightAmount);
  const safeInsurance = Math.max(0, insuranceAmount);
  const rateToUsd = rates[currency] / rates.USD; // Converted unit price in USD
  const declaredUnitUsd = safeUnitPrice * rateToUsd;
  const totalFobUsd = declaredUnitUsd * effectiveQty;
  const freightUsd = safeFreight * rateToUsd;
  const insuranceUsd = safeInsurance * rateToUsd;
  const declaredTotalCifUsd = totalFobUsd + freightUsd + insuranceUsd;
  const declaredUnitCifUsd = declaredTotalCifUsd / effectiveQty;

  // Deviation calculation vs Average Reference CIF
  const deviationPct = ((declaredUnitCifUsd - selectedRef.avgCifUsd) / selectedRef.avgCifUsd) * 100;

  // Risk Classification
  const riskAssessment = useMemo(() => {
    if (declaredUnitCifUsd >= selectedRef.avgCifUsd * 0.95) {
      return {
        level: 'dusuk',
        label: 'Düşük Risk / Kabul Edilebilir Piyasa Değeri',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
        color: 'emerald',
        lane: 'Yeşil Hat (Otomatik İşlem)',
        summary: 'Beyan edilen kıymet KKTC istatistiki emsal ortalamalarıyla uyumludur. Doğrudan kıymet araştırması riski düşüktür.',
      };
    }
    if (declaredUnitCifUsd >= selectedRef.minCifUsd) {
      return {
        level: 'orta',
        label: 'Orta Risk / Şüpheli Değer - İnceleme Eşiğinde',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
        color: 'amber',
        lane: 'Sarı Hat (Belge & Fiyat Kontrolü)',
        summary: 'Beyan değeri asgari emsal eşiğin üzerinde ancak sektör ortalamasının %15-%30 altındadır. Banka transfer dekontu veya üretici iskontosu belgesi istenebilir.',
      };
    }
    return {
      level: 'yuksek',
      label: 'YÜKSEK RİSK / Düşük Fatura (Undervaluation) Alarmı',
      badgeClass: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
      color: 'rose',
      lane: 'Kırmızı Hat (Fiziki Muayene, Kıymet Tahlili & Blokaj)',
      summary: 'DİKKAT: Beyan edilen birim fiyat KKTC asgari emsal kıymetinin dahi altındadır! Fasıl 313 Md. 44 gereğince gümrük idaresi faturayı reddedip emsal kıymetten re’sen ek tahakkuk ve ceza uygulayacaktır.',
    };
  }, [declaredUnitCifUsd, selectedRef]);

  // Re-assessment simulation (Ek Tahakkuk Riski)
  // If customs raises CIF value to Average Reference
  const declaredCifTry = declaredTotalCifUsd * rates.USD;
  const officialRefCifTry = selectedRef.avgCifUsd * effectiveQty * rates.USD;
  const cifDifferenceTry = Math.max(0, officialRefCifTry - declaredCifTry);

  // Taxes
  const taxRates = matchedCatalogItem?.taxes || {
    gvThirdCountry: 10,
    fif: 5,
    gtsf: 0,
    rihtim: 0,
    stopaj: 4,
    kdv: 16,
    bandrol: 0,
  };

  const {gvTry:potentialGvDiffTry,fifTry:potentialFifDiffTry,gtsfTry:potentialGtsfDiffTry,bandrolTry:potentialBandrolDiffTry,rihtimTry:potentialRihtimDiffTry,stopajTry:potentialStopajDiffTry,kdvTry:potentialKdvDiffTry,totalTaxesTry:totalTaxLossTry}=estimate(cifDifferenceTry,taxRates.gvThirdCountry,taxRates.fif,taxRates.gtsf,taxRates.bandrol||0,taxRates.rihtim,taxRates.stopaj,taxRates.kdv)
  const penaltyExposureMinTry = totalTaxLossTry * 0.2; // %20 idari para cezası
  const penaltyExposureMaxTry = totalTaxLossTry * 1.0; // %100 ceza

  const filteredReferences = useMemo(() => {
    if (!searchGtipFilter.trim()) return KKTC_VALUATION_REFERENCES;
    const q = searchGtipFilter.toLowerCase();
    return KKTC_VALUATION_REFERENCES.filter(
      (r) =>
        r.gtip.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    );
  }, [searchGtipFilter]);

  const handleSelectPredefined = (refItem: ValuationReferenceItem) => {
    setSelectedRefId(refItem.id);
    setDeclaredUnitPrice(refItem.minCifUsd * 0.88); // simulate a slight undervalue by default to demonstrate analysis
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              KKTC Emsal Kıymet & Düşük Fatura Risk Analizörü
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Fasıl 313 Md. 44-50 ve İthal Olunan Mallar (Kıymet Kavramı) Tüzüğü uyarınca istatistiki emsal eşik kontrolü,
            düşük fatura (undervaluation) tespiti ve ek tahakkuk maruziyet simülatörü.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" />
            <span>Kıymet Raporu Yazdır</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Preset Reference Items & Filter */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Search className="h-4 w-4 text-blue-600" />
                <span>KKTC Emsal Kıymet Kataloğu</span>
              </h2>
              <span className="text-xs text-slate-500 font-mono">
                {filteredReferences.length} Emsal Tanımlı
              </span>
            </div>

            <input
              type="text"
              placeholder="GTİP veya Eşya ara (örn. 8703, et, bira)..."
              value={searchGtipFilter}
              onChange={(e) => setSearchGtipFilter(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 mb-3"
            />

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {filteredReferences.map((ref) => {
                const isSelected = ref.id === selectedRefId;
                return (
                  <button
                    key={ref.id}
                    type="button"
                    onClick={() => handleSelectPredefined(ref)}
                    className={`w-full text-left p-3 rounded-lg border text-xs transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/80 dark:border-blue-500 dark:bg-blue-950/40 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 bg-white dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                        {ref.gtip}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {ref.category}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-slate-700 dark:text-slate-300 font-medium leading-snug">
                      {ref.description}
                    </p>
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Emsal Ort: <strong>${ref.avgCifUsd.toLocaleString()}</strong> / {ref.standardUnit}</span>
                      <span className="text-slate-400">Min: ${ref.minCifUsd.toLocaleString()}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Legal Reference Note Card */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 mb-1">
              <FileCheck className="h-4 w-4 text-blue-600" />
              <span>Yasal Dayanak & Fasıl 313</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              KKTC İthal Vergileri (Malların Kıymetlendirilmesi) Tüzüğü Md. 4 uyarınca ithal eşyasının gümrük kıymeti,
              ithalat ülkesine ihraç amacıyla yapılan satışta fiilen ödenen veya ödenecek fiyattır (İşlem Kıymeti).
              Fiyatın gerçekliği konusunda makul şüphe bulunması halinde gümrük memuru emsal eşya kıymetini re’sen
              tatbik edebilir.
            </p>
          </div>
        </div>

        {/* Center / Right Column: Input Simulator & Risk Analysis */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Item Overview */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-4 dark:border-slate-800">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  İncelenen Eşya Referansı
                </span>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 mt-0.5">
                  <span className="font-mono">{selectedRef.gtip}</span>
                  <span className="text-slate-400 font-normal">·</span>
                  <span className="font-normal text-slate-700 dark:text-slate-300 text-sm">{selectedRef.description}</span>
                </h2>
              </div>
              {onOpenInExplorer && (
                <button
                  type="button"
                  onClick={() => onOpenInExplorer(selectedRef.gtip)}
                  className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
                >
                  <span>Tarifede Gör</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Reference Benchmarks Bar */}
            <div className="grid grid-cols-3 gap-3 mb-5 p-3 rounded-md bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800">
              <div>
                <span className="text-[11px] text-slate-500">Asgari Emsal Eşik (Min CIF)</span>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200 font-mono">
                  ${selectedRef.minCifUsd.toLocaleString()} / {selectedRef.standardUnit}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">KKTC Ortalama Emsal CIF</span>
                <p className="text-sm font-bold text-blue-700 dark:text-blue-400 font-mono">
                  ${selectedRef.avgCifUsd.toLocaleString()} / {selectedRef.standardUnit}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-slate-500">Tavan / Lüks Sınıf (Max CIF)</span>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200 font-mono">
                  ${selectedRef.maxCifUsd.toLocaleString()} / {selectedRef.standardUnit}
                </p>
              </div>
            </div>

            {/* Input Form */}
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-3 uppercase tracking-wider">
              Beyan Edilen Fatura & Sevkiyat Parametreleri
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Birim Fiyat ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={declaredUnitPrice}
                  onChange={(e) => setDeclaredUnitPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Miktar ({selectedRef.standardUnit})
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setQuantity(Number.isFinite(n) && n >= 0 ? n : 0);
                  }}
                  onBlur={() => setQuantity((q) => Math.max(1, Math.round(q) || 1))}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Fatura Para Birimi
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR' | 'GBP' | 'TRY')}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="USD">USD ($) · {rates.USD}</option>
                  <option value="EUR">EUR (€) · {rates.EUR}</option>
                  <option value="GBP">GBP (£) · {rates.GBP}</option>
                  <option value="TRY">TRY (₺) · Kur: 1.00</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Toplam Navlun + Sigorta ({currency})
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min="0"
                    placeholder="Navlun"
                    value={freightAmount}
                    onChange={(e) => setFreightAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    title="Navlun Tutarı"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Sigorta"
                    value={insuranceAmount}
                    onChange={(e) => setInsuranceAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    title="Sigorta Tutarı"
                  />
                </div>
              </div>
            </div>

            {/* Risk Verdict Banner */}
            <div className={`p-4 rounded-lg border mb-5 ${riskAssessment.badgeClass}`}>
              <div className="flex items-start gap-3">
                {riskAssessment.level === 'yuksek' && <ShieldAlert className="h-6 w-6 shrink-0 text-rose-600 mt-0.5" />}
                {riskAssessment.level === 'orta' && <AlertTriangle className="h-6 w-6 shrink-0 text-amber-600 mt-0.5" />}
                {riskAssessment.level === 'dusuk' && <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 mt-0.5" />}
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-sm">{riskAssessment.label}</span>
                    <span className="text-xs px-2 py-0.5 rounded font-mono font-semibold bg-white/70 dark:bg-slate-900/60 shadow-xs">
                      Sapma: {deviationPct > 0 ? '+' : ''}{deviationPct.toFixed(1)}% (Emsal Ortalamaya Göre)
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed opacity-90">{riskAssessment.summary}</p>
                  <div className="mt-2 text-xs font-semibold flex items-center gap-2">
                    <span>Öngörülen Gümrük Muayene Hattı:</span>
                    <span className="underline decoration-current">{riskAssessment.lane}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Financial Exposure Calculator (Ek Tahakkuk ve Ceza Riski) */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 text-rose-600" />
                  <span>Gümrük Kıymet Farkı & Ek Tahakkuk Maruziyeti</span>
                </h4>
                <span className="text-xs text-slate-500">
                  Gümrüğün faturayı reddedip emsale yükseltmesi senaryosu
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500">Beyan Edilen CIF</span>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono mt-0.5">
                    ${declaredTotalCifUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </p>
                  <span className="text-[10px] text-slate-400">₺{declaredCifTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </div>

                <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500">Emsal CIF (Ortalama)</span>
                  <p className="text-xs font-bold text-blue-700 dark:text-blue-400 font-mono mt-0.5">
                    ${(selectedRef.avgCifUsd * effectiveQty).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </p>
                  <span className="text-[10px] text-slate-400">₺{officialRefCifTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </div>

                <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-rose-600 font-medium">Potansiyel Kıymet Farkı</span>
                  <p className="text-xs font-bold text-rose-700 dark:text-rose-400 font-mono mt-0.5">
                    +₺{cifDifferenceTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </p>
                  <span className="text-[10px] text-slate-400">Vergi matrah farkı</span>
                </div>

                <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-rose-600 font-medium">Ek Vergi Borcu (Tahakkuk)</span>
                  <p className="text-xs font-bold text-rose-700 dark:text-rose-400 font-mono mt-0.5">
                    ₺{totalTaxLossTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </p>
                  <span className="text-[10px] text-slate-400">GV + FİF + KDV + Stopaj</span>
                </div>
              </div>

              {/* Penalty and Total Risk Range */}
              {cifDifferenceTry > 0 && (
                <div className="p-3 rounded-md bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-900 dark:text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold">Fasıl 313 Md. 62 İdari Para Cezası Riski:</span>
                    <p className="text-[11px] opacity-90 mt-0.5">
                      Eksik vergi beyanında vergi kaybının %20 ila %100'ü oranında ilave para cezası uygulanabilir.
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-sm text-rose-700 dark:text-rose-300">
                      ₺{penaltyExposureMinTry.toLocaleString(undefined, { maximumFractionDigits: 0 })} - ₺{penaltyExposureMaxTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </span>
                    <p className="text-[10px] text-rose-500">Muhtemel Ceza Aralığı</p>
                  </div>
                </div>
              )}
            </div>

            {/* Defense Proof Checklist */}
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-2 flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-blue-600" />
                <span>Gümrük İdaresi Kıymet Savunması İçin İstenen Resmi Belgeler (Fasıl 313)</span>
              </h4>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-1.5 p-2 rounded bg-slate-50 dark:bg-slate-800/40">
                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <span><strong>Banka Transfer Dekontu (Swift):</strong> İthalat bedelinin satıcıya banka kanalıyla ödendiğini kanıtlayan resmi dekont.</span>
                </li>
                <li className="flex items-start gap-1.5 p-2 rounded bg-slate-50 dark:bg-slate-800/40">
                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <span><strong>Üretici / İhracatçı Fiyat Listesi:</strong> Satıcının resmi katalog ve dünya genelindeki standart satış fiyat listesi.</span>
                </li>
                <li className="flex items-start gap-1.5 p-2 rounded bg-slate-50 dark:bg-slate-800/40">
                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <span><strong>Orijinal Taşıma Navlun Faturası:</strong> Acenteden onaylı gerçek navlun dekontu ve konşimento (B/L).</span>
                </li>
                <li className="flex items-start gap-1.5 p-2 rounded bg-slate-50 dark:bg-slate-800/40">
                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <span><strong>Emsal Kabul Görmüş Beyannameler:</strong> Son 6 ayda KKTC veya TC Gümrüklerinde onaylanmış aynı eşyaya ait tescilli beyanname örnekleri.</span>
                </li>
              </ul>
            </div>

            {/* Action Bar */}
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                <span>Emsal kaynağı: KKTC Gümrük ve Rüsumat Dairesi Kıymet Şubesi İstatistikleri</span>
              </div>
              <div className="flex items-center gap-2">
                {matchedCatalogItem && onSendToCalculator && (
                  <button
                    type="button"
                    onClick={() => onSendToCalculator(matchedCatalogItem)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    <span>Vergi Hesaplayıcıda Aç</span>
                  </button>
                )}
                {onSendToPetitions && (
                  <button
                    type="button"
                    onClick={() => onSendToPetitions(selectedRef.gtip, cifDifferenceTry)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Kıymet İtiraz Dilekçesi Hazırla</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
