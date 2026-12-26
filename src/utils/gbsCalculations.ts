import { validDate } from './tariffEdition';

const dayMs = 86_400_000;

export function gbsAddDays(date: string, days: number): string {
  if (!validDate(date) || !Number.isInteger(days) || days < 0 || days > 36_600) {
    throw new Error('Geçerli bir tarih ve 0–36.600 arasında tam gün sayısı girin.');
  }
  const result = new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10);
  if (!validDate(result)) throw new Error('Sonuç desteklenen tarih aralığının dışında.');
  return result;
}

export function gbsLateStart(due: string, grace: number, holidays: string[]) {
  if (!holidays.every(validDate)) throw new Error('Tatil tarihlerini YYYY-AA-GG biçiminde girin.');
  const holidaySet = new Set(holidays);
  const isBusinessDay = (date: string) =>
    ![0, 6].includes(new Date(date).getUTCDay()) && !holidaySet.has(date);
  let date = gbsAddDays(due, grace);
  if (!isBusinessDay(due)) throw new Error('Son ödeme tarihi iş günü olmalı.');
  while (!isBusinessDay(date)) date = gbsAddDays(date, 1);
  return date;
}

export function gbsCustomsValue(amounts: number[], rates: number[], usdRate: number) {
  const customsTry = amounts.reduce((total, amount, index) => total + amount * rates[index], 0);
  return { customsTry, statisticalUsd: customsTry / usdRate };
}

export function gbsAllocateExpense(lineInvoiceTry: number, invoiceTry: number, expenseTry: number, lineRate: number) {
  if (lineInvoiceTry > invoiceTry) throw new Error('Kalem faturası, toplam fatura bedelini aşamaz.');
  const share = lineInvoiceTry / invoiceTry;
  const allocatedTry = expenseTry * share;
  return { share, allocatedTry, allocatedCurrency: allocatedTry / lineRate };
}

export function gbsWarehouseAdmission(quantity: number, opened: number, approved: number, requested: number) {
  const remaining = quantity - opened - approved;
  return { remaining, allowed: remaining >= 0 && requested <= remaining + Number.EPSILON * Math.max(1, quantity) * 4 };
}

export function gbsSurveillance(quantity: number, minUnit: number, value: number) {
  const threshold = quantity * minUnit;
  return { threshold, difference: Math.max(0, threshold - value) };
}

export function gbsSplitPayment(principal: number, surcharge: number, payment: number) {
  const due = principal + surcharge;
  if (!due || payment > due) throw new Error('Toplam borç sıfırdan büyük olmalı ve ödeme borcu aşmamalı.');
  const principalPart = Math.round(payment * principal / due * 100) / 100;
  return { principalPart, surchargePart: Math.round((payment - principalPart) * 100) / 100 };
}

export function gbsElapsedDays(start: string, end: string) {
  if (!validDate(start) || !validDate(end)) throw new Error('Geçerli tarihler girin.');
  return Math.max(0, (Date.parse(end) - Date.parse(start)) / dayMs);
}
