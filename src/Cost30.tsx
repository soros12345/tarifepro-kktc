import {useMemo,useState} from 'react'
import {scenario30,defaults,median} from './utils/cost30'
import {invoiceCostFlags} from './utils/declarationEngine'
import {records,role} from './utils/cloud'
import type {DeclarationHeaderData as Head,DeclarationLineItem as Line} from './types/tariff'
const labels={containers:'Konteyner adedi',handling:'Elleçleme / konteyner',port:'Liman / konteyner',days:'Ardiye günü',daily:'Günlük ardiye / konteyner',other:'Diğer ek gider',margin:'Hedef satış marjı %',shock:'Kur değişimi ± %',threshold:'Düşük fiyat eşiği %'}
const fmt=(n:number)=>(n??0).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:4})
const box='block w-full min-w-0 rounded-lg border bg-white p-2 text-slate-900'
type Ref={key:string,price:number,source:string,date:string,product:string}
export function Cost30({h,lines,plan}:{h:Head,lines:Line[],plan?:Parameters<typeof scenario30>[6]}){
 const [opened,toggle]=useState(false),[term,change]=useState(''),[basis,allocate]=useState<string>(h.allocationMethod),[vol,volume]=useState<Record<string,number>>({}),[p,set]=useState(defaults)
 const [refs,save]=useState<Ref[]>(()=>JSON.parse(records.getItem('refs30')||'[]')),[id,pick]=useState(''),[price,enter]=useState(''),[source,cite]=useState(''),[date,when]=useState(''),[query,search]=useState('')
 const result=useMemo(()=>opened?scenario30(h,lines,p,term,basis,vol,plan):undefined,[opened,h,lines,p,term,basis,vol,plan])
 const flags=invoiceCostFlags(term||h.incoterm)
 const included=(k:keyof typeof flags)=>term?flags[k]:h[k]??flags[k]
 const key=(l:Line)=>JSON.stringify([l.gtip.replace(/\D/g,''),l.originCountryOverride||h.originCountry,l.unit,h.currency,h.incoterm,l.rawDescription.trim().toLocaleLowerCase('tr'),l.productModel||''])
 const selected=lines.find(l=>l.id===id)||lines[0]
 const matches=(l:Line)=>refs.filter(r=>r.key===key(l))
 const eligible=selected&&selected.gtip&&(selected.originCountryOverride||h.originCountry)&&selected.unit&&selected.rawDescription.trim()&&h.incoterm
 const current=selected?matches(selected):[]
 const update=(list:Ref[])=>{records.setItem('refs30',JSON.stringify(list));save(list)}
 return <details className="no-print rounded-xl border border-teal-400 p-4 text-sm" onToggle={e=>toggle(e.currentTarget.open)}>
 <summary className="cursor-pointer font-bold text-teal-800 dark:text-teal-300">V30 · Gümrük Kıymeti ve Maliyet Merkezi</summary>
 {!lines.length?<p className="mt-3">Önce belgeleri okuyun veya beyan kalemi ekleyin. Arşivden bir dosya da açabilirsiniz.</p>:opened&&<div className="mt-4 space-y-4">
 <p>Ön hesap açık beyanı değiştirmez. Giderleri TL olarak ve yalnızca mevcut masraflara ekse girin. Senaryo ayarları bu oturuma aittir.</p>
 <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
 <label>Teslim şekli<select className={box} value={term} onChange={e=>change(e.target.value)}><option value="">Beyan · {h.incoterm}</option>{'EXW FCA FAS FOB CFR CIF CPT CIP DAP DPU DDP'.split(' ').map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Masraf dağıtımı<select className={box} value={basis} onChange={e=>allocate(e.target.value)}><option value="fob">Mal bedeli</option><option value="weight">Brüt kg</option><option value="volume">Hacim m³</option></select></label>
 {(Object.keys(labels) as (keyof typeof labels)[]).map(k=><label key={k}>{labels[k]}<input className={box} type="number" min="0" step="any" value={Number.isNaN(p[k])?'':p[k]} onChange={e=>set({...p,[k]:e.target.valueAsNumber})}/></label>)}
 {basis==='volume'&&lines.map(l=><label key={l.id}>{l.lineNo}. {l.rawDescription} · m³<input className={box} type="number" min="0" step="any" value={vol[l.id]||''} onChange={e=>volume({...vol,[l.id]:+e.target.value})}/></label>)}</div>
 <p>Navlun {included('invoiceIncludesFreight')?'faturada dahil kabul edildi':fmt(h.totalFreightAmount)+' ayrı'} · Sigorta {included('invoiceIncludesInsurance')?'faturada dahil kabul edildi':fmt(h.totalInsuranceAmount)+' ayrı'} · Mevcut yerel gider {fmt(h.domesticExpensesTry)} TL</p>
 {term&&<p>Fatura bedeli sabit tutulur. Teslim şekli yalnızca navlun ve sigorta dahil varsayımlarını değiştirir. Bedel içindeki diğer giderleri ayrıca kontrol edin.</p>}
 {!result?<p role="alert">Pozitif miktar, bedel, kur ve dağıtım ölçülerini kontrol edin. Giderler negatif olamaz. Marj ve kur değişimi %100 altında, gün ve adet tam sayı olmalı.</p>:<>
 {result.rows.some(({l})=>!l.confirmedGtip||l.planTrace?.problems.length)&&<p className="font-bold text-amber-700">GTİP veya tarife kontrolü eksik. Tutarlar geçicidir.</p>}
 <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{[['Ek gider',result.extra],['Vergi dahil maliyet',result.cost],['Satış hedefi',result.revenue],['Brüt kâr',result.profit]].map(([title,v])=><div key={title} className="rounded-xl bg-teal-950 p-3 text-white">{title}<strong className="block text-lg">{fmt(Number(v))} TL</strong></div>)}</div>
 <p>CIF {fmt(result.totals.totalCifTry)} TL · Vergiler {fmt(result.totals.totalTaxesTry)} TL · Satış hedefi birim maliyet / (1 − marj) üzerinden hesaplanır. İndirilecek vergiler düşülmez, satış KDV’si eklenmez.</p>
 <div className="max-h-80 overflow-auto"><table className="w-full text-right"><thead><tr>{['Kalem','Navlun '+h.currency,'Sigorta '+h.currency,'Maliyet TL','Birim TL','Satış / birim TL','Emsal'].map(x=><th key={x} className="whitespace-nowrap p-2">{x}</th>)}</tr></thead><tbody>
 {result.rows.map(({l,unit,price})=>{const mid=median(matches(l).map(r=>r.price)),actual=l.totalFob/l.quantity
 return <tr className="border-t" key={l.id}><td><button className="underline" onClick={()=>{pick(l.id);search('');enter('');cite('')}}>{l.lineNo}. {l.rawDescription}</button></td>{[l.allocatedFreight,l.allocatedInsurance,l.calcResult.totalCostTry,unit,price].map((n,j)=><td className="p-2" key={j}>{fmt(n)}</td>)}<td>{!mid?'—':actual<mid*(1-p.threshold/100)-1e-9?'Düşük · incele':'Eşik üstü veya eşit'}</td></tr>})}</tbody></table></div>
 <p>Fatura kuru {fmt(result.rate)} TL · Ayrı girilen gider kurları sabit tutulur.</p>
 {result.scenarios.map((s,j)=><p key={j}>%{s.n} · Kur {fmt(s.rate)} → {fmt(s.cost)} TL maliyet · Fark {fmt(s.cost-result.cost)} TL</p>)}</>}
 <section className="space-y-3 rounded-lg border p-3"><h3 className="font-bold">Emsal birim fiyatlar ve uluslararası araştırma</h3>
 <select aria-label="Emsal kalemi" className={box} value={selected.id} onChange={e=>{pick(e.target.value);search('');enter('');cite('')}}>{lines.map(l=><option key={l.id} value={l.id}>{l.lineNo}. {l.rawDescription}</option>)}</select>
 <p>{selected.gtip} · {selected.originCountryOverride||h.originCountry} · {h.incoterm} · {h.currency}/{selected.unit} · Fatura {selected.quantity>0?fmt(selected.totalFob/selected.quantity):'—'} · {current.length} emsal · Medyan {current.length?fmt(median(current.map(x=>x.price))):'—'}</p>
 <p>Yalnız aynı ürün tanımı, model, GTİP, menşe, birim, döviz ve teslim şekli karşılaştırılır. Uyarı inceleme amaçlıdır. Fiyatı ve kaynağı elle doğrulayın.</p>
 <input className={box} aria-label="Dış arama metni" value={query||selected.rawDescription} onChange={e=>search(e.target.value)}/>
 <div className="flex flex-wrap gap-3">{[['Google Shopping','https://www.google.com/search?tbm=shop&q='],['Alibaba','https://www.alibaba.com/trade/search?SearchText=']].map(([name,url])=><a key={name} className="underline" target="_blank" rel="noreferrer" href={url+encodeURIComponent(query||selected.rawDescription)}>{name} üzerinde ara ↗</a>)}</div>
 <div className="grid gap-2 md:grid-cols-3"><input className={box} placeholder={'Birim fiyat '+h.currency} type="number" step="any" value={price} onChange={e=>enter(e.target.value)}/><input type="date" aria-label="Emsal tarihi" className={box} value={date} onChange={e=>when(e.target.value)}/><input className={box} placeholder="Kaynak veya belge no" value={source} onChange={e=>cite(e.target.value)}/></div>
 <button className="rounded bg-teal-800 p-2 text-white disabled:opacity-50" disabled={role==='reader'||!eligible||!(+price>0)||!date||!source.trim()||current.some(r=>r.date===date&&r.source===source.trim())} onClick={()=>{update([{key:key(selected),product:selected.rawDescription,price:+price,date,source:source.trim()},...refs]);enter('');cite('')}}>Emsal kaydet</button>
 {!eligible&&<p>Önce ürün, GTİP, menşe, teslim şekli ve birimi tamamlayın.</p>}
 {current.map((r,i)=><p className="break-all" key={i}>{r.date} · {fmt(r.price)} · {r.source} {role!=='reader'&&<button className="underline" onClick={()=>{if(confirm('Bu emsal silinsin mi?'))update(refs.filter(x=>x!==r))}}>Sil</button>}</p>)}</section></div>}
 </details>
}
