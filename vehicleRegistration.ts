export const registrationFields = {
  chassis: 'Şasi / VIN',
  plate: 'Plaka',
  make: 'Marka',
  model: 'Model / seri',
  modelCode: 'Tip / model kodu',
  firstRegistration: 'İlk tescil tarihi',
  manufactureDate: 'İmal tarihi',
  engineCode: 'Motor kodu / numarası',
  engineCc: 'Motor hacmi (cm³)',
  fuel: 'Yakıt',
  color: 'Renk',
  steering: 'Direksiyon yönü',
  vehicleClass: 'Araç sınıfı / gövde tipi',
  seats: 'Koltuk sayısı',
  weightKg: 'Boş ağırlık (kg)',
  grossWeightKg: 'Azami ağırlık (kg)',
} as const;

export type RegistrationKey = keyof typeof registrationFields;
export type RegistrationField = { key: RegistrationKey; value: string; source: string; file: number; page?: number };
export type RegistrationResult = { type: string; fields: RegistrationField[]; warnings: string[] };

export function normalizeRegistration(value: Record<string, unknown>, fileCount: number): RegistrationResult {
  const allowed = new Set(Object.keys(registrationFields));
  const candidates = Array.isArray(value.fields) ? value.fields : [];
  const fields: RegistrationField[] = [];
  for (const field of candidates.slice(0, 80)) {
    if (!field || !allowed.has(field.key) || typeof field.value !== 'string' || !field.value.trim() ||
        typeof field.source !== 'string' || !field.source.trim() || !Number.isInteger(field.file) ||
        field.file < 1 || field.file > fileCount) continue;
    const clean: RegistrationField = {
      key: field.key, value: field.value.trim().slice(0, 120), source: field.source.trim().slice(0, 160), file: field.file,
      page: Number.isInteger(field.page) && field.page > 0 && field.page <= 999 ? field.page : undefined,
    };
    if (!fields.some((item) => item.key === clean.key && item.value === clean.value && item.file === clean.file && item.page === clean.page)) fields.push(clean);
  }
  // A date seen only as year/month must remain incomplete on transfer.
  return {
    type: typeof value.type === 'string' ? value.type.slice(0, 80) : 'Belge türü belirsiz',
    fields,
    warnings: fields.length ? [] : ['Okunabilir alan bulunamadı. Daha net tarama yükleyin veya alanları elle girin.'],
  };
}

export function completeRegistrationDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : '';
}
