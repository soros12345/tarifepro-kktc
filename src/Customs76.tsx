import {useMemo} from 'react'
import {declarationReadiness76} from './utils/customs76'
import type {DeclarationHeaderData as H,DeclarationLineItem as L,DeclarationDocumentFile as D} from './types/tariff'
import type {Edition} from './utils/tariffEdition'
import {downloadTextFile} from './utils/csvHelper'
type Props={header:H;lines:L[];docs:D[];hashes:string[];editions:Edition[];blocks:string[];gbsIssues:string[];approved:boolean;ready:boolean;jump:(s:string)=>void}
const button='rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50'
export function Customs76(p:Props){
 const r=useMemo(()=>declarationReadiness76(p.header,p.lines,p.docs,p.hashes,p.editions,p.blocks,p.gbsIssues,p.approved,p.ready),[p.header,p.lines,p.docs,p.hashes,p.editions,p.blocks,p.gbsIssues,p.approved,p.ready])
 const stages=[['Belgeler',r.documents.filter(d=>d.issues.length).length+r.missing.length,'beyan-evrak-klasoru'],['GTİP',r.rows.filter(x=>!x.exact).length,'declaration-lines'],['Tarihli vergi cetveli',r.rows.filter(x=>x.issues.length).length,'preflight52'],['İç onay',r.blocks.length,'approval'],['GBS alanları',r.gbsIssues.length,'gbs64']] as const
 return <section className="space-y-3 rounded-xl border border-teal-600/50 p-4" id="customs76">
 <div className="flex flex-wrap justify-between gap-2"><div><h2 className="text-lg font-bold">Customs OS · V68–V76 hazırlık merkezi</h2><p className="text-sm">Mevcut taslağın belge, tarife, onay ve aktarım durumunu tek ekranda kontrol edin.</p></div><b className="rounded-lg bg-teal-950 px-3 py-2 text-sm text-white">{p.lines.length?r.stage:'Taslak bekliyor'}</b></div>
 <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{stages.map(([label,n,target])=><button key={label} className="rounded-lg border text-left p-3 hover:border-teal-500" onClick={()=>p.jump(target)}><p>{label}</p><b className="text-xl">{n}</b><p className="text-xs">{n?'İncele':'Kayıtlı kontrol engeli yok'}</p></button>)}</div>
 <details><summary className="cursor-pointer font-semibold">Belge okuma ve bütünlük</summary>{r.missing.length>0&&<p>Eksik belge kategorileri: {r.missing.join(', ')}</p>}
 {r.documents.map(d=><div className="border-b py-2" key={d.id}><b>{d.name}</b><p>{d.pages} okunmuş sayfa · {d.issues.join(' · ')||'Okunabilir metin ve dosya özeti var'}</p></div>)}</details>
 <details open={r.rows.some(x=>x.issues.length)}><summary className="cursor-pointer font-semibold">GTİP ve tarihli vergi doğrulama kapsamı</summary>
 <p className="text-sm">Eksik oranlar sıfır kabul edilmez. Cetvel ve fon dayanağı kapsamının bulunması tek başına hukuki doğruluk değildir.</p>
 {r.rows.map(x=><div className="border-b py-2" key={x.id}><button className="underline font-semibold" onClick={()=>p.jump('declaration-line-'+x.id)}>Kalem {x.line} · {x.gtip||'Kod eksik'}</button><p>{x.exact?'GTİP karar kaydı var':'GTİP teyidi bekliyor'} · {x.vehicle?'Araç · özel kapsam teyidi gerekli':''}</p><p>{x.issues.join(' · ')||'Tarihli cetvel ve fon kayıtları var'} {x.edition}</p>{x.source&&<a className="underline" href={x.source} target="_blank" rel="noreferrer">Cetvel dayanağı</a>}</div>)}</details>
 <details><summary className="cursor-pointer font-semibold">Son onay ve GBS engelleri</summary>{[...r.blocks,...r.gbsIssues].map((x,i)=><p key={i}>{x}</p>)}<p>GBS'ye veri gönderilmedi; gerçek GBS ekranı ve tescil yetkili kullanıcı tarafından kontrol edilir.</p></details>
 <button className={button} disabled={!p.lines.length} onClick={()=>downloadTextFile('TarifePro-V76-hazirlik.json',JSON.stringify({schema:'TarifePro-V76-readiness',at:new Date().toISOString(),status:r.stage,documents:r.documents.map(d=>({pages:d.pages,issues:d.issues})),lines:r.rows.map(({id,...row})=>row),blocks:r.blocks.length,gbsIssues:r.gbsIssues.length,approved:r.approved,ready:r.ready,submitted:false},null,2),'application/json')}>Hazırlık raporu indir</button>
 </section>
}
