import {useMemo,useState} from 'react'
import {summarizeLaw762,declarationAudit762,fieldEvidence762,type LawSummary762} from './utils/law762'
import {LawEvidence762,RateMatrix762} from './Law762'
import {entries,readSlot,demo} from './utils/cloud'
import type {Law} from './utils/law31'
import type {Edition} from './utils/tariffEdition'
import type {DeclarationHeaderData as H,DeclarationLineItem as L,DeclarationDocumentFile as D} from './types/tariff'
import type {TariffSearchEngine} from './utils/searchEngine'
import {downloadTextFile} from './utils/csvHelper'
const btn='rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50'
const money=(n:number|undefined)=>Number.isFinite(n)?n!.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}):'—'
type Props={header:H;lines:L[];docs:D[];editions:Edition[];engine:TariffSearchEngine;approved:boolean;ready:boolean;blocks:string[];jump:(id:string)=>void;onSuggest:(id:string,code:string)=>void;readOnly:boolean}
export function Declaration762(p:Props){
 const [open,setOpen]=useState(false),[selected,select]=useState(''),[laws,setLaws]=useState<LawSummary762[]>([]),[notice,note]=useState('Mevzuat arşivi henüz okunmadı.'),[busy,wait]=useState(false),[loaded,setLoaded]=useState(false)
 const l=p.lines.find(x=>x.id===selected)||p.lines[0]
 const view=useMemo(()=>open?declarationAudit762(p.header,l?[l]:[],p.docs,laws,p.editions):null,[open,p.header,l,p.docs,laws,p.editions])
 const fieldRows=useMemo(()=>open?fieldEvidence762(p.header,p.docs):[],[open,p.header,p.docs])
 const candidates=useMemo(()=>open&&l?.rawDescription?p.engine.search(l.rawDescription).results.slice(0,5):[],[open,l?.rawDescription,p.engine])
 const row=view?.lines[0]
 async function load(){
  if(demo){note('Örnek ortamda özel mevzuat arşivi okunmaz.');return}
  wait(true);note('Madde dayanakları okunuyor…')
  const docs:Law[]=[],refs=entries.filter(e=>e.slot.startsWith('report-law-'));let missing=0
  try{
   for(let i=0;i<refs.length;i+=4)await Promise.all(refs.slice(i,i+4).map(async e=>{
    try{const d=await readSlot(e.slot) as Law;if(!Array.isArray(d.pages)||!Array.isArray(d.codes)||!d.id)throw Error();docs.push(d)}catch{missing++}
   }))
   setLaws(summarizeLaw762(docs));setLoaded(true);note(docs.length+' belge okundu'+(missing?' · '+missing+' belge okunamadı, kapsam kısmi':'')+'. Kapsam yalnız mevcut arşivdir.')
  }catch{note('Mevzuat arşivi okunamadı.')}finally{wait(false)}
 }
 const revisions=p.header.revisionHistory||[]
 return <details className="space-y-3 rounded-xl border p-4" id="law-beyan762" open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
 <summary className="cursor-pointer text-lg font-semibold">Mevzuat dayanağı, belge alanları ve kalem denetimi</summary>
 {open&&<div className="space-y-3">
 <div className="flex flex-wrap items-center gap-2"><button className={btn} disabled={busy||demo} onClick={load}>{busy?'Okunuyor…':loaded?'Mevzuat arşivini yenile':'Mevzuat arşivini bağla'}</button><span role="status" className="text-sm">{demo?'Örnek ortam · merkez arşiv kapalı':notice}</span></div>
 <details><summary className="font-semibold">Belge alanı kanıtı ({fieldRows.filter(f=>f.hits.length).length}/{fieldRows.length})</summary><p className="text-sm">Satır metnindeki değer eşleşmesi otomatik teyit değildir. Aynı değer başka bir alanda bulunabilir.</p>{fieldRows.map(f=><article className="border-t py-2" key={f.key}><b>{f.label}</b> · {f.state} {f.hits.map((hit,i)=><p className="text-sm" key={i}>{hit.name} · s. {hit.page} · {hit.sample}</p>)}</article>)}<button className={btn} onClick={()=>p.jump('beyan-evrak-klasoru')}>Belge kontrolüne git</button></details>
 {!l&&<p>Kalem eklendiğinde mevzuat ve vergi dayanakları gösterilir.</p>}
 {l&&row&&<><label className="block">İncelenen kalem<select value={l.id} onChange={e=>select(e.target.value)} className="block w-full rounded-lg border bg-white p-2 text-slate-900">{p.lines.map(x=><option key={x.id} value={x.id}>{x.lineNo} · {x.rawDescription||x.gtip}</option>)}</select></label>
 <div className="flex flex-wrap gap-2"><button className={btn} onClick={()=>p.jump('declaration-line-'+l.id)}>Kaleme git</button><button className={btn} onClick={()=>p.jump('preflight52')}>Vergi / izin ve kapsam kontrolü</button><button className={btn} onClick={()=>p.jump('approval')}>Son onaya git</button></div>
 <details open><summary className="font-semibold">Eksik bilgi ve inceleme soruları ({row.questions.length})</summary>{row.questions.length?row.questions.map(q=><p key={q} className="border-t py-1">{q}</p>):<p>Bu ek kontrolde bulgu yok; iç onay süreci geçerlidir.</p>}<p className="text-sm">Bu sorular inceleme önerileridir, mevcut yasal onay kilidinin yerine geçmez.</p></details>
 <details><summary className="font-semibold">GTİP alternatifleri ({candidates.length})</summary><p className="text-sm">Arama sırası metin eşleşmesine dayanır; puan hukuki güven olasılığı değildir. Karar kullanıcıya aittir.</p>{candidates.map((c,i)=><p key={c.item.rawCode} className="border-t py-2"><b>{i+1}. {c.item.gtip}</b> · {c.item.description} · {c.matchReason} <button className="underline font-semibold" disabled={p.readOnly} onClick={()=>p.onSuggest(l.id,c.item.gtip)}>Öneri olarak al</button></p>)}</details>
 <details><summary className="font-semibold">Kalem ürün bilgisi ve mevcut belge kanıtı</summary><p>Marka: {l.productBrand||'Belirtilmedi'} · Model: {l.productModel||'Belirtilmedi'} · Malzeme: {l.productMaterial||'Belirtilmedi'} · Miktar: {l.quantity} {l.unit}</p><p>{l.lineNote||'Satır kökeni teyit edilmeli'}</p>{(l.evidence||[]).map((e,i)=><p key={i}>{e.field} · {e.fileName} · s. {e.page} · {e.reason}</p>)}<button className={btn} onClick={()=>p.jump('declaration-line-'+l.id)}>Kalemi düzenle</button></details>
 <details><summary className="font-semibold">Mevzuat maddeleri ve değişiklik zinciri</summary>{loaded?<LawEvidence762 summaries={laws} date={view!.date} code={row.code}/>:<p>Önce mevzuat arşivini bağlayın. Kayıt yokluğu muafiyet veya serbest ithalat anlamına gelmez.</p>}</details>
 <details><summary className="font-semibold">Tarihli vergi ve fon dayanakları</summary><p>{row.applied?'Kaleme bağlı cetvel, seçili tarih ve menşe satırı ile eşleşiyor.':'Tarihli cetvel kaleme bağlanmamış veya farklı; aşağıdaki hesap ön incelemedir.'}</p><RateMatrix762 matrix={row.matrix}/></details>
 <details open><summary className="font-semibold">Matrah, vergi, dağıtım ve hesap denetimi</summary><p>{row.arithmetic.state} · {row.arithmetic.issues.join(' · ')}</p><div className="flex flex-wrap gap-2 text-sm">{[['Fatura (döviz)',row.cost.invoice],['Navlun (döviz)',row.cost.freight],['Sigorta (döviz)',row.cost.insurance],['CIF TL',row.cost.cif],['Vergi TL',row.cost.tax]].map(([a,n])=><div className="rounded border p-2" key={a}>{a} <b>{money(Number(n))}</b></div>)}</div><p className="text-sm">Özel hesap planı veya muafiyet için formül ve mevzuat ayrı teyit edilir. Tablodaki matrah standart hesap motorunun izidir.</p>
 <div className="overflow-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th>Vergi</th><th>Standart matrah (TL)</th><th>Tutar (TL)</th><th>Dayanak</th></tr></thead><tbody>{row.amounts.map(a=><tr className="border-b" key={a.key}><td className="p-2">{a.label}</td><td>{money(a.basis)}</td><td>{money(a.amount)}</td><td>{a.source?<a className="underline" href={a.source} target="_blank" rel="noreferrer">Cetvel</a>:a.state}</td></tr>)}{row.funds.map(f=><tr className="border-b" key={f.key}><td>{f.key}</td><td>{money(f.baseTry)}</td><td>{money(f.amountTry)}</td><td><a className="underline" href={f.source} target="_blank" rel="noreferrer">{f.article}</a></td></tr>)}</tbody></table></div>
 {row.exemptions.map((x,i)=><p key={i}>{x.tax} · {x.articleCode} · {x.title} · {x.effectLabel} · Ön hesap farkı {money(x.savedTry)} TL</p>)}</details>
 <details><summary className="font-semibold">Kurum, izin ve kısıtlama adayları ({row.candidates.length})</summary>{row.candidates.map(c=><p key={c.id} className="border-t py-2">{c.title} · {c.authority} · {c.kind} · {c.docs.join(', ')} {c.source&&<a href={c.source} className="underline" target="_blank" rel="noreferrer">Kaynak</a>}</p>)}<p>İzin kararı yalnız mevcut ön kontrol ve kanıt sürecinde verilir.</p></details>
 </>}
 <details><summary>Geçmiş beyan sürümleri ({revisions.length})</summary>{revisions.slice(-15).reverse().map(r=><p key={r.id}>{r.at} · {r.stage} · {r.tax.toLocaleString('tr-TR')} TL · {r.lines.length} kalem</p>)}</details>
 <p role="status">{p.ready?'Mevcut iç onay ve GBS hazırlık kontrolleri tamamlandı; gönderim yapılmadı.':p.approved?'İç onay var; GBS alan kontrolü gerekli.':p.blocks.length+' onay engeli / inceleme konusu.'}</p>
 <button className={btn} disabled={!p.lines.length} onClick={()=>{const audit=declarationAudit762(p.header,p.lines,p.docs,laws,p.editions);downloadTextFile('TarifePro-beyan-dayanak-denetimi.json',JSON.stringify({date:audit.date,archiveLoaded:loaded,fields:audit.fields.map(f=>({key:f.key,state:f.state,sourcePages:f.hits.map(x=>x.page)})),lines:audit.lines.map(x=>({no:x.no,code:x.code,applied:x.applied,questions:x.questions,matrix:x.matrix,law:x.law.active.map(e=>({title:e.title,url:e.url,reference:e.reference,article:e.record.article,page:e.record.page,from:e.record.from,until:e.record.until})),arithmetic:x.arithmetic,amounts:x.amounts,funds:x.funds,cost:x.cost,candidates:x.candidates})),gbsIssueCount:audit.gbs.length,revisionCount:audit.revisionCount,approved:p.approved,ready:p.ready,submitted:false},null,2),'application/json')}}>Beyan dayanak ve inceleme raporunu indir</button>
 </div>}
 </details>
}
