import {useState} from 'react'
import {fields41,sheet41} from './utils/gbs41'
import {records} from './utils/cloud'
import {downloadTextFile} from './utils/csvHelper'
function logs():string[]{try{return JSON.parse(records.getItem('gbsLog41')||'[]')}catch{return []}}
export function Gbs41({rows,ok}:{rows:ReturnType<typeof fields41>,ok:boolean}){
 const [group,set]=useState('Başlık'),[msg,note]=useState(''),[history,save]=useState(logs),[side,toggle]=useState(false)
 const groups=[...new Set(rows.map(r=>r.group))]
 const missing=rows.filter(r=>!r.value)
 const ready=ok&&!missing.length&&groups.length>1
 const active=groups.includes(group)?group:'Başlık'
 const btn='rounded-lg border px-3 py-2 disabled:opacity-40'
 function log(action:string){
 const list=[new Date().toLocaleString('tr-TR')+' · '+action,...logs()].slice(0,100)
 try{records.setItem('gbsLog41',JSON.stringify(list));save(list);note(action)}catch{note(action+' · Günlük kaydedilemedi.')}
 }
 function out(kind:string){
 if(!ready||!confirm('Alanları kontrol ettim. Dosya kişisel veri içerebilir. Yerel taslak indirilsin mi?'))return
 if(kind==='JSON')downloadTextFile('GBS41.json',JSON.stringify({schema:'TarifePro-41',mode:'draft',submit:false,requiresHumanReview:true,fields:rows},null,2),'application/json')
 else if(kind==='Excel')downloadTextFile('GBS41-excel.xml',sheet41(rows,true),'application/vnd.ms-excel')
 else downloadTextFile('GBS41.csv',sheet41(rows,false))
 log(kind+' indirmesi başlatıldı')
 }
 return <section className={(side?'fixed right-0 top-0 z-[100] h-screen w-full max-w-sm overflow-auto shadow-xl ':'')+'rounded-xl border border-teal-400 bg-white p-4 text-sm text-slate-900'}>
 <details id="gbs43" open={side||undefined}><summary className="cursor-pointer font-bold text-teal-900" onClick={e=>{if(side){e.preventDefault();toggle(false)}}}>GBS Veri Aktarım Merkezi · V41 · {ready?'Hazır':missing.length+' eksik alan'}</summary>
 <div className="mt-3 space-y-3">
 <p>GBS’yi ayrı pencerede açıp yan yana yerleştirin. Kodları ve ek belgeleri GBS’de doğrulayın. Son gönderim yalnız GBS’de sizin onayınızla yapılır.</p>
 <button className={btn} onClick={()=>toggle(!side)}>{side?'Panele dön':'Dar görünüm'}</button>
 {!ok&&<p className="text-amber-800">Kopyalama ve indirme için önce iç onayı tamamlayın.</p>}
 {!!missing.length&&<div className="max-h-32 overflow-auto text-red-800">{missing.map(r=><p key={r.group+r.key}>{r.group} · {r.label} eksik veya geçersiz</p>)}</div>}
 <select className={btn+' w-full'} value={active} onChange={e=>set(e.target.value)}>{groups.map(g=><option key={g}>{g}</option>)}</select>
 {rows.filter(r=>r.group===active).map(r=><div key={r.key} className="flex items-center justify-between gap-2 border-b pb-2"><div className="min-w-0 break-words"><small>{r.label} · {r.key}</small><p>{r.value||'Eksik'}</p></div><button disabled={!ready} className={btn} onClick={async()=>{try{await navigator.clipboard.writeText(r.value);log(active+' · '+r.label+' kopyalandı')}catch{note('Pano erişimi sağlanamadı.')}}}>Kopyala</button></div>)}
 <div className="flex flex-wrap gap-2">{['Excel','CSV','JSON'].map(k=><button className={btn} disabled={!ready} key={k} onClick={()=>out(k)}>{k==='JSON'?'Playwright JSON':k}</button>)}</div>
 <p>Excel XML biçimindedir. JSON yerel Playwright uygulaması için alan listesidir. Ekran seçicileri ayrıca eşleştirilmelidir.</p>
 <p role="status">{msg}</p><details><summary>Hazırlık günlüğü · Son 100 işlem</summary>{history.map((v,j)=><p key={j}>{v}</p>)}</details>
 </div></details></section>
}
