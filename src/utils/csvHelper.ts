import { TGTC_CHAPTERS } from '../data/tgtcSections';
import { RegulatoryControl, TariffItem } from '../types/tariff';
import { formatGtip12, stripGtipDots } from './searchEngine';

const CHAPTER_SECTION_MAP = new Map(TGTC_CHAPTERS.map((c) => [c.code, c.sectionId]));

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumber(val: string | undefined, fallback = 0): number {
  if (!val) return fallback;
  const cleaned = val.replace('%', '').replace(',', '.').trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toFiniteNumber(val: unknown, fallback = 0): number {
  if (val === null || val === undefined || val === '') return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseControls(raw: string | undefined): RegulatoryControl[] {
  if (!raw || !raw.trim()) return [];
  const tokens = raw.split(/[|/]/).map((s) => s.trim()).filter(Boolean);
  return tokens.map((token) => {
    const lower = token.toLowerCase();
    let type: RegulatoryControl['type'] = 'Ticaret Dairesi İzni';
    let severity: RegulatoryControl['severity'] = 'uyari';
    if (lower.includes('tarım') || lower.includes('tarim') || lower.includes('veteriner')) {
      type = 'Tarım & Veteriner';
    } else if (lower.includes('sağlık') || lower.includes('saglik') || lower.includes('ilaç') || lower.includes('ilac')) {
      type = 'Sağlık / İlaç';
    } else if (lower.includes('bthk') || lower.includes('imei') || lower.includes('telsiz')) {
      type = 'BTHK Tip Onayı';
    } else if (lower.includes('bandrol') || lower.includes('brtk')) {
      type = 'Bandrol (BRTK)';
    } else if (lower.includes('fif') || lower.includes('fİf')) {
      type = 'FİF Özel Tarife';
    } else if (lower.includes('kota') || lower.includes('yasak')) {
      type = 'Kota / Yasak';
      severity = 'kritik';
    } else if (lower.includes('çevre') || lower.includes('cevre') || lower.includes('ce')) {
      type = 'Çevre / Standart';
      severity = 'bilgi';
    } else if (lower.includes('lisans')) {
      type = 'Özel Lisans';
      severity = 'kritik';
    }
    return {
      type,
      reference: 'İçe Aktarılan KKTC Kaydı',
      summary: `${token} kontrolü beyan öncesi KKTC mevzuatına göre doğrulanmalıdır.`,
      severity,
    };
  });
}

export interface ImportParseResult {
  items: TariffItem[];
  errors: string[];
}

export function parseTariffImportText(content: string, filename: string): ImportParseResult {
  const trimmed = content.trim();
  if (!trimmed) {
    return { items: [], errors: ['Dosya içeriği boş.'] };
  }

  if (filename.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed.items) ? parsed.items : [];
      if (arr.length === 0) {
        return { items: [], errors: ['JSON dosyasında geçerli tarife dizisi bulunamadı.'] };
      }
      const items: TariffItem[] = [];
      const errors: string[] = [];
      arr.forEach((row: Record<string, unknown>, idx: number) => {
        const rawDigits = stripGtipDots(String(row.gtip || row.gtipCode || row.code || ''));
        if (rawDigits.length < 6) {
          errors.push(`Satır ${idx + 1}: Geçersiz GTİP kodu.`);
          return;
        }
        const gtip = formatGtip12(rawDigits);
        const rawCode = stripGtipDots(gtip);
        const chapterCode = rawCode.slice(0, 2);
        const sectionId = CHAPTER_SECTION_MAP.get(chapterCode) ?? 'XVI';
        items.push({
          gtip,
          rawCode,
          sectionId,
          chapterCode,
          headingCode: rawCode.slice(0, 4),
          headingTitle: String(row.headingTitle || `Pozisyon ${rawCode.slice(0, 4)}`),
          description: String(row.description || row.aciklama || 'İçe aktarılan tarife kalemi'),
          unit: String(row.unit || row.birim || 'Adet'),
          keywords: Array.isArray(row.keywords)
            ? row.keywords.map(String)
            : String(row.keywords || row.anahtar_kelimeler || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
          taxes: {
            gvThirdCountry: toFiniteNumber(row.gvThirdCountry ?? row.gv_du, 0),
            gvTR: toFiniteNumber(row.gvTR ?? row.gv_tc, 0),
            gvEU: toFiniteNumber(row.gvEU ?? row.gv_ab, 0),
            gvSTA: toFiniteNumber(row.gvSTA, 0),
            fif: toFiniteNumber(row.fif, 0),
            gtsf: toFiniteNumber(row.gtsf, 0),
            bandrol: toFiniteNumber(row.bandrol, 0),
            rihtim: toFiniteNumber(row.rihtim, 0),
            stopaj: toFiniteNumber(row.stopaj, 4),
            kdv: toFiniteNumber(row.kdv, 16),
          },
          controls: parseControls(String(row.controls || row.denetimler || '')),
          originNotes: String(row.originNotes || 'İçe aktarılan KKTC tarife kaydı.'),
          source: 'imported',
        });
      });
      return { items, errors };
    } catch {
      return { items: [], errors: ['JSON formatı ayrıştırılamadı.'] };
    }
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { items: [], errors: ['CSV dosyasında başlık satırı ve en az bir veri satırı olmalıdır.'] };
  }

  const firstLine = lines[0];
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const headers = parseCsvLine(firstLine, delimiter).map((h) => h.toLowerCase().trim());

  const findCol = (aliases: string[]) => headers.findIndex((h) => aliases.some((a) => h.includes(a)));
  const gtipIdx = findCol(['gtip', 'kod', 'code']);
  const descIdx = findCol(['aciklama', 'açıklama', 'description', 'tanim', 'tanım']);
  const unitIdx = findCol(['birim', 'unit']);
  const gvDuIdx = findCol(['gv_du', 'gv', 'gumruk']);
  const gvTcIdx = findCol(['gv_tc', 'tc']);
  const gvAbIdx = findCol(['gv_ab', 'ab']);
  const fifIdx = findCol(['fif', 'fİf', 'istikrar']);
  const gtsfIdx = findCol(['gtsf', 'ek_fon']);
  const bandrolIdx = findCol(['bandrol', 'brtk']);
  const rihtimIdx = findCol(['rihtim', 'rıhtım']);
  const stopajIdx = findCol(['stopaj']);
  const kdvIdx = findCol(['kdv']);
  const ctrlIdx = findCol(['denetim', 'control', 'izin']);
  const kwIdx = findCol(['anahtar', 'keyword', 'etiket']);

  if (gtipIdx === -1 || descIdx === -1) {
    return {
      items: [],
      errors: ['CSV başlıklarında en az "gtip" ve "aciklama" sütunları bulunmalıdır.'],
    };
  }

  const items: TariffItem[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i], delimiter);
    const rawDigits = stripGtipDots(cols[gtipIdx] || '');
    if (rawDigits.length < 6) {
      errors.push(`Satır ${i + 1}: "${cols[gtipIdx] || ''}" geçerli bir GTİP kodu değil.`);
      continue;
    }
    const gtip = formatGtip12(rawDigits);
    const rawCode = stripGtipDots(gtip);
    const chapterCode = rawCode.slice(0, 2);
    const sectionId = CHAPTER_SECTION_MAP.get(chapterCode) ?? 'XVI';

    items.push({
      gtip,
      rawCode,
      sectionId,
      chapterCode,
      headingCode: rawCode.slice(0, 4),
      headingTitle: `Pozisyon ${rawCode.slice(0, 4)} (İçe Aktarılan)`,
      description: cols[descIdx] || 'Tanımsız eşya',
      unit: unitIdx >= 0 && cols[unitIdx] ? cols[unitIdx] : 'Adet',
      keywords:
        kwIdx >= 0 && cols[kwIdx]
          ? cols[kwIdx].split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      taxes: {
        gvThirdCountry: gvDuIdx >= 0 ? parseNumber(cols[gvDuIdx], 0) : 0,
        gvTR: gvTcIdx >= 0 ? parseNumber(cols[gvTcIdx], 0) : 0,
        gvEU: gvAbIdx >= 0 ? parseNumber(cols[gvAbIdx], 0) : 0,
        gvSTA: gvAbIdx >= 0 ? parseNumber(cols[gvAbIdx], 0) : 0,
        fif: fifIdx >= 0 ? parseNumber(cols[fifIdx], 0) : 0,
        gtsf: gtsfIdx >= 0 ? parseNumber(cols[gtsfIdx], 0) : 0,
        bandrol: bandrolIdx >= 0 ? parseNumber(cols[bandrolIdx], 0) : 0,
        rihtim: rihtimIdx >= 0 ? parseNumber(cols[rihtimIdx], 0) : 0,
        stopaj: stopajIdx >= 0 ? parseNumber(cols[stopajIdx], 4) : 4,
        kdv: kdvIdx >= 0 ? parseNumber(cols[kdvIdx], 16) : 16,
      },
      controls: ctrlIdx >= 0 ? parseControls(cols[ctrlIdx]) : [],
      originNotes: 'Kullanıcı tarafından KKTC CSV/Excel şablonu ile içe aktarıldı.',
      source: 'imported',
    });
  }

  return { items, errors };
}

export function generateSampleCsv(): string {
  const rows = [
    ['gtip', 'aciklama', 'birim', 'gv_du', 'gv_tc', 'gv_ab', 'fif', 'gtsf', 'bandrol', 'rihtim', 'stopaj', 'kdv', 'denetimler', 'anahtar_kelimeler'],
    ['8504.40.95.90.19', 'Güneş enerjisi hibrit invertörü (GES güç çevirici)', 'Adet', '0', '0', '0', '0', '0', '1', '0', '4', '5', 'Bandrol (BRTK) | Çevre / Standart', 'invertor, ges, guc kaynagi'],
    ['9403.60.10.00.00', 'Yemek odası ve oturma odası ahşap mobilyaları', 'Adet', '10', '0', '0', '20', '0', '0', '0', '4', '16', 'FİF Özel Tarife', 'ahsap mobilya, yemek masasi'],
    ['2208.30.11.00.00', 'Viski (2 litreyi geçmeyen şişelenmiş)', 'Litre', '20', '10', '10', '35', '25', '1', '0', '4', '20', 'Bandrol (BRTK) | FİF Özel Tarife', 'viski, alkollu icki'],
  ];
  return rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(';')).join('\n');
}

export function toCsvRow(cells: Array<string | number | undefined | null>, delimiter = ';'): string {
  return cells
    .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
    .join(delimiter);
}

export function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8;') {
  const prefix = mime.toLowerCase().includes('csv') && !content.startsWith('\uFEFF') ? '\uFEFF' : '';
  const blob = new Blob([prefix + content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe contexts
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
