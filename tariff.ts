export type TariffRecord = {
  code: string;
  description: string;
  source: string;
  effectiveFrom: string;
  effectiveThrough: string;
  regime: string;
  rates: Record<string, number>;
};

export function normalizeCode(value: unknown): string {
  if (typeof value !== 'string') return '';
  const code = value.trim();
  return /^(?:\d{12}|\d{4}(?:\.\d{2}){4})$/.test(code) ? code.replaceAll('.', '') : '';
}


export function activeTariffs(json?: string): TariffRecord[] {
  if (!json) return [];
  const data: unknown = JSON.parse(json);
  if (!Array.isArray(data)) throw new Error('Geçersiz tarife kataloğu.');
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Nicosia' }).format(new Date());
  return data.filter((row) => {
    if (!row || !normalizeCode(row.code) || typeof row.description !== 'string' ||
      typeof row.source !== 'string' || typeof row.regime !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(row.effectiveFrom) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(row.effectiveThrough) ||
      !row.rates || typeof row.rates !== 'object' || Array.isArray(row.rates) ||
      !Object.values(row.rates).every((rate) => typeof rate === 'number' && Number.isFinite(rate) && rate >= 0)) {
      throw new Error('Geçersiz tarife kaydı.');
    }
    const url = new URL(row.source);
    if (url.protocol !== 'https:' || !url.hostname.endsWith('.gov.ct.tr')) {
      throw new Error('Tarife kaynağı KKTC resmî kurum adresi olmalıdır.');
    }
    return row.effectiveFrom <= today && today <= row.effectiveThrough;
  });
}

export function matchTariffs(code: unknown, records: TariffRecord[]): TariffRecord[] {
  const normalized = normalizeCode(code);
  return normalized ? records.filter((row) => normalizeCode(row.code) === normalized) : [];
}
