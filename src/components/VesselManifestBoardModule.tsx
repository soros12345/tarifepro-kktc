import {demo,useRecord} from '../utils/cloud';
import { ShipmentTrackingPanel } from './ShipmentTrackingPanel';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Anchor,
  ArrowRight,
  Boxes,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  HelpCircle,
  Navigation,
  Printer,
  RefreshCw,
  Search,
  Ship,
  Sparkles,
  Truck,
} from 'lucide-react';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';

interface VesselItem {
  id: string;
  name: string;
  flag: string;
  agency: string;
  port: 'Gazimağusa Limanı' | 'Girne Limanı';
  berth: string;
  manifestNo: string;
  etaDate: string;
  ataDate?: string;
  status: 'Açıkta Bekliyor' | 'Rıhtımda / Boşaltılıyor' | 'Tahliye Tamamlandı' | 'Ayrıldı';
  containerCount: number;
}

interface ContainerTrackingItem {
  id: string;
  containerNo: string;
  vesselName: string;
  lineCarrier: 'Arkas Line' | 'Turkon Line' | 'Maersk' | 'MSC' | 'Grimaldi';
  containerType: '20_dc' | '40_hc' | '40_reefer' | 'roro_vehicle';
  sealNo: string;
  grossWeightKg: number;
  dischargeDate: string;
  freeTimeDays: number;
  status: 'Liman Sahasında (Serbest Sürede)' | 'Muayenede (Sarı/Kırmızı Hat)' | 'Ordino Alındı / Çıkışa Hazır' | 'Kapı Çıkışı Yapıldı' | 'Demuraj Riski!';
  consignee: string;
}

const INITIAL_VESSELS: VesselItem[] = [
  {
    id: 'v_1',
    name: 'M/V Akdeniz Star',
    flag: 'Türkiye (TR)',
    agency: 'Toros Denizcilik Ltd.',
    port: 'Gazimağusa Limanı',
    berth: 'Rıhtım No: 2 (Konteyner Terminali)',
    manifestNo: 'ÖZ-2026/084',
    etaDate: '2026-03-02',
    ataDate: '2026-03-02 08:30',
    status: 'Rıhtımda / Boşaltılıyor',
    containerCount: 140,
  },
  {
    id: 'v_2',
    name: 'M/V Kyrenia Express',
    flag: 'Panama (PA)',
    agency: 'Ada Shipping Ltd.',
    port: 'Girne Limanı',
    berth: 'Ro-Ro Rampası 1',
    manifestNo: 'ÖZ-2026/085',
    etaDate: '2026-03-03',
    status: 'Açıkta Bekliyor',
    containerCount: 45,
  },
  {
    id: 'v_3',
    name: 'M/V Toros Trader',
    flag: 'Malta (MT)',
    agency: 'Akdeniz Acenteliği',
    port: 'Gazimağusa Limanı',
    berth: 'Rıhtım No: 4',
    manifestNo: 'ÖZ-2026/081',
    etaDate: '2026-02-27',
    ataDate: '2026-02-27 14:00',
    status: 'Tahliye Tamamlandı',
    containerCount: 195,
  },
];

const INITIAL_CONTAINERS: ContainerTrackingItem[] = [
  {
    id: 'c_1',
    containerNo: 'ARKU 849102-4',
    vesselName: 'M/V Akdeniz Star',
    lineCarrier: 'Arkas Line',
    containerType: '40_hc',
    sealNo: 'ARK-SEAL-99214',
    grossWeightKg: 24500,
    dischargeDate: '2026-03-02',
    freeTimeDays: 7,
    status: 'Liman Sahasında (Serbest Sürede)',
    consignee: 'Kıbrıs Teknoloji Ltd.',
  },
  {
    id: 'c_2',
    containerNo: 'TRKU 309144-8',
    vesselName: 'M/V Toros Trader',
    lineCarrier: 'Turkon Line',
    containerType: '20_dc',
    sealNo: 'TRK-SEAL-11029',
    grossWeightKg: 18200,
    dischargeDate: '2026-02-27',
    freeTimeDays: 7,
    status: 'Ordino Alındı / Çıkışa Hazır',
    consignee: 'Ada Yapı Malzemeleri',
  },
  {
    id: 'c_3',
    containerNo: 'MSCU 551982-1',
    vesselName: 'M/V Toros Trader',
    lineCarrier: 'MSC',
    containerType: '40_reefer',
    sealNo: 'MSC-SEAL-80419',
    grossWeightKg: 26000,
    dischargeDate: '2026-02-25',
    freeTimeDays: 5,
    status: 'Demuraj Riski!',
    consignee: 'Kuzey Akdeniz Gıda Ltd.',
  },
  {
    id: 'c_4',
    containerNo: 'MAEU 192837-5',
    vesselName: 'M/V Akdeniz Star',
    lineCarrier: 'Maersk',
    containerType: '40_hc',
    sealNo: 'MAE-SEAL-33918',
    grossWeightKg: 21800,
    dischargeDate: '2026-03-02',
    freeTimeDays: 7,
    status: 'Muayenede (Sarı/Kırmızı Hat)',
    consignee: 'Doğu Otomotiv A.Ş.',
  },
];

export function VesselManifestBoardModule({ onOpenDemurrage }: { onOpenDemurrage?: () => void }) {
  const [vessels] = useState<VesselItem[]>(demo?INITIAL_VESSELS:[]);
  const [containers, setContainers] = useRecord<ContainerTrackingItem[]>('containers',demo?INITIAL_CONTAINERS:[]);
  const [searchQuery, setSearchQuery] = useState('');
  const [carrierFilter, setCarrierFilter] = useState('all');
  const [activeTab, setActiveTab] = useState<'containers' | 'vessels'>('containers');

  const filteredContainers = useMemo(() => {
    return containers.filter((c) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        c.containerNo.toLowerCase().includes(q) ||
        c.consignee.toLowerCase().includes(q) ||
        c.vesselName.toLowerCase().includes(q) ||
        c.sealNo.toLowerCase().includes(q);
      const matchCarrier = carrierFilter === 'all' || c.lineCarrier === carrierFilter;
      return matchSearch && matchCarrier;
    });
  }, [containers, searchQuery, carrierFilter]);

  const formatContainerTypeLabel = (type: ContainerTrackingItem['containerType']) => {
    switch (type) {
      case '20_dc':
        return "20' DC";
      case '40_hc':
        return "40' HC";
      case '40_reefer':
        return "40' Reefer";
      case 'roro_vehicle':
        return 'Ro-Ro Araç';
    }
  };

  const handleExportCsv = () => {
    const csv = [
      toCsvRow(['KKTC LİMAN GEMİ VE KONTEYNER MANİFESTO TAKİP LİSTESİ']),
      toCsvRow([
        'Konteyner No',
        'Gemi Adı',
        'Armatör',
        'Tip',
        'Mühür No',
        'Brüt Kg',
        'Tahliye Tarihi',
        'Alıcı (İthalatçı)',
        'Durum',
      ]),
      ...containers.map((c) =>
        toCsvRow([
          c.containerNo,
          c.vesselName,
          c.lineCarrier,
          formatContainerTypeLabel(c.containerType),
          c.sealNo,
          c.grossWeightKg,
          c.dischargeDate,
          c.consignee,
          c.status,
        ])
      ),
    ].join('\n');

    downloadTextFile(
      `kktc_liman_manifestosu_${new Date().toISOString().split('T')[0]}.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Ship className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Konteyner ve Gemi Manifesto Panosu
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Deniz Yolu ile İthalat-İhracat (Gemi Yük Bildirgeleri) Tüzüğü uyarınca Gazimağusa ve Girne Limanları gemi
            yanaşma takvimi, özet beyan ve konteyner serbest süre takibi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onOpenDemurrage && (
            <button
              type="button"
              onClick={onOpenDemurrage}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Clock className="h-3.5 w-3.5 text-blue-600" />
              <span>Ardiye & Demuraj Hesapla</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-xs"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Örnek Manifesto (CSV)</span>
          </button>
        </div>
      </div>

      <ShipmentTrackingPanel />
      <p className="text-xs text-slate-600 dark:text-slate-300">Aşağıdaki pano örnek verileri gösterir.</p>
      {/* View Switcher Tabs */}
      <div className="flex items-center gap-3 mb-5 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('containers')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
            activeTab === 'containers'
              ? 'bg-blue-700 text-white dark:bg-blue-600'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <Boxes className="h-3.5 w-3.5" />
          <span>Konteyner Envanter & Durum Panosu ({containers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('vessels')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
            activeTab === 'vessels'
              ? 'bg-blue-700 text-white dark:bg-blue-600'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <Ship className="h-3.5 w-3.5" />
          <span>Gemi Yanaşma & Manifesto Takvimi ({vessels.length})</span>
        </button>
      </div>

      {activeTab === 'containers' ? (
        <div className="space-y-4">
          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Konteyner No, Alıcı veya Mühür ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-slate-500 shrink-0" />
              <select
                value={carrierFilter}
                onChange={(e) => setCarrierFilter(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">Tüm Armatörler</option>
                <option value="Arkas Line">Arkas Line</option>
                <option value="Turkon Line">Turkon Line</option>
                <option value="Maersk">Maersk</option>
                <option value="MSC">MSC</option>
              </select>
            </div>
          </div>

          {/* Containers Table */}
          <div className="rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3">Konteyner No</th>
                  <th className="p-3">Armatör & Tip</th>
                  <th className="p-3">Gemi & Manifesto</th>
                  <th className="p-3">Mühür No (Seal)</th>
                  <th className="p-3">Brüt Ağırlık</th>
                  <th className="p-3">Tahliye Tarihi</th>
                  <th className="p-3">Alıcı (İthalatçı)</th>
                  <th className="p-3">Durum & Serbest Süre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredContainers.map((c) => {
                  const isDemurrageRisk = c.status === 'Demuraj Riski!';
                  const isReady = c.status === 'Ordino Alındı / Çıkışa Hazır';

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="p-3 font-mono font-bold text-blue-700 dark:text-blue-400">
                        {c.containerNo}
                      </td>
                      <td className="p-3">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 block">{c.lineCarrier}</span>
                        <span className="text-[10px] text-slate-500">{formatContainerTypeLabel(c.containerType)}</span>
                      </td>
                      <td className="p-3">
                        <span className="text-slate-800 dark:text-slate-200">{c.vesselName}</span>
                      </td>
                      <td className="p-3 font-mono text-slate-600 dark:text-slate-400">{c.sealNo}</td>
                      <td className="p-3 font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {c.grossWeightKg.toLocaleString()} kg
                      </td>
                      <td className="p-3 font-mono text-slate-500">{c.dischargeDate}</td>
                      <td className="p-3 font-medium text-slate-900 dark:text-slate-100">{c.consignee}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isDemurrageRisk
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                              : isReady
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Vessel Schedule Board */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {vessels.map((v) => (
            <div
              key={v.id}
              className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 text-xs space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{v.name}</h3>
                  <span className="text-[11px] text-slate-500">{v.flag} · {v.agency}</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  {v.status}
                </span>
              </div>

              <div className="space-y-1.5 text-slate-600 dark:text-slate-400">
                <p><strong>Liman:</strong> {v.port}</p>
                <p><strong>Yanaşma Yeri:</strong> {v.berth}</p>
                <p><strong>Özet Beyan No:</strong> <span className="font-mono text-blue-700 dark:text-blue-400 font-bold">{v.manifestNo}</span></p>
                <p><strong>Tahmini / Fiili Varış:</strong> {v.ataDate || v.etaDate}</p>
                <p><strong>Yük Miktarı:</strong> <span className="font-bold text-slate-900 dark:text-slate-100">{v.containerCount} TEU / Parça</span></p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
