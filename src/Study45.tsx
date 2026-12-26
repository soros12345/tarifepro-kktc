import {useState} from 'react'
import type {TariffItem} from './types/tariff'
import {downloadTextFile} from './utils/csvHelper'
import {codeRelation} from './utils/gtip35'
const prompts={'Komple eşya':'Ana işlev ve çalışma prensibi','Aksam / parça':'Bağlı olduğu cihaz ve bağımsız kullanım','Birleşik ürün':'Bileşenler, ağırlık, değer ve esas işlev','Set':'Birlikte sunulan parçalar, ortak kullanım ve ambalaj'}
export function Study45({items,form}:{items:TariffItem[],form:Record<string,string>}){
 const [type,set]=useState<keyof typeof prompts>('Komple eşya'),[facts,edit]=useState(''),[notes,save]=useState<Record<string,string>>({}),[code,pick]=useState('')
 const valid=!!form.product.trim()&&!!facts.trim()&&items.some(i=>i.rawCode===code)&&items.every(i=>notes[i.rawCode]?.trim())
 const report=['GTİP araştırma taslağı · '+new Date().toLocaleDateString('tr-TR'),form.product,form.brand,form.barcode,form.kind,form.material,form.usage,type,prompts[type],facts,'Karar / katalog kaynağı · '+(form.reference||'Doğrulanmadı'),...items.map(i=>[i.rawCode===code?'Tercih':'Alternatif',i.gtip,i.description,codeRelation(code,i.rawCode),notes[i.rawCode]].join(' · ')),'Resmî karar değildir. Güncel cetvel ve kapsamı kontrol edin.'].join('\n')
 return <section className="space-y-3 rounded-xl border border-teal-500 p-4"><h2 className="font-bold">V45 · Gerekçeli sınıflandırma raporu</h2>
 <select className="rounded border bg-white p-2 text-slate-900" value={type} onChange={e=>{set(e.target.value as keyof typeof prompts);edit('');save({});pick('')}}>{Object.keys(prompts).map(k=><option key={k}>{k}</option>)}</select>
 <label className="block">{prompts[type]}<textarea className="w-full rounded border bg-transparent p-2" value={facts} onChange={e=>edit(e.target.value)}/></label>
 {!items.length&&<p>Cetvelden en fazla üç aday seçin.</p>}
 {items.map(i=><div key={i.rawCode}><label><input type="radio" name="preferred45" checked={code===i.rawCode} onChange={()=>pick(i.rawCode)}/> {i.gtip} · {i.description}</label>
 {code&&code!==i.rawCode&&<p>{codeRelation(code,i.rawCode)}</p>}
 <textarea className="w-full rounded border bg-transparent p-2" placeholder="Tercih veya eleme gerekçesi ve karar karşılaştırması" value={notes[i.rawCode]||''} onChange={e=>save({...notes,[i.rawCode]:e.target.value})}/></div>)}
 <p>Ürün adını ve teknik bilgileri tamamlayın. Bir kod seçip her adayı gerekçelendirin.</p>
 <button disabled={!valid} className="rounded bg-teal-800 p-2 text-white disabled:opacity-50" onClick={()=>downloadTextFile('GTIP-inceleme.txt',report,'text/plain;charset=utf-8')}>Raporu indir</button></section>
}
