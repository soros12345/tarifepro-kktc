import {fx,quote} from '../Control';import {estimate} from '../utils/taxCalculator';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Anchor,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  DollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Info,
  Navigation,
  Percent,
  Printer,
  ShieldAlert,
  Ship,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { calculateGbsWarehouseStorageFee } from '../data/gbsCodes';
import { DemurragePortRate } from '../types/tariff';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';

interface PortDemurrageModuleProps {
  onOpenInExplorer?: (query: string) => void;
  onSendToDeclaration?: () => void;
}

const DEFAULT_PORT_RATES: DemurragePortRate[] = [
  {
    id: 'rate_20_dc',
    cargoType: '20_dc',
    label: "20' Standart Kuru Yük Konteyneri (20' DC)",
    unit: 'Konteyner',
    carrierFreeDays: 7,
    portFreeDays: 5,
    carrierTier1Usd: 35, // 8-14. günler
    carrierTier2Usd: 55, // 15-21. günler
    carrierTier3Usd: 85, // 22+. günler
    portDailyTry: 450,
  },
  {
    id: 'rate_40_dc',
    cargoType: '40_dc',
    label: "40' Standart / High Cube Konteyner (40' HC)",
    unit: 'Konteyner',
    carrierFreeDays: 7,
    portFreeDays: 5,
    carrierTier1Usd: 55,
    carrierTier2Usd: 90,
    carrierTier3Usd: 140,
    portDailyTry: 800,
  },
  {
    id: 'rate_40_reefer',
    cargoType: '40_reefer',
    label: "40' Soğutmalı Konteyner (40' Reefer)",
    unit: 'Konteyner',
    carrierFreeDays: 5,
    portFreeDays: 4,
    carrierTier1Usd: 85,
    carrierTier2Usd: 135,
    carrierTier3Usd: 195,
    portDailyTry: 1200,
    reeferElectricityDailyUsd: 45, // Elektrik bağlama ücreti
  },
  {
    id: 'rate_general_ton',
    cargoType: 'general_ton',
    label: 'Genel Kargo / Dökme Paletli Yük',
    unit: 'Ton',
    carrierFreeDays: 10,
    portFreeDays: 5,
    carrierTier1Usd: 3,
    carrierTier2Usd: 6,
    carrierTier3Usd: 10,
    portDailyTry: 65,
  },
  {
    id: 'rate_roro_vehicle',
    cargoType: 'roro_vehicle',
    label: 'Ro-Ro Araç / Otomobil / Çekici',
    unit: 'Araç',
    carrierFreeDays: 7,
    portFreeDays: 5,
    carrierTier1Usd: 25,
    carrierTier2Usd: 40,
    carrierTier3Usd: 65,
    portDailyTry: 350,
  },
];

export function PortDemurrageModule({ onOpenInExplorer, onSendToDeclaration }: PortDemurrageModuleProps) {
  const [calcMode, setCalcMode] = useState<'port_demurrage' | 'gbs_warehouse'>('port_demurrage');
  const [selectedPort, setSelectedPort] = useState<'famagusta' | 'kyrenia'>('famagusta');
  const [cargoTypeId, setCargoTypeId] = useState<string>(DEFAULT_PORT_RATES[0].id);
  const [quantity, setQuantity] = useState<number>(2);

  // Dates
  const todayStr = new Date().toISOString().split('T')[0];
  const tenDaysAgoStr = new Date(Date.now() - 10 * 86400000).toISOString().split('T')[0];
  const fiveDaysLaterStr = new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0];

  const [dischargeDate, setDischargeDate] = useState<string>(tenDaysAgoStr);
  const [customsClearanceDate, setCustomsClearanceDate] = useState<string>(fiveDaysLaterStr);
  const [customCarrierFreeDays, setCustomCarrierFreeDays] = useState<number>(7);
  const [customPortFreeDays, setCustomPortFreeDays] = useState<number>(5);

  // GBS Ambar Ardiye Formülü (Bölüm 4.2)
  const [warehouseGrossKg, setWarehouseGrossKg] = useState<number>(12500);
  const [warehouseFreeDays, setWarehouseFreeDays] = useState<number>(3);
  const [warehouseDailyRatePerTon, setWarehouseDailyRatePerTon] = useState<number>(250);
  const [warehouseVatRatePct, setWarehouseVatRatePct] = useState<number>(16);

  const gbsStorageResult = useMemo(
    () =>
      calculateGbsWarehouseStorageFee({
        grossWeightKg: warehouseGrossKg,
        dischargeDate,
        exitDate: customsClearanceDate,
        dailyRatePerTonTry: warehouseDailyRatePerTon,
        freeDays: warehouseFreeDays,
        vatRatePct: warehouseVatRatePct,
      }),
    [
      warehouseGrossKg,
      dischargeDate,
      customsClearanceDate,
      warehouseDailyRatePerTon,
      warehouseFreeDays,
      warehouseVatRatePct,
    ]
  );

  const usdTryRate = fx('USD');

  const currentRate = useMemo(() => {
    return DEFAULT_PORT_RATES.find((r) => r.id === cargoTypeId) || DEFAULT_PORT_RATES[0];
  }, [cargoTypeId]);

  // Total Port Stay Days calculation
  const totalDays = useMemo(() => {
    const start = new Date(dischargeDate).getTime();
    const end = new Date(customsClearanceDate).getTime();
    if (isNaN(start) || isNaN(end) || end < start) return 1;
    const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    return Math.max(1, diff);
  }, [dischargeDate, customsClearanceDate]);

  // Demurrage calculation
  const carrierDemurrageBreakdown = useMemo(() => {
    const freeDays = customCarrierFreeDays;
    const billableDays = Math.max(0, totalDays - freeDays);

    let tier1Days = 0;
    let tier2Days = 0;
    let tier3Days = 0;

    if (billableDays > 0) {
      tier1Days = Math.min(billableDays, 7);
      if (billableDays > 7) {
        tier2Days = Math.min(billableDays - 7, 7);
        if (billableDays > 14) {
          tier3Days = billableDays - 14;
        }
      }
    }

    const tier1CostUsd = tier1Days * currentRate.carrierTier1Usd * quantity;
    const tier2CostUsd = tier2Days * currentRate.carrierTier2Usd * quantity;
    const tier3CostUsd = tier3Days * currentRate.carrierTier3Usd * quantity;
    const totalDemurrageUsd = tier1CostUsd + tier2CostUsd + tier3CostUsd;
    const totalDemurrageTry = totalDemurrageUsd * usdTryRate;

    return {
      billableDays,
      tier1Days,
      tier2Days,
      tier3Days,
      tier1CostUsd,
      tier2CostUsd,
      tier3CostUsd,
      totalDemurrageUsd,
      totalDemurrageTry,
    };
  }, [totalDays, customCarrierFreeDays, currentRate, quantity, usdTryRate]);

  // Port Storage (Ardiye) calculation
  const portStorageBreakdown = useMemo(() => {
    const freeDays = customPortFreeDays;
    const billableDays = Math.max(0, totalDays - freeDays);

    // Progressive rates: 1st tier (days 1-5 billable): base rate, 2nd tier: base * 1.8, 3rd tier: base * 3.2
    let tier1Days = Math.min(billableDays, 5);
    let tier2Days = Math.max(0, Math.min(billableDays - 5, 10));
    let tier3Days = Math.max(0, billableDays - 15);

    const tier1Try = tier1Days * currentRate.portDailyTry * quantity;
    const tier2Try = tier2Days * (currentRate.portDailyTry * 1.8) * quantity;
    const tier3Try = tier3Days * (currentRate.portDailyTry * 3.2) * quantity;

    const totalArdiyeTry = tier1Try + tier2Try + tier3Try;
    const totalArdiyeUsd = totalArdiyeTry / usdTryRate;

    return {
      billableDays,
      tier1Days,
      tier2Days,
      tier3Days,
      totalArdiyeTry,
      totalArdiyeUsd,
    };
  }, [totalDays, customPortFreeDays, currentRate, quantity, usdTryRate]);

  // Reefer electricity fee
  const reeferPlugInCostUsd = useMemo(() => {
    if (currentRate.cargoType !== '40_reefer') return 0;
    const daily = currentRate.reeferElectricityDailyUsd || 45;
    return totalDays * daily * quantity;
  }, [totalDays, currentRate, quantity]);
  const reeferPlugInCostTry = reeferPlugInCostUsd * usdTryRate;

  // Fixed Handling / THC fees (Liman İşçilik ve Vinç)
  const handlingTry = useMemo(() => {
    if (currentRate.cargoType === '20_dc') return 3500 * quantity;
    if (currentRate.cargoType === '40_dc' || currentRate.cargoType === '40_reefer') return 5200 * quantity;
    if (currentRate.cargoType === 'general_ton') return 250 * quantity;
    return 1800 * quantity;
  }, [currentRate.cargoType, quantity]);
  const handlingUsd = handlingTry / usdTryRate;

  // Grand Total
  const grandTotalTry =
    carrierDemurrageBreakdown.totalDemurrageTry +
    portStorageBreakdown.totalArdiyeTry +
    reeferPlugInCostTry +
    handlingTry;
  const grandTotalUsd = grandTotalTry / usdTryRate;

  // Legal 45-day Liquidation Alert (Fasıl 313 Md. 68)
  const isLiquidationRisk = totalDays >= 40;
  const daysUntilLiquidation = Math.max(0, 45 - totalDays);

  const handleExportCsv = () => {
    const csvLines =
      calcMode === 'gbs_warehouse'
        ? [
            'KKTC GBS Ambar Ardiye Hesaplama Raporu',
            `Brüt Ağırlık: ${gbsStorageResult.grossWeightKg} kg (${gbsStorageResult.tonnage.toFixed(3)} Ton)`,
            `Yük Boşaltma Tarihi: ${dischargeDate}`,
            `Ambar Çıkış Tarihi: ${customsClearanceDate}`,
            `Toplam Gün: ${gbsStorageResult.totalDays}`,
            `Serbest Muafiyet Süresi: ${gbsStorageResult.freeDays} Gün`,
            `Net Faturalanabilir Gün: ${gbsStorageResult.netBillableDays} Gün`,
            `Birim Tarife (Ton/Gün): ₺${gbsStorageResult.dailyRatePerTonTry.toFixed(2)}`,
            `Ardiye Matrahı (TRY): ₺${gbsStorageResult.storageBaseTry.toFixed(2)}`,
            `KDV (%${gbsStorageResult.vatRatePct}): ₺${gbsStorageResult.vatTry.toFixed(2)}`,
            `KDV DAHİL TOPLAM ARDİYE (TRY): ₺${gbsStorageResult.totalWithVatTry.toFixed(2)}`,
          ]
        : [
            'KKTC Liman Ardiye ve Demuraj Hesaplama Raporu',
            `Liman: ${selectedPort === 'famagusta' ? 'Gazimağusa Ticari Limanı' : 'Girne Turizm ve Yük Limanı'}`,
            `Yük Türü: ${currentRate.label}`,
            `Miktar: ${quantity} ${currentRate.unit}`,
            `Gemi Tahliye Tarihi: ${dischargeDate}`,
            `Planlanan Çekiliş Tarihi: ${customsClearanceDate}`,
            `Toplam Bekleme: ${totalDays} Gün`,
            `Armatör Demurajı (USD): $${carrierDemurrageBreakdown.totalDemurrageUsd.toFixed(2)}`,
            `Armatör Demurajı (TRY): ₺${carrierDemurrageBreakdown.totalDemurrageTry.toFixed(2)}`,
            `Liman Ardiye (TRY): ₺${portStorageBreakdown.totalArdiyeTry.toFixed(2)}`,
            `Reefer Elektrik (TRY): ₺${reeferPlugInCostTry.toFixed(2)}`,
            `Vinç ve Elleçleme (TRY): ₺${handlingTry.toFixed(2)}`,
            `GENEL TOPLAM (TRY): ₺${grandTotalTry.toFixed(2)}`,
            `GENEL TOPLAM (USD): $${grandTotalUsd.toLocaleString()}`,
          ];
    const csvContent = csvLines.map((line) => toCsvRow([line])).join('\n');

    downloadTextFile(
      `${calcMode === 'gbs_warehouse' ? 'gbs_ambar_ardiye' : 'liman_ardiye_demuraj'}_${todayStr}.csv`,
      csvContent,
      'text/csv;charset=utf-8;'
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Anchor className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              KKTC Liman Ardiye & Konteyner Demuraj Hesaplayıcı
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Gazimağusa Liman Başkanlığı & Girne Limanı kademeli ardiye tarifesi, armatör serbest süre (free-time)
            takibi ve Fasıl 313 tasfiye riski projeksiyonu.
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

      {/* Mode Switcher Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCalcMode('port_demurrage')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all cursor-pointer border ${
            calcMode === 'port_demurrage'
              ? 'border-blue-600 bg-blue-700 text-white shadow-xs'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          🚢 Liman & Konteyner Demuraj Hesaplayıcı
        </button>
        <button
          type="button"
          onClick={() => setCalcMode('gbs_warehouse')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all cursor-pointer border ${
            calcMode === 'gbs_warehouse'
              ? 'border-blue-600 bg-blue-700 text-white shadow-xs'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          🏭 GBS Ambar Ardiye Formülü (Brüt Kg × Net Gün + %16 KDV)
        </button>
      </div>

      {/* 45-Day Liquidation Legal Warning */}
      {isLiquidationRisk && (
        <div className="mb-6 p-4 rounded-lg border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold">
                DİKKAT: YASAL TASFİYE (DEVLET İHALESİ) TEHLİKESİ!
              </h3>
              <p className="mt-1 text-xs leading-relaxed">
                KKTC Gümrük ve İstihsal Yasası (Fasıl 313 Md. 68) uyarınca gemi tahliyesinden itibaren 45 gün içinde
                gümrük beyannamesi tescil edilmeyen veya genel antrepoya aktarılmayan eşyalar sahipsiz sayılarak KKTC
                Devlet Tasfiye Komisyonu’na sevk edilir. Eşyanızın tasfiyeye kalmasına sadece{' '}
                <strong className="underline font-mono text-sm">{daysUntilLiquidation} gün</strong> kalmıştır!
              </p>
            </div>
          </div>
        </div>
      )}

      {calcMode === 'gbs_warehouse' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-blue-600" />
              <span>Resmi KKTC GBS Ambar / Depo Ardiye Parametreleri</span>
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Brüt Ağırlık (Kg)
                </label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={warehouseGrossKg}
                  onChange={(e) => setWarehouseGrossKg(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <span className="text-[10px] text-slate-400">
                  {gbsStorageResult.tonnage.toFixed(3)} Metrik Ton (Brüt Kg / 1000)
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Birim Tarife (₺ / Ton / Gün)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={warehouseDailyRatePerTon}
                  onChange={(e) => setWarehouseDailyRatePerTon(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Yük Boşaltma Tarihi
                </label>
                <input
                  type="date"
                  value={dischargeDate}
                  onChange={(e) => setDischargeDate(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Ambar Çıkış Tarihi
                </label>
                <input
                  type="date"
                  value={customsClearanceDate}
                  onChange={(e) => setCustomsClearanceDate(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Serbest Muafiyet Süresi (Gün)
                </label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={warehouseFreeDays}
                  onChange={(e) => setWarehouseFreeDays(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <span className="text-[10px] text-slate-400">Standart KKTC GBS: 3 gün</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Ambar Hizmeti KDV (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={warehouseVatRatePct}
                  onChange={(e) => setWarehouseVatRatePct(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  GBS Bölüm 4.2 Resmi Ardiye Formülü Sonucu
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  Toplam {gbsStorageResult.totalDays} Gün · Net Ücretli Süre: {gbsStorageResult.netBillableDays} Gün
                </h3>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500">KDV Dahil Ödenecek Ardiye</span>
                <p className="text-2xl font-mono font-black text-blue-700 dark:text-blue-400">
                  ₺{gbsStorageResult.totalWithVatTry.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
                <span className="text-[11px] text-slate-500">Net Gün Formülü</span>
                <div className="font-mono font-bold text-slate-900 dark:text-slate-100 mt-1">
                  max(0, {gbsStorageResult.totalDays} - {gbsStorageResult.freeDays}) = {gbsStorageResult.netBillableDays} Gün
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
                <span className="text-[11px] text-slate-500">Ardiye Matrahı</span>
                <div className="font-mono font-bold text-slate-900 dark:text-slate-100 mt-1">
                  ₺{gbsStorageResult.storageBaseTry.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
                <span className="text-[11px] text-slate-500">Ambar KDV (%{gbsStorageResult.vatRatePct})</span>
                <div className="font-mono font-bold text-slate-900 dark:text-slate-100 mt-1">
                  ₺{gbsStorageResult.vatTry.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 font-mono text-xs text-blue-950 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
              <div>Formül: ({gbsStorageResult.grossWeightKg} Kg / 1000) × {gbsStorageResult.netBillableDays} Net Gün × ₺{gbsStorageResult.dailyRatePerTonTry} = ₺{gbsStorageResult.storageBaseTry.toFixed(2)}</div>
              <div className="mt-1">Genel Toplam (+%{gbsStorageResult.vatRatePct} KDV): ₺{gbsStorageResult.storageBaseTry.toFixed(2)} + ₺{gbsStorageResult.vatTry.toFixed(2)} = <strong>₺{gbsStorageResult.totalWithVatTry.toFixed(2)}</strong></div>
            </div>

            {onSendToDeclaration && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onSendToDeclaration}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  <span>Beyanname Masraflarına Aktar</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form Controls */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-1.5">
              <Ship className="h-4 w-4 text-blue-600" />
              <span>Sevkiyat & Liman Bilgileri</span>
            </h2>

            <div className="space-y-4">
              {/* Port Selector */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Varış Limanı
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPort('famagusta')}
                    className={`p-2.5 rounded-md border text-xs font-semibold text-left transition-all cursor-pointer ${
                      selectedPort === 'famagusta'
                        ? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>Gazimağusa Limanı</span>
                    <span className="block text-[10px] font-normal text-slate-500 mt-0.5">Ana Konteyner Limanı</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPort('kyrenia')}
                    className={`p-2.5 rounded-md border text-xs font-semibold text-left transition-all cursor-pointer ${
                      selectedPort === 'kyrenia'
                        ? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>Girne Limanı</span>
                    <span className="block text-[10px] font-normal text-slate-500 mt-0.5">Ro-Ro & Turizm Limanı</span>
                  </button>
                </div>
              </div>

              {/* Cargo Type */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Konteyner / Yük Tipi
                </label>
                <select
                  value={cargoTypeId}
                  onChange={(e) => setCargoTypeId(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {DEFAULT_PORT_RATES.map((rate) => (
                    <option key={rate.id} value={rate.id}>
                      {rate.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Miktar ({currentRate.unit})
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              {/* Date Inputs */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Gemi Tahliye Tarihi
                  </label>
                  <input
                    type="date"
                    value={dischargeDate}
                    onChange={(e) => setDischargeDate(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Tahmini Çekiliş Tarihi
                  </label>
                  <input
                    type="date"
                    value={customsClearanceDate}
                    onChange={(e) => setCustomsClearanceDate(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Free-Time Adjustments */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Armatör Serbest Gün (Demuraj)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={customCarrierFreeDays}
                    onChange={(e) => setCustomCarrierFreeDays(Number(e.target.value) || 0)}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <span className="text-[10px] text-slate-400">Standart: {currentRate.carrierFreeDays} gün</span>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Liman Serbest Gün (Ardiye)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={customPortFreeDays}
                    onChange={(e) => setCustomPortFreeDays(Number(e.target.value) || 0)}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <span className="text-[10px] text-slate-400">Standart: {currentRate.portFreeDays} gün</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Info Box */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 mb-1">
              <Info className="h-4 w-4 text-blue-600" />
              <span>Demuraj vs Ardiye Farkı</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              <strong>Demuraj (Kira):</strong> Gemi acentesinin / armatörün konteynerini geç teslim etmeniz sebebiyle USD
              cinsinden kestiği ekipman gecikme cezasıdır.<br />
              <strong>Ardiye (İşgaliye):</strong> Gazimağusa veya Girne Liman Başkanlığı sahasında konteynerin işgal ettiği alan
              için TL üzerinden alınan kademeli depolama harcıdır.
            </p>
          </div>
        </div>

        {/* Right Column: Calculation Breakdown & Grand Total */}
        <div className="lg:col-span-7 space-y-5">
          {/* Summary Dashboard Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Liman & Demuraj Maliyet Özeti
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Toplam Bekleme: {totalDays} Gün
                  </h3>
                  <span className="text-xs text-slate-500">
                    ({quantity} {currentRate.unit} için)
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-500">Tahmini Toplam Maliyet</span>
                <p className="text-xl font-mono font-black text-slate-900 dark:text-slate-100">
                  ₺{grandTotalTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <span className="text-xs font-mono text-slate-500">
                  ${grandTotalUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })} (Kur: {usdTryRate})
                </span>
              </div>
            </div>

            {/* Cost Breakdown Rows */}
            <div className="space-y-3">
              {/* Row 1: Demurrage */}
              <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-600" />
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Armatör Demurajı (Konteyner Gecikme Kirası)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold font-mono text-slate-900 dark:text-slate-100">
                      ${carrierDemurrageBreakdown.totalDemurrageUsd.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 ml-1.5">
                      (₺{carrierDemurrageBreakdown.totalDemurrageTry.toLocaleString(undefined, { maximumFractionDigits: 0 })})
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                  <span>1. Kademe (1-7 g): ${carrierDemurrageBreakdown.tier1CostUsd}</span>
                  <span>2. Kademe (8-14 g): ${carrierDemurrageBreakdown.tier2CostUsd}</span>
                  <span>3. Kademe (15+ g): ${carrierDemurrageBreakdown.tier3CostUsd}</span>
                </div>
              </div>

              {/* Row 2: Port Storage (Ardiye) */}
              <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <Anchor className="h-4 w-4 text-blue-600" />
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Liman Sahası Ardiye Ücreti (Kademeli İşgaliye)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold font-mono text-slate-900 dark:text-slate-100">
                      ₺{portStorageBreakdown.totalArdiyeTry.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 ml-1.5">
                      (${portStorageBreakdown.totalArdiyeUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })})
                    </span>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 pt-1">
                  <span>
                    Serbest süreden ({customPortFreeDays} gün) sonraki{' '}
                    <strong>{portStorageBreakdown.billableDays} gün</strong> için cezalı kademeli ardiye tahakkuk etmiştir.
                  </span>
                </div>
              </div>

              {/* Row 3: Reefer Electricity if applicable */}
              {currentRate.cargoType === '40_reefer' && (
                <div className="p-3.5 rounded-lg border border-sky-200 bg-sky-50/60 dark:border-sky-900 dark:bg-sky-950/30">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-sky-900 dark:text-sky-200">
                      Reefer Soğutma & Elektrik Bağlama Ücreti ($45/gün)
                    </span>
                    <div className="text-right">
                      <span className="text-xs font-bold font-mono text-sky-900 dark:text-sky-200">
                        ${reeferPlugInCostUsd.toLocaleString()}
                      </span>
                      <span className="text-[11px] font-mono text-sky-600 ml-1.5">
                        (₺{reeferPlugInCostTry.toLocaleString(undefined, { maximumFractionDigits: 0 })})
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Row 4: Handling & Wharfage */}
              <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-slate-600" />
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Rıhtım Vinç, Tahliye & Elleçleme İşçiliği (THC)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold font-mono text-slate-900 dark:text-slate-100">
                      ₺{handlingTry.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 ml-1.5">
                      (${handlingUsd.toFixed(0)})
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Fast Release Cost Savings Advice */}
            <div className="mt-5 p-3 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong>Maliyet Azaltma Tavsiyesi:</strong> Eşyayı gemi tahliyesinden itibaren 5 gün içinde çekmeniz veya
                özel/genel antrepoya devretmeniz halinde{' '}
                <strong className="underline">
                  ₺{(carrierDemurrageBreakdown.totalDemurrageTry + portStorageBreakdown.totalArdiyeTry).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </strong>{' '}
                tutarında ardiye ve demuraj tasarrufu sağlanır!
              </div>
            </div>

            {/* Actions */}
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-mono">
                Gazimağusa Liman Başkanlığı Resmi Ardiye Tarifesi
              </span>
              {onSendToDeclaration && (
                <button
                  type="button"
                  onClick={onSendToDeclaration}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
                >
                  <span>Beyanname Masraflarına Aktar</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
