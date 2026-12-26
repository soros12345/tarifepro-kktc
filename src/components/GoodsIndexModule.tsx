import { useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  ExternalLink,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import { TariffItem } from '../types/tariff';
import { normalizeTr } from '../utils/searchEngine';
import { downloadTextFile, toCsvRow } from '../utils/csvHelper';

interface GoodsIndexModuleProps {
  items: TariffItem[];
  catalogLoading: boolean;
  catalogAvailable: boolean;
  onOpenInExplorer: (gtip: string) => void;
  onSendToCalculator: (item: TariffItem) => void;
}

// Retain familiar search terms only when their exact code exists in the supplied catalog.
const aliases = new Map<string, string>([
  ['2710.19.41.00.00', 'Akaryakıt (Motorin / Benzin)'],
  ['1512.19.90.00.00', 'Ayçiçek Yağı (Ham / Rafine)'],
  ['8418.21.51.00.00', 'Buzdolabı (No-Frost Ev Tipi)'],
  ['1001.99.00.00.00', 'Buğday (Ekmeklik / Makarnalık)'],
  ['2523.29.00.00.00', 'Çimento (Portland)'],
  ['0207.14.10.00.00', 'Dondurulmuş Piliç Eti'],
  ['7214.20.00.00.00', 'Demir Çubuk (İnşaat Demiri)'],
  ['8534.00.00.00.00', 'Elektronik Kart / Devre'],
  ['6907.21.00.00.00', 'Fayans & Seramik Karolar'],
  ['8541.43.00.00.00', 'Güneş Paneli (Fotovoltaik)'],
  ['8544.49.20.00.00', 'Kablo (Bakır / Fiber Optik)'],
  ['8415.10.90.00.00', 'Klima (Split / Inverter)'],
  ['8507.60.00.00.00', 'Lityum-İyon Batarya / Akü'],
  ['8711.20.92.00.00', 'Motosiklet (50cc - 250cc)'],
  ['8703.23.90.00.00', 'Otomobil (Binek 2.0L)'],
  ['5205.12.00.00.00', 'Pamuk İpliği'],
  ['3920.10.25.00.00', 'Plakalar & Plastik Levhalar'],
  ['1701.99.10.00.00', 'Şeker (Pancar Şekeri)'],
  ['8528.72.20.00.00', 'Televizyon (LED / Akıllı TV)'],
  ['1509.10.10.00.00', 'Zeytinyağı (Saf Sızma)'],
]);
const letters = ['all', ...'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ', 'Q', 'W', 'X', '#'];
const pageSize = 60;
const collator = new Intl.Collator('tr', { numeric: true });
const generic = /^(?:diğerleri|diğer|damızlıklar|olanlar|olmayanlar|bunların aksam ve parçaları)$/iu;

export function indexTerm(item: TariffItem) {
  const segments = item.description.split(/\s*[›>]\s*/).map((segment) => segment.trim()).filter(Boolean);
  return segments.find((segment) => !generic.test(segment)) || item.headingTitle || item.description || item.gtip;
}

export function GoodsIndexModule({
  items,
  catalogLoading,
  catalogAvailable,
  onOpenInExplorer,
  onSendToCalculator,
}: GoodsIndexModuleProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLetter, setSelectedLetter] = useState('all');
  const [page, setPage] = useState(1);
  const [statusMsg, setStatusMsg] = useState('');

  const entries = useMemo(() => items.map((item) => {
    const term = indexTerm(item);
    const alias = aliases.get(item.gtip);
    const letter = term[0]?.toLocaleUpperCase('tr-TR');
    return {
      item, term, alias,
      letter: letter && letters.includes(letter) ? letter : '#',
      search: normalizeTr([term, item.description, item.headingTitle, ...item.keywords, alias ?? ''].join(' ')),
    };
  }).sort((left, right) => collator.compare(left.term, right.term) || left.item.rawCode.localeCompare(right.item.rawCode)), [items]);

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim();
    const tokens = normalizeTr(query).split(' ').filter(Boolean);
    const code = /^[0-9.\s]+$/.test(query) ? query.replace(/[.\s]/g, '') : '';
    return entries.filter((entry) => (selectedLetter === 'all' || entry.letter === selectedLetter) &&
      (code ? entry.item.rawCode.startsWith(code) : tokens.every((token) => entry.search.includes(token))));
  }, [entries, searchQuery, selectedLetter]);

  const pages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  const currentPage = Math.min(page, pages);
  const first = (currentPage - 1) * pageSize;
  const visible = filteredEntries.slice(first, first + pageSize);

  const handleExportCsv = () => {
    const rows: string[][] = [
      ['Esya_Adi_Terim', 'GTIP_Kodu', 'Fasil', 'Kategori', 'Aciklama', 'GV_Orani', 'FIF_Orani', 'KDV_Orani']
    ];
    filteredEntries.forEach((e) => {
      rows.push([
        e.term,
        e.item.gtip,
        e.item.chapterCode,
        e.item.headingTitle,
        e.item.description,
        String(e.item.taxes.gvThirdCountry),
        String(e.item.taxes.fif),
        String(e.item.taxes.kdv),
      ]);
    });
    downloadTextFile('kktc_esya_fihristi.csv', rows.map((r) => toCsvRow(r)).join('\n'));
    setStatusMsg('Eşya fihristi CSV formatında indirildi.');
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-bold shadow-sm">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  Alfabetik Eşya Fihristi & Nomenklatür İndeksi
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                    KKTC Tarife Kataloğu
                  </span>
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Eşya adı, pozisyon başlığı veya GTİP ile arayın. Vergi hesabına geçmeden önce eşya tanımını kontrol edin.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!filteredEntries.length}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>Filtrelenen kayıtları CSV indir</span>
            </button>
          </div>
        </div>

        {/* A-Z Letter Filter Strip */}
        <div className="mt-5 flex flex-wrap items-center gap-1.5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-500 mr-2 flex items-center gap-1">
            Harf filtresi
          </span>
          {letters.map((letter) => (
            <button
              key={letter}
              type="button"
              aria-pressed={selectedLetter === letter}
              onClick={() => { setSelectedLetter(letter); setPage(1); setStatusMsg(''); }}
              className={`rounded-md px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                selectedLetter === letter
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {letter === 'all' ? 'Tümü' : letter}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="mt-4 relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            aria-label="Eşya adı veya GTİP ara"
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); setStatusMsg(''); }}
            placeholder="Eşya adı, ticari terim, GTİP kodu veya kategori ara..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <p className="mt-3 text-xs text-slate-600 dark:text-slate-300" role="status">
          {catalogLoading ? '2026 KKTC kataloğu yükleniyor…' : !catalogAvailable ? '2026 kataloğu yüklenemedi. Yalnızca mevcut yedek kayıtlar gösteriliyor.' : ''}
          {' '}{entries.length.toLocaleString('tr-TR')} GTİP · {filteredEntries.length.toLocaleString('tr-TR')} sonuç
        </p>
        {statusMsg && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Index Entries Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-semibold text-slate-600 dark:bg-slate-800/60 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Alfabetik Eşya Adı (Fihrist Terimi)</th>
                <th className="px-4 py-3">GTİP Kodu</th>
                <th className="px-4 py-3">Fasıl</th>
                <th className="px-4 py-3">Kategori & Açıklama</th>
                <th className="px-4 py-3">Gümrük Resmi (GV)</th>
                <th className="px-4 py-3">FİF (%)</th>
                <th className="px-4 py-3">KDV (%)</th>
                <th className="px-4 py-3 text-right">Eylemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {!visible.length && <tr><td colSpan={8} className="p-5 text-center">Eşleşen kayıt bulunamadı.</td></tr>}
              {visible.map((entry) => {
                const item = entry.item;
                return (
                  <tr key={item.gtip} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">
                      {entry.term}
                      {entry.alias && <span className="block text-[10px] font-normal text-slate-500">Arama terimi: {entry.alias}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onOpenInExplorer(item.gtip)}
                        className="font-mono font-bold text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                      >
                        {item.gtip}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        Fasıl {item.chapterCode}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{item.headingTitle}</div>
                      <div className="text-[10px] text-slate-400">{item.description}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-blue-600 font-semibold">
                      %{item.taxes.gvThirdCountry}
                    </td>
                    <td className="px-4 py-3 font-mono text-indigo-600 font-semibold">
                      %{item.taxes.fif}
                    </td>
                    <td className="px-4 py-3 font-mono text-emerald-600 font-semibold">
                      %{item.taxes.kdv}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenInExplorer(item.gtip)}
                          className="inline-flex items-center gap-1 rounded bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 cursor-pointer"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Tarifede Gör</span>
                        </button>
                        {(
                          <button
                            type="button"
                            onClick={() => onSendToCalculator(item)}
                            className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 cursor-pointer"
                          >
                            <Calculator className="h-3 w-3" />
                            <span>Hesapla</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {pages > 1 && <nav aria-label="Fihrist sayfaları" className="flex flex-wrap items-center justify-center gap-3 border-t p-3 text-xs">
          <button type="button" className="rounded border px-2 py-1 disabled:opacity-50" disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}>Önceki</button>
          <span>Sayfa {currentPage} / {pages} · {first + 1}–{first + visible.length}</span>
          <button type="button" className="rounded border px-2 py-1 disabled:opacity-50" disabled={currentPage === pages}
            onClick={() => setPage(currentPage + 1)}>Sonraki</button>
        </nav>}
      </div>
    </div>
  );
}
