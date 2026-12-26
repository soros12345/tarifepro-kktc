import { aiRequest } from '../utils/aiRequest';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Building2,
  Calculator,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  CheckCircle2,
  Filter,
  Info,
  Scale,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { detectStatutoryItemExemptions } from '../data/kktcExemptions';
import { TGTC_CHAPTERS, TGTC_SECTIONS } from '../data/tgtcSections';
import { AiExplainResponse, TariffItem } from '../types/tariff';
import { computeComplianceScore } from '../utils/complianceEngine';
import { AUTHORITY_FILTER_OPTIONS, getItemAuthorities } from '../utils/kktcTariffRules';
import { SearchFilters, TariffSearchEngine } from '../utils/searchEngine';
import { copyTextToClipboard } from '../utils/csvHelper';
import { formatPct } from '../utils/taxCalculator';

interface TariffExplorerProps {
  show360:()=>void;
  items: TariffItem[];
  selectedItem: TariffItem | null;
  onSelectItem: (item: TariffItem) => void;
  onSendToCalculator: (item: TariffItem) => void;
  onSendToLegislation: (item: TariffItem) => void;
  onSendToAudit?: (item: TariffItem) => void;
  onSendToValuation?: (item: TariffItem) => void;
  onOpenInPermits?: (query: string) => void;
  onSendToAiWithQuery: (query: string) => void;
  isFavorite: (gtip: string) => boolean;
  onToggleFavorite: (item: TariffItem) => void;
  onRecordSearch: (query: string, count: number) => void;
  initialQuery?: string;
  catalogLoading?: boolean;
}

const QUICK_SEARCH_EXAMPLES = [
  '8507',
  'otomobil',
  'sigara',
  'viski',
  'e-sigara',
  'bandrol',
  'cep telefonu',
];

export function TariffExplorer({
  items,
  selectedItem,
  show360,
  onSelectItem,
  onSendToCalculator,
  onSendToLegislation,
  onSendToAudit,
  onSendToValuation,
  onOpenInPermits,
  onSendToAiWithQuery,
  isFavorite,
  onToggleFavorite,
  onRecordSearch,
  initialQuery = '',
  catalogLoading = false,
}: TariffExplorerProps) {
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<SearchFilters>({
    authorityId: 'all',
    kdvRate: 'all',
    source: 'all',
  });
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    XVI: true,
    XVII: true,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [copiedGtip, setCopiedGtip] = useState<string | null>(null);
  const [aiExplain, setAiExplain] = useState<{ gtip: string; data: AiExplainResponse } | null>(null);
  const [aiExplainLoading, setAiExplainLoading] = useState(false);
  const [aiExplainError, setAiExplainError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const engine = useMemo(() => new TariffSearchEngine(items), [items]);

  const searchResponse = useMemo(() => {
    return engine.search(query, filters);
  }, [engine, query, filters]);

  const PAGE_SIZE = 35;
  const totalPages = Math.max(1, Math.ceil(searchResponse.results.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedResults = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return searchResponse.results.slice(start, start + PAGE_SIZE);
  }, [searchResponse.results, currentPage]);

  useEffect(() => {
    setPage(1);
  }, [query, filters]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    const t = setTimeout(() => {
      onRecordSearch(trimmed, searchResponse.results.length);
    }, 900);
    return () => clearTimeout(t);
  }, [query, searchResponse.results.length, onRecordSearch]);

  useEffect(() => {
    if (aiExplain && selectedItem && aiExplain.gtip !== selectedItem.gtip) {
      setAiExplain(null);
      setAiExplainError(null);
    }
  }, [selectedItem, aiExplain]);

  const chapterCounts = useMemo(() => {
    const counts = new Map<string, number>();
    items.forEach((it) => {
      counts.set(it.chapterCode, (counts.get(it.chapterCode) ?? 0) + 1);
    });
    return counts;
  }, [items]);

  const activeChapter = useMemo(() => {
    if (!filters.chapterCode) return null;
    return TGTC_CHAPTERS.find((c) => c.code === filters.chapterCode) ?? null;
  }, [filters.chapterCode]);

  const toggleSection = (secId: string) => {
    setExpandedSections((prev) => ({ ...prev, [secId]: !prev[secId] }));
  };

  const handleCopyGtip = async (gtip: string) => {
    const ok = await copyTextToClipboard(gtip);
    if (ok) {
      setCopiedGtip(gtip);
      setTimeout(() => setCopiedGtip(null), 1500);
    }
  };

  const handleRequestAiExplain = async (item: TariffItem) => {
    setAiExplainLoading(true);
    setAiExplainError(null);
    try {
      const res = await aiRequest('/api/ai/explain-gtip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gtipCode: item.gtip, description: item.description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiExplainError(data.error || 'Açıklama alınamadı.');
      } else {
        setAiExplain({ gtip: item.gtip, data });
      }
    } catch {
      setAiExplainError('Sunucuya bağlanırken bir hata oluştu.');
    } finally {
      setAiExplainLoading(false);
    }
  };

  const clearAllFilters = () => {
    setQuery('');
    setFilters({ authorityId: 'all', kdvRate: 'all', source: 'all' });
  };

  const hasActiveFilter = Boolean(
    filters.sectionId ||
      filters.chapterCode ||
      (filters.authorityId && filters.authorityId !== 'all') ||
      (filters.kdvRate !== undefined && filters.kdvRate !== 'all') ||
      filters.onlyWithFif ||
      filters.onlyWithGtsf ||
      filters.onlyWithBandrol ||
      filters.onlyWithStopaj ||
      filters.onlyWithControls ||
      (filters.source && filters.source !== 'all')
  );

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Left Sidebar: 21 Sections & 97 Chapters */}
        <aside className="lg:col-span-3 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              KKTC Bölüm ve Fasıllar
            </h2>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400 cursor-pointer whitespace-nowrap"
              >
                Tümünü Göster
              </button>
            )}
          </div>

          <div className="max-h-[680px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {TGTC_SECTIONS.map((sec) => {
              const isExpanded = !!expandedSections[sec.id];
              const isSectionSelected = filters.sectionId === sec.id && !filters.chapterCode;
              const secChapters = TGTC_CHAPTERS.filter((c) => c.sectionId === sec.id);

              return (
                <div key={sec.id}>
                  <div className="flex items-center justify-between px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <button
                      type="button"
                      onClick={() => toggleSection(sec.id)}
                      className="flex min-w-0 flex-1 items-start gap-2 text-left cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                      <span className="min-w-0 text-xs leading-snug text-slate-700 dark:text-slate-300">
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          Bölüm {sec.id}
                        </span>{' '}
                        <span className="text-slate-400">·</span> {sec.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          sectionId: prev.sectionId === sec.id ? undefined : sec.id,
                          chapterCode: undefined,
                        }))
                      }
                      className={`ml-2 shrink-0 px-1.5 py-0.5 font-mono text-[11px] rounded cursor-pointer ${
                        isSectionSelected
                          ? 'bg-blue-700 text-white dark:bg-blue-600'
                          : 'text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                      title={`Bölüm ${sec.id} filtrele (${sec.chapterRange})`}
                    >
                      {sec.chapterRange}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="bg-slate-50/70 py-1 dark:bg-slate-950/50">
                      {secChapters.map((ch) => {
                        const count = chapterCounts.get(ch.code) ?? 0;
                        const isSelected = filters.chapterCode === ch.code;
                        return (
                          <button
                            key={ch.code}
                            type="button"
                            onClick={() =>
                              setFilters((prev) => ({
                                ...prev,
                                sectionId: undefined,
                                chapterCode: prev.chapterCode === ch.code ? undefined : ch.code,
                              }))
                            }
                            className={`flex w-full items-center justify-between px-4 py-1.5 pl-8 text-left text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-blue-50 font-semibold text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <span className="truncate pr-2">
                              <span className="font-mono font-semibold tabular-nums">{ch.code}</span>{' '}
                              <span className="text-slate-400">-</span> {ch.title}
                            </span>
                            {count > 0 && (
                              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                                {count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center + Right Workspace */}
        <div className="lg:col-span-9 space-y-4">
          {/* Search Engine Bar & Filter Controls */}
          <section className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="KKTC GTİP kodu (ör. 8703.23), fasıl veya eşya tanımı ara... (Kısayol: /)"
                  aria-label="KKTC GTİP veya eşya adı arama"
                  className="h-11 w-full rounded-md border border-slate-300 bg-white pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Aramayı temizle"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`inline-flex h-11 items-center gap-2 rounded-md border px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showFilters || hasActiveFilter
                    ? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Filter className="h-3.5 w-3.5" />
                <span>Filtreler</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span>Örnek sorgular:</span>
                {QUICK_SEARCH_EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setQuery(ex)}
                    className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-blue-700 hover:decoration-blue-600 dark:text-slate-300 dark:decoration-slate-700 dark:hover:text-blue-400 cursor-pointer"
                  >
                    {ex}
                  </button>
                ))}
              </div>

              <div className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                {searchResponse.results.length.toLocaleString('tr-TR')} sonuç · {searchResponse.elapsedMs} ms ·{' '}
                {searchResponse.totalCatalogSize.toLocaleString('tr-TR')} kayıt indekslendi
                {catalogLoading ? ' (tam cetvel yükleniyor...)' : ''}
              </div>
            </div>

            {/* Expandable KKTC Faceted Filter Strip */}
            {showFilters && (
              <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-4 dark:border-slate-800">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    İzin Merci (Bakanlık / Daire)
                  </label>
                  <select
                    value={filters.authorityId ?? 'all'}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        authorityId: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {AUTHORITY_FILTER_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    KKTC KDV Oranı
                  </label>
                  <select
                    value={String(filters.kdvRate ?? 'all')}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        kdvRate: e.target.value === 'all' ? 'all' : Number(e.target.value),
                      }))
                    }
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="all">Tüm KDV Oranları</option>
                    <option value="0">%0 KDV</option>
                    <option value="5">%5 KDV</option>
                    <option value="10">%10 KDV</option>
                    <option value="16">%16 KDV (Genel)</option>
                    <option value="20">%20 KDV</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Mevzuat Uyum & Risk
                  </label>
                  <select
                    value={filters.complianceLevel ?? 'all'}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        complianceLevel: e.target.value as SearchFilters['complianceLevel'],
                      }))
                    }
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="all">Tüm Risk Seviyeleri</option>
                    <option value="dusuk">🟢 Yüksek Uyumluluk (Düşük Risk)</option>
                    <option value="orta">🟡 Şartlı İthalat (Orta Risk / İzin & Fon)</option>
                    <option value="yuksek">🔴 Kritik Denetim (Yüksek Risk / Kısıtlı)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Veri Kaynağı
                  </label>
                  <select
                    value={filters.source ?? 'all'}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        source: e.target.value as SearchFilters['source'],
                      }))
                    }
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="all">Tümü (Yerleşik + İçe Aktarılan)</option>
                    <option value="builtin">Yerleşik KKTC Kataloğu</option>
                    <option value="imported">İçe Aktarılan Kayıtlar</option>
                  </select>
                </div>

                <div className="sm:col-span-4 flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!filters.onlyWithFif}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, onlyWithFif: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-700"
                    />
                    FİF Tabi
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!filters.onlyWithGtsf}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, onlyWithGtsf: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-700"
                    />
                    GTSF Tabi
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!filters.onlyWithBandrol}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, onlyWithBandrol: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-700"
                    />
                    Bandrol Tabi (BRTK)
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!filters.onlyWithStopaj}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, onlyWithStopaj: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-700"
                    />
                    Stopaj Tabi
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!filters.onlyWithControls}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, onlyWithControls: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-700"
                    />
                    Ön İzin / Denetim
                  </label>
                </div>
              </div>
            )}
          </section>

          {/* Active Chapter Official Note Banner */}
          {activeChapter && (
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                  <BookOpen className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                  <span>
                    Fasıl {activeChapter.code} — {activeChapter.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, chapterCode: undefined }))}
                  className="text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                >
                  Fasıl Filtresini Kaldır
                </button>
              </div>
              <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">
                {activeChapter.notes}
              </p>
            </div>
          )}

          {/* Results Table + 12-Digit GTİP Inspector */}
          <div className="space-y-4">
            {/* Results Table */}
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
              {searchResponse.results.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Tarife cetvelinde eşleşen kayıt bulunamadı
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    "{query || 'Seçili filtre'}" için yerel cetvelde sonuç çıkmadı. Yapay Zeka GTİP
                    Sınıflandırma Asistanı ile ürün tarifinizden KKTC mevzuatına uygun en olası 12
                    haneli GTİP kodlarını bulabilirsiniz.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                    {query.trim() && (
                      <button
                        type="button"
                        onClick={() => onSendToAiWithQuery(query.trim())}
                        className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>AI ile "{query.trim()}" Sınıflandır</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="inline-flex items-center rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Filtreleri Sıfırla
                    </button>
                  </div>
                </div>
              ) : (
                <div className="max-h-[460px] overflow-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                        <th className="py-2.5 pl-3 pr-2 whitespace-nowrap">GTİP Kodu</th>
                        <th className="py-2.5 px-2 min-w-[170px]">Eşya Tanımı</th>
                        <th className="py-2.5 px-2 text-center whitespace-nowrap min-w-[100px]">Uyum & Risk</th>
                        <th className="py-2.5 px-2 min-w-[165px] whitespace-nowrap">İzin Merci (Bakanlık / Daire)</th>
                        <th className="py-2.5 px-1.5 text-right whitespace-nowrap">D.Ü. GV</th>
                        <th className="py-2.5 px-1.5 text-right whitespace-nowrap">TC GV</th>
                        <th className="py-2.5 px-1.5 text-right whitespace-nowrap">AB GV</th>
                        <th className="py-2.5 px-1.5 text-right whitespace-nowrap">STA GV</th>
                        <th className="py-2.5 px-1.5 text-right whitespace-nowrap">FİF</th>
                        <th className="py-2.5 px-1.5 text-right whitespace-nowrap">GTSF</th>
                        <th className="py-2.5 px-1.5 text-right whitespace-nowrap">Bandrol</th>
                        <th className="py-2.5 px-1.5 text-right whitespace-nowrap">Rıhtım</th>
                        <th className="py-2.5 px-1.5 text-right whitespace-nowrap">Stopaj</th>
                        <th className="py-2.5 px-1.5 text-right whitespace-nowrap">KDV</th>
                        <th className="py-2.5 pl-1.5 pr-3 text-right whitespace-nowrap">Fav</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {pagedResults.map(({ item, matchReason }) => {
                        const isSelected = selectedItem?.gtip === item.gtip;
                        const fav = isFavorite(item.gtip);
                        const authorities = getItemAuthorities(item);
                        const comp = computeComplianceScore(item);

                        return (
                          <tr
                            key={item.gtip}
                            onClick={() => onSelectItem(item)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-50/80 dark:bg-blue-950/40'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="py-2.5 pl-3 pr-2 align-top whitespace-nowrap">
                              <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                                {item.gtip}
                              </span>
                              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                Fasıl {item.chapterCode} · {item.unit}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 align-top">
                              <div className="font-medium leading-snug text-slate-900 dark:text-slate-100 line-clamp-2">
                                {item.description}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                {matchReason}
                                {item.source === 'imported' && <> · Özel İçe Aktarım</>}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 align-top text-center whitespace-nowrap">
                              <span
                                title={`Mevzuat Uyum Skoru: %${comp.score} (${comp.riskLabel})\nMuayene Hattı: ${comp.inspectionLane}\nUygulanan Tüzükler: ${comp.applicableRegulations.join(', ') || 'Standart Prosedür'}`}
                                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${comp.colorClass.badge}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${comp.colorClass.dot}`} />
                                <span>%{comp.score}</span>
                              </span>
                              <div className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                {comp.riskLevel === 'dusuk'
                                  ? 'Düşük Risk'
                                  : comp.riskLevel === 'orta'
                                  ? 'Şartlı İzin'
                                  : 'Kritik Risk'}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 align-top">
                              <div className="flex flex-col gap-1">
                                {authorities.slice(0, 2).map((auth) => (
                                  <span
                                    key={`${auth.id}-${auth.department}`}
                                    title={`${auth.ministry} · ${auth.department} (${auth.permitStage})`}
                                    className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold leading-tight whitespace-nowrap ${
                                      auth.id === 'genel'
                                        ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                        : auth.severity === 'kritik'
                                          ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                                          : auth.severity === 'uyari'
                                            ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                            : 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                                    }`}
                                  >
                                    {auth.shortLabel}
                                  </span>
                                ))}
                                {authorities.length > 2 && (
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                    +{authorities.length - 2} kurum daha
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-1.5 align-top text-right font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {formatPct(item.taxes.gvThirdCountry)}
                            </td>
                            <td className="py-2.5 px-1.5 align-top text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                              {formatPct(item.taxes.gvTR)}
                            </td>
                            <td className="py-2.5 px-1.5 align-top text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                              {formatPct(item.taxes.gvEU)}
                            </td>
                            <td className="py-2.5 px-1.5 align-top text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                              {formatPct(item.taxes.gvSTA)}
                            </td>
                            <td
                              className={`py-2.5 px-1.5 align-top text-right font-mono tabular-nums whitespace-nowrap ${
                                item.taxes.fif > 0
                                  ? 'font-semibold text-amber-700 dark:text-amber-400'
                                  : 'text-slate-400 dark:text-slate-600'
                              }`}
                            >
                              {formatPct(item.taxes.fif)}
                            </td>
                            <td
                              className={`py-2.5 px-1.5 align-top text-right font-mono tabular-nums whitespace-nowrap ${
                                item.taxes.gtsf > 0
                                  ? 'font-semibold text-slate-800 dark:text-slate-200'
                                  : 'text-slate-400 dark:text-slate-600'
                              }`}
                            >
                              {formatPct(item.taxes.gtsf)}
                            </td>
                            <td
                              className={`py-2.5 px-1.5 align-top text-right font-mono tabular-nums whitespace-nowrap ${
                                item.taxes.bandrol > 0
                                  ? 'font-semibold text-blue-700 dark:text-blue-400'
                                  : 'text-slate-400 dark:text-slate-600'
                              }`}
                            >
                              {formatPct(item.taxes.bandrol)}
                            </td>
                            <td className="py-2.5 px-1.5 align-top text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                              {formatPct(item.taxes.rihtim)}
                            </td>
                            <td className="py-2.5 px-1.5 align-top text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                              {formatPct(item.taxes.stopaj)}
                            </td>
                            <td className="py-2.5 px-1.5 align-top text-right font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {formatPct(item.taxes.kdv)}
                            </td>
                            <td
                              className="py-2.5 pl-2 pr-3 align-top text-right"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite(item);
                              }}
                            >
                              <button
                                type="button"
                                aria-label={fav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                                className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                              >
                                <Star
                                  className={`h-3.5 w-3.5 ${
                                    fav
                                      ? 'fill-amber-500 text-amber-500'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
                      <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        Sayfa {currentPage} / {totalPages} · Toplam {searchResponse.results.length} GTİP
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={currentPage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="h-7 rounded border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Önceki
                        </button>
                        <button
                          type="button"
                          disabled={currentPage >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          className="h-7 rounded border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Sonraki
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Panel: 12-Digit GTİP Inspector */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              {!selectedItem ? (
                <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Detaylarını incelemek için tablodan bir GTİP satırı seçin.
                </div>
              ) : (
                <div className="space-y-5">
                  <button className="rounded-lg bg-teal-800 px-4 py-2 text-white" onClick={show360}>GTİP 360° kartını aç</button>
                  <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-lg font-bold tracking-tight tabular-nums text-blue-700 dark:text-blue-400">
                          {selectedItem.gtip}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyGtip(selectedItem.gtip)}
                          aria-label="GTİP kodunu kopyala"
                          className="inline-flex h-7 items-center gap-1 rounded border border-slate-200 px-2 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {copiedGtip === selectedItem.gtip ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span>Kopyalandı</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Kopyala</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Bölüm {selectedItem.sectionId} · Fasıl {selectedItem.chapterCode} · Pozisyon{' '}
                        {selectedItem.headingCode} · Ölçü: {selectedItem.unit}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(selectedItem)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          isFavorite(selectedItem.gtip)
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-slate-400'
                        }`}
                      />
                      <span>{isFavorite(selectedItem.gtip) ? 'Kayıtlı' : 'Kaydet'}</span>
                    </button>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {selectedItem.headingTitle}
                    </h3>
                    <p className="mt-1 text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                      {selectedItem.description}
                    </p>
                  </div>

                  {/* 12-Digit Anatomy Breakdown */}
                  <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                    <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      12 Haneli GTİP Anatomisi
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 text-center">
                      {[
                        { val: selectedItem.rawCode.slice(0, 4), label: 'Pozisyon' },
                        { val: selectedItem.rawCode.slice(4, 6), label: 'AS / HS' },
                        { val: selectedItem.rawCode.slice(6, 8), label: 'Alt Açılım' },
                        { val: selectedItem.rawCode.slice(8, 10), label: 'Ulusal' },
                        { val: selectedItem.rawCode.slice(10, 12), label: 'İstatistik' },
                      ].map((seg) => (
                        <div
                          key={seg.label}
                          className="rounded border border-slate-200 bg-slate-50 py-1.5 px-1 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <div className="font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100">
                            {seg.val}
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                            {seg.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* KKTC Mevzuat Uyumluluk & Tüzük Denetim Göstergesi */}
                  {(() => {
                    const comp = computeComplianceScore(selectedItem);
                    return (
                      <div className={`rounded-2xl border p-4.5 ${comp.colorClass.border} ${comp.colorClass.bg} space-y-3`}>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-slate-800/70">
                          <div className="flex items-center gap-3">
                            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-lg font-bold shadow-sm ${comp.colorClass.badge}`}>
                              %{comp.score}
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                  KKTC Mevzuat Uyumluluk & Risk Skoru
                                </span>
                                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${comp.colorClass.badge}`}>
                                  {comp.riskLabel}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                                <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                                <span>Gümrük Muayene Hattı: <strong className="text-slate-800 dark:text-slate-200 font-semibold">{comp.inspectionLane}</strong></span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {onSendToAudit && (
                              <button
                                type="button"
                                onClick={() => onSendToAudit(selectedItem)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer shadow-sm"
                              >
                                <Scale className="h-3.5 w-3.5 text-blue-600" />
                                <span>28 Tüzükte Denetle</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            )}
                            {onSendToValuation && (
                              <button
                                type="button"
                                onClick={() => onSendToValuation(selectedItem)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/50 cursor-pointer shadow-sm"
                              >
                                <Scale className="h-3.5 w-3.5 text-amber-600" />
                                <span>Emsal Kıymet İncele</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                          {comp.summary}
                        </p>

                        {/* Factors and Deductions */}
                        {comp.factors.length > 0 && (
                          <div className="space-y-2 pt-1">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Mevzuat & Tüzük Değerlendirme Faktörleri:
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {comp.factors.map((f, i) => (
                                <div
                                  key={i}
                                  className="rounded-xl bg-white/90 p-3 text-xs dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800/70 shadow-2xs"
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-bold text-slate-900 dark:text-slate-100">{f.title}</span>
                                    {f.deduction > 0 ? (
                                      <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 shrink-0">
                                        -{f.deduction} Puan
                                      </span>
                                    ) : (
                                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 shrink-0">
                                        Uygun
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                                    {f.description}
                                  </div>
                                  {f.relatedRegulation && (
                                    <div className="text-[10px] font-mono text-blue-600 dark:text-blue-400 mt-1.5 font-semibold">
                                      Dayanak: {f.relatedRegulation}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Applicable Regulations Badges */}
                        {comp.applicableRegulations.length > 0 && (
                          <div className="pt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="font-semibold text-slate-500">Tabi Olduğu Tüzükler:</span>
                            {comp.applicableRegulations.map((reg) => (
                              <span
                                key={reg}
                                className="rounded bg-blue-100/80 px-2 py-0.5 font-semibold text-blue-800 dark:bg-blue-900/40 dark:text-blue-200"
                              >
                                {reg}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* KKTC Tax Matrix */}
                  <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                    <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      KKTC İthalat Vergi ve Fon Oranları
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 text-xs">
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Üçüncü Ülke GV (D.Ü.)</div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatPct(selectedItem.taxes.gvThirdCountry)}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">TC Menşeli GV</div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatPct(selectedItem.taxes.gvTR)}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">AB (EUR.1) GV</div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatPct(selectedItem.taxes.gvEU)}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">STA Anlaşmalı GV</div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatPct(selectedItem.taxes.gvSTA)}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Fiyat İstikrar Fonu (FİF)</div>
                        <div
                          className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                            selectedItem.taxes.fif > 0
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {formatPct(selectedItem.taxes.fif)}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">GTSF / Ek Fon</div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatPct(selectedItem.taxes.gtsf)}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Bandrol (BRTK / Özel)</div>
                        <div
                          className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                            selectedItem.taxes.bandrol > 0
                              ? 'text-blue-700 dark:text-blue-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {formatPct(selectedItem.taxes.bandrol)}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Rıhtım Resmi</div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatPct(selectedItem.taxes.rihtim)}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">İthalde Stopaj</div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatPct(selectedItem.taxes.stopaj)}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">KKTC KDV Oranı</div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                          {formatPct(selectedItem.taxes.kdv)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {detectStatutoryItemExemptions(
                        selectedItem.rawCode,
                        selectedItem.chapterCode,
                        selectedItem.headingCode,
                        `${selectedItem.headingTitle} ${selectedItem.description}`.toLowerCase(),
                        selectedItem.taxes
                      ).map((ex) => (
                        <div
                          key={`${ex.tax}-${ex.articleCode}`}
                          className="rounded border border-emerald-200/80 bg-emerald-50/40 px-3 py-2 text-[11px] dark:border-emerald-900/50 dark:bg-emerald-950/20"
                        >
                          <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-slate-100">
                            <span>{ex.tax} Mevzuatı</span>
                            <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                              {ex.articleCode}
                            </span>
                          </div>
                          <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                            {ex.title}
                          </div>
                          <div className="mt-0.5 leading-snug text-slate-600 dark:text-slate-400">
                            {ex.note}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-4 dark:border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        İzin Veren KKTC Bakanlık & Daireleri ve Menşe Notu
                      </div>
                      {onOpenInPermits && (
                        <button
                          type="button"
                          onClick={() => onOpenInPermits(selectedItem.headingCode)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                        >
                          <Building2 className="h-3 w-3" />
                          <span>İzin & Kurum Rehberinde Aç</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {getItemAuthorities(selectedItem).map((auth) => (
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
                            İşlem Aşaması: {auth.permitStage}
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {selectedItem.originNotes}
                    </p>
                    {selectedItem.controls.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        {selectedItem.controls.map((ctrl, idx) => (
                          <div
                            key={`${ctrl.type}-${idx}`}
                            className="rounded border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1 font-semibold text-slate-900 dark:text-slate-100">
                              <span>{ctrl.type}</span>
                              <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                {ctrl.reference}
                              </span>
                            </div>
                            <p className="mt-1 text-slate-600 dark:text-slate-400">{ctrl.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 border-t border-slate-200 pt-4 sm:grid-cols-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onSendToCalculator(selectedItem)}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer whitespace-nowrap"
                    >
                      <Calculator className="h-3.5 w-3.5" />
                      <span>Vergi Hesapla</span>
                    </button>
                    {onOpenInPermits && (
                      <button
                        type="button"
                        onClick={() => onOpenInPermits(selectedItem.headingCode)}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        <Building2 className="h-3.5 w-3.5" />
                        <span>İzin & Kurumlar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSendToLegislation(selectedItem)}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>Mevzuat & Menşe</span>
                    </button>
                  </div>

                  <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleRequestAiExplain(selectedItem)}
                      disabled={aiExplainLoading}
                      className="inline-flex w-full h-9 items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                      <span>
                        {aiExplainLoading
                          ? 'KKTC gümrük riskleri analiz ediliyor...'
                          : 'AI ile KKTC Beyanname & Muayene Notu Üret'}
                      </span>
                    </button>

                    {aiExplainError && (
                      <p className="mt-2 text-xs text-red-600 dark:text-red-400">{aiExplainError}</p>
                    )}

                    {aiExplain && aiExplain.gtip === selectedItem.gtip && (
                      <div className="mt-3 space-y-2.5 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                        <p className="leading-relaxed text-slate-800 dark:text-slate-200">
                          {aiExplain.data.scopeSummary}
                        </p>
                        {aiExplain.data.originAndDocumentTips?.length > 0 && (
                          <div>
                            <div className="font-semibold text-slate-700 dark:text-slate-300">
                              Menşe ve Belge Dikkat Noktaları
                            </div>
                            <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-400">
                              {aiExplain.data.originAndDocumentTips.map((tip, i) => (
                                <li key={i}>{tip}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {aiExplain.data.inspectionChecklist?.length > 0 && (
                          <div>
                            <div className="font-semibold text-slate-700 dark:text-slate-300">
                              Liman / Gümrük Muayene Kontrol Listesi
                            </div>
                            <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-400">
                              {aiExplain.data.inspectionChecklist.map((chk, i) => (
                                <li key={i}>{chk}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
