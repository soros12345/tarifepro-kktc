import { useState } from 'react';
import { Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { TariffItem } from '../types/tariff';
import {
  downloadTextFile,
  generateSampleCsv,
  parseTariffImportText,
} from '../utils/csvHelper';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportItems: (items: TariffItem[]) => void;
}

export function ImportModal({ isOpen, onClose, onImportItems }: ImportModalProps) {
  const [previewItems, setPreviewItems] = useState<TariffItem[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [filename, setFilename] = useState<string>('');

  if (!isOpen) return null;

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    setFilename(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const parsed = parseTariffImportText(text, file.name);
      setPreviewItems(parsed.items);
      setErrors(parsed.errors);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleCommit = () => {
    if (previewItems.length === 0) return;
    onImportItems(previewItems);
    setPreviewItems([]);
    setErrors([]);
    setFilename('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <h2
              id="import-modal-title"
              className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              TGTC CSV / JSON Tarife Verisi İçe Aktar
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
            <span className="text-slate-600 dark:text-slate-400">
              KKTC sütun yapısını görmek için örnek şablonu indirebilirsiniz.
            </span>
            <button
              type="button"
              onClick={() => downloadTextFile('kktc_tarife_ornek_sablon.csv', generateSampleCsv())}
              className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Örnek CSV Şablonu İndir</span>
            </button>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 px-4 py-8 text-center transition-colors hover:border-blue-600 dark:border-slate-700 dark:bg-slate-950/50 dark:hover:border-blue-500">
            <Upload className="h-6 w-6 text-slate-400" />
            <span className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              {filename ? filename : 'CSV veya JSON tarife dosyası seçin'}
            </span>
            <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Beklenen CSV sütunları: gtip, aciklama, birim, gv_du, gv_tc, gv_ab, fif, gtsf, bandrol, rihtim, stopaj, kdv, denetimler
            </span>
            <input
              type="file"
              accept=".csv,.json,.txt"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>

          {errors.length > 0 && (
            <div className="max-h-28 overflow-y-auto rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {errors.map((err, i) => (
                <div key={i}>{err}</div>
              ))}
            </div>
          )}

          {previewItems.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {previewItems.length} adet geçerli GTİP kaydı ayrıştırıldı (Önizleme):
              </div>
              <div className="max-h-40 overflow-y-auto rounded border border-slate-200 dark:border-slate-800">
                <table className="w-full border-collapse text-xs">
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {previewItems.slice(0, 8).map((it) => (
                      <tr key={it.gtip}>
                        <td className="py-1.5 px-3 font-mono font-semibold tabular-nums whitespace-nowrap">
                          {it.gtip}
                        </td>
                        <td className="py-1.5 px-3 text-slate-700 dark:text-slate-300 truncate max-w-xs">
                          {it.description}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                          KDV %{it.taxes.kdv}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-md border border-slate-300 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={previewItems.length === 0}
            onClick={handleCommit}
            className="h-9 rounded-md bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
          >
            Arama İndeksine Ekle ({previewItems.length})
          </button>
        </div>
      </div>
    </div>
  );
}
