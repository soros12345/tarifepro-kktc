import {fundNames671} from '../utils/funds671'
import type { TaxCalculationInput, TaxCalculationResult, TaxReference } from '../types/tariff';
import { formatPct, formatTry, round2 } from '../utils/taxCalculator';
import { gazette, currencyLaw } from '../data/customsLaw';

export function taxBasisRows(input: TaxCalculationInput, result: TaxCalculationResult) {
  const { cifTry } = result;
  return [
    { id: 'gv', name: 'Gümrük vergisi', base: cifTry, rate: input.gvRate, amount: result.gvTry },
    { id: 'fif', name: 'FİF', base: cifTry, rate: result.appliedFifRate, amount: result.fifTry,
      fixed: result.appliedFifPerUnitTry > 0 ? formatTry(result.appliedFifPerUnitTry) + ' / ' + input.unit + ' × ' + input.quantity : '' },
    { id: 'gtsf', name: 'GTSF', base: round2(cifTry + result.gvTry), rate: input.gtsfRate, amount: result.gtsfTry },
    { id: 'bandrol', name: 'Bandrol', base: cifTry, rate: input.bandrolRate, amount: result.bandrolTry },
    { id: 'rihtim', name: 'Rıhtım', base: cifTry, rate: input.rihtimRate, amount: result.rihtimTry },
    { id: 'stopaj', name: 'Stopaj', base: cifTry, rate: result.appliedStopajRate, amount: result.stopajTry },
    ...(result.funds671?.funds??[]).map(f=>{ const r=input.fundRules?.find(r=>r.key===f.key);return {id:f.key,name:fundNames671[f.key],base:f.baseTry,rate:r?.percent,amount:f.amountTry,fixed:r?.fixedTry?formatTry(r.fixedTry)+' / '+r.unit:''};}),
    { id: 'kdv', name: 'KDV', base: result.kdvBaseTry, rate: result.appliedKdvRate, amount: result.kdvTry },
    { id: 'stamp', name: 'Damga', amount: result.stampDutyTry },
  ];
}

export function TaxBasisPanel({ input, result, references, onReference }: {
  input: TaxCalculationInput;
  result: TaxCalculationResult;
  references?: Record<string, TaxReference>;
  onReference?: (id: string, value: TaxReference) => void;
}) {
  const rows = taxBasisRows(input, result);
  const sourceUrl = (id: string) => input.fundRules?.find(f=>f.key===id)?.source ?? (id === 'kdv' ? 'https://vergi.gov.ct.tr/?q=node%2F110' : gazette);
  return <details className="rounded-lg border border-slate-300 p-4 dark:border-slate-700">
    <summary className="cursor-pointer font-semibold">Vergi hesabının dayanak dökümü</summary>
    <p className="my-2 text-xs">GTİP {input.gtip || '—'} · {input.originRegime} · 1 {input.currency} = {input.currency === 'TRY' ? 1 : input.exchangeRate} TRY. Matrah ve oranlar mevcut ön hesaptan alınır. Resmî dayanak ve yürürlük her kalem için ayrı doğrulanır.</p>
    {!result.funds671||result.funds671.funds.length!==3?<p className="text-xs font-medium">V67.1 · Üç ek fon için doğrulanmış kural/ölçü yoksa toplam ön hesaptır. {result.funds671?.issues.join(' · ')}</p>:<p className="text-xs">Ek fonların KDV matrahına katkısı: {formatTry(result.funds671.kdvAdditionTry)}</p>}
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead><tr><th>Vergi</th><th>Matrah</th><th>Oran / maktu</th><th>Tutar</th><th>Dayanak ve yürürlük</th></tr></thead>
        <tbody>{rows.map((row) => {
          const reference = references?.[row.id] ?? { source: '', effectiveDate: '' };
          const special = input.levyRules?.find(rule=>rule.tax===row.id);
          return <tr className="border-t" key={row.id}>
            <th scope="row" className="py-2 pr-2">{row.name}</th>
            <td>{row.base === undefined ? '—' : formatTry(row.base)}</td>
            <td>{row.id!=='stamp'&&input.planTax?.[row.id as keyof NonNullable<TaxCalculationInput['planTax']>]!==undefined?'Onaylı vergi planı':special ? <>{formatPct(special.percent)} + {formatTry(special.fixed)} / {special.unit} · Asgari {formatTry(special.minimum)}
              {' · '}Eşik {special.threshold} {special.unit}</> : <>{row.rate === undefined ? 'Maktu' : formatPct(row.rate)}{row.fixed && ' + ' + row.fixed}</>}</td>
            <td>{formatTry(row.amount)}</td>
            <td className="py-1">
              {special&&<a className="block underline" href={special.source} target="_blank" rel="noreferrer">Maktu veya karma kural kaynağı</a>}
              {onReference ? <div className="flex flex-wrap gap-1">
                <input className="rounded border bg-transparent px-1" aria-label={row.name + ' mevzuat dayanağı'}
                  placeholder="Belge, madde / cetvel" value={reference.source} maxLength={180}
                  onChange={(event) => onReference(row.id, { ...reference, source: event.target.value })} />
                <input className="rounded border bg-transparent px-1" aria-label={row.name + ' yürürlük tarihi'}
                  type="date" value={reference.effectiveDate} onChange={(event) => onReference(row.id, { ...reference, effectiveDate: event.target.value })} />
              </div> : 'Dosyada dayanak girin'}
              <a className="block underline" href={sourceUrl(row.id)} target="_blank" rel="noreferrer">Resmî kaynak dizini</a>
            </td>
          </tr>;
        })}</tbody>
        <tfoot><tr><th scope="row" colSpan={3}>Toplam</th><td>{formatTry(result.totalTaxesTry)}</td><td /></tr></tfoot>
      </table>
    </div>
    <a className="text-xs underline" href={currencyLaw} target="_blank" rel="noreferrer">Kur dayanağını kontrol et</a>
  </details>;
}
