export const costKeys = {
  purchase: 'Araç bedeli', freight: 'Navlun', insurance: 'Sigorta', taxes: 'Vergi / tahakkuk',
  port: 'Liman ve ardiye', broker: 'Müşavirlik', other: 'Diğer',
} as const;
export type CostKey = keyof typeof costKeys;
export type MoneyInputs = Partial<Record<CostKey, string>>;
export type VehicleRow = { id: string; chassis: string; name: string; registration: string; estimated: MoneyInputs; actual: MoneyInputs };
export type Shipment = { carrier: string; reference: string; vessel: string; voyage: string; eta: string; freeUntil: string; status: string };
export type Detail = { vehicles: VehicleRow[]; taxReference: string; task: string; reviewNote: string };
export const emptyShipment: Shipment = { carrier:'', reference:'', vessel:'', voyage:'', eta:'', freeUntil:'', status:'' };
export const emptyDetail: Detail = { vehicles: [], taxReference:'', task:'', reviewNote:'' };

export function costCents(entries: MoneyInputs) {
  const amounts = Object.keys(costKeys).map((key) => entries[key as CostKey]);
  if (amounts.every((amount) => amount === undefined || amount === '')) return null;
  return amounts.reduce<number>((total, amount) => total + Math.round(Number(amount || 0) * 100), 0);
}

export function cleanText(value: unknown, max = 160) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export function validDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function normalizeShipment(input: Record<string, unknown>): Shipment {
  const output = { ...emptyShipment };
  for (const key of Object.keys(output) as (keyof Shipment)[]) {
    output[key] = cleanText(input[key], key === 'status' ? 300 : 100);
  }
  if ([output.eta, output.freeUntil].some((date) => date && !validDay(date))) throw new Error('Sevkiyat tarihi geçersiz.');
  return output;
}

export function normalizeDetail(input: Record<string, unknown>): Detail {
  if (!Array.isArray(input.vehicles) || input.vehicles.length > 100) throw new Error('En fazla 100 araç kaydedilebilir.');
  const used = new Set<string>();
  const ids = new Set<string>();
  const vehicles = input.vehicles.map((row) => {
    const key = cleanText(row?.id, 64);
    const chassis = cleanText(row?.chassis, 32).toUpperCase();
    const chassisKey = chassis.replace(/[ -]/g, '');
    if (!key || ids.has(key) || !/^[A-Z0-9 -]{4,32}$/.test(chassis) || chassisKey.length < 4 || used.has(chassisKey)) {
      throw new Error('Her araç için benzersiz bir şasi numarası girin.');
    }
    used.add(chassisKey);
    ids.add(key);
    const money = (entries: MoneyInputs | undefined) => Object.fromEntries(Object.keys(costKeys).map((code) => {
      const value = cleanText(entries?.[code as CostKey], 16);
      if (value && !/^\d{1,10}(?:\.\d{1,2})?$/.test(value)) throw new Error('Maliyet alanları en fazla iki ondalıklı pozitif TL tutarı olmalı.');
      return [code, value];
    }));
    return { id: key, chassis, name: cleanText(row.name), registration: cleanText(row.registration, 10),
      estimated: money(row.estimated), actual: money(row.actual) };
  });
  return { vehicles, taxReference: cleanText(input.taxReference), task: cleanText(input.task, 500), reviewNote: cleanText(input.reviewNote, 2000) };
}
