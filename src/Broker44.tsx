import {useState} from 'react'
import type {CustomsDossier} from './types/dossier'
import {downloadTextFile} from './utils/csvHelper'
const tl=(n:number)=>n.toLocaleString('tr-TR',{style:'currency',currency:'TRY'})
export function Broker44({rows,c,offer,locked}:{rows:CustomsDossier[],c:{name:string,tax:string,jobs:{title:string,due:string,status:string}[],rows:{type:string,cents:number}[]},offer:(amount:string)=>void,locked:boolean}){
 const [base,b]=useState(''),[qty,q]=useState('1'),[extra,e]=useState(''),[cost,k]=useState('')
 const docs=rows.filter(d=>c.tax.trim()&&d.clientTaxNo?.trim()===c.tax.trim())
 const sum=(fn:(d:CustomsDossier)=>number)=>docs.reduce((n,d)=>n+Math.round(fn(d)*100),0)/100
 const advance=sum(d=>d.advanceReceivedTry),expenses=sum(d=>d.totalTaxesPaidTry+d.totalPortFeesPaidTry+d.otherExpensesPaidTry),fee=sum(d=>d.commissionFeeTry),gross=sum(d=>d.commissionFeeTry*(1+d.commissionVatRate/100))
 const amount=(Math.round(+base*100)+(+qty-1)*Math.round(+extra*100))/100
 const valid=Number.isInteger(+qty)&&+qty>=1&&+qty<=500&&+base>=0&&+extra>=0&&Number.isFinite(amount)&&amount>0
 const report=[c.name+' · Müşavirlik dosya özeti',docs.length+' dosya · Avans '+tl(advance)+' · Ödenen masraf ve vergiler '+tl(expenses),'KDV hariç ücret '+tl(fee)+' · KDV dahil '+tl(gross),'Dosya avansından kalan '+tl(advance-expenses-gross),...(cost&&+cost>=0?['Girilen iç maliyet '+tl(+cost)+' · Tahmini katkı '+tl(fee-Number(cost))]:[]),...docs.map(d=>[d.dossierNo,d.declarationNo,d.status,d.primaryGtip,tl(d.commissionFeeTry)].join(' · ')),...c.jobs.slice().sort((a,b)=>a.due.localeCompare(b.due)).map(j=>j.due+' · '+j.title+' · '+j.status)].join('\n')
 return <details className="rounded-xl border border-teal-400 p-3"><summary className="font-bold cursor-pointer">V44 · Müşavirlik ve dosya hesabı · {docs.length} dosya</summary>
 <p className="my-2">Vergi numarasıyla eşleşen dosyalar gösterilir. Ofis cari hareketleri ayrı tutulur. Eksi tutar avans açığıdır.</p>
 <div className="grid gap-2 sm:grid-cols-2">{([['İlk kalem TL',base,b],['Toplam kalem',qty,q],['Her ek kalem TL',extra,e],['Dosyaların toplam iç maliyeti TL',cost,k]] as const).map(([title,v,set])=><label key={title}>{title}<input className="block w-full rounded border bg-white p-2 text-slate-900" type="number" min="0" value={v} onChange={x=>set(x.target.value)}/></label>)}</div>
 <button disabled={!valid||locked} className="my-2 rounded bg-teal-800 p-2 text-white disabled:opacity-50" onClick={()=>offer(amount.toFixed(2))}>Teklif formuna taşı · {valid?tl(amount):'Tutar girin'}</button>
 <p className="max-h-60 overflow-auto whitespace-pre-wrap">{report}</p>
 <button className="mt-2 underline" onClick={()=>downloadTextFile('firma-ozeti.txt',report,'text/plain;charset=utf-8')}>Firma raporunu indir</button></details>
}
