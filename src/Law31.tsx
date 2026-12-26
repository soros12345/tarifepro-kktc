import {Law672,type History672} from './Law672'
import type {Scan672} from './utils/law672'
import {InstitutionMatches514} from './Cards514'
import {Tracking515} from './Tracking515'
import type {Watch515} from './data/review515'
import {archivePDF} from './Pdf34'
import {Law34} from './Law34'
import {consolidate} from './utils/law34'
import {useState,useEffect,useMemo} from 'react'
import {changes,covers,historic,type Law} from './utils/law31'
import {officialSource,validDate,levyKeys,type Edition} from './utils/tariffEdition'
import {entries,readSlot,writeSlot,role,demo} from './utils/cloud'
import {extract} from './Law27'
import {getItemAuthorities} from './utils/kktcTariffRules'
import {runDeclarationAudit} from './utils/declarationEngine'
import type {DeclarationHeaderData as H,DeclarationLineItem as L,DeclarationDocumentFile as D,TariffItem} from './types/tariff'
type Case={header:H,lines:L[],docs:D[]}
const box='block w-full min-w-0 rounded-lg border bg-white p-2 text-slate-900'
const btn='rounded-lg border px-3 py-2 disabled:opacity-50'
const panel='space-y-3 rounded-xl border p-4'
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia'}).format(new Date())
const empty={title:'',kind:'Tüzük',from:'',until:'',url:'',codes:''}
export function Law31({items,editions}:{items:TariffItem[],editions:Edition[]}){
 const [states672,setStates672]=useState<Scan672>({}),[history672,setHistory672]=useState<History672[]>([])
 const [watch,setWatch]=useState<Watch515>({})
 const [archive,save]=useState<Law[]>([]),[links,list]=useState<{url:string,title:string}[]>([]),[msg,note]=useState(''),[busy,wait]=useState(false)
 const [form,set]=useState(empty),[file,pick]=useState<File>(),[q,search]=useState(''),[a,first]=useState(''),[b,second]=useState(''),[tab,go]=useState(6)
 const [code,enter]=useState(''),[slot,select]=useState(''),[work,load]=useState<Case>(),[date,when]=useState(today()),[rate,fx]=useState(''),[impact,report]=useState('')
 const laws=useMemo(()=>archive.filter(d=>!d.pending),[archive])
 const cases=entries.filter(x=>x.slot.startsWith('case-'))
 useEffect(()=>{if(demo){note('Örnek ortamda merkezi arşiv kapalı.');return}
 let live=true
 async function init(){
 wait(true)
 const docs:Law[]=[];let errors=0
 try{const r=await fetch('/api/ops');if(!r.ok)throw Error();if(live){const state=await r.json();list(state.laws);const job=JSON.parse(state.jobs?.find((j:{job:string})=>j.job==='law')?.result||'{}');setWatch(job.institutionWatch||{});setStates672(job.sources672||{});setHistory672(job.sourceHistory672||[])}}catch{errors++}
 for(const e of entries.filter(x=>x.slot.startsWith('report-law-'))){
 if(!live)return
 try{const d:Law=await readSlot(e.slot);if(!officialSource(d.url)||!Array.isArray(d.pages)||!Array.isArray(d.codes)||(!d.pending&&!validDate(d.from)))throw Error();docs.push(d)}catch{errors++}
 }
 if(live){save(docs);wait(false);if(errors)note(errors+' kaynak veya kayıt yüklenemedi. Sonuçlar eksik olabilir.')}
 }
 void init();return()=>{live=false}},[])
 const old=laws.find(x=>x.id===a),law=laws.find(x=>x.id===b)
 const diff=useMemo(()=>old&&law?changes(old.pages.join('\n'),law.pages.join('\n')):[],[old,law])
 async function add(){
 if(!file)return
 if(file.size>17*1024*1024)return note("17 MB sınırı aşıldı.")
 const codes=form.codes.split(/[,;\s]+/).filter(Boolean).map(c=>c.replaceAll('.',''))
 if(!form.title.trim()||!officialSource(form.url)||!validDate(form.from)||(form.until&&(!validDate(form.until)||form.until<form.from))||codes.some(c=>!/^\d{2}(\d{2}){0,5}$/.test(c)))return note('Başlık, HTTPS gov.ct.tr kaynağı, tarihler ve 2–12 çift haneli GTİP öneklerini kontrol edin.')
 wait(true);note('PDF cihazda okunuyor…')
 try{
 const rows=await extract(file),pages:string[]=[]
 for(const r of rows)pages[r.page-1]=(pages[r.page-1]||'')+r.text+'\n'
 if(!rows.length)throw Error()
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('')
 if(archive.some(d=>d.url===form.url&&d.digest===digest))throw Error('Aynı PDF arşivde mevcut')
 const id='report-law-'+crypto.randomUUID(),doc={...form,codes,id,digest,pdf:await archivePDF(file,id),pending:true,pages:Array.from(pages,p=>p||'')}
 await writeSlot(id,form.title,doc);save(l=>[doc,...l]);set(empty);pick(undefined);go(5);report('');note('Taslak kaydedildi. İncele düğmesiyle kapsamı ve tarihi doğrulayın.')
 }catch{note('PDF okunamadı veya merkezi kayıt başarısız.')}finally{wait(false)}
 }
 async function scan(){
 if(!law)return
 wait(true);const out=['Etki taraması · '+law.title,law.url,'İncelenen arşiv kaydı · '+cases.length]
 for(const e of cases)try{
 const v:Case=await readSlot(e.slot)
 const date=v.header.declarationRegistrationDate||''
 const hits=v.lines.filter(l=>covers(law,l.gtip,date))
 if(hits.length)out.push((v.header.importerName||'Firma belirtilmedi')+' · '+e.label+' · '+(date||'Tarih teyidi gerekli')+' · '+hits.map(l=>l.lineNo+'. '+l.gtip).join(', '))
 if(v.lines.some(l=>!/^\d{2}(\d{2}){0,5}$/.test(l.gtip.replace(/[.\s]/g,''))))out.push(e.label+' · Eksik/geçersiz GTİP nedeniyle kısmi kontrol')
 if(!validDate(date))out.push(e.label+' · Tescil tarihi teyidi gerekli; etki kesinleştirilemez')
 }catch{out.push(e.label+' · Okunamadı')}
 if(out.length===3)out.push('Eşleşme bulunmadı; yalnız onaylı GTİP önekleri ve tarih kapsamı tarandı.')
 report(out.join('\n'));wait(false)
 }
 const keyURL=(url:string)=>{try{const u=new URL(url);u.hash='';return u.href}catch{return url}}
 const pendingLinks=links.filter(l=>!laws.some(d=>keyURL(d.url)===keyURL(l.url)))
 const unreviewed=archive.filter(d=>d.pending)
 const result=useMemo(()=>work?historic(work.header,work.lines,editions,date,Number(rate)):undefined,[work,editions,date,rate])
 const text=useMemo(()=>{
 if(!work||!result)return ''
 const out=['TarifePro · Ön denetim · '+today(),cases.find(e=>e.slot===slot)?.label||'', 'Senaryo tarihi '+date+' · '+work.header.currency+' · Kur '+(work.header.currency==='TRY'?1:rate),'Kayıtlı beyan kontrolleri']
 for(const c of runDeclarationAudit(work.header,work.lines,work.docs,items))out.push([c.severity,c.title,c.detail].join(' · '))
 for(const l of work.lines){
 const item=items.find(i=>i.rawCode===l.gtip.replace(/\D/g,''))
 out.push(l.lineNo+'. '+l.gtip+' '+l.rawDescription)
 if(item)out.push(...item.controls.map(c=>c.type+' · '+c.summary+' · '+c.reference),...getItemAuthorities(item).map(x=>x.department+' · '+x.permitStage))
 else out.push('Cetvelde bulunamadı')
 for(const d of laws.filter(d=>covers(d,l.gtip,date)))out.push('İncele · '+d.title+' '+d.url)
 }
 out.push('Tarihli cetvel ön hesabı · Beyandaki muafiyetler, ek gider kurları ve damga tutarı sabit. Özel planlar uygulanmaz.',...result.issues)
 if(result.result){
 for(const l of result.result.lines){
 const t=l.tariffApplied!
 out.push(l.gtip+' · '+t.source,'Damga (kayıtlı tutar) · '+l.calcResult.stampDutyTry+' TL',...levyKeys.map(k=>k+' %'+t.rates[k]+' · '+l.calcResult[(k+'Try') as keyof typeof l.calcResult]+' TL · '+(t.rules.find(r=>r.tax===k)?.source||t.source)))
 }
 out.push('Toplam vergi '+result.result.totals.totalTaxesTry+' TL')
 }
 return out.join('\n')
 },[work,result,laws,items])
 const options=laws.map(d=><option key={d.id} value={d.id}>{d.from} · {d.title}</option>)
 const target=<label>İncelenecek belge<select className={box} disabled={busy} value={b} onChange={e=>{second(e.target.value);report('')}}><option value="">Belge seçin</option>{options}</select></label>
 const match=(v:string)=>v.toLocaleLowerCase('tr').includes(q.trim().toLocaleLowerCase('tr'))
 const filtered=items.filter(i=>code&&i.rawCode.startsWith(code)).slice(0,30)
 return <div className="mx-auto max-w-6xl space-y-4 p-4 text-sm">
 <header className="rounded-xl bg-slate-900 p-5 text-white"><h1 className="text-xl font-bold">Mevzuat ve Denetim Merkezi</h1><button className="my-2 rounded bg-teal-700 p-2" onClick={()=>go(5)}>V34 · Akıllı inceleme · {archive.length-laws.length} taslak</button><p>{laws.length} metin · {links.length} takip bağlantısı · {editions.length} cetvel · {cases.length} beyan kaydı</p></header>
 <nav className="flex flex-wrap gap-2">{['Kütüphane','Madde farkları','Yürürlük ve etki','Kısıtlar ve kurumlar','Vergi ve denetim','Akıllı inceleme','Kaynak ve değişiklik merkezi'].map((x,i)=><button key={x} className={btn+(tab===i?' bg-teal-800 text-white':'')} onClick={()=>go(i)}>{x}</button>)}</nav>
 <p role="status">{busy?'İşleniyor… ':''}{msg}</p>
 {tab===6&&<Law672 editions={editions} laws={archive} states={states672} history={history672} items={items} update={d=>save(l=>[d,...l.filter(x=>x.id!==d.id)])} openDrafts={()=>go(5)} openHistory={()=>go(4)}/>}
 {tab===5&&<Law34 laws={archive} links={links} loading={busy} update={d=>{save(l=>[d,...l.filter(x=>x.id!==d.id)]);report('');note('')}}/>}
 {tab===0&&<section className={panel}>
 <input className={box} placeholder="Başlık, GTİP veya arşivlenen tüm sayfalarda ara" value={q} onChange={e=>search(e.target.value)}/>
 <details><summary className="cursor-pointer font-semibold">Takip bağlantıları · kayıtlı kaynaklar</summary><p>Bağlantılar başlıkla aranır. Otomatik okuma için Akıllı inceleme sekmesini açın.</p><div className="max-h-56 overflow-auto">{links.filter(x=>match(x.title)).map(x=><div key={x.url}><a className="underline" target="_blank" rel="noreferrer" href={x.url}>{x.title}</a> <button className={btn} onClick={()=>{set({...empty,title:x.title,url:x.url});pick(undefined)}}>Kaynağı kullan</button></div>)}</div></details>
 <div className="grid gap-2 md:grid-cols-2"><label>Tür<select className={box} value={form.kind} onChange={e=>set({...form,kind:e.target.value})}>{['Yasa','Tüzük','Emirname','Karar','Genelge','Diğer'].map(x=><option key={x}>{x}</option>)}</select></label>
 {Object.entries({title:'Başlık',url:'Resmî belge URL',from:'Yürürlük başlangıcı',until:'Son gün (varsa)',codes:'Etki için GTİP önekleri (virgülle)'}).map(([k,v])=><label key={k}>{v}<input type={['from','until'].includes(k)?'date':'text'} className={box} value={form[k as keyof typeof form]} onChange={e=>{if(k==='url')pick(undefined);set({...form,[k]:e.target.value})}}/></label>)}</div>
 <input key={laws.length+form.url} type="file" className="max-w-full" accept="application/pdf" onChange={e=>pick(e.target.files?.[0])}/>
 <button disabled={busy||demo||role!=='admin'||!file} className={btn} onClick={add}>PDF metnini taslağa ekle</button>
 {laws.map(d=>{const pages=d.pages.map((s,i)=>({s,i})).filter(x=>match(x.s));return match(d.title+' '+d.codes.join(' '))||pages.length?<details key={d.id}><summary>{d.kind} · {d.title} · {pages.length} sayfa eşleşti</summary><a className="underline" target="_blank" rel="noreferrer" href={d.url}>Aslını aç</a><div className="max-h-80 overflow-auto">{pages.map(({s,i})=><p className="whitespace-pre-wrap break-words" key={i}>Sayfa {i+1} · {s}</p>)}</div></details>:null})}</section>}
 {tab===1&&<section className={panel}><label>Eski metin<select className={box} value={a} onChange={e=>first(e.target.value)}><option value="">Belge seçin</option>{options}</select></label>{target}
 <p>Madde ve geçici madde başlıkları esas alınır. OCR ve satır düzeni fark yaratabilir. Başlıksız metin giriş olarak karşılaştırılır.</p>
 {law&&old&&<p>{a===b?'İki farklı belge seçin.':diff.length+' bölümde fark bulundu.'}</p>}
 {old&&law&&a!==b&&<details><summary>Birleştirilmiş inceleme metni</summary><p>Aynı numaralı maddeler ikinci metinle değiştirilir. Silinen veya yürürlükten kalkan hükümler elle kontrol edilmelidir. Resmî metin değildir.</p><pre className="whitespace-pre-wrap break-words">{consolidate(old.pages.join('\n'),law.pages.join('\n'))}</pre></details>}
 {diff.map(x=><article key={x.k}><b>{x.k} · {x.a===undefined?'Eklendi':x.b===undefined?'Çıkarıldı':'Değişti'}</b><div className="grid gap-2 md:grid-cols-2"><p className="break-words bg-red-50 p-3 text-red-950">{x.a}</p><p className="break-words bg-green-50 p-3 text-green-950">{x.b}</p></div></article>)}</section>}
 {tab===2&&<section className={panel}>
 <h2 className="font-bold">V51.5 · Etki inceleme kuyruğu</h2>
 <p>{pendingLinks.length} arşiv onayı olmayan takip bağlantısı · {unreviewed.length} inceleme taslağı. Yeni bağlantı veya sunucu etiketi değişimi tek başına mevzuat değişikliği kanıtı değildir. Kapsamı onaylamadan otomatik GTİP veya vergi değişikliği yapılmaz.</p>
 <Tracking515 watch={watch}/>
 <details><summary className="cursor-pointer font-semibold">İnceleme bekleyen bağlantılar · {pendingLinks.length}</summary><div className="max-h-64 overflow-auto">{pendingLinks.map(l=><div className="border-b py-2" key={l.url}><a className="underline" target="_blank" rel="noreferrer" href={l.url}>{l.title}</a> <button className={btn} onClick={()=>{set({...empty,title:l.title,url:l.url});pick(undefined);go(0)}}>Belgeyi incelemeye hazırla</button></div>)}</div></details>
 <h2 className="font-bold">Yürürlük takvimi · {today()}</h2>
 {[...laws,...editions.map(e=>({...e,title:e.name}))].sort((a,b)=>a.from.localeCompare(b.from)).map(x=><p key={x.id}>{x.from} – {x.until||'Açık'} · {x.title} · {x.from>today()?'Yaklaşıyor':x.until&&x.until<today()?'Süresi doldu':'Tarih aralığında'}</p>)}
 {target}<p>GTİP önekleri · {law?.codes.join(', ')||'Tanımlanmadı'}</p>
 <p>Tüm merkezi dosyalar, açık taslaklar dahil, tescil tarihi ve önek üzerinden taranır. Tarihsiz kayıtlar incelemeye bırakılır.</p>
 <button className={btn} disabled={busy||!law?.codes.length} onClick={scan}>Etki raporu oluştur</button><pre className="whitespace-pre-wrap break-words">{impact}</pre></section>}
 {tab===3&&<section className={panel}><input className={box} placeholder="GTİP veya fasıl numarası" value={code} onChange={e=>enter(e.target.value.replace(/\D/g,''))}/>
 <InstitutionMatches514 code={code}/><p>İlk 30 eşleşme · Kayıt bulunmaması izin veya yasak bulunmadığını göstermez. Güncel dayanağı doğrulayın.</p>
 {filtered.map(i=><article className="border-t py-2" key={i.rawCode}><b>{i.gtip} · {i.description}</b>
 {i.controls.map((c,j)=><p key={j}>{c.severity} · {c.type} · {c.summary} · {c.reference}</p>)}
 {getItemAuthorities(i).map(x=><p key={x.id}>{x.ministry} · {x.department} · {x.permitStage}</p>)}
 {laws.filter(d=>covers(d,i.rawCode,today())).map(d=><a className="block underline" key={d.id} href={d.url} target="_blank" rel="noreferrer">{d.title}</a>)}</article>)}</section>}
 {tab===4&&<section className={panel}><p>Arşivdeki beyanı seçin. Tarihli hesap için onaylı cetvelde her vergi oranı bulunmalıdır. Rapor taslağı değiştirmez.</p>
 <select className={box} disabled={busy} value={slot} onChange={async e=>{const k=e.target.value;select(k);load(undefined);fx('');if(!k)return;wait(true);try{const w:Case=await readSlot(k);load(w);when(w.header.declarationRegistrationDate||today());if(w.header.exchangeRateDate===w.header.declarationRegistrationDate&&w.header.exchangeRateDate)fx(String(w.header.exchangeRate))}catch{note('Dosya okunamadı.')}finally{wait(false)}}}><option value="">Beyan seçin</option>{cases.map(e=><option key={e.slot} value={e.slot}>{e.label}</option>)}</select>
 <label>Hesap tarihi<input className={box} type="date" value={date} onChange={e=>{when(e.target.value);fx('')}}/></label>
 {work&&work.header.currency!=='TRY'&&<label>Tarihli {work.header.currency} kuru<input className={box} type="number" step="any" value={rate} onChange={e=>fx(e.target.value)}/></label>}
 {text&&<><button className={btn} onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download='Denetim-'+date+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}}>Denetim raporunu indir</button><pre className="whitespace-pre-wrap break-words">{text}</pre></>}</section>}
 </div>
}
