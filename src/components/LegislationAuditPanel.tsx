import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Info,
  Scale,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { TariffItem } from '../types/tariff';
import { KKTC_CUSTOMS_REGULATIONS } from './LegislationModule';

interface LegislationAuditPanelProps {
  items: TariffItem[];
  onSendToCalculator: (item: TariffItem) => void;
  onOpenInExplorer: (gtip: string) => void;
}

export function LegislationAuditPanel({
  items,
  onSendToCalculator,
  onOpenInExplorer,
}: LegislationAuditPanelProps) {
  const [selectedGtip, setSelectedGtip] = useState<string>(
    items[0]?.gtip ?? '2203.00.10.00.00'
  );
  const [customSearch, setCustomSearch] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('Tümü');

  const currentItem = useMemo(() => {
    return items.find((i) => i.gtip === selectedGtip) ?? items[0] ?? null;
  }, [items, selectedGtip]);

  const searchFilteredItems = useMemo(() => {
    const q = customSearch.trim().toLowerCase();
    if (!q) return items.slice(0, 50);
    return items.filter(
      (it) =>
        it.gtip.toLowerCase().includes(q) || it.description.toLowerCase().includes(q)
    ).slice(0, 50);
  }, [items, customSearch]);

  // Evaluate applicability of each of the 28 Tüzükler based on currentItem
  const auditedRegulations = useMemo(() => {
    if (!currentItem) return [];
    const chapter = parseInt(currentItem.chapterCode || '0', 10);
    const desc = currentItem.description.toLowerCase();

    return KKTC_CUSTOMS_REGULATIONS.map((tuzuk) => {
      let status: 'zorunlu' | 'bilgi' | 'muaf' = 'bilgi';
      let auditNote = tuzuk.summary;
      let severity: 'bilgi' | 'uyari' | 'kritik' = 'bilgi';

      // Rule mappings for the 28 Tüzükler
      if (tuzuk.number === 1) {
        // Bira Tüzüğü
        if (chapter === 22 || desc.includes('bira') || desc.includes('malt')) {
          status = 'zorunlu';
          severity = 'kritik';
          auditNote = 'Bira ve malt bazlı içecekler için Bira Tüzüğü gereği Sağlık Dairesi analizi, alkol derecesi tespiti ve yüksek FİF (Fiyat İstikrar Fonu) tahakkuku zorunludur.';
        } else {
          status = 'muaf';
        }
      } else if (tuzuk.number === 2) {
        // Deniz Yolu ile İthalat (Gemi Yük Bildirgeleri) Tüzüğü
        status = 'zorunlu';
        auditNote = 'Denizyoluyla yapılan tüm ticari ithalatlarda gemi acentesi tarafından elektronik yük bildirimi (manifesto) sunulması zorunludur.';
      } else if (tuzuk.number === 3) {
        // Çift Kanal (Yeşil-Kırmızı) Uygulaması Tüzüğü
        status = 'bilgi';
        auditNote = 'Yolcu beraberi veya ticari eşya girişlerinde beyana tabi durumlar için Yeşil/Kırmızı hat kontrol protokolü geçerlidir.';
      } else if (tuzuk.number >= 4 && tuzuk.number <= 15) {
        // Geçici İthaller Tüzükleri (4 ile 15 arası)
        if (desc.includes('ambalaj') || tuzuk.number === 4) {
          if (desc.includes('ambalaj')) {
            status = 'zorunlu';
            severity = 'uyari';
            auditNote = 'Geçici İthaller (Ambalaj Malzemesi) Tüzüğü uyarınca teminat karşılığı geçici kabul rejimine tabidir.';
          }
        } else if (chapter === 87 && (tuzuk.number === 10 || tuzuk.number === 14)) {
          status = 'zorunlu';
          severity = 'uyari';
          auditNote = 'Taşıt ve binek araç ithalatlarında geçici kabul / özel taşıt tüzüğü şartları uygulanır.';
        } else {
          status = 'bilgi';
        }
      } else if (tuzuk.number === 16 || tuzuk.number === 17) {
        // Gemi ve Uçaklar Akaryakıt / Erzak Tüzüğü
        if (chapter === 27) {
          status = 'zorunlu';
          severity = 'uyari';
          auditNote = 'Akaryakıt ve bunker maddelerinde Gemi Akaryakıt Tüzüğü ve ÖTV/FİF istisnaları denetlenir.';
        } else {
          status = 'muaf';
        }
      } else if (tuzuk.number === 18 || tuzuk.number === 19) {
        // Gümrük Komisyoncuları & Harçlar Tüzüğü
        status = 'zorunlu';
        auditNote = 'Ticari beyannamelerin tescilinde yetkili gümrük müşavirliği ve resmi işlem harçları tarifesi esastır.';
      } else if (tuzuk.number === 20 || tuzuk.number === 21) {
        // Kişisel Muafiyetler & Free-Shop Tüzüğü
        status = 'bilgi';
        auditNote = 'Yolcu beraber ve vergisiz mağaza rejimlerini düzenler.';
      } else if (tuzuk.number === 22) {
        // Hava Gemileri Tüzüğü
        status = chapter === 88 ? 'zorunlu' : 'muaf';
        if (chapter === 88) {
          severity = 'kritik';
          auditNote = 'Hava taşıtları ithalatında Sivil Havacılık ve Gümrük İşlemleri Tüzüğü şarttır.';
        }
      } else if (tuzuk.number === 23) {
        // İç Deniz Taşımacılığı Tüzüğü
        status = 'bilgi';
        auditNote = 'Kabotaj ve yerli liman taşımacılığını düzenler.';
      } else if (tuzuk.number === 24 || tuzuk.number === 25 || tuzuk.number === 26) {
        // Kıymet Kavramı, Kıymetlendirme, Kur Uygulanması Tüzükleri
        status = 'zorunlu';
        severity = 'uyari';
        auditNote = 'Tüm ticari beyannamelerde CIF kıymet tespiti, navlun/sigorta eklemesi ve Merkez Bankası tescil kuru zorunludur.';
      } else if (tuzuk.number === 27) {
        // Limanlar ve Gümrük Kapıları Tüzüğü
        status = 'zorunlu';
        auditNote = 'Eşyanın tahliye ve liman sahasından gümrüklü çekim operasyonlarını koordine eder.';
      } else if (tuzuk.number === 28) {
        // Tütün İmalatı, Satışı ve Yetiştirme Tüzüğü
        if (chapter === 24 || desc.includes('tütün') || desc.includes('sigara')) {
          status = 'zorunlu';
          severity = 'kritik';
          auditNote = 'Tütün mamullerinde Tütün Tüzüğü, yüksek FİF, bandrol ve Tekel Dairesi izin zorunluluğu bulunmaktadır.';
        } else {
          status = 'muaf';
        }
      }

      // Special check for Green Line Regulation (Yeşil Hat)
      if (
        /\bab\b/i.test(desc) ||
        desc.includes('yeşil hat') ||
        desc.includes('güney kıbrıs') ||
        desc.includes('avrupa birliği')
      ) {
        if (tuzuk.title.toLowerCase().includes('yeşil hat') || tuzuk.number === 3) {
          status = 'zorunlu';
          severity = 'uyari';
          auditNote = 'Yeşil Hat Ticareti Tüzüğü gereği KTTO onaylı menşe ve refakat belgesi ibraz edilmelidir.';
        }
      }

      return {
        ...tuzuk,
        status,
        severity,
        auditNote,
      };
    });
  }, [currentItem]);

  const filteredRegulations = useMemo(() => {
    if (activeCategoryFilter === 'Tümü') return auditedRegulations;
    if (activeCategoryFilter === 'Zorunlu') {
      return auditedRegulations.filter((r) => r.status === 'zorunlu');
    }
    if (activeCategoryFilter === 'Bilgi') {
      return auditedRegulations.filter((r) => r.status === 'bilgi');
    }
    return auditedRegulations.filter((r) => r.category === activeCategoryFilter);
  }, [auditedRegulations, activeCategoryFilter]);

  const complianceScore = useMemo(() => {
    if (auditedRegulations.length === 0) return 100;
    const zorunlu = auditedRegulations.filter((r) => r.status === 'zorunlu');
    const kritikCount = zorunlu.filter((r) => r.severity === 'kritik').length;
    const uyariCount = zorunlu.filter((r) => r.severity === 'uyari').length;
    let score = 100 - kritikCount * 15 - uyariCount * 5;
    return Math.max(40, Math.min(100, score));
  }, [auditedRegulations]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              KKTC Gümrük Mevzuat Denetim Paneli (28 Tüzük Uyumluluk Analizi)
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Seçilen GTİP tarife kodu ile tüm 28 resmi Gümrük Tüzüğü hükümlerinin otomatik çapraz eşleşmesini ve mevzuat uygunluk denetimini gerçekleştirin.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Mevzuat Uyum Skoru:
            </span>
            <span
              className={`text-sm font-bold ${
                complianceScore >= 80
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : complianceScore >= 60
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              %{complianceScore}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Selector on Left, Audit Report on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Item Selector */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
              <Search className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Denetlenecek Ürün / GTİP Seçimi
            </h2>

            <div className="relative mb-3">
              <input
                type="text"
                value={customSearch}
                onChange={(e) => setCustomSearch(e.target.value)}
                placeholder="GTİP veya eşya adı ara..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="max-h-[380px] overflow-y-auto space-y-1 pr-1">
              {searchFilteredItems.map((item) => {
                const isSelected = item.gtip === selectedGtip;
                return (
                  <button
                    key={item.gtip}
                    type="button"
                    onClick={() => setSelectedGtip(item.gtip)}
                    className={`w-full text-left rounded-lg p-2.5 text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 border border-blue-300 text-blue-900 dark:bg-blue-950/50 dark:border-blue-700 dark:text-blue-200'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="font-mono font-bold">{item.gtip}</div>
                    <div className="line-clamp-1 text-slate-600 dark:text-slate-400 mt-0.5">
                      {item.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Current Selected Item Summary Card */}
          {currentItem && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Seçili Eşya Bilgileri
              </h3>
              <div>
                <div className="font-mono text-sm font-bold text-blue-700 dark:text-blue-400">
                  {currentItem.gtip}
                </div>
                <div className="text-xs text-slate-800 dark:text-slate-200 mt-1 font-medium">
                  {currentItem.description}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onOpenInExplorer(currentItem.gtip)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <span>Tarifede İncele</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onSendToCalculator(currentItem)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
                >
                  <span>Vergi Hesapla</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Audit Report across 28 Tüzükler */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  28 Tüzük Mevzuat Denetim Sonuçları ({filteredRegulations.length})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {['Tümü', 'Zorunlu', 'Bilgi', 'Harç & Ücret', 'Antrepo & Rejim', 'Fon & Vergi', 'Denetim & İzin'].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategoryFilter(cat)}
                      className={`rounded-lg px-2.5 py-1.5 font-medium transition-colors cursor-pointer ${
                        activeCategoryFilter === cat
                          ? 'bg-blue-700 text-white dark:bg-blue-600'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* List of Tüzük Audits */}
            <div className="mt-4 space-y-3 max-h-[650px] overflow-y-auto pr-2">
              {filteredRegulations.map((tuzuk) => {
                const isZorunlu = tuzuk.status === 'zorunlu';
                const isMuaf = tuzuk.status === 'muaf';

                return (
                  <div
                    key={tuzuk.id}
                    className={`rounded-xl border p-4 transition-all ${
                      isZorunlu
                        ? tuzuk.severity === 'kritik'
                          ? 'border-rose-300 bg-rose-50/50 dark:border-rose-900/50 dark:bg-rose-950/20'
                          : 'border-amber-300 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20'
                        : isMuaf
                        ? 'border-slate-200 bg-slate-50/60 opacity-60 dark:border-slate-800 dark:bg-slate-900/40'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            isZorunlu
                              ? tuzuk.severity === 'kritik'
                                ? 'bg-rose-700 text-white'
                                : 'bg-amber-600 text-white'
                              : isMuaf
                              ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                          }`}
                        >
                          {tuzuk.number}
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              {tuzuk.title}
                            </h3>
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                              {tuzuk.legalBasis}
                            </span>
                          </div>

                          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-medium">
                            {tuzuk.summary}
                          </div>

                          {/* Specific Audit Note / Warning for current item */}
                          <div
                            className={`mt-2.5 flex items-start gap-2 rounded-lg p-2.5 text-xs ${
                              isZorunlu
                                ? tuzuk.severity === 'kritik'
                                  ? 'bg-rose-100/80 text-rose-900 dark:bg-rose-900/40 dark:text-rose-200'
                                  : 'bg-amber-100/80 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {isZorunlu ? (
                              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                            ) : (
                              <Info className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
                            )}
                            <div>
                              <span className="font-bold">Eşya Denetim Notu: </span>
                              {tuzuk.auditNote}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isZorunlu ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            <AlertCircle className="h-3 w-3" />
                            Zorunlu Hüküm
                          </span>
                        ) : isMuaf ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            Muaf / Kapsamdışı
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                            <CheckCircle2 className="h-3 w-3" />
                            Genel Prosedür
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
