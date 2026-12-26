import {fx,quote} from '../Control';import {estimate} from '../utils/taxCalculator';
import {records} from '../utils/cloud';
import { VehicleLawChecklist, vehicleLawChecks, type VehicleReview } from './VehicleLawChecklist';
import { VehicleRegistrationPanel, type RegistrationValues } from './VehicleRegistrationPanel';
import { completeRegistrationDate, registrationFields } from '../../vehicleRegistration';
import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Car,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
} from 'lucide-react';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';
import { calculateImportTaxes, round2 } from '../utils/taxCalculator';

const routes = {
  JP: { name: 'Japonya', currency: 'JPY', document: 'İhracat / terkin belgesi, fatura ve şasi doğrulaması' },
  GB: { name: 'Birleşik Krallık', currency: 'GBP', document: 'V5C veya eşdeğer kayıt belgesi, fatura ve şasi doğrulaması' },
  TR: { name: 'Türkiye', currency: 'TRY', document: 'Ruhsat veya tescil belgesi, fatura ve varsa menşe ispatı' },
  other: { name: 'Diğer', currency: 'USD', document: 'Kayıt veya ihracat belgesi, fatura ve şasi doğrulaması' },
} as const;
type Route = keyof typeof routes;
const vehicleTaxes = {
  gvRate: 'Gümrük vergisi', fifRate: 'FİF', gtsfRate: 'GTSF', bandrolRate: 'Bandrol',
  rihtimRate: 'Rıhtım', stopajRate: 'Stopaj', kdvRate: 'KDV',
} as const;
type TaxKey = keyof typeof vehicleTaxes;

export interface DealershipVehicleImport {
  id: string;
  chassisNo: string;
  brandModel: string; // Örn. BMW 320d / Mercedes C200 / Toyota Corolla
  vehicleCategory: 'binek_8703' | 'ticari_8704' | 'motosiklet_8711';
  engineCc: number;
  vehicleAgeYears: number; // 0-3, 3-5, 5+
  cifCurrency: 'EUR' | 'USD' | 'GBP' | 'JPY' | 'TRY';
  cifAmount: number;
  exchangeRate: number;
  originCountry: string;
  shipmentRoute: Route;
  rateSource: string;
  rateDate: string;
  firstRegistration: string;
  steering: string;
  tariffCode: string;
  tariffSource: string;
  rates?: Record<TaxKey, number>;
  registration?: RegistrationValues;
  arrivalDate?: string;
  importPermit?: string;
  registrationChecked?: boolean;
  reviewAssignee?: string;
  reviewStatus?: 'pending' | 'reviewed';
  buyerDealerName: string;
  status: 'bekliyor' | 'gumruklendi' | 'plakalandi';
}

interface AutoDealershipImportModuleProps {
  onOpenInExplorer?: (gtip: string) => void;
  onSendToCalculator?: () => void;
}

const vehicleStorage = 'tarifepro_vehicle_portfolio_v1';
type PurchaseReview = VehicleReview & { name: string; route: string; origin: string; assignee: string; status: string };

function downloadPurchaseReview(vehicle: PurchaseReview) {
  const report = [
    'TarifePro · Araç satın alma ön incelemesi',
    'Araç: ' + (vehicle.name || '—'),
    'Şasi: ' + (vehicle.chassis || '—'),
    'Sınıf: ' + vehicle.category,
    'Sevk: ' + vehicle.route + ' / Menşe: ' + (vehicle.origin || '—'),
    'İlk tescil: ' + (vehicle.registration || '—') + ' / İmal: ' + (vehicle.manufacture || '—'),
    'Liman varışı: ' + (vehicle.arrival || '—') + ' / Direksiyon: ' + (vehicle.steering || '—'),
    'İthal izin no: ' + (vehicle.permit || '—'),
    'İnceleyen komisyoncu: ' + (vehicle.assignee || 'Atanmadı') + ' / Durum: ' + vehicle.status,
    '',
    ...vehicleLawChecks(vehicle).map(([label, status, detail]) => label + ' · ' + status + ' · ' + detail),
    '',
    'Satın alma ön incelemesidir. İthal izin kararı ve belge kapsamı ilgili kurumdan teyit edilmelidir.',
  ];
  downloadTextFile('arac-satin-alma-on-incelemesi.txt', report.join('\n'), 'text/plain;charset=utf-8');
}

export function AutoDealershipImportModule({
  onOpenInExplorer,
  onSendToCalculator,
}: AutoDealershipImportModuleProps) {
  const [vehicles, setVehicles] = useState<DealershipVehicleImport[]>(() => {
    try {
      const saved = JSON.parse(records.getItem(vehicleStorage) ?? '[]');
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });
  useEffect(() => {
    try { records.setItem(vehicleStorage, JSON.stringify(vehicles)); }
    catch { setStatusMsg('Tarayıcı depolamasına kaydedilemedi. Ön inceleme raporunu indirin.'); }
  }, [vehicles]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // New vehicle form state
  const [chassisNo, setChassisNo] = useState('');
  const [brandModel, setBrandModel] = useState('');
  const [vehicleCategory, setVehicleCategory] = useState<DealershipVehicleImport['vehicleCategory']>('binek_8703');
  const [engineCc, setEngineCc] = useState(0);
  const [vehicleAgeYears, setVehicleAgeYears] = useState(0);
  const [cifCurrency, setCifCurrency] = useState<DealershipVehicleImport['cifCurrency']>('JPY');
  const [cifAmount, setCifAmount] = useState(0);
  const [exchangeRate, setExchangeRate] = useState(0);
  const [originCountry, setOriginCountry] = useState('');
  const [buyerDealerName, setBuyerDealerName] = useState('');

  const [arrivalDate, setArrivalDate] = useState('');
  const [importPermit, setImportPermit] = useState('');
  const [reviewAssignee, setReviewAssignee] = useState('');
  const [registrationChecked, setRegistrationChecked] = useState(false);
  const [shipmentRoute, setShipmentRoute] = useState<Route>('JP');
  const [rateSource, setRateSource] = useState('');
  const [rateDate, setRateDate] = useState('');
  const [firstRegistration, setFirstRegistration] = useState('');
  const [registration, setRegistration] = useState<RegistrationValues>({});
  const [steering, setSteering] = useState('');
  const [tariffCode, setTariffCode] = useState('');
  const [tariffSource, setTariffSource] = useState('');
  const [taxInputs, setTaxInputs] = useState<Partial<Record<TaxKey, string>>>({});
  const [fallbackQuote, setFallbackQuote] = useState<{ rate: number; source: string; date: string }>();
  const [formError, setFormError] = useState('');
  const [rateBusy, setRateBusy] = useState(false);

  function applyRegistration(values: RegistrationValues) {
    setRegistration(values);
    setRegistrationChecked(false);
    if (values.chassis) setChassisNo(values.chassis);
    const name = [values.make, values.model].filter(Boolean).join(' ');
    if (name) setBrandModel(name);
    if (values.engineCc && /^\d+$/.test(values.engineCc)) setEngineCc(Number(values.engineCc));
    if (values.firstRegistration) setFirstRegistration(completeRegistrationDate(values.firstRegistration));
    if (values.steering) {
      const side = values.steering.toLocaleLowerCase('tr-TR');
      if (side === 'sağ' || side === 'right') setSteering('Sağ');
      if (side === 'sol' || side === 'left') setSteering('Sol');
    }
  }

  function changeCurrency(currency: DealershipVehicleImport['cifCurrency']) {
    setCifCurrency(currency);
    setExchangeRate(fx(currency));
    setRateSource(currency === 'TRY' ? 'TRY = 1' : fx(currency)?quote().source:'');
    setRateDate(fx(currency)?quote().date:'');
    setFallbackQuote(undefined);
  }

  async function fetchQuote() {
    const currency = cifCurrency;
    setFallbackQuote(undefined);
    setFormError('');
    setRateBusy(true);
    try {
      const response = await fetch('/api/rates/kktc-mb');
      const data = await response.json();
      const rate = Number(data.rates?.[currency]);
      if (!response.ok || !(rate > 0) || !data.effectiveDate) {
        throw new Error(data.error || 'Tarihli kur bulunamadı. Kuru elle girin.');
      }
      const date = String(data.effectiveDate).replace(/^(\d{2})[./](\d{2})[./](\d{4})$/, '$3-$2-$1');
      if (data.fallback) {
        setFallbackQuote({ rate, source: data.source, date });
      } else {
        setRateSource(data.source);
        setRateDate(date);
        setExchangeRate(rate);
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Kur alınamadı.');
    } finally {
      setRateBusy(false);
    }
  }

  const computeVehicleTaxes = (vehicle: DealershipVehicleImport) => {
    if (!vehicle.rates) return { cifTry: round2(vehicle.cifAmount * vehicle.exchangeRate) };
    return calculateImportTaxes({
      gtip: vehicle.tariffCode, description: vehicle.brandModel, currency: vehicle.cifCurrency,
      exchangeRate: vehicle.exchangeRate, fobAmount: vehicle.cifAmount, freightAmount: 0,
      insuranceAmount: 0, unit: 'Adet', quantity: 1, originRegime: 'third_country',
      importerStatus: 'commercial', domesticExpensesTry: 0, stampDutyTry: 0, fifPerUnitTry: 0,
      ...vehicle.rates,
    });
  };

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        v.brandModel.toLowerCase().includes(q) ||
        v.chassisNo.toLowerCase().includes(q) ||
        v.buyerDealerName.toLowerCase().includes(q) ||
        v.originCountry.toLowerCase().includes(q) || routes[v.shipmentRoute].name.toLowerCase().includes(q);

      const matchesCat = selectedCategory === 'all' || v.vehicleCategory === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [vehicles, searchQuery, selectedCategory]);

  const stats = useMemo(() => {
    let totalCifTry = 0;
    let totalTaxesTry = 0;
    let totalCount = vehicles.length;
    let registeredCount = 0;

    vehicles.forEach((v) => {
      const tax = computeVehicleTaxes(v);
      totalCifTry += tax.cifTry;
      if ('totalTaxesTry' in tax) totalTaxesTry += tax.totalTaxesTry;
      if (v.status === 'plakalandi' || v.status === 'gumruklendi') registeredCount++;
    });

    return {
      totalCount,
      totalCifTry,
      totalTaxesTry,
      registeredCount,
    };
  }, [vehicles]);

  const handleCreateVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (cifCurrency !== 'TRY' && (!(exchangeRate > 0) || !rateDate || !rateSource)) {
      setFormError('Yabancı para için geçerli birim kur ve kur tarihi girin.');
      return;
    }
    const keys = Object.keys(vehicleTaxes) as TaxKey[];
    const hasRates = keys.some((key) => (taxInputs[key] ?? '') !== '');
    if (hasRates && (!/^\d{12}$/.test(tariffCode.replaceAll('.', '').trim()) || !tariffSource.trim() ||
        keys.some((key) => (taxInputs[key] ?? '') === '' || !Number.isFinite(Number(taxInputs[key])) || Number(taxInputs[key]) < 0))) {
      setFormError('Vergi hesabı için 12 haneli GTİP, oran dayanağı ve tüm oranlar gerekir. Muaf kalem için 0 girin.');
      return;
    }
    const created: DealershipVehicleImport = {
      id: `veh-${Date.now()}`,
      chassisNo,
      brandModel,
      vehicleCategory,
      engineCc,
      vehicleAgeYears,
      cifCurrency,
      cifAmount,
      exchangeRate,
      originCountry, shipmentRoute, rateSource, rateDate, firstRegistration, steering,
      tariffCode, tariffSource, arrivalDate, importPermit, registrationChecked,
      reviewAssignee: reviewAssignee.trim(), reviewStatus: reviewAssignee.trim() ? 'pending' : undefined,
      registration: { ...registration, chassis: chassisNo, firstRegistration: firstRegistration || registration.firstRegistration,
        engineCc: engineCc > 0 ? String(engineCc) : registration.engineCc, steering: steering || registration.steering },
      rates: hasRates ? Object.fromEntries(keys.map((key) => [key, Number(taxInputs[key])])) as Record<TaxKey, number> : undefined,
      buyerDealerName,
      status: 'bekliyor',
    };

    setVehicles((prev) => [created, ...prev]);
    setIsModalOpen(false);
    setStatusMsg(`Araç (${brandModel} - Şasi: ${chassisNo}) galeri ithalat portföyüne eklendi.`);
  };

  const handleExportCsv = () => {
    const rows: string[][] = [
      ['Sasi_No', 'Marka_Model', 'Kategori', 'Motor_CC', 'Yas', 'Doviz', 'CIF_Tutar', 'Kur_TRY', 'Kur_Kaynagi', 'Kur_Tarihi', 'Sevk_Ulkesi', 'Mense', 'Ilk_Tescil', 'Liman_Varis_Tarihi', 'Ithal_Izin_No', 'Kocan_Kontrol_Edildi', 'Direksiyon', 'GTIP', 'Oran_Dayanagi', 'CIF_TRY', 'Toplam_Vergi_TRY', 'Alici_Galeri', 'Durum', ...Object.values(registrationFields)]
    ];
    vehicles.forEach((v) => {
      const tax = computeVehicleTaxes(v);
      rows.push([
        v.chassisNo,
        v.brandModel,
        v.vehicleCategory,
        String(v.engineCc),
        String(v.vehicleAgeYears),
        v.cifCurrency,
        String(v.cifAmount),
        String(v.exchangeRate), v.rateSource, v.rateDate, routes[v.shipmentRoute].name, v.originCountry,
        v.firstRegistration || v.registration?.firstRegistration || '', v.arrivalDate ?? '', v.importPermit ?? '', v.registrationChecked ? 'Evet' : 'Hayır', v.steering, v.tariffCode, v.tariffSource,
        tax.cifTry.toFixed(2),
        ('totalTaxesTry' in tax ? tax.totalTaxesTry.toFixed(2) : ''),
        v.buyerDealerName,
        v.status,
        ...(Object.keys(registrationFields) as (keyof RegistrationValues)[]).map((key) => v.registration?.[key] ?? ''),
      ]);
    });
    downloadTextFile('kktc_oto_galeri_arac_ithalat_portfoyu.csv', rows.map((r) => toCsvRow(r)).join('\n'));
    setStatusMsg('Oto galeri araç ithalat portföyü CSV olarak indirildi.');
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-bold shadow-sm">
                <Car className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  Oto Galeri & Araç İthalat Vergi Sihirbazı
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                    Fasıl 87 Araç ERP
                  </span>
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Japonya, Birleşik Krallık ve Türkiye’den araç ithalatı için kur, evrak ve maliyet ön hesabı.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>Portföyü CSV İndir</span>
            </button>

            <button
              type="button"
              onClick={() => { setRegistration({}); setReviewAssignee(''); setArrivalDate(''); setImportPermit(''); setRegistrationChecked(false); setChassisNo(''); setBrandModel(''); setEngineCc(0); setFirstRegistration(''); setSteering(''); setIsModalOpen(true); }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Yeni Araç İthalatı Ekle</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">İthal Araç Portföyü</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.totalCount}</span>
              <span className="text-[11px] text-slate-400">araç</span>
            </div>
          </div>

          <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">Gümrüklenen / Plakalanan</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold text-emerald-900 dark:text-emerald-100">{stats.registeredCount}</span>
              <span className="text-[11px] text-emerald-600">araç</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Toplam CIF Değeri</span>
            <div className="mt-1">
              <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                ₺{stats.totalCifTry.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">Oranı Girilen Araçların Vergi Tahmini</span>
            <div className="mt-1">
              <span className="text-base font-bold text-indigo-900 dark:text-indigo-100">
                ₺{stats.totalTaxesTry.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>
        </div>

        {/* Filter and Search */}
        <div className="mt-4 flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="relative min-w-[240px] flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Marka, model, şasi no, galeri adı veya menşe ara..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Tüm Araç Kategorileri</option>
              <option value="binek_8703">Binek Otomobil (87.03)</option>
              <option value="ticari_8704">Ticari Kamyonet (87.04)</option>
              <option value="motosiklet_8711">Motosiklet (87.11)</option>
            </select>
          </div>
        </div>

        {statusMsg && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Vehicles Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-semibold text-slate-600 dark:bg-slate-800/60 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Şasi No & Marka/Model</th>
                <th className="px-4 py-3">Kategori & Motor CC</th>
                <th className="px-4 py-3">Sevk, Menşe ve Yaş</th>
                <th className="px-4 py-3">CIF Tutar</th>
                <th className="px-4 py-3">Rıhtım</th>
                <th className="px-4 py-3">Toplam Vergi (TRY)</th>
                <th className="px-4 py-3">CIF + Tahmini Vergi</th>
                <th className="px-4 py-3">Galeri / Durum</th>
                <th className="px-4 py-3 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredVehicles.map((veh) => {
                const tax = computeVehicleTaxes(veh);
                return (
                  <tr key={veh.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100">{veh.brandModel}</div>
                      <div className="font-mono text-[10px] text-slate-400">{veh.chassisNo}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        {veh.vehicleCategory === 'binek_8703' ? 'Binek (87.03)' : veh.vehicleCategory === 'ticari_8704' ? 'Ticari (87.04)' : 'Motosiklet'}
                      </span>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-500">{veh.engineCc} cc</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-700 dark:text-slate-300">{routes[veh.shipmentRoute].name} / {veh.originCountry || 'Menşe teyit bekliyor'}</div>
                      <div className="text-[10px] text-slate-400">{veh.firstRegistration || veh.registration?.firstRegistration || `Yaklaşık ${veh.vehicleAgeYears} yaş`} · {veh.steering || 'Direksiyon teyit bekliyor'}</div>
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {veh.cifAmount.toLocaleString('tr-TR')} {veh.cifCurrency}
                      <div className="text-[10px] text-slate-400">{veh.rateSource} {veh.rateDate}</div>
                      <div className="text-[10px] text-slate-400">₺{tax.cifTry.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-purple-600">
                      {'rihtimTry' in tax ? '₺' + tax.rihtimTry.toLocaleString('tr-TR', { maximumFractionDigits: 0 }) : 'Oran bekliyor'}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-indigo-600">
                      {'totalTaxesTry' in tax ? '₺' + tax.totalTaxesTry.toLocaleString('tr-TR', { maximumFractionDigits: 0 }) : 'Oran bekliyor'}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-600">
                      {'totalCostTry' in tax ? '₺' + tax.totalCostTry.toLocaleString('tr-TR', { maximumFractionDigits: 0 }) : 'Oran bekliyor'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 dark:text-slate-200">{veh.buyerDealerName}</div>
                      <select
                        value={veh.status}
                        onChange={(e) => {
                          const val = e.target.value as DealershipVehicleImport['status'];
                          setVehicles((prev) =>
                            prev.map((v) => (v.id === veh.id ? { ...v, status: val } : v))
                          );
                        }}
                        className={`mt-0.5 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide cursor-pointer ${
                          veh.status === 'plakalandi'
                            ? 'bg-emerald-100 text-emerald-800'
                            : veh.status === 'gumruklendi'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        <option value="bekliyor">Bekliyor</option>
                        <option value="gumruklendi">Gümrüklendi</option>
                        <option value="plakalandi">Plakalandı</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" className="mr-2 text-xs underline" onClick={() => downloadPurchaseReview({
                        name: veh.brandModel, chassis: veh.chassisNo, category: veh.vehicleCategory,
                        route: routes[veh.shipmentRoute].name, origin: veh.originCountry,
                        registration: veh.firstRegistration || veh.registration?.firstRegistration || '',
                        manufacture: veh.registration?.manufactureDate || '', arrival: veh.arrivalDate ?? '',
                        steering: veh.steering, permit: veh.importPermit ?? '', confirmedDocument: Boolean(veh.registrationChecked),
                        assignee: veh.reviewAssignee ?? '', status: veh.reviewStatus === 'reviewed' ? 'İncelendi' : 'Teyit bekliyor',
                      })}>Ön inceleme raporu</button>
                      {veh.reviewAssignee && <div className="my-1 text-xs">
                        {veh.reviewAssignee} · {veh.reviewStatus === 'reviewed' ? 'İncelendi' : 'Teyit bekliyor'}
                        {veh.reviewStatus !== 'reviewed' && <button type="button" className="ml-1 underline"
                          onClick={() => setVehicles((all) => all.map((row) => row.id === veh.id ? { ...row, reviewStatus: 'reviewed' } : row))}>İncelendi işaretle</button>}
                      </div>}
                      <button
                        type="button"
                        onClick={() => {
                          setVehicles((prev) => prev.filter((v) => v.id !== veh.id));
                          setStatusMsg('Araç portföyden silindi.');
                        }}
                        className="rounded p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Vehicle Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Yeni Araç İthalat Vergi Hesabı Ekle
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateVehicle} className="space-y-4">
              <VehicleRegistrationPanel onApply={applyRegistration} />
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Şasi Numarası</span>
                  <input
                    type="text"
                    required
                    value={chassisNo}
                    onChange={(e) => { setChassisNo(e.target.value); setRegistrationChecked(false); }}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Marka / Model / Versiyon</span>
                  <input
                    type="text"
                    required
                    value={brandModel}
                    onChange={(e) => setBrandModel(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <label className="block text-xs">Sevk ülkesi
                <select className="ml-2 rounded border p-1" value={shipmentRoute} disabled={rateBusy}
                  onChange={(e) => {
                    const route = e.target.value as Route;
                    setShipmentRoute(route);
                    setOriginCountry('');
                    changeCurrency(routes[route].currency);
                  }}>
                  {Object.entries(routes).map(([key, route]) => <option value={key} key={key}>{route.name}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-3 gap-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Araç Sınıfı</span>
                  <select
                    value={vehicleCategory}
                    onChange={(e) => setVehicleCategory(e.target.value as DealershipVehicleImport['vehicleCategory'])}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="binek_8703">Binek (87.03)</option>
                    <option value="ticari_8704">Ticari (87.04)</option>
                    <option value="motosiklet_8711">Motosiklet (87.11)</option>
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Motor Hacmi (cc)</span>
                  <input
                    type="number"
                    required
                    min="50"
                    value={engineCc}
                    onChange={(e) => setEngineCc(Number(e.target.value) || 1600)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Araç Yaşı (Yıl)</span>
                  <input
                    type="number"
                    required
                    min="0"
                    value={vehicleAgeYears}
                    onChange={(e) => setVehicleAgeYears(Number(e.target.value) || 0)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Döviz</span>
                  <select
                    value={cifCurrency}
                    disabled={rateBusy}
                    onChange={(e) => changeCurrency(e.target.value as DealershipVehicleImport['cifCurrency'])}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="JPY">JPY (¥)</option>
                    <option value="TRY">TRY (₺)</option>
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">CIF Tutar</span>
                  <input
                    type="number"
                    required
                    min="0.01" step="any"
                    value={cifAmount}
                    onChange={(e) => setCifAmount(Number(e.target.value) || 0)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">1 {cifCurrency} için TRY kuru</span>
                  <input
                    type="number"
                    step="any" min="0" disabled={cifCurrency === 'TRY' || rateBusy}
                    value={exchangeRate || ''}
                    onChange={(e) => { setExchangeRate(Number(e.target.value)); setRateSource('Elle girildi'); setRateDate(''); }}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Belgeye göre menşe ülkesi</span>
                  <input
                    type="text"
                    value={originCountry}
                    onChange={(e) => setOriginCountry(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">İthalatçı Galeri / Alıcı</span>
                  <input
                    type="text"
                    required
                    value={buyerDealerName}
                    onChange={(e) => setBuyerDealerName(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              {cifCurrency !== 'TRY' && <div className="flex flex-wrap items-center gap-2 text-xs">
                <button type="button" className="rounded border px-2 py-1" disabled={rateBusy}
                  onClick={() => void fetchQuote()}>{rateBusy ? 'Kur alınıyor…' : 'Merkez Bankası kurunu al'}</button>
                <label>Kur tarihi <input type="date" className="rounded border p-1" value={rateDate}
                  onChange={(e) => { setRateDate(e.target.value); setRateSource('Elle girildi'); }} /></label>
                <span>{rateSource} {rateDate}</span>
                {fallbackQuote && <button type="button" className="rounded border px-2 py-1"
                  onClick={() => { setExchangeRate(fallbackQuote.rate); setRateSource(fallbackQuote.source);
                    setRateDate(fallbackQuote.date); setFallbackQuote(undefined); }}>
                  Alternatif {fallbackQuote.source} kurunu kullan · {fallbackQuote.date}
                </button>}
              </div>}
              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <label>İlk tescil tarihi <input className="rounded border p-1" type="date" value={firstRegistration}
                  onChange={(e) => setFirstRegistration(e.target.value)} /></label>
                <label>Direksiyon <select className="rounded border p-1" value={steering} onChange={(e) => setSteering(e.target.value)}>
                  <option value="">Teyit bekliyor</option><option>Sağ</option><option>Sol</option>
                </select></label>
              </div>
              <p className="text-xs">{routes[shipmentRoute].document}. Yaş, direksiyon ve ithal iznini sevkten önce teyit edin.
                {' '}<a className="underline" href="https://ticaret.gov.ct.tr/GEREKL%C4%B0-BELGELER" target="_blank" rel="noreferrer">Ticaret Dairesi belge listesi</a>.</p>
              {steering === 'Sol' && <p className="text-xs font-semibold text-amber-700">Sol direksiyon için uygulanabilir istisna ve ithal izni Ticaret Dairesiyle teyit edilmeli.</p>}
              <VehicleLawChecklist chassis={chassisNo}
                registration={firstRegistration || registration.firstRegistration || ''}
                manufacture={registration.manufactureDate || ''}
                steering={steering} category={vehicleCategory} arrival={arrivalDate} permit={importPermit}
                confirmedDocument={registrationChecked}
                onArrival={setArrivalDate} onPermit={setImportPermit} onDocument={setRegistrationChecked} />
              <section className="space-y-2 rounded border p-3 text-xs">
                <h3 className="font-semibold">Satın alma ön incelemesi</h3>
                <label>Teyit edecek komisyoncu
                  <input className="ml-2 rounded border p-1" value={reviewAssignee} maxLength={100}
                    onChange={(event) => setReviewAssignee(event.target.value)} />
                </label>
                <p>Araç kaydedildiğinde bu tarayıcıdaki portföyde teyit görevi açılır.</p>
                <button type="button" className="rounded border px-2 py-1" onClick={() => downloadPurchaseReview({
                  name: brandModel, chassis: chassisNo, category: vehicleCategory, route: routes[shipmentRoute].name,
                  origin: originCountry, registration: firstRegistration || registration.firstRegistration || '',
                  manufacture: registration.manufactureDate || '', arrival: arrivalDate, steering,
                  permit: importPermit, confirmedDocument: registrationChecked, assignee: reviewAssignee, status: 'Teyit bekliyor',
                })}>Satın alma raporunu indir</button>
              </section>
              <details className="space-y-2 text-xs">
                <summary>Vergi tahmini için doğrulanmış oranları gir</summary>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label>12 haneli GTİP <input className="block rounded border p-1" value={tariffCode}
                    onChange={(e) => setTariffCode(e.target.value)} /></label>
                  <label>Oran dayanağı <input className="block rounded border p-1" value={tariffSource}
                    onChange={(e) => setTariffSource(e.target.value)} /></label>
                  {(Object.keys(vehicleTaxes) as TaxKey[]).map((key) => <label key={key}>{vehicleTaxes[key]} (%)
                    <input className="block w-24 rounded border p-1" type="number" min="0" step="any" value={taxInputs[key] ?? ''}
                      onChange={(e) => setTaxInputs({ ...taxInputs, [key]: e.target.value })} /></label>)}
                </div>
                <p>Yüzdelik vergi ön hesabıdır. Maktu kalemleri ve tescil masraflarını ayrıca doğrulayın.</p>
              </details>
              {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit" disabled={rateBusy}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  Hesapla & Portföye Ekle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
