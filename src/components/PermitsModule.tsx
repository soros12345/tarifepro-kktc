import {Directory51} from "../Directory51"
import {within42} from "../utils/permit42"
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  Landmark,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  KKTC_INSTITUTIONS,
  KKTC_PRODUCT_PERMIT_RULES,
  KktcInstitutionRelation,
  KktcProductPermitRule,
} from '../data/kktcInstitutions';

export type PermitsSubTab = 'products' | 'institutions';

interface PermitsModuleProps {
  onSearchInExplorer: (query: string) => void;
  initialFilterQuery?: string;
  initialFilterNonce?: number;
}

const PERMIT_STATUSES: Array<'Tümü' | KktcProductPermitRule['regimeStatus']> = [
  'Tümü',
  'Ön İzin Zorunlu',
  'Kota / Mevsimsel Yasak',
  'Lisans & Ruhsat Tabi',
  'Tip Onayı & Bandrol',
  'Yasaklı / Özel İzin',
  'Standart & Belge Kontrolü',
];

const MINISTRY_GROUPS: Array<'Tümü' | KktcInstitutionRelation['ministryGroup']> = [
  'Tümü',
  'Ekonomi ve Enerji',
  'Tarım ve Doğal Kaynaklar',
  'Sağlık',
  'Bayındırlık ve Ulaştırma',
  'Turizm, Kültür ve Çevre',
  'İçişleri',
  'Maliye',
  'Diğer Bakanlık & Özerk Kurumlar',
];

function matchesMinistryGroup(
  authorityText: string,
  group: 'Tümü' | KktcInstitutionRelation['ministryGroup']
): boolean {
  if (group === 'Tümü') return true;
  const low = authorityText.toLowerCase();
  switch (group) {
    case 'Ekonomi ve Enerji':
      return (
        low.includes('ekonomi') ||
        low.includes('ticaret dairesi') ||
        low.includes('sanayi') ||
        low.includes('akaryakıt') ||
        low.includes('serbest liman') ||
        low.includes('ölçü')
      );
    case 'Tarım ve Doğal Kaynaklar':
      return (
        low.includes('tarım') ||
        low.includes('veteriner') ||
        low.includes('tük') ||
        low.includes('orman') ||
        low.includes('hayvancılık') ||
        low.includes('sütek')
      );
    case 'Sağlık':
      return (
        low.includes('sağlık') ||
        low.includes('ilaç') ||
        low.includes('temel sağlık') ||
        low.includes('laboratuvar')
      );
    case 'Bayındırlık ve Ulaştırma':
      return (
        low.includes('ulaştırma') ||
        low.includes('bthk') ||
        low.includes('trafik') ||
        low.includes('limanlar') ||
        low.includes('sivil havacılık') ||
        low.includes('posta')
      );
    case 'Turizm, Kültür ve Çevre':
      return low.includes('çevre') || low.includes('eski eserler');
    case 'İçişleri':
      return (
        low.includes('içişleri') ||
        low.includes('pgm') ||
        low.includes('polis') ||
        low.includes('muhaceret') ||
        low.includes('kaymakamlık')
      );
    case 'Maliye':
      return low.includes('maliye') || low.includes('gümrük') || low.includes('hazine');
    case 'Diğer Bakanlık & Özerk Kurumlar':
      return (
        low.includes('brtk') ||
        low.includes('özerk') ||
        low.includes('dpö') ||
        low.includes('planlama') ||
        low.includes('çalışma') ||
        low.includes('eğitim') ||
        low.includes('dışişleri') ||
        low.includes('protokol') ||
        low.includes('ktto') ||
        low.includes('ktso') ||
        low.includes('odası')
      );
    default:
      return true;
  }
}

export function PermitsModule({
  onSearchInExplorer,
  initialFilterQuery = '',
  initialFilterNonce = 0,
}: PermitsModuleProps) {
  const [subTab, setSubTab] = useState<PermitsSubTab>('products');
  const [ministryGroup, setMinistryGroup] = useState<
    'Tümü' | KktcInstitutionRelation['ministryGroup']
  >('Tümü');
  const [permitStatusFilter, setPermitStatusFilter] = useState<
    'Tümü' | KktcProductPermitRule['regimeStatus']
  >('Tümü');
  const [query, setQuery] = useState(initialFilterQuery);

  useEffect(() => {
    if (initialFilterQuery !== undefined && initialFilterNonce > 0) {
      setQuery(initialFilterQuery);
      setSubTab('products');
    }
  }, [initialFilterQuery, initialFilterNonce]);

  const filteredRules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KKTC_PRODUCT_PERMIT_RULES.filter((rule) => {
      if (permitStatusFilter !== 'Tümü' && rule.regimeStatus !== permitStatusFilter) return false;
      const combinedAuth = `${rule.primaryAuthority} ${rule.secondaryAuthorities.join(' ')}`;
      if (!matchesMinistryGroup(combinedAuth, ministryGroup)) return false;
      if (!q) return true;
      return (
        rule.productGroup.toLowerCase().includes(q) ||
        within42(rule.gtipRange,q) ||
        rule.gtipRange.toLowerCase().includes(q) ||
        rule.searchQuery.toLowerCase().includes(q) ||
        rule.primaryAuthority.toLowerCase().includes(q) ||
        rule.secondaryAuthorities.some((s) => s.toLowerCase().includes(q)) ||
        rule.requiredDocuments.some((d) => d.toLowerCase().includes(q)) ||
        rule.tradeRegimeNote.toLowerCase().includes(q)
      );
    });
  }, [permitStatusFilter, ministryGroup, query]);

  const filteredInstitutions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KKTC_INSTITUTIONS.filter((inst) => {
      if (ministryGroup !== 'Tümü' && inst.ministryGroup !== ministryGroup) return false;
      if (!q) return true;
      return (
        inst.ministry.toLowerCase().includes(q) ||
        inst.department.toLowerCase().includes(q) ||
        inst.relationToCustoms.toLowerCase().includes(q) ||
        inst.regulatedProducts.toLowerCase().includes(q) ||
        inst.legalBasis.toLowerCase().includes(q) ||
        inst.permitTypes.some((p) => p.toLowerCase().includes(q)) ||
        inst.chapters.some((ch) => ch.includes(q))
      );
    });
  }, [ministryGroup, query]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            KKTC İzin Mercileri, Bakanlık & Daire Rehberi
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Hangi ürün grubunun hangi KKTC bakanlık ve dairesinden ön izin, ruhsat, kota veya
            liman muayenesi istediğini ve kurumların Gümrük ve Rüsumat Dairesi ile işleyişini
            inceleyin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setSubTab('products')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'products'
                ? 'bg-blue-700 text-white dark:bg-blue-600'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            <span>Hangi Ürün Nereden İzin İster? ({KKTC_PRODUCT_PERMIT_RULES.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('institutions')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'institutions'
                ? 'bg-blue-700 text-white dark:bg-blue-600'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Landmark className="h-3.5 w-3.5" />
            <span>Bakanlıklar & Gümrük İlişkisi ({KKTC_INSTITUTIONS.length})</span>
          </button>
        </div>
      </div>

      <Directory51/>
      {/* 3-Step KKTC Customs Clearance Chain Summary */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
            1. Aşama · Yükleme / Beyanname Öncesi Ön İzin
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Ticaret Dairesi (araç, et, süt, mobilya), Veteriner Dairesi, İlaç ve Eczacılık
            Dairesi, TÜK (tahıl/yem) ve Sivil Havacılık/PGM izinleri mal limana varmadan alınır.
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:text-blue-400">
            2. Aşama · Liman & Gümrük Fiziki Muayene / Analiz
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Zirai Karantina (Tarım Dairesi), Temel Sağlık (gıda/kozmetik analizi), BTHK (MCKS/IMEI
            tip onayı), Çevre Koruma ve Eski Eserler Dairesi limanlarda fiili kontrol yapar.
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
            3. Aşama · Tahakkuk, Bandrol & Tescil
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Gümrük Dairesi; GV, FİF, GTSF, 51/2026 BRTK Bandrol, Rıhtım, Stopaj ve KDV&apos;yi
            tahsil eder; araç/tekneler çekim sonrası Trafik veya Limanlar Dairesine tescil edilir.
          </p>
        </div>
      </div>

      {/* Unified Filter Bar */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {MINISTRY_GROUPS.map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setMinistryGroup(grp)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  ministryGroup === grp
                    ? 'bg-blue-700 text-white dark:bg-blue-600'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {grp}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ürün, GTİP (ör. 8703), bakanlık veya daire ara..."
              className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {subTab === 'products' && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="mr-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              İzin Rejimi:
            </span>
            {PERMIT_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setPermitStatusFilter(status)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  permitStatusFilter === status
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-800 dark:hover:bg-slate-800'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* View 1: Product -> Ministry / Department Matrix */}
      {subTab === 'products' && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          {filteredRules.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Arama kriterlerinize uygun ürün izin kuralı bulunamadı.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <th className="py-3 pl-4 pr-2 min-w-[220px]">Ürün Grubu & GTİP Aralığı</th>
                    <th className="py-3 px-2 whitespace-nowrap">İzin Rejimi</th>
                    <th className="py-3 px-2 min-w-[210px]">Ana İzin Merci (Bakanlık · Daire)</th>
                    <th className="py-3 px-2 min-w-[200px]">Gümrük & Koordinasyon Birimleri</th>
                    <th className="py-3 px-2 min-w-[230px]">İstenen İzin & Belgeler</th>
                    <th className="py-3 pl-2 pr-4 min-w-[230px]">Dış Ticaret & Düzenleme Notu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredRules.map((rule) => (
                    <tr
                      key={rule.id}
                      className="align-top hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3.5 pl-4 pr-2">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {rule.productGroup}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                            {rule.gtipRange}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSearchInExplorer(rule.searchQuery)}
                            className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 cursor-pointer"
                          >
                            <span>Tarife Cetvelinde Aç</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-2 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                            rule.regimeStatus === 'Yasaklı / Özel İzin' ||
                            rule.regimeStatus === 'Kota / Mevsimsel Yasak'
                              ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                              : rule.regimeStatus === 'Ön İzin Zorunlu' ||
                                  rule.regimeStatus === 'Lisans & Ruhsat Tabi'
                                ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                : 'bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                          }`}
                        >
                          <ShieldAlert className="h-3 w-3" />
                          <span>{rule.regimeStatus}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-2 font-semibold text-slate-900 dark:text-slate-100">
                        {rule.primaryAuthority}
                      </td>
                      <td className="py-3.5 px-2 text-slate-600 dark:text-slate-400">
                        <ul className="list-disc pl-4 space-y-0.5">
                          {rule.secondaryAuthorities.map((sec) => (
                            <li key={sec}>{sec}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="py-3.5 px-2 text-slate-700 dark:text-slate-300">
                        <ul className="list-disc pl-4 space-y-0.5">
                          {rule.requiredDocuments.map((doc) => (
                            <li key={doc}>{doc}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="py-3.5 pl-2 pr-4 leading-relaxed text-slate-600 dark:text-slate-400">
                        {rule.tradeRegimeNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* View 2: KKTC Ministries & Departments <-> Gümrük Dairesi */}
      {subTab === 'institutions' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredInstitutions.map((inst) => (
            <article
              key={inst.id}
              className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                    <Building2 className="h-3.5 w-3.5" />
                    <span>{inst.ministry}</span>
                  </div>
                  <h2 className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    {inst.department}
                  </h2>
                </div>
                <span
                  className={`rounded px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                    inst.stage === 'Beyanname Öncesi Ön İzin'
                      ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                      : inst.stage === 'Özel Lisans & Güvenlik'
                        ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                        : inst.stage === 'Muafiyet & Teşvik'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                  }`}
                >
                  {inst.stage}
                </span>
              </div>

              <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Gümrük Dairesi ile İlişkisi:{' '}
                </span>
                {inst.relationToCustoms}
              </div>

              <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-950">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Düzenlediği / Aranan İzin ve Belgeler
                  </div>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-300">
                    {inst.permitTypes.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-slate-200 pt-2 dark:border-slate-800">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Yetki Alanındaki Ürünler:{' '}
                  </span>
                  <span className="text-slate-600 dark:text-slate-400">
                    {inst.regulatedProducts}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                <span className="text-slate-500 dark:text-slate-400">
                  Dayanak: {inst.legalBasis}
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {inst.chapters.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => onSearchInExplorer(ch)}
                      title={`Fasıl ${ch} ürünlerini Tarife Cetvelinde ara`}
                      className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono font-semibold text-blue-700 hover:border-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-950 dark:text-blue-400 cursor-pointer"
                    >
                      F.{ch}
                    </button>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
