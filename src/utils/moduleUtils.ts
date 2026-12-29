export function validateGtip(code: string): string {
  const cleaned = code.replace(/\s+/g, '').replace(/^('|")|('|")$/g, '');
  if (/^\d{14}$/.test(cleaned)) return cleaned;
  return '';
}

export function validatePositiveNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function exportCsv(rows: string[], filename: string) {
  const csv = rows.map(r => r.includes(',') ? `"${r}"` : r).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}