import {Pdf34,archivePDF} from './Pdf34'
import {useMemo,useState} from 'react'
import {extract} from './Law27'
import {role,demo,writeSlot} from './utils/cloud'
import {signals,indexLaw,status,overlap,norm,topics} from './utils/law34'
import type {Law} from './utils/law31'
import {validDate} from './utils/tariffEdition'
type Link={url:string,title:string}
const field='block w-full rounded-md border bg-white p-2 text-slate-900'
const btn='rounded-lg border px-3 py-2 disabled:opacity-50'
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia'}).format(new Date())
export function Law34({laws,links,update,loading}:{laws:Law[],links:Link[],update:(d:Law)=>void,loading:boolean}){
 const [date,when]=useState(today()),[query,ask]=useState(''),[tag,choose]=useState(''),[code,gtip]=useState(''),[only,limit]=useState(false)
 const [job,run]=useState(''),[errors,fail]=useState<string[]>([]),[edit,set]=useState<Law>(),[viewer,view]=useState<{doc:Law,page:number}>(),[linkQ,filter]=useState('')
 const admin=role==='admin'&&!demo
 const known=new Set(laws.map(x=>x.url))
 const queue=links.filter(l=>!known.has(l.url)&&norm(l.title+' '+l.url).includes(norm(linkQ)))
 const db=useMemo(()=>laws.map(d=>({d,s:signals(d.pages.join('\n')),parts:indexLaw(d)})),[laws])
 const pending=laws.filter(x=>x.pending)
 const missing=[...new Set(db.flatMap(x=>x.s.refs).filter(ref=>!laws.some(d=>d.reference===ref||d.title.includes(ref))))]
 const terms=norm(query).split(/[^a-z0-9]+/).filter(w=>w.length>1&&!['hangi','neler','nedir','icin','var','mi','ne','ve','bir','gerekli'].includes(w))
 const found=db.flatMap(({d,s,parts})=>{
 if((only&&status(d,date)!=='Tarih aralığında')||(tag&&!s.tags.includes(tag))||(code&&!d.codes.some(c=>c.startsWith(code)||code.startsWith(c))))return []
 const meta=norm([d.title,d.kind,d.reference,d.agency,d.origin,d.procedure,...d.codes].join(' '))
 const hits=parts.filter(p=>terms.every(t=>meta.includes(t)||norm(p.article+' '+p.text).includes(t)))
 return hits.length?[{d,s,hits}]:[]
 })
 async function ingest(batch:Link[]){
 const issues:string[]=[];fail([])
 for(const [i,l] of batch.entries()){
 run((i+1)+' / '+batch.length+' · '+l.title)
 try{
 const r=await fetch('/api/law-pdf?'+new URLSearchParams({url:l.url}),{redirect:'error'})
 if(!r.ok)throw Error('PDF erişimi '+r.status)
 const bytes=await r.arrayBuffer()
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
 if(laws.some(d=>d.url===l.url&&d.digest===digest))throw Error('Belge özeti değişmedi; mevcut arşiv korundu')
 const file=new File([bytes],'belge.pdf',{type:'application/pdf'})
 const rows=await extract(file)
 if(!rows.length)throw Error('Okunabilir metin yok')
 const pages:string[]=[]
 for(const row of rows)pages[row.page-1]=(pages[row.page-1]||'')+row.text+'\n'
 const s=signals(pages.join('\n'))
 const doc:Law={id:'report-law-'+crypto.randomUUID(),title:l.title,kind:s.kind,codes:s.codes,pages:Array.from(pages,p=>p||''),url:l.url,from:'',until:'',pending:true,digest,related:laws.find(d=>d.url===l.url)?.id}
 doc.pdf=await archivePDF(file,doc.id)
 await writeSlot(doc.id,doc.title,doc);update(doc)
 }catch(e){issues.push(l.title+' · '+String(e))}
 }
 fail(issues);run('')
 }
 async function commit(d:Law,pending:boolean){
 if(!d.title.trim()||!validDate(d.from)||(d.until&&(!validDate(d.until)||d.from>d.until))||d.codes.some(c=>!/^\d{2}(\d{2}){0,5}$/.test(c)))return fail(['Başlık, yürürlük tarihleri ve çift haneli GTİP öneklerini kontrol edin.'])
 if(!pending&&!confirm('Kaynak metni, yürürlük tarihini ve kapsamı doğruladınız mı? Bu işlem vergi oranlarını değiştirmez.'))return
 const doc={...d,pending,reviewed:pending?'':new Date().toISOString()}
 run('Kaydediliyor')
 try{await writeSlot(doc.id,doc.title,doc);update(doc);set(undefined);fail([])}catch{fail(['Kayıt başarısız. Sürüm çakışması varsa sayfayı yenileyin.'])}finally{run('')}
 }
 return <section className="space-y-4">
 <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{['Bekleyen PDF · '+links.filter(l=>!known.has(l.url)).length,'Taslak · '+pending.length,'GTİP eksik · '+laws.filter(d=>!d.codes.length).length,'Eksik atıf adayı · '+missing.length].map(x=><div className="rounded-xl bg-teal-950 p-4 font-medium text-white" key={x}>{x}</div>)}</div>
 <details className="rounded-xl border p-3"><summary className="cursor-pointer font-semibold">Resmî PDF kuyruğu</summary>
 <p>Günlük tarama bağlantı toplar. Sayfa açıkken seçili PDF’ler sırayla indirilir ve cihazda okunur. PDF, metin, dosya özeti ve bağlantı saklanır. Sınır 17 MB.</p>
 <input className={field} placeholder="Bağlantı başlığı veya adresi" value={linkQ} onChange={e=>filter(e.target.value)}/>
 {admin&&<button className={btn} disabled={!!job||loading||!queue.length} onClick={()=>ingest(queue.slice(0,5))}>İlk 5 PDF’yi taslağa al</button>}
 <div className="max-h-60 overflow-auto">{queue.map(l=><div key={l.url} className="break-words border-t py-2"><a href={l.url} target="_blank" rel="noreferrer" className="underline">{l.title}</a> {admin&&<button disabled={!!job||loading} className={btn} onClick={()=>ingest([l])}>Oku</button>}</div>)}</div></details>
 {admin&&<details className="rounded-xl border p-3"><summary>Arşivlenmiş PDF için yeni sürüm kontrolü</summary><p>Aynı bağlantının içeriği değiştiyse yeni taslak oluşur; eski belge korunur.</p>{links.filter(l=>known.has(l.url)).map(l=><div key={l.url} className="border-t py-2">{l.title} <button className={btn} disabled={!!job||loading} onClick={()=>ingest([l])}>Sürümü kontrol et</button></div>)}</details>}
 <p role="status">{job||errors.join(' · ')}</p>
 <details><summary>Kapsam ve atıf kontrolü</summary><p>Arşiv başlıklarında veya kayıt numaralarında bulunamayan numaralar · {missing.join(', ')||'Yok'}</p>
 {laws.map(d=>{const other=laws.filter(v=>overlap(d,v)&&v.id>d.id);return other.length?<p key={d.id}>Tarih ve kod örtüşmesi · {d.title} ↔ {other.map(v=>v.title).join(', ')}. Hükümleri karşılaştırın.</p>:null})}
 {laws.filter(d=>!d.pending&&d.from>today()).map(d=><p key={d.id}>Yaklaşan · {d.from} · {d.title}</p>)}</details>
 <div className="grid gap-2 md:grid-cols-2"><label>Kaynak metinde soru veya sözcük ara<input className={field} value={query} onChange={e=>ask(e.target.value)} placeholder="Örn. ithalat izin"/></label>
 <label>GTİP, pozisyon veya fasıl<input className={field} value={code} onChange={e=>gtip(e.target.value.replace(/\D/g,''))}/></label>
 <label>Konu<select className={field} value={tag} onChange={e=>choose(e.target.value)}><option value="">Tümü</option>{topics.map(k=><option key={k}>{k}</option>)}</select></label>
 <label>İnceleme tarihi<input className={field} type="date" value={date} onChange={e=>when(e.target.value)}/></label></div>
 <label><input type="checkbox" checked={only} onChange={e=>limit(e.target.checked)}/> Yalnız seçili tarih aralığındaki etkin kayıtlar</label>
 <p>{found.length} belge · Sonuçlar sözcük eşleşmesidir. OCR, atıf ve GTİP önerilerini kaynaktan doğrulayın.</p>
 {edit&&<fieldset id="edit34" disabled={!!job} className="space-y-2 rounded-xl border border-teal-500 p-4"><b>Yönetici incelemesi</b>
 <a className="block underline" href={edit.url} target="_blank" rel="noreferrer">Resmî belgeyi aç</a>
 <div className="grid gap-2 md:grid-cols-2">{Object.entries({title:'Başlık',kind:'Tür',from:'Başlangıç',until:'Son gün (varsa)',agency:'Kurum',origin:'Menşe koşulu',procedure:'İşlem türü',reference:'Yasa veya karar numarası'}).map(([k,label])=><label key={k}>{label}<input className={field} type={['from','until'].includes(k)?'date':'text'} value={String(edit[k as keyof Law]||'')} onChange={e=>set({...edit,[k]:e.target.value})}/></label>)}</div>
 <label>GTİP önekleri (virgülle)<input className={field} value={edit.codes.join(',')} onChange={e=>set({...edit,codes:e.target.value.replace(/[. ]/g,'').split(',')})}/></label>
 <label>Dayanak veya değiştirdiği belge<select className={field} value={edit.related||''} onChange={e=>set({...edit,related:e.target.value})}><option value="">Seçin</option>{laws.filter(x=>x.id!==edit.id).map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
 <button className={btn} onClick={()=>commit({...edit,codes:edit.codes.filter(Boolean)},false)}>Doğrula ve etkinleştir</button>
 <button className={btn} onClick={()=>commit({...edit,codes:edit.codes.filter(Boolean)},true)}>Taslağa al</button><button className={btn} onClick={()=>set(undefined)}>Vazgeç</button></fieldset>}
 {found.map(({d,s,hits})=><article className="space-y-2 rounded-xl border p-3" key={d.id}>
 <b>{d.title}</b><p>{status(d,date)} · {d.kind} · {d.from} – {d.until||'…'} · {d.reviewed?'Yönetici onaylı':d.pending?'Onay bekliyor':'Önceki kayıt'}</p>
 <p>{d.agency} {d.origin} {d.procedure} · GTİP {d.codes.join(', ')||'Belirlenmedi'} · {s.tags.join(' · ')}</p>
 <p>Bağlantılı belgeler · {laws.filter(x=>x.id!==d.id&&(x.id===d.related||x.related===d.id||x.reference&&s.refs.includes(x.reference))).map(x=>x.title).join(', ')||'—'}</p>
 {admin&&<button className={btn} disabled={!!job} onClick={()=>{set(d);setTimeout(()=>document.querySelector('#edit34')?.scrollIntoView(),50)}}>İncele</button>}
 <details><summary>{hits.length} metin bölümü · Madde ve fıkralar</summary><p className="break-all">{d.url} · {d.digest}</p>
 <div className="max-h-80 overflow-auto">{hits.map((x,i)=><p key={i} className="border-t py-2"><button className="underline" onClick={()=>view({doc:d,page:x.page})}>s. {x.page} · {x.article} {x.clause}</button> {x.text}</p>)}</div></details></article>)}
 {viewer&&<Pdf34 {...viewer} close={()=>view(undefined)}/>}
 </section>
}
