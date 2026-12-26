import {useMemo,useState} from 'react'
import type {DeclarationHeaderData as Header,DeclarationLineItem as Line,TariffItem} from './types/tariff'
import type {Replay} from './utils/tariffEdition'
import {compare38,bank38,rank38,clean38,digits38} from './utils/memory38'
import {technical} from './utils/gtip35'
const field='block w-full min-w-0 rounded-lg border p-2 text-slate-900 bg-white'
const money=(n:number|null)=>n==null?'—':n.toLocaleString('tr-TR',{maximumFractionDigits:4})
export function Memory38({archive,h,lines,items,patch,pick}:{archive:Replay[]|null|undefined,h:Header,lines:Line[],items:Map<string,TariffItem>,patch:(id:string,p:Partial<Line>)=>void,pick:(id:string,code:string)=>void}){
 const [id,set]=useState(''),[only,limit]=useState(false),[all,show]=useState(false),[search,query]=useState('')
 const line=lines.find(l=>l.id===id)||lines[0]
 const bank=useMemo(()=>bank38(archive||[],h.importerTaxNo),[archive,h.importerTaxNo])
 const supplier=h.exporterName||''
 const result=useMemo(()=>bank.flatMap(b=>{
 if(only&&(!clean38(supplier)||clean38(b.supplier)!==clean38(supplier)))return []
 if(all&&search.trim()&&!clean38([b.description,b.brand,b.model,b.sku,b.supplier,b.code,technical(b.description)].join(' ')).includes(clean38(search)))return []
 const rank=all?{score:0,reasons:[]}:line?rank38({description:line.rawDescription,brand:line.productBrand,sku:line.productCode,model:line.productModel,supplier},b):null
 return rank?[{...b,...rank}]:[]
 }).sort((a,b)=>b.score-a.score),[bank,only,supplier,line,all,search])
 const codes=[...new Set(result.map(x=>x.code))]
 const tr=technical(line?.rawDescription||'')
 const current=digits38(line?.gtip)
 const previous=line&&!all?compare38(result,{description:line.rawDescription,brand:line.productBrand,sku:line.productCode,model:line.productModel},current,line.unit,h.currency):[]
 const last=previous[0]
 const price=line?.quantity>0?line.totalFob/line.quantity:0
 return <details id="mem43" className="rounded-xl border border-teal-300 bg-white p-4 text-sm text-slate-900 break-words">
 <summary className="cursor-pointer font-semibold text-teal-900">Akıllı GTİP hafızası · {bank.length} onaylı kalem</summary>
 <div className="mt-3 space-y-3">
 <p>Yalnız bu ithalatçının iç onaylı, kararı kodla eşleşen kalemleri kullanılır. Geçmiş kararın güncel kapsamını ayrıca kontrol edin.</p>
 {!h.importerTaxNo?.trim()?<p>Ürün bankası için ithalatçı vergi numarasını girin.</p>:!archive?<p>{archive===null?'Arşiv okunamadı.':'Arşiv okunuyor…'}</p>:null}
 <div className="flex flex-wrap gap-3"><label><input type="checkbox" checked={all} onChange={e=>show(e.target.checked)}/> Ürün bankasında ara</label>
 <label><input type="checkbox" checked={only} onChange={e=>limit(e.target.checked)}/> Yalnız bu tedarikçi</label></div>
 {only&&!supplier.trim()&&<p>İhracatçı adını girin.</p>}
 {all?<input className={field} placeholder="Ürün, GTİP, marka, model veya tedarikçi" value={search} onChange={e=>query(e.target.value)}/>:line?<div className="grid gap-2 sm:grid-cols-3">
 <label className="sm:col-span-3">Beyan kalemi<select className={field} value={line.id} onChange={e=>set(e.target.value)}>{lines.map(l=><option key={l.id} value={l.id}>{l.lineNo} · {l.rawDescription}</option>)}</select></label>
 <label className="sm:col-span-3">Ürün açıklaması<input className={field} value={line.rawDescription} onChange={e=>patch(line.id,{rawDescription:e.target.value})}/></label>
 {tr!==line.rawDescription.toLowerCase()&&<p className="sm:col-span-3">Teknik sözlük önerisi · {tr}</p>}
 {([['productBrand','Marka'],['productModel','Model'],['productCode','Ürün kodu']] as const).map(([key,title])=><label key={key}>{title}<input className={field} value={line[key]||''} onChange={e=>patch(line.id,{[key]:e.target.value})}/></label>)}
 <p className="sm:col-span-3">Bu alanlar taslağı günceller. Değişiklikten sonra kalem kararını tekrar inceleyin.</p>
 </div>:<p>Karşılaştırmak için Kalem Ekle düğmesini kullanın.</p>}
 {!all&&line&&(codes.length>1||current&&codes.some(c=>c!==current)||result.some(r=>r.old))&&<p className="rounded-lg bg-amber-50 p-3 text-amber-950">Öncelikli inceleme · Alternatif kod, mevcut GTİP ile fark veya geçmiş öneri değişikliği var.</p>}
 {last&&line&&<div className="rounded-lg bg-teal-50 p-3">
 <b>Aynı ürün · {previous.length} geçmiş kalem</b>
 <p>Son onay {new Date(last.date).toLocaleDateString('tr-TR')} · Birim FOB {money(last.price)} {last.currency}/{last.unit}
 {price>0&&last.price?' · Güncel fark %'+money(100*(price/last.price-1)):''}</p>
 <p>Son kalem vergisi {money(last.tax)} TL · Güncel kalem vergisi {money(line.calcResult.totalTaxesTry)} TL</p>
 <p>Miktar, menşe ve kur değişiklikleri toplamları etkiler.</p></div>}
 <strong>{result.length} eşleşme · {codes.length} GTİP</strong>
 {!all&&line&&codes.slice(0,8).map(code=>{
 const item=items.get(code)
 return <div className="rounded-lg border p-3" key={code}><b>{item?.gtip||code} · {current===code?'Seçili kod':current&&code.slice(0,6)===current.slice(0,6)?'Aynı HS alt pozisyonu':'Aday'}</b>
 <p>{item?.description||'Güncel katalogda bulunamadı.'}</p>
 {item&&<button type="button" className="mt-2 rounded-lg bg-teal-800 px-3 py-2 text-white" onClick={()=>pick(line.id,code)}>Cetvelde karşılaştır</button>}</div>
 })}
 <p>İlk 50 kayıt gösterilir. Fiyat birim FOB, vergi kalem toplamıdır. Para birimi ve ölçü birimini kontrol edin.</p>
 <div className="max-h-80 overflow-auto">{result.slice(0,50).map((r,j)=><article className="border-t py-3" key={j}>
 <b>{r.code} · {r.description}</b><p>{[r.brand,r.model,r.sku,r.supplier,r.origin].filter(Boolean).join(' · ')}</p>
 <p className="text-teal-800">{r.reasons.join(' · ')}</p>
 <p>{new Date(r.date).toLocaleDateString('tr-TR')} · {money(r.price)} {r.currency}/{r.unit} · Vergi {money(r.tax)} TL</p>
 {r.old&&<p className="text-amber-900">İlk öneri {r.old} → Onaylanan {r.code}</p>}
 </article>)}</div>
 </div></details>
}
