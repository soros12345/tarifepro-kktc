import { TariffItem } from '../types/tariff';
import { hydrateOfficialTariffRow } from './kktcTariffRules';

export interface CompactTgtcCatalog {
  headings: Record<string, string>;
  rows: Array<[string, string, string, number]>;
}

export function validateCatalog(payload:CompactTgtcCatalog){
 if(!payload||!payload.headings||!Array.isArray(payload.rows)||!payload.rows.length)throw Error('Tarife cetveli boş veya geçersiz')
 const seen=new Set<string>()
 for(const r of payload.rows){
  if(!Array.isArray(r)||r.length!==4||typeof r[0]!=='string'||!/^\d{12}$/.test(r[0])||typeof r[1]!=='string'||!r[1].trim()||typeof r[2]!=='string'||!Number.isFinite(r[3])||r[3]<0||seen.has(r[0]))throw Error('Tarife cetvelinde eksik veya tekrarlı satır: '+String(r?.[0]||''))
  seen.add(r[0])
 }
 return payload
}

let cachedCatalogPromise: Promise<TariffItem[]> | null = null;

export function loadOfficialTgtcCatalog(): Promise<TariffItem[]> {
  if (cachedCatalogPromise) {
    return cachedCatalogPromise;
  }

  cachedCatalogPromise = (async () => {
    const response = await fetch('/data/tgtc_2026_kktc.json',{signal:AbortSignal.timeout(30000)});
    if (!response.ok) {
      throw new Error(`Tarife cetveli yüklenemedi (${response.status})`);
    }
    const payload = validateCatalog((await response.json()) as CompactTgtcCatalog);
    const headings = payload.headings ?? {};
    const rows = payload.rows ?? [];

    const hydrated: TariffItem[] = new Array(rows.length);
    for (let i = 0; i < rows.length; i++) {
      const [rawCode, detailDesc, unit, gv] = rows[i];
      const headingTitle = headings[rawCode.slice(0, 4)] ?? '';
      hydrated[i] = hydrateOfficialTariffRow(rawCode, detailDesc, unit, gv, headingTitle);
    }
    return hydrated;
  })().catch((err) => {
    cachedCatalogPromise = null;
    throw err;
  });

  return cachedCatalogPromise;
}
