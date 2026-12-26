import {useEffect,useState} from 'react'
import {entries} from './utils/cloud'
import {officialSource,validDate} from './utils/tariffEdition'
import {signals} from './utils/law34'
import {queue62} from './utils/operations63'
import type {Law} from './utils/law31'
import type {DeclarationLineItem} from './types/tariff'
const revision=()=>entries.filter(x=>x.slot.startsWith('report-law-')).map(x=>x.slot+'|'+x.rev).sort().join(';')
export function LawMatches34({date,lines}:{date:string,lines:DeclarationLineItem[]}){
 const [docs,save]=useState<(Law&{tags:string[]})[]>([]),[info,set]=useState(''),[rev,refresh]=useState(revision),[tick,rerun]=useState(0),[all,toggle]=useState(false)
 const ready=lines.some(l=>!!l.gtip)
 useEffect(()=>{const sync=()=>refresh(revision());window.addEventListener('tp-sync',sync);sync();return()=>window.removeEventListener('tp-sync',sync)},[])
 useEffect(()=>{
 if(!ready)return
 let live=true;const controller=new AbortController()
 async function check(){
 set('Arşiv denetleniyor…');save([])
 const data:(Law&{tags:string[]})[]=[]
 let errors=0
 await queue62(entries.filter(x=>x.slot.startsWith('report-law-')),3,async e=>{
 if(!live)return
 try{
 const r=await fetch('/api/cases?slot='+encodeURIComponent(e.slot),{signal:controller.signal,cache:'no-store'})
 if(!r.ok)throw Error()
 const d:Law=await r.json()
 if(!d.pending&&d.reviewed&&officialSource(d.url)&&Array.isArray(d.codes)&&d.codes.some(c=>/^\d{2}(\d{2}){0,5}$/.test(c))&&Array.isArray(d.pages))data.push({...d,tags:signals(d.pages.join('\n')).tags,pages:[]})
 }catch{errors++}
 })
 if(live){save(data);set(errors?errors+' belge okunamadı.':'Onaylı arşiv tarandı.')}
 }
 void check();return()=>{live=false;controller.abort()}
 },[ready,rev,tick])
 const hits=docs.map(d=>({d,ls:lines.filter(l=>d.codes.some(c=>/^\d{2}(\d{2}){0,5}$/.test(c)&&l.gtip.replace(/\D/g,'').startsWith(c))),state:!validDate(date)||!validDate(d.from)||!!d.until&&!validDate(d.until)?'Tarih eksik / geçersiz':date<d.from?'İleri tarih':d.until&&date>d.until?'Sona ermiş':'Tarih aralığında'})).filter(x=>x.ls.length)
 const visible=all?hits:hits.filter(x=>!['İleri tarih','Sona ermiş'].includes(x.state))
 return <details id="law57" className="rounded-xl border p-3 text-sm" open={hits.length>0}><summary>V57 · Onaylı mevzuat arşivi · {hits.length} aday {info}</summary>
 <div className="mt-2 flex flex-wrap gap-3"><button className="rounded-lg border px-3 py-2" onClick={()=>rerun(x=>x+1)} disabled={!ready}>Arşivi yeniden tara</button><label><input type="checkbox" checked={all} onChange={e=>toggle(e.target.checked)}/> Geçmiş ve ileri tarihli adayları da göster</label></div>
 <p>Yalnız yönetici onaylı kod eşleşmeleri gösterilir. Menşe, işlem ve istisnaları kaynaktan doğrulayın. Eşleşme bulunmaması yükümlülük bulunmadığını göstermez.</p>
 {!ready&&<p>GTİP seçilmesini bekliyor.</p>}{visible.map(({d,ls,state})=><p key={d.id} className="border-t py-2"><b>{state}</b> · Kalem {ls.map(l=>l.lineNo).join(', ')} · <a className="underline" href={d.url} target="_blank" rel="noreferrer">{d.title}</a> · {d.from}{d.until?' – '+d.until:''} · {d.tags.join(', ')} · {d.agency} {d.origin} {d.procedure}</p>)}</details>
}
