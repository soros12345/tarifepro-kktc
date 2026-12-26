import type { DeclarationSummaryTotals } from '../utils/declarationEngine';
import { formatTry } from '../utils/taxCalculator';

const taxRows = [
  ['totalGvTry', 'Gümrük vergisi'], ['totalFifTry', 'FİF'], ['totalGtsfTry', 'GTSF'],
  ['totalBandrolTry', 'Bandrol'], ['totalRihtimTry', 'Rıhtım'], ['totalStopajTry', 'Stopaj'],
  ['totalKdvTry', 'KDV'],
] as const;
export type Assessment = {
  reference: string;
  amounts: Record<string, string>;
  notes: Record<string, string>;
};
export const emptyAssessment: Assessment = { reference: '', amounts: {}, notes: {} };

export function TahakkukPanel({ totals, assessment, onChange }: {
  totals: DeclarationSummaryTotals; assessment: Assessment; onChange: (value: Assessment) => void;
}) {
  return <section className="rounded-lg border border-slate-300 p-4 dark:border-slate-700">
    <h2 className="font-semibold">Tahakkuk mutabakatı</h2>
    <p className="my-2 text-xs">GBS tahakkuk fişindeki tutarları TL olarak girin. Pozitif fark, tahakkukun tahminden yüksek olduğunu gösterir.</p>
    <label className="block text-xs">Tahakkuk numarası
      <input className="ml-2 border rounded p-1" value={assessment.reference}
        onChange={(e) => onChange({ ...assessment, reference: e.target.value })} />
    </label>
    <div className="overflow-x-auto">
      <table className="mt-3 w-full text-left text-sm">
        <thead><tr><th>Vergi</th><th>Tahmin</th><th>Tahakkuk</th><th>Fark</th><th>Açıklama</th></tr></thead>
        <tbody>{taxRows.map(([key, label]) => {
          const amount = assessment.amounts[key] ?? '';
          const difference = amount !== '' && Number.isFinite(Number(amount))
            ? (Math.round(Number(amount) * 100) - Math.round(totals[key] * 100)) / 100 : null;
          return <tr key={key} className="border-t border-slate-200">
            <th scope="row" className="py-2">{label}</th><td>{formatTry(totals[key])}</td>
            <td><input className="w-28 border rounded p-1" type="number" min="0" step="0.01" aria-label={label + ' tahakkuk'}
              value={amount} onChange={(e) => onChange({ ...assessment, amounts: { ...assessment.amounts, [key]: e.target.value } })} /></td>
            <td>{difference === null ? 'Eksik' : formatTry(difference)}</td>
            <td><input className="border rounded p-1" aria-label={label + ' fark açıklaması'}
              value={assessment.notes[key] || ''} onChange={(e) => onChange({ ...assessment, notes: { ...assessment.notes, [key]: e.target.value } })} /></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  </section>;
}
