import {useState} from 'react'
import {records,role} from './utils/cloud'

import {sameBill} from './utils/audit37'
type Report={time:string,ref:string,score:number,sections:[string,string[]][]}
function history37():Report[]{return JSON.parse(records.getItem('reports37')||'[]')}
export function Audit37({bill,drafts,archive,blocks,sections,hasLines}:{bill:string[],drafts:string[][],archive:string[][]|null|undefined,blocks:string[],sections:[string,string[]][],hasLines:boolean}){
 const [msg,note]=useState(''),[history,save]=useState(()=>{try{return history37()}catch{return []}})
 const hits=(rows:string[][])=>rows.filter(r=>sameBill(bill,r)).length
 const dup=!bill.every(x=>x?.trim())?['Fatura no, ithalatçı vergi no ve ihracatçı adı gerekli.']:[
 ...(hits(drafts)?[hits(drafts)+' benzer taslak · Aynı dosyanın sürümü olabilir.']:[]),
 ...(!archive?[archive===null?'Onay arşivi okunamadı.':'Arşiv okunuyor…']:hits(archive)?[hits(archive)+' benzer onay kaydı · Mükerrer işlem olasılığı.']:[])]
 const reasons=[...new Set(blocks)]
 const all:[string,string[]][]=[['İç onayı engelleyen konular',reasons],['Mükerrer fatura',dup],...sections]
 const score=hasLines?Math.floor(100*all.filter(([,v])=>!v.length).length/all.length):0
 function store(){
 try{const rows=[{time:new Date().toISOString(),ref:bill[0]||'Numarasız',score,sections:all},...history37()].slice(0,50)
 records.setItem('reports37',JSON.stringify(rows));save(rows);note('Rapor cihazda kaydedildi. Eşitlemeyi üst çubuktan kontrol edin.')}catch{note('Rapor kaydedilemedi. Depolamayı kontrol edin.')}}
 function view(rows:Report['sections']){return rows.map(([title,notes])=><details key={title} className="border-b py-2"><summary className="cursor-pointer font-medium">{title} · {notes.length||'Bulgu yok'}</summary>{notes.map((v,j)=><p className="py-1" key={j}>{v}</p>)}</details>)}
 return <details id="audit43" className="rounded-xl border border-teal-300 bg-white p-4 text-sm text-slate-900 break-words">
 <summary className="cursor-pointer font-semibold text-teal-900">Beyanname denetim merkezi · Hazırlık %{score} · {reasons.length} onay engeli</summary>
 <p className="my-3">Puan, inceleme gerektirmeyen başlıkların yüzdesidir. Onay yerine geçmez. Fatura eşleşmesi numara, ithalatçı vergi numarası ve ihracatçı adına dayanır.</p>
 <p>Aynı GTİP ve birimde en az üç kalem varsa medyan birim FOB değerinin yarısından düşük veya iki katından yüksek fiyatlar işaretlenir.</p>
 {view(all)}
 <button type="button" className="my-3 rounded-lg bg-teal-800 px-4 py-2 text-white disabled:opacity-50" disabled={role==='reader'||archive===undefined} onClick={store}>Denetim raporunu kaydet</button>
 <p role="status">{msg}</p>
 <details><summary>Son 50 rapor · {history.length} kayıt</summary>{history.map(r=><details key={r.time}><summary>{r.ref} · {new Date(r.time).toLocaleString('tr-TR')} · %{r.score}</summary>{view(r.sections)}</details>)}</details>
 </details>
}
