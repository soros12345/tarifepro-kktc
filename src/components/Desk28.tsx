import {useState} from 'react'
import type {DeclarationHeaderData as Head,DeclarationLineItem as Line,TariffItem,DeclarationDocumentFile as Doc} from '../types/tariff'
import {groups,scenario} from '../utils/desk28'
const money=(n:number)=>n.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})
const box='max-w-full rounded-md border bg-white px-3 py-2 text-slate-900'
export function Desk28({h,lines,docs,items,plan,locate}:{h:Head,lines:Line[],docs:Doc[],items:TariffItem[],plan?:Parameters<typeof scenario>[5],locate:(q:string,k:string,s:string)=>void}){
 const [id,pick]=useState(''),[code,enter]=useState(''),[regime,set]=useState<Head['originRegime']>('third_country')
 const invoices=docs.filter(d=>d.category==='invoice'&&!d.categoryUnconfirmed)
 const missing=[['invoice','Fatura'],['packing_list','Çeki listesi'],['origin','Menşe belgesi'],['transport','Konşimento']].filter(([k])=>!docs.some(d=>d.category===k&&!d.categoryUnconfirmed)).map(x=>x[1])
 const grouped=groups(h,lines)
 const item=items.find(t=>t.rawCode===code.replace(/[. ]/g,''))
 const line=lines.find(l=>l.id===id)||lines[0]
 const sim=line&&item&&(h.currency==='TRY'||h.exchangeRate>0)?scenario(h,lines,line.id,item,regime,plan):null
 const tax=lines.reduce((s,l)=>s+l.calcResult.totalTaxesTry,0)
 return <div className="mb-4 space-y-3 rounded-xl border border-teal-300 p-4">
 <h3 className="font-bold">Sevkiyat çalışma alanı</h3>
 <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{['Fatura · '+invoices.length,'Kalem · '+lines.length,'Grup · '+grouped.length,'Eksik belge · '+missing.length].map(x=><div className="rounded-lg bg-teal-50 p-3 font-semibold text-teal-950" key={x}>{x}</div>)}</div>
 {missing.length>0&&<details><summary className="cursor-pointer font-semibold">Müşteriye belge talebi hazırla</summary><textarea readOnly className={box+' w-full'} rows={4} onFocus={e=>e.target.select()} value={'Merhaba, '+(h.invoiceNumber?h.invoiceNumber+' numaralı fatura için ':'')+'aşağıdaki belgeleri iletebilir misiniz?\n• '+missing.join('\n• ')+'\nTeşekkürler.'}/><small>Metni seçip kopyalayabilirsiniz. Otomatik gönderilmez.</small></details>}
 <details><summary className="cursor-pointer font-semibold">Faturalar ve birleştirilmiş kalem özeti</summary>
 <p>Menşe, birim, oran ve muafiyet farklıysa ayrı gösterilir. İzinli ve doğrulanmamış satırlar ayrı tutulur. Kaynak kalemler korunur.</p>
 {invoices.map(d=>{const a=lines.filter(l=>l.lineNote?.split(' · ')[0]===d.name);return <p key={d.id} className="break-all py-1">{d.name} · {a.length?a.length+' kalem · '+money(a.reduce((s,l)=>s+l.totalFob,0))+' '+h.currency:'Satır bağlantısı yok'}</p>})}
 <div className="max-h-72 overflow-auto">{grouped.map(({rows,qty,amount,tax})=><div key={rows[0].id} className="border-t py-2"><b>{rows[0].gtip||'GTİP bekleniyor'} · {rows[0].originCountryOverride||h.originCountry||'Menşe eksik'} · {qty} {rows[0].unit}</b> · {money(amount)} {h.currency} · Vergi {money(tax)} TL
 <div>{rows.map(l=><button key={l.id} className="mr-3 text-left underline" onClick={()=>locate(l.rawDescription,'invoice',l.lineNote?.split(' · ')[0]||'')}>{l.lineNo}. {l.rawDescription}</button>)}</div></div>)}</div></details>
 <details><summary className="cursor-pointer font-semibold">GTİP ve menşe simülasyonu</summary>
 {line?<><p>Seçilen kalemin cetvel oranlarıyla tüm taslak yeniden hesaplanır. Bu ön hesap taslağı değiştirmez. Menşe uygunluğunu ve özel kuralları ayrıca doğrulayın.</p>
 <div className="my-2 flex flex-wrap gap-2"><select aria-label="Simülasyon kalemi" className={box} value={line.id} onChange={e=>pick(e.target.value)}>{lines.map(l=><option key={l.id} value={l.id}>{l.lineNo}. {l.rawDescription}</option>)}</select>
 <input className={box} placeholder="Alternatif GTİP" value={code} onChange={e=>enter(e.target.value)}/>
 <select aria-label="Alternatif menşe" className={box} value={regime} onChange={e=>set(e.target.value as Head['originRegime'])}><option value="third_country">Üçüncü ülke</option><option value="tr_origin">Türkiye</option><option value="eu_eur1">AB · EUR.1</option><option value="sta_origin">STA</option></select></div>
 <p role="status">{sim?item?.description+' · Mevcut vergi '+money(tax)+' TL · Senaryo vergisi '+money(sim.totalTaxesTry)+' TL · Fark '+money(sim.totalTaxesTry-tax)+' TL · Toplam maliyet '+money(sim.grandTotalCostTry)+' TL':item?'Döviz kurunu girin.':'Cetveldeki tam GTİP kodunu girin.'}</p></>:<p>Önce ürün kalemi ekleyin.</p>}</details>
 </div>
}
