import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';
import { validatePositiveNumber } from '../utils/moduleUtils';

export function PaymentGatewayModule() {
  const [amount, setAmount] = useState(0);
  const [currency, setCurrency] = useState('TRY');
  const [payments, setPayments] = useRecord<string>('payment_list', '[]');

  const handlePay = () => {
    const amt = validatePositiveNumber(amount);
    if (amt <= 0) {
      alert('Tutar pozitif olmalıdır.');
      return;
    }
    const list = JSON.parse(payments);
    list.unshift({ amount: amt, currency, date: new Date().toISOString() });
    setPayments(JSON.stringify(list));
    alert('Ödeme kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Ödeme Geçidi</h1>
      <div className="grid gap-3 md:grid-cols-2 max-w-xl">
        <label className="flex flex-col gap-1">
          <span>Tutar</span>
          <input type="number" className="rounded border p-2" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </label>
        <label className="flex flex-col gap-1">
          <span>Para Birimi</span>
          <select className="rounded border p-2" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option>TRY</option>
            <option>EUR</option>
            <option>USD</option>
          </select>
        </label>
      </div>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={handlePay}>
        Ödeme Başlat (demo)
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}