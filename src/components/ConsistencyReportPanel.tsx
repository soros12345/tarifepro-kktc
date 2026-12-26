import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  Info,
  Mail,
  Scale,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {
  ConsistencyReportData,
  ConsistencyStatus,
  DeclarationAuditCheck,
} from '../types/tariff';
import { formatForeign, formatTry } from '../utils/taxCalculator';

interface ConsistencyReportPanelProps {
  report: ConsistencyReportData;
  auditChecks: DeclarationAuditCheck[];
  hasContent: boolean;
  onScaleLineWeightsToHeader?: () => void;
  onSyncHeaderWeightToLines?: () => void;
  onScaleLinePackagesToHeader?: () => void;
  onSyncHeaderPackagesToLines?: () => void;
  onApplyBlFreight?: () => void;
  onApplyEstimatedInsurance?: () => void;
  onOpenMissingDocsLetter?: () => void;
  canScaleWeights?: boolean;
  canSyncHeaderWeight?: boolean;
  canScalePackages?: boolean;
  canSyncHeaderPackages?: boolean;
  blFreightAmount?: number;
  canAddEstimatedInsurance?: boolean;
  estimatedInsuranceAmount?: number;
}

const STATUS_META: Record<
  ConsistencyStatus,
  { label: string; textClass: string; rowClass: string }
> = {
  uyumlu: {
    label: 'Uyumlu',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    rowClass: '',
  },
  fark_var: {
    label: 'Fark Var',
    textClass: 'text-amber-700 dark:text-amber-400',
    rowClass: 'bg-amber-50/50 dark:bg-amber-950/15',
  },
  kritik: {
    label: 'Kritik Çelişki',
    textClass: 'text-rose-700 dark:text-rose-400',
    rowClass: 'bg-rose-50/60 dark:bg-rose-950/20',
  },
  eksik_veri: {
    label: 'Eksik Veri',
    textClass: 'text-slate-500 dark:text-slate-400',
    rowClass: '',
  },
};

export function ConsistencyReportPanel({
  report,
  auditChecks,
  hasContent,
  onScaleLineWeightsToHeader,
  onSyncHeaderWeightToLines,
  onScaleLinePackagesToHeader,
  onSyncHeaderPackagesToLines,
  onApplyBlFreight,
  onApplyEstimatedInsurance,
  onOpenMissingDocsLetter,
  canScaleWeights,
  canSyncHeaderWeight,
  canScalePackages,
  canSyncHeaderPackages,
  blFreightAmount,
  canAddEstimatedInsurance,
  estimatedInsuranceAmount,
}: ConsistencyReportPanelProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'discrepancies' | 'audit_kritik'>('all');

  if (!hasContent) {
    return null;
  }

  const visibleRows =
    filterMode === 'discrepancies'
      ? report.rows.filter((r) => r.status === 'fark_var' || r.status === 'kritik')
      : report.rows;

  const visibleAudits =
    filterMode === 'audit_kritik'
      ? auditChecks.filter((a) => a.severity === 'kritik')
      : filterMode === 'discrepancies'
        ? auditChecks.filter((a) => a.severity === 'kritik' || a.severity === 'uyari')
        : auditChecks;

  const auditCritCount = auditChecks.filter((a) => a.severity === 'kritik').length;
  const auditWarnCount = auditChecks.filter((a) => a.severity === 'uyari').length;

  const { cifBreakdown } = report;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      {/* Header & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              2. Evrak Tutarlılık Raporu (Consistency Report) &amp; KKTC Mevzuat Denetimi
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Fatura, Çeki Listesi ve Konşimento arasındaki ağırlık, kap adedi ve CIF kıymet verileri çapraz karşılaştırılır.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`h-8 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterMode === 'all'
                ? 'border-blue-700 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-200'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            Tümü ({report.rows.length} Kontrol · {auditChecks.length} Bulgu)
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('discrepancies')}
            className={`h-8 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterMode === 'discrepancies'
                ? 'border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            Sadece Farklar ({report.discrepancyCount + auditCritCount + auditWarnCount})
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('audit_kritik')}
            className={`h-8 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterMode === 'audit_kritik'
                ? 'border-rose-600 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-950/40 dark:text-rose-200'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            Kritik Bulgular ({report.criticalCount + auditCritCount})
          </button>

          {onOpenMissingDocsLetter && (
            <button
              type="button"
              onClick={onOpenMissingDocsLetter}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-900/50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Eksik Evrak Yazısı</span>
            </button>
          )}
        </div>
      </div>

      {/* Key Reconciliation Metrics Strip (Single-Elevation Grid) */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Çapraz Mutabakat Durumu
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
            {report.overallStatus === 'kritik' ? (
              <>
                <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                <span className="text-rose-700 dark:text-rose-400">
                  Kritik Çelişki ({report.criticalCount})
                </span>
              </>
            ) : report.overallStatus === 'uyari' ? (
              <>
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span className="text-amber-700 dark:text-amber-400">
                  Fark Tespit Edildi ({report.discrepancyCount})
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-700 dark:text-emerald-400">
                  Belgeler Tutarlı ({report.matchedCount} Uyumlu)
                </span>
              </>
            )}
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Hesaplanan CIF Kıymet ({cifBreakdown.incoterm})
          </div>
          <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatForeign(cifBreakdown.cifForeign, cifBreakdown.currency)} ·{' '}
            {formatTry(cifBreakdown.cifTry)}
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            FOB + Navlun + Sigorta Dağılımı
          </div>
          <div className="mt-1 font-mono text-xs font-medium tabular-nums text-slate-800 dark:text-slate-200">
            {cifBreakdown.fobForeign.toFixed(2)} + {cifBreakdown.freightForeign.toFixed(2)} +{' '}
            {cifBreakdown.insuranceForeign.toFixed(2)} {cifBreakdown.currency}
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Mevzuat &amp; Ön İzin Bulguları
          </div>
          <div className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
            Kritik: {auditCritCount} · Uyarı: {auditWarnCount}
          </div>
        </div>
      </div>

      {/* 3-Way Cross-Reference Matrix (Invoice vs Packing List vs Bill of Lading) */}
      <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <th className="px-3 py-2.5">Kontrol Alanı</th>
              <th className="px-3 py-2.5">Ticari Fatura (Invoice)</th>
              <th className="px-3 py-2.5">Çeki Listesi (Packing List)</th>
              <th className="px-3 py-2.5">Konşimento (B/L · AWB · CMR)</th>
              <th className="px-3 py-2.5">Fark / Özet</th>
              <th className="px-3 py-2.5 text-right">Durum &amp; Tek Tıkla Düzelt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400"
                >
                  Seçili filtrede evrak uyuşmazlığı bulunmuyor.
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => {
                const meta = STATUS_META[row.status];
                const isIssue = row.status === 'fark_var' || row.status === 'kritik';

                return (
                  <tr key={row.id} className={meta.rowClass}>
                    <td className="px-3 py-2.5 align-top">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {row.metricLabel}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {row.explanation}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 align-top font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {row.invoiceValue}
                    </td>
                    <td className="px-3 py-2.5 align-top font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {row.packingListValue}
                    </td>
                    <td className="px-3 py-2.5 align-top font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {row.billOfLadingValue}
                    </td>
                    <td className="px-3 py-2.5 align-top font-mono font-medium tabular-nums text-slate-700 dark:text-slate-300">
                      {row.deltaSummary}
                    </td>
                    <td className="px-3 py-2.5 align-top text-right">
                      <span
                        className={`inline-flex items-center justify-end gap-1 font-semibold whitespace-nowrap ${meta.textClass}`}
                      >
                        {row.status === 'uyumlu' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        ) : row.status === 'kritik' ? (
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                        ) : row.status === 'fark_var' ? (
                          <FileWarning className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Info className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{meta.label}</span>
                      </span>

                      {/* #2 One-Click Auto-Fix Actions */}
                      {isIssue && (
                        <div className="mt-1.5 flex flex-wrap justify-end gap-1">
                          {row.id === 'cr-gross-weight' && canScaleWeights && onScaleLineWeightsToHeader && (
                            <button
                              type="button"
                              onClick={onScaleLineWeightsToHeader}
                              className="inline-flex h-6 items-center gap-1 rounded border border-blue-200 bg-white px-2 text-[11px] font-medium text-blue-800 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-blue-950/40 whitespace-nowrap cursor-pointer"
                            >
                              <Wrench className="h-3 w-3" />
                              <span>Kalemleri Üst Brüt’e Oranla</span>
                            </button>
                          )}
                          {row.id === 'cr-gross-weight' && canSyncHeaderWeight && onSyncHeaderWeightToLines && (
                            <button
                              type="button"
                              onClick={onSyncHeaderWeightToLines}
                              className="inline-flex h-6 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                            >
                              <Wrench className="h-3 w-3" />
                              <span>Üst Brüt’ü Kalem Toplamına Eşitle</span>
                            </button>
                          )}

                          {row.id === 'cr-package-count' && canScalePackages && onScaleLinePackagesToHeader && (
                            <button
                              type="button"
                              onClick={onScaleLinePackagesToHeader}
                              className="inline-flex h-6 items-center gap-1 rounded border border-blue-200 bg-white px-2 text-[11px] font-medium text-blue-800 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-blue-950/40 whitespace-nowrap cursor-pointer"
                            >
                              <Wrench className="h-3 w-3" />
                              <span>Kalem Kaplarını Üst’e Oranla</span>
                            </button>
                          )}
                          {row.id === 'cr-package-count' && canSyncHeaderPackages && onSyncHeaderPackagesToLines && (
                            <button
                              type="button"
                              onClick={onSyncHeaderPackagesToLines}
                              className="inline-flex h-6 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                            >
                              <Wrench className="h-3 w-3" />
                              <span>Üst Kap = Kalem Toplamı</span>
                            </button>
                          )}

                          {row.id === 'cr-cif-integrity' &&
                            blFreightAmount !== undefined &&
                            blFreightAmount > 0 &&
                            onApplyBlFreight && (
                              <button
                                type="button"
                                onClick={onApplyBlFreight}
                                className="inline-flex h-6 items-center gap-1 rounded border border-blue-200 bg-white px-2 text-[11px] font-medium text-blue-800 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-blue-950/40 whitespace-nowrap cursor-pointer"
                              >
                                <Wrench className="h-3 w-3" />
                                <span>
                                  Konşimento Navlununu Aktar ({blFreightAmount.toFixed(2)})
                                </span>
                              </button>
                            )}
                          {row.id === 'cr-cif-integrity' &&
                            canAddEstimatedInsurance &&
                            estimatedInsuranceAmount !== undefined &&
                            estimatedInsuranceAmount > 0 &&
                            onApplyEstimatedInsurance && (
                              <button
                                type="button"
                                onClick={onApplyEstimatedInsurance}
                                className="inline-flex h-6 items-center gap-1 rounded border border-amber-300 bg-white px-2 text-[11px] font-medium text-amber-900 hover:bg-amber-50 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-amber-950/40 whitespace-nowrap cursor-pointer"
                              >
                                <Wrench className="h-3 w-3" />
                                <span>
                                  %0.5 Emsal Sigorta Ekle ({estimatedInsuranceAmount.toFixed(2)})
                                </span>
                              </button>
                            )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Legislation & Cross-Audit Detail Cards */}
      {visibleAudits.length > 0 && (
        <div className="mt-4 space-y-2">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Mevzuat, Menşe ve Ön İzin Denetim Bulguları ({visibleAudits.length})
          </h3>
          {visibleAudits.map((check) => {
            const isCrit = check.severity === 'kritik';
            const isWarn = check.severity === 'uyari';
            return (
              <div
                key={check.id}
                className={`rounded-md border p-3 text-xs ${
                  isCrit
                    ? 'border-rose-200 bg-rose-50/70 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-100'
                    : isWarn
                      ? 'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-100'
                      : 'border-emerald-200 bg-emerald-50/60 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-100'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold">
                    {isCrit ? (
                      <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    ) : isWarn ? (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <Info className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span>{check.title}</span>
                  </div>
                  <span className="font-mono text-[11px] uppercase tracking-wide opacity-80">
                    {check.severity} · {check.category}
                  </span>
                </div>
                <p className="mt-1.5 leading-relaxed opacity-90">{check.detail}</p>
                <p className="mt-1 font-medium opacity-95">
                  Öneri: {check.recommendation}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
