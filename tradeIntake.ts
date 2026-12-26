export type TradeMode = 'import' | 'export' | 'parcel' | 'traveller';
export type TradeCurrency = 'TRY' | 'USD' | 'EUR' | 'GBP' | 'JPY';
export type TradeLine = { description: string; gtip: string; quantity: number; unit: string; amount?: number; gv?: number; otherTax?: number };
export type TradeEstimate = { mode: TradeMode; country: string; currency: TradeCurrency; rate?: number;
  freight?: number; insurance?: number; localExpenses?: number; lines: TradeLine[] };
export type TradeRequest = { id: string; created_at: string; email: string; message: string; estimate: TradeEstimate };
export const tradeModes: Record<TradeMode, string> = {
  import: 'Ticari ithalat', export: 'Ticari ihracat', parcel: 'Posta / hızlı kargo', traveller: 'Yolcu beraberi eşya',
};
export function cleanTradeEstimate(value: unknown): TradeEstimate {
  if (!value || typeof value !== 'object') throw new Error('Geçerli işlem bilgisi gerekli.');
  const input = value as Partial<TradeEstimate>;
  if (!input.mode || !Object.hasOwn(tradeModes, input.mode) ||
      !input.currency || !['TRY','USD','EUR','GBP','JPY'].includes(input.currency) ||
      !Array.isArray(input.lines) || !input.lines.length || input.lines.length > 100) throw new Error('İşlem türü ve 1–100 ürün gerekli.');
  const text = (s: unknown, max: number) => typeof s === 'string' ? s.trim().slice(0, max) : '';
  const num = (n: unknown, max = 1e11) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max ? n : undefined;
  const lines = input.lines.map((line) => {
    const description = text(line?.description, 180);
    const gtip = text(line?.gtip, 22).replace(/[.\s]/g, '');
    if (!description || (gtip && !/^\d{12}$/.test(gtip))) throw new Error('Her satırda ürün adı, varsa 12 haneli GTİP gerekli.');
    return { description, gtip, unit: text(line.unit, 20), quantity: num(line.quantity, 1e8) ?? 0,
      amount: num(line.amount), gv: num(line.gv, 1000), otherTax: num(line.otherTax) };
  });
  return { mode: input.mode, country: text(input.country, 100), currency: input.currency, lines,
    rate: num(input.rate, 1e6), freight: num(input.freight), insurance: num(input.insurance), localExpenses: num(input.localExpenses) };
}
