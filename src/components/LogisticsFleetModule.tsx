import {demo,useRecord} from '../utils/cloud';
import { ShipmentTrackingPanel } from './ShipmentTrackingPanel';
import { useMemo, useState } from 'react';
import {
  Anchor,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  MapPin,
  Plus,
  Search,
  Ship,
  Trash2,
  Truck,
} from 'lucide-react';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';

export interface LogisticsFleetTrip {
  id: string;
  tripNo: string; // Örn. TR-KK-2026/041
  carrierName: string; // Örn. Akgünler Denizcilik / Filo Nakliyat
  vesselOrVehicle: string; // Örn. M/V Kirenia / TIR 34 ABC 78
  departurePort: string; // Mersin Limanı / Taşucu
  arrivalPort: string; // Gazimağusa Limanı / Girne Limanı
  driverName: string;
  plateNo: string;
  containerOrCargo: string;
  declarationRef: string; // İlgili Gümrük Beyanname No
  status: 'yolda' | 'limanda' | 'muayenede' | 'kapi_cikti' | 'teslim_edildi';
  freightUsd: number;
  portFeeTry: number;
  etdDate: string;
  etaDate: string;
}

interface LogisticsFleetModuleProps {
  onOpenDemurrage?: () => void;
  onOpenManifest?: () => void;
}

const INITIAL_TRIPS: LogisticsFleetTrip[] = [
  {
    id: 'trip-1',
    tripNo: 'TR-KK-2026/101',
    carrierName: 'Akgünler Ro-Ro Lojistik',
    vesselOrVehicle: 'M/V Akdeniz 1 / TIR 34 ZK 4521',
    departurePort: 'Mersin Limanı',
    arrivalPort: 'Gazimağusa Limanı',
    driverName: 'Mehmet Yılmaz',
    plateNo: '34 ZK 4521',
    containerOrCargo: '40 HC Konteyner (Gıda & Market)',
    declarationRef: 'DEC-2026-001',
    status: 'limanda',
    freightUsd: 1400,
    portFeeTry: 12500,
    etdDate: '2026-05-10',
    etaDate: '2026-05-11',
  },
  {
    id: 'trip-2',
    tripNo: 'TR-KK-2026/102',
    carrierName: 'Fsh Denizcilik & Nakliyat',
    vesselOrVehicle: 'Tasucu Ro-Ro / TIR 06 AC 992',
    departurePort: 'Taşucu Limanı',
    arrivalPort: 'Girne Limanı',
    driverName: 'Ahmet Demir',
    plateNo: '06 AC 992',
    containerOrCargo: 'Lowbed Dorse (İş Makinesi)',
    declarationRef: 'DEC-2026-042',
    status: 'muayenede',
    freightUsd: 2200,
    portFeeTry: 18400,
    etdDate: '2026-05-11',
    etaDate: '2026-05-12',
  },
  {
    id: 'trip-3',
    tripNo: 'TR-KK-2026/103',
    carrierName: 'Kıbrıs Türk Kargo',
    vesselOrVehicle: 'Uçak / Ercan Kargo',
    departurePort: 'İstanbul Havalimanı (IST)',
    arrivalPort: 'Ercan Havalimanı (ECN)',
    driverName: 'Hava Kargo Operasyon',
    plateNo: 'Kargo Uçuşu',
    containerOrCargo: 'Paletli Elektronik Parça',
    declarationRef: 'DEC-2026-088',
    status: 'kapi_cikti',
    freightUsd: 950,
    portFeeTry: 4500,
    etdDate: '2026-05-12',
    etaDate: '2026-05-12',
  },
];

export function LogisticsFleetModule({
  onOpenDemurrage,
  onOpenManifest,
}: LogisticsFleetModuleProps) {
  const [trips, setTrips] = useRecord<LogisticsFleetTrip[]>('trips',demo?INITIAL_TRIPS:[]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isNewTripModalOpen, setIsNewTripModalOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // New trip form state
  const [newTripNo, setNewTripNo] = useState(demo?(`TR-KK-2026/${Math.floor(110 + Math.random() * 890)}`):'');
  const [newCarrier, setNewCarrier] = useState(demo?('Akgünler Ro-Ro'):'');
  const [newVehicle, setNewVehicle] = useState(demo?('M/V Feribot / TIR 10 KK 500'):'');
  const [newDeparture, setNewDeparture] = useState(demo?('Mersin Limanı'):'');
  const [newArrival, setNewArrival] = useState(demo?('Gazimağusa Limanı'):'');
  const [newDriver, setNewDriver] = useState(demo?('Hasan Ali'):'');
  const [newPlate, setNewPlate] = useState(demo?('10 KK 500'):'');
  const [newCargo, setNewCargo] = useState(demo?('20 DC Konteyner (Genel Eşya)'):'');
  const [newFreightUsd, setNewFreightUsd] = useState(demo?(1200):0);
  const [newPortFeeTry, setNewPortFeeTry] = useState(demo?(9500):0);

  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        t.tripNo.toLowerCase().includes(q) ||
        t.carrierName.toLowerCase().includes(q) ||
        t.driverName.toLowerCase().includes(q) ||
        t.plateNo.toLowerCase().includes(q) ||
        t.containerOrCargo.toLowerCase().includes(q) ||
        t.declarationRef.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [trips, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    let totalFreightUsd = 0;
    let totalPortFeeTry = 0;
    let onWayCount = 0;
    let atPortCount = 0;

    trips.forEach((t) => {
      totalFreightUsd += t.freightUsd;
      totalPortFeeTry += t.portFeeTry;
      if (t.status === 'yolda') onWayCount++;
      if (t.status === 'limanda' || t.status === 'muayenede') atPortCount++;
    });

    return {
      totalTrips: trips.length,
      totalFreightUsd,
      totalPortFeeTry,
      onWayCount,
      atPortCount,
    };
  }, [trips]);

  const handleCreateTrip = (e: React.FormEvent) => {
    e.preventDefault();
    const created: LogisticsFleetTrip = {
      id: `trip-${Date.now()}`,
      tripNo: newTripNo,
      carrierName: newCarrier,
      vesselOrVehicle: newVehicle,
      departurePort: newDeparture,
      arrivalPort: newArrival,
      driverName: newDriver,
      plateNo: newPlate,
      containerOrCargo: newCargo,
      declarationRef: `DEC-2026-${Math.floor(100 + Math.random() * 900)}`,
      status: 'yolda',
      freightUsd: newFreightUsd,
      portFeeTry: newPortFeeTry,
      etdDate: new Date().toISOString().split('T')[0],
      etaDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    };

    setTrips((prev) => [created, ...prev]);
    setIsNewTripModalOpen(false);
    setStatusMsg(`Sefer ${created.tripNo} başarıyla oluşturuldu ve filo operasyonuna eklendi.`);
  };

  const handleExportCsv = () => {
    const rows: string[][] = [
      ['Sefer_No', 'Tasima_Firmasi', 'Gemi_Arac', 'Kalkis', 'Varis', 'Sofor', 'Plaka', 'Yuk_Konteyner', 'Beyanname_Ref', 'Durum', 'Navlun_USD', 'Liman_Gideri_TRY']
    ];
    trips.forEach((t) => {
      rows.push([
        t.tripNo,
        t.carrierName,
        t.vesselOrVehicle,
        t.departurePort,
        t.arrivalPort,
        t.driverName,
        t.plateNo,
        t.containerOrCargo,
        t.declarationRef,
        t.status,
        String(t.freightUsd),
        String(t.portFeeTry),
      ]);
    });
    downloadTextFile('kktc_lojistik_filo_seferleri.csv', rows.map((r) => toCsvRow(r)).join('\n'));
    setStatusMsg('Lojistik filo sefer raporu CSV formatında indirildi.');
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 space-y-6">
      <ShipmentTrackingPanel />
      <p className="text-xs text-slate-600 dark:text-slate-300">Operasyon panosu örnek seferlerle başlar.</p>
      {/* Top Banner */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-bold shadow-sm">
                <Truck className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  Lojistik & Ro-Ro Filo Operasyon Yönetimi
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                    Mersin ⇄ KKTC Lojistik
                  </span>
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mersin, Taşucu ve İskenderun limanlarından Gazimağusa, Girne ve Ercan’a yapılan Ro-Ro seferleri, TIR filosu, navlun ve gümrük beyanname eşleme takibi.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenDemurrage && (
              <button
                type="button"
                onClick={onOpenDemurrage}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors cursor-pointer"
              >
                <Anchor className="h-4 w-4 text-blue-600" />
                <span>Liman Ardiye & Demuraj</span>
              </button>
            )}

            {onOpenManifest && (
              <button
                type="button"
                onClick={onOpenManifest}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors cursor-pointer"
              >
                <Ship className="h-4 w-4 text-indigo-600" />
                <span>Gemi Manifesto Panosu</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>Seferleri CSV İndir</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNewTripModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Yeni Ro-Ro / Sefer Ekle</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Aktif Sefer Sayısı</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.totalTrips}</span>
              <span className="text-[11px] text-slate-400">sefer</span>
            </div>
          </div>

          <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 dark:border-blue-900/50 dark:bg-blue-950/20">
            <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300">Yoldaki / Denizdeki</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold text-blue-900 dark:text-blue-100">{stats.onWayCount}</span>
              <span className="text-[11px] text-blue-600/80">araç</span>
            </div>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">Limanda / Muayenede</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold text-amber-900 dark:text-amber-100">{stats.atPortCount}</span>
              <span className="text-[11px] text-amber-600">bekliyor</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Toplam Navlun Hacmi</span>
            <div className="mt-1">
              <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                ${stats.totalFreightUsd.toLocaleString('tr-TR')}
              </span>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">Liman Giderleri</span>
            <div className="mt-1">
              <span className="text-base font-bold text-emerald-900 dark:text-emerald-100">
                ₺{stats.totalPortFeeTry.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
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
              placeholder="Sefer no, taşıyıcı firma, şoför, plaka veya beyanname ara..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Tüm Sefer Durumları</option>
              <option value="yolda">Yolda / Denizde</option>
              <option value="limanda">Limanda (Tahliyede)</option>
              <option value="muayenede">Gümrük Muayenede</option>
              <option value="kapi_cikti">Kapı Çıkış Yaptı</option>
              <option value="teslim_edildi">Teslim Edildi</option>
            </select>
          </div>
        </div>

        {statusMsg && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Trips Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-semibold text-slate-600 dark:bg-slate-800/60 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Sefer No & Taşıyıcı</th>
                <th className="px-4 py-3">Gemi / Araç & Plaka</th>
                <th className="px-4 py-3">Güzergah (Kalkış → Varış)</th>
                <th className="px-4 py-3">Şoför & Yük / Konteyner</th>
                <th className="px-4 py-3">Gümrük Beyanname</th>
                <th className="px-4 py-3">Navlun & Liman</th>
                <th className="px-4 py-3">Sefer Durumu</th>
                <th className="px-4 py-3 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTrips.map((trip) => (
                <tr key={trip.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <span className="font-bold text-blue-700 dark:text-blue-400">{trip.tripNo}</span>
                    <div className="text-[10px] text-slate-500">{trip.carrierName}</div>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                    <div>{trip.vesselOrVehicle}</div>
                    <div className="font-mono text-[10px] text-slate-400">{trip.plateNo}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-slate-700 dark:text-slate-300">{trip.departurePort}</div>
                    <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                      ↓ {trip.arrivalPort}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800 dark:text-slate-200">{trip.driverName}</div>
                    <div className="text-[10px] text-slate-500 truncate max-w-[180px]">{trip.containerOrCargo}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {trip.declarationRef}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono">
                    <div className="font-bold text-slate-800 dark:text-slate-200">${trip.freightUsd}</div>
                    <div className="text-[10px] text-emerald-600">₺{trip.portFeeTry.toLocaleString('tr-TR')}</div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={trip.status}
                      onChange={(e) => {
                        const val = e.target.value as LogisticsFleetTrip['status'];
                        setTrips((prev) =>
                          prev.map((t) => (t.id === trip.id ? { ...t, status: val } : t))
                        );
                      }}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide cursor-pointer ${
                        trip.status === 'teslim_edildi' || trip.status === 'kapi_cikti'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : trip.status === 'muayenede' || trip.status === 'limanda'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                      }`}
                    >
                      <option value="yolda">Yolda</option>
                      <option value="limanda">Limanda</option>
                      <option value="muayenede">Muayenede</option>
                      <option value="kapi_cikti">Kapı Çıktı</option>
                      <option value="teslim_edildi">Teslim Edildi</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setTrips((prev) => prev.filter((t) => t.id !== trip.id));
                        setStatusMsg(`Sefer ${trip.tripNo} silindi.`);
                      }}
                      className="rounded p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Trip Modal */}
      {isNewTripModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Yeni Ro-Ro / Lojistik Seferi Oluştur
              </h2>
              <button
                type="button"
                onClick={() => setIsNewTripModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTrip} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Sefer No</span>
                  <input
                    type="text"
                    required
                    value={newTripNo}
                    onChange={(e) => setNewTripNo(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Taşıyıcı / Lojistik Firma</span>
                  <input
                    type="text"
                    required
                    value={newCarrier}
                    onChange={(e) => setNewCarrier(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Gemi veya Araç / Dorse</span>
                  <input
                    type="text"
                    required
                    value={newVehicle}
                    onChange={(e) => setNewVehicle(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Plaka No</span>
                  <input
                    type="text"
                    required
                    value={newPlate}
                    onChange={(e) => setNewPlate(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Kalkış Limanı</span>
                  <select
                    value={newDeparture}
                    onChange={(e) => setNewDeparture(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="Mersin Limanı">Mersin Limanı</option>
                    <option value="Taşucu Limanı">Taşucu Limanı</option>
                    <option value="İskenderun Limanı">İskenderun Limanı</option>
                    <option value="İstanbul Havalimanı (IST)">İstanbul Havalimanı (IST)</option>
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Varış Limanı (KKTC)</span>
                  <select
                    value={newArrival}
                    onChange={(e) => setNewArrival(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="Gazimağusa Limanı">Gazimağusa Limanı</option>
                    <option value="Girne Limanı">Girne Limanı</option>
                    <option value="Ercan Havalimanı (ECN)">Ercan Havalimanı (ECN)</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Şoför Adı Soyadı</span>
                  <input
                    type="text"
                    required
                    value={newDriver}
                    onChange={(e) => setNewDriver(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Yük / Konteyner Cinsi</span>
                  <input
                    type="text"
                    required
                    value={newCargo}
                    onChange={(e) => setNewCargo(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Navlun Bedeli (USD)</span>
                  <input
                    type="number"
                    min="0"
                    value={newFreightUsd}
                    onChange={(e) => setNewFreightUsd(Number(e.target.value) || 0)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Liman Ardiye & Masraf (TRY)</span>
                  <input
                    type="number"
                    min="0"
                    value={newPortFeeTry}
                    onChange={(e) => setNewPortFeeTry(Number(e.target.value) || 0)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewTripModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  Seferi Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
