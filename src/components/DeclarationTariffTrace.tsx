import type {DeclarationLineItem} from '../types/tariff';
import type {TariffPlan,Facts} from '../utils/tariffPlan';
import {formatTry} from '../utils/taxCalculator';
export function DeclarationTariffTrace({lines,plan,onFacts}:{lines:DeclarationLineItem[];plan:TariffPlan;onFacts:(id:string,facts:Facts)=>void}){
  return <details className="rounded-lg border p-4">
    <summary className="cursor-pointer font-semibold">Tarife İzleme · {plan.name}</summary>
    <p className="my-2">{plan.from} – {plan.until} · İnceleyen {plan.reviewer} · <a className="underline" href={plan.source} target="_blank" rel="noreferrer">Plan kaynağı</a></p>
    {lines.map(line=>line.planTrace&&<details className="border-t py-2" key={line.id}>
      <summary className="cursor-pointer">Kalem {line.lineNo} · {line.gtip} · {line.planTrace.notices.filter(row=>row.pending).length} bekleyen kontrol</summary>
      {!!line.planTrace.problems.length&&<ul>{line.planTrace.problems.map(message=><li key={message}>{message}</li>)}</ul>}
      <ul>{Object.entries(line.planTrace.taxDetails??{}).map(([tax,detail])=><li key={tax}>
        {tax.toUpperCase()} · Plan tutarı {formatTry(detail.amount)}
        <details><summary>Formül ve sınırlar</summary><pre className="overflow-auto text-xs">{JSON.stringify(detail.formula)}</pre>
          <p>Sınır öncesi {formatTry(detail.uncapped)}{detail.minimum!==undefined?' · Asgari '+formatTry(detail.minimum):''}
            {detail.maximum!==undefined?' · Azami '+formatTry(detail.maximum):''}</p></details>
      </li>)}</ul>
      {line.planTrace.notices.map(row=>{
        const validFacts=line.planFactsVersion===plan.id?line.planFacts:undefined;
        const value=String(validFacts?.[row.inputKey]??'');
        const update=(next:string)=>onFacts(line.id,{...validFacts,[row.inputKey]:row.reference?.type==='Sayı'&&next!==''&&Number.isFinite(Number(next))?Number(next):next});
        const needsField=['Soru','Belge','Doğrulama','Gözetim'].includes(row.kind)&&row.required;
        return <div className="my-2 rounded border p-2" key={row.kind+row.id}>
          <p>{row.kind} · {row.detail}{row.pending?' · Bekliyor':''}</p>
          {needsField&&<label className="block">{row.kind==='Soru'?'Yanıt':row.kind==='Belge'?'Belge referansı':'Teyit dayanağı'}
            {row.reference?.type==='Seçenek'&&row.kind==='Soru'?<select className="block w-full rounded border bg-transparent p-1" value={value}
              onChange={e=>update(e.target.value)}><option value="">Seçin</option>{row.reference.choices?.map(choice=><option key={choice}>{choice}</option>)}</select>:
              <input className="block w-full rounded border bg-transparent p-1" maxLength={180} value={value}
                type={row.kind==='Soru'&&row.reference?.type==='Tarih'?'date':row.kind==='Soru'&&row.reference?.type==='Sayı'?'number':'text'}
                onChange={e=>update(e.target.value)} />}
          </label>}
          {row.reference&&<a className="underline" href={row.reference.source} target="_blank" rel="noreferrer">Referans dayanağı</a>}
        </div>;
      })}
      {!!line.planTrace.reference.length&&<details><summary>Kaleme uygulanan referans kayıtları</summary><ul>
        {line.planTrace.reference.map(row=><li key={row.id}>{row.kind} · {row.name} · {row.id}{row.investment?' · Yatırım kalemi '+row.investment:''}</li>)}</ul></details>}
      <details><summary>Kural çalışma sırası</summary><ul>
        {line.planTrace.trace.map(row=><li key={row.id}>{row.stage} · {row.name} · {row.matched?'Eşleşti':'Eşleşme yok'}
          {' · '}<a href={row.source} target="_blank" rel="noreferrer" className="underline">Dayanak</a>{row.actions.length?' · '+row.actions.join(', '):''}</li>)}</ul></details>
    </details>)}
  </details>;
}
