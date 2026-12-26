import {BATCH_LIMIT} from './utils/batch25'
import type {DeclarationLineItem as Line} from './types/tariff'
import {flow43} from './utils/flow43'
export function Flow43({lines,origin,date,missing,unknown,checked,blocks,reviewPending=0,approved,total,preview,save,go,prepare,prepareDisabled,preparing}:{lines:Line[],origin:string,date:string,missing:string[],unknown:number,checked:boolean,blocks:string[],reviewPending?:number,approved:boolean,total:number|null,preview:()=>void,save:()=>void,go:(id:string)=>void,prepare:()=>void,prepareDisabled:boolean,preparing:boolean}){
 const f=flow43(lines,origin,date,missing.length,unknown,checked,blocks.length,approved)
 const steps=[
 ['docs','Belgeleri kontrol et',(4-missing.length)+'/4 belge','beyan-evrak-klasoru'],
 ['read','Okuma ve ayrıştırma',lines.length+' kalem','beyan-evrak-klasoru'],
 ['code','GTİP kararları',f.code.length+' bekliyor',f.code[0]?'declaration-line-'+f.code[0].id:'declaration-lines'],
 ['origin','Menşe',f.country.length+' eksik','trade-header'],
 ['permit','İzin ve yasaklar',f.tasks.length+' açık görev · '+reviewPending+' kapsam engeli','preflight52'],
 ['tax','Vergi ön hesabı',total==null?'Veri bekleniyor':total.toLocaleString('tr-TR',{maximumFractionDigits:2})+' TL','tax-summary'],
 ['audit','Denetim',new Set(blocks).size+' engel','audit43'],
 ['draft','Taslağı incele',checked?'Kontrol edildi':'Önizle / PDF',''],
 ['approval','İç onay',approved?'Onaylandı':'Teyit et','approval'],
 ['gbs','GBS hazırlığı',approved?'Alanları kontrol et':'Onay bekliyor','gbs64']]
 function open(s:string[]){
 if(s[0]==='draft'){preview();return}
 const el=document.getElementById(s[3])
 if(el instanceof HTMLDetailsElement)el.open=true
 go(el?s[3]:'trade-header')
 }
 const next=steps.find(s=>s[0]===(reviewPending&&['draft','audit','approval'].includes(f.next)?'permit':f.next))!
 const btn='rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 disabled:opacity-50'
 return <div className="space-y-3">
 <div className="tp-flow-header rounded-lg p-3 text-white">
 <h2 className="text-lg font-bold">Belgelerden beyannameye</h2>
 <p className="my-2 text-sm">{missing.length?'Beklenen belgeler · '+missing.join(', '):'Dört belge türü mevcut'}{unknown?' · '+unknown+' dosya türünü teyit edin':''}</p>
 <div className="flex flex-wrap gap-2">
 <button className={btn} onClick={()=>{go('beyan-evrak-klasoru');document.getElementById('upload43')?.click()}}>Belgeleri birlikte yükle</button>
 <button className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-50" disabled={prepareDisabled} onClick={prepare}>{preparing?'Beyan hazırlanıyor…':'Tek tuşla beyan hazırla'}</button>
 <button className={btn} onClick={()=>go('batch25')}>1–{BATCH_LIMIT} beyan · İşlem kuyruğu</button>
 <button className={btn} onClick={()=>open(next)}>Sıradaki adım: {next[1]}</button>
 </div></div>
 <div className="flex flex-wrap gap-2"><button className={btn} onClick={()=>open(['','','','mem43'])}>GTİP hafızasını aç</button><button className={btn} disabled={!lines.length} onClick={save}>Taslağı kaydet</button><button className={btn} onClick={()=>go('approval')}>Belge teyidi ve onay</button></div>
 {blocks.length>0&&<details><summary className="cursor-pointer text-sm font-semibold">Bekleyen kontroller</summary><ul className="max-h-48 list-disc overflow-auto pl-5 text-sm">{[...new Set(blocks)].map(b=><li key={b}>{b}</li>)}</ul></details>}
 </div>
}
