import { useMemo, useState } from 'react';
import { Calculator, Download, Folder, Search, Star, Trash2, Upload } from 'lucide-react';
import {
  CalculationHistoryEntry,
  FavoriteGtip,
  SearchHistoryEntry,
  TariffItem,
  TaxCalculationInput,
} from '../types/tariff';
import { downloadTextFile } from '../utils/csvHelper';
import { formatTry } from '../utils/taxCalculator';

interface SavedWorkspaceModuleProps {
  favorites: FavoriteGtip[];
  calcHistory: CalculationHistoryEntry[];
  searchHistory: SearchHistoryEntry[];
  importedItems: TariffItem[];
  onUpdateFavorite: (gtip: string, patch: Partial<Pick<FavoriteGtip, 'folder' | 'note'>>) => void;
  onRemoveFavorite: (gtip: string) => void;
  onOpenFavoriteInExplorer: (gtip: string) => void;
  onLoadCalculation: (input: TaxCalculationInput) => void;
  onDeleteCalculation: (id: string) => void;
  onRunSearchFromHistory: (query: string) => void;
  onClearSearchHistory: () => void;
  onClearImportedItems: () => void;
  onOpenImportModal: () => void;
}

export function SavedWorkspaceModule({
  favorites,
  calcHistory,
  searchHistory,
  importedItems,
  onUpdateFavorite,
  onRemoveFavorite,
  onOpenFavoriteInExplorer,
  onLoadCalculation,
  onDeleteCalculation,
  onRunSearchFromHistory,
  onClearSearchHistory,
  onClearImportedItems,
  onOpenImportModal,
}: SavedWorkspaceModuleProps) {
  const [selectedFolder, setSelectedFolder] = useState<string>('Tümü');

  const folders = useMemo(() => {
    const set = new Set<string>(['Genel']);
    favorites.forEach((f) => {
      if (f.folder.trim()) set.add(f.folder.trim());
    });
    return ['Tümü', ...Array.from(set)];
  }, [favorites]);

  const visibleFavorites = useMemo(() => {
    if (selectedFolder === 'Tümü') return favorites;
    return favorites.filter((f) => f.folder === selectedFolder);
  }, [favorites, selectedFolder]);

  const handleExportFavoritesCsv = () => {
    const rows = [
      ['GTİP', 'Fasıl', 'Klasör', 'Açıklama', 'Kullanıcı Notu', 'Eklenme Tarihi'],
      ...favorites.map((f) => [
        f.gtip,
        f.chapterCode,
        f.folder,
        f.description,
        f.note,
        new Date(f.addedAt).toLocaleDateString('tr-TR'),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    downloadTextFile('favori_gtipler.csv', csv);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Kayıtlı GTİP Listeleri, Geçmiş ve Yerel Veri Yönetimi
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Tüm favori GTİP kodlarınız, vergi hesaplama geçmişiniz ve yüklediğiniz özel tarife
            tabloları tarayıcınızda güvenle saklanır.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {favorites.length > 0 && (
            <button
              type="button"
              onClick={handleExportFavoritesCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Favorileri CSV İndir</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenImportModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>CSV / JSON İçe Aktar</span>
          </button>
        </div>
      </div>

      {/* Section 1: Favorite GTİP List */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Star className="h-4 w-4 text-amber-500" />
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Favori GTİP Kodları ({favorites.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {folders.map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => setSelectedFolder(folder)}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  selectedFolder === folder
                    ? 'bg-blue-700 text-white dark:bg-blue-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Folder className="h-3 w-3" />
                <span>{folder}</span>
              </button>
            ))}
          </div>
        </div>

        {visibleFavorites.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Henüz kayıtlı favori GTİP kodunuz yok. Tarife & Arama ekranındaki yıldız simgesine
            tıklayarak sık kullandığınız GTİP kodlarını ekleyebilirsiniz.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {visibleFavorites.map((fav) => (
              <div
                key={fav.gtip}
                className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-5">
                  <button
                    type="button"
                    onClick={() => onOpenFavoriteInExplorer(fav.gtip)}
                    className="font-mono text-xs font-bold tabular-nums text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                  >
                    {fav.gtip}
                  </button>
                  <p className="mt-0.5 text-xs text-slate-800 dark:text-slate-200">
                    {fav.description}
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={fav.folder}
                    onChange={(e) => onUpdateFavorite(fav.gtip, { folder: e.target.value })}
                    placeholder="Klasör adı"
                    aria-label="Favori klasörü"
                    className="h-8 w-full rounded border border-slate-200 bg-slate-50 px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                  />
                </div>

                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={fav.note}
                    onChange={(e) => onUpdateFavorite(fav.gtip, { note: e.target.value })}
                    placeholder="İthalat / müşteri notu ekle..."
                    aria-label="GTİP notu"
                    className="h-8 w-full rounded border border-slate-200 bg-slate-50 px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                  />
                </div>

                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onRemoveFavorite(fav.gtip)}
                    aria-label="Favoriyi sil"
                    className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Section 2: Calculation History */}
        <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Vergi Hesaplama Geçmişi ({calcHistory.length})
            </h2>
          </div>

          {calcHistory.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Henüz kaydedilmiş bir vergi hesaplaması bulunmuyor.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <th className="py-2.5 pl-4 pr-2 text-left whitespace-nowrap">GTİP / Tarih</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">CIF</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">GV</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">FİF</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">GTSF</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Bandrol</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Rıhtım</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Stopaj</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">KDV</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Pul</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Toplam Vergi</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Genel Toplam</th>
                    <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {calcHistory.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pl-4 pr-2 whitespace-nowrap">
                        <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {entry.input.gtip}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {new Date(entry.createdAt).toLocaleString('tr-TR')}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatTry(entry.result.cifTry)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatTry(entry.result.gvTry)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        {formatTry(entry.result.fifTry)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatTry(entry.result.gtsfTry)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400 whitespace-nowrap">
                        {formatTry(entry.result.bandrolTry)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatTry(entry.result.rihtimTry)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatTry(entry.result.stopajTry)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatTry(entry.result.kdvTry)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatTry(entry.result.stampDutyTry)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400 whitespace-nowrap">
                        {formatTry(entry.result.totalTaxesTry)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                        {formatTry(entry.result.totalCostTry)}
                      </td>
                      <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onLoadCalculation(entry.input)}
                          title="Hesaplayıcıya Yükle"
                          className="mr-1.5 inline-flex h-7 items-center gap-1 rounded border border-slate-200 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Calculator className="h-3 w-3" />
                          <span>Aç</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCalculation(entry.id)}
                          aria-label="Hesaplamayı sil"
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Section 3: Recent Searches & Imported Custom Data */}
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Son Aramalar ({searchHistory.length})
              </h2>
              {searchHistory.length > 0 && (
                <button
                  type="button"
                  onClick={onClearSearchHistory}
                  className="text-xs text-slate-500 hover:text-red-600 dark:text-slate-400 cursor-pointer"
                >
                  Temizle
                </button>
              )}
            </div>

            {searchHistory.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Henüz arama geçmişi kaydedilmedi.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-60 overflow-y-auto">
                {searchHistory.map((item, idx) => (
                  <button
                    key={`${item.query}-${idx}`}
                    type="button"
                    onClick={() => onRunSearchFromHistory(item.query)}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                      <Search className="h-3 w-3 text-slate-400" />
                      <span>{item.query}</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {item.resultCount} sonuç
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                İçe Aktarılan Özel Tarife Satırları
              </h2>
              <span className="font-mono text-xs font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                {importedItems.length} kayıt
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              CSV veya JSON formatında yüklediğiniz özel TGTC listeleri arama motoruna ve vergi
              hesaplayıcısına anında dahil edilir.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenImportModal}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Yeni Dosya Yükle
              </button>
              {importedItems.length > 0 && (
                <button
                  type="button"
                  onClick={onClearImportedItems}
                  className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  İçe Aktarılanları Temizle
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
