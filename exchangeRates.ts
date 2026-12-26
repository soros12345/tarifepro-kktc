const codes = ['USD', 'EUR', 'GBP', 'JPY'] as const;
type Code = typeof codes[number];
type Rates = Record<Code | 'TRY', number>;

export function parseKktcRates(html: string) {
  const effectiveDate = html.match(/(\d{2}\/\d{2}\/\d{4})\s*-\s*Tarihinde Geçerli Olan Resmi Kurlar/i)?.[1];
  if (!effectiveDate) return null;
  const rates = { TRY: 1 } as Rates;
  for (const code of codes) {
    const row = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
      .find(([, cells]) => new RegExp('\\(' + code + '\\)').test(cells));
    const cells = [...(row?.[1] ?? '').matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)]
      .map(([, cell]) => cell.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim());
    const unit = Number(cells[0]?.match(/^\d+/)?.[0]);
    const rate = Number(cells[4]?.replace(',', '.')) / unit;
    if (!(rate > 0) || !Number.isFinite(rate)) return null;
    rates[code] = rate;
  }
  return { source: 'KKTC Merkez Bankası (Efektif Satış)', fallback: false, effectiveDate, rates };
}

export function parseTcmbRates(xml: string) {
  const rates = { TRY: 1 } as Rates;
  for (const code of codes) {
    const block = xml.match(new RegExp('<Currency[^>]*Kod="' + code + '"[\\s\\S]*?</Currency>', 'i'))?.[0];
    const unit = Number(block?.match(/<Unit>\s*(\d+)\s*<\/Unit>/i)?.[1]);
    const rate = Number(block?.match(/<ForexSelling>\s*([\d.]+)\s*<\/ForexSelling>/i)?.[1]) / unit;
    if (!(rate > 0) || !Number.isFinite(rate)) return null;
    rates[code] = rate;
  }
  return { source: 'TCMB (Döviz Satış)', fallback: true, effectiveDate: xml.match(/Tarih="([^"]+)"/i)?.[1] ?? null, rates };
}

const historicalUrl = 'https://www.mb.gov.ct.tr/tr/veriler/doviz_kurlari/kur_sorgulama';

export function isoRateDate(value: string): string {
  const parts = /^(\d{2})[./](\d{2})[./](\d{4})$/.exec(value);
  return parts ? [parts[3], parts[2], parts[1]].join('-') : value;
}

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function fetchHistoricalKktcRates(date: string) {
  const initial = await fetch(historicalUrl, { signal: AbortSignal.timeout(5000) });
  if (!initial.ok) return null;
  const html = await initial.text();
  const current = parseKktcRates(html);
  if (current && isoRateDate(current.effectiveDate) === date) return { ...current, effectiveDate: date };
  const token = html.match(/name="form_build_id"\s+value="(form-[\w-]+)"/)?.[1];
  if (!token) return null;
  const form = new URLSearchParams({
    form_build_id: token, form_id: 'tarih_kur_sorgulama_form', kur_tarih: date, op: 'Listele',
  });
  let result = await fetch(historicalUrl, {
    method: 'POST', body: form, redirect: 'manual', signal: AbortSignal.timeout(6000),
  });
  if (result.status === 303 || result.status === 302) {
    const location = result.headers.get('location');
    if (!location || new URL(location, historicalUrl).href !== historicalUrl) return null;
    const cookies = (result.headers.getSetCookie?.() ?? [])
      .map((cookie) => cookie.split(';', 1)[0])
      .filter((cookie) => /^S?SESS[\w]+=[\w-]+$/.test(cookie));
    result = await fetch(historicalUrl, {
      headers: cookies.length ? { Cookie: cookies.join('; ') } : undefined,
      redirect: 'error', signal: AbortSignal.timeout(5000),
    });
  }
  const parsed = result.ok ? parseKktcRates(await result.text()) : null;
  return parsed && isoRateDate(parsed.effectiveDate) === date ? { ...parsed, effectiveDate: date } : null;
}
