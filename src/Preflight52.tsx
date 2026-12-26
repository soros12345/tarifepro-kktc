import {useMemo,useState} from 'react'
import type {DeclarationHeaderData as H,DeclarationLineItem as L,DeclarationDocumentFile as D} from './types/tariff'
import type {PermitTask} from './utils/declarationReview'
import type {TariffSearchEngine} from './utils/searchEngine'
import {audit52,reviewState52,source52,suggestions52,taskScope52,type Review52,type Candidate52,type PermitMeta52} from './utils/preflight52'
import {downloadTextFile} from './utils/csvHelper'
import type {resolvedEditionRows} from './utils/tariffEdition'
import {law,sites} from './data/directory51'
const box='w-full min-w-0 rounded-lg border bg-white p-2 text-slate-900'
const button='rounded-lg border px-3 py-2 text-sm disabled:opacity-50'
const link=(name:string,url:string)=><a className="mr-3 inline-block break-words text-teal-800 underline dark:text-teal-300" href={url} target="_blank" rel="noreferrer">{name}</a>
type Result=ReturnType<typeof audit52>
export function Preflight52({header,lines,docs,hashes,result,engine,datedRows,reviewer,readOnly,gbsIssues,approved,blocks,jump,patch,onSuggest}:{header:H;lines:L[];docs:D[];hashes:string[];result:Result;engine:TariffSearchEngine;datedRows:ReturnType<typeof resolvedEditionRows>;reviewer:string;readOnly:boolean;gbsIssues:string[];approved:boolean;blocks:string[];jump:(id:string)=>void;patch:(id:string,p:Partial<L>)=>void;onSuggest:(id:string,code:string)=>void}){
 const [chosen,choose]=useState(''),[filter,setFilter]=useState(''),[view,setView]=useState(''),[query,querySet]=useState(false)
 const displayed=result.results.filter(r=>!filter||r.level===filter)
 const row=displayed.find(r=>r.line.id===chosen)||displayed[0]
 const l=row?.line
 const suggestions=useMemo(()=>l&&query?suggestions52(engine,l):[],[engine,l?.id,l?.rawDescription,l?.hsFromInvoice,l?.productMaterial,l?.productModel,query])
 const [candidateId,pick]=useState(''),[outcome,setOutcome]=useState<Review52['outcome']>('clear'),[reason,setReason]=useState(''),[source,setSource]=useState('')
 const candidate=row?.candidates.find(c=>c.id===candidateId)||row?.candidates[0]
 function edit(c:Candidate52){
  pick(c.id);setView('review')
  const old=l?.review52?.[c.id]
  setOutcome(old?.outcome||'clear');setReason(old?.reason||'');setSource(old?.source||c.source)
 }
 function save(){
  if(!l||!row||!candidate||readOnly||!reviewer.trim()||reason.trim().length<8||!source52(source))return
  patch(l.id,{review52:{...l.review52,[candidate.id]:{outcome,reason:reason.trim(),source:source.trim(),scope:row.scope,reviewer,at:new Date().toISOString()}}})
  setView('')
 }
 function task(c:Candidate52){
  if(!l||readOnly||l.permitTasks?.length===12)return
  const v:PermitTask={authority:c.authority,document:c.docs[0]||'İzin belgesi',assignee:'',due:'',reference:'',validUntil:'',scope:l.gtip,state:'missing',meta52:{candidateIds:[c.id]}}
  patch(l.id,{permitTasks:[...(l.permitTasks||[]),v]});setView('tasks')
 }
 function updateTask(i:number,change:Partial<PermitTask>,meta?:Partial<PermitMeta52>){
  if(!l||readOnly)return
  patch(l.id,{permitTasks:(l.permitTasks||[]).map((t,j)=>{
   if(j!==i)return t
   const next:PermitTask={...t,...change,state:change.state??(t.state==='verified'?'added':t.state),meta52:{...t.meta52,...meta,verifiedScope:undefined}}
   if(next.state==='verified')next.meta52={...next.meta52,verifiedScope:taskScope52(header,l,next,docs,hashes,reviewer)}
   return next
  })})
 }
 function report(){
  const text=['TarifePro V52 · '+(approved?'İç onaylı':'İç inceleme taslağı'),new Date().toLocaleString('tr-TR',{timeZone:'Asia/Famagusta'}),'Tescil '+(header.declarationRegistrationDate||'eksik'),'Kalem '+lines.length+' · V52 engel '+result.blocks.length+' · İnceleme '+result.review.length,'Genel onay engelleri: '+blocks.length,'GBS hazırlık eksikleri: '+gbsIssues.length,'Sonuçlar mevzuat ve izin kapsamının insan tarafından doğrulanmasını gerektirir.','',...result.results.flatMap(r=>['Kalem '+r.line.lineNo+' · '+r.line.gtip+' · '+r.level,...r.candidates.map(c=>c.title+' · '+reviewState52(c,r.line,r.scope,reviewer)+' · '+(r.line.review52?.[c.id]?.reason||'')+' · '+(r.line.review52?.[c.id]?.source||c.source)),...r.issues.map(i=>i.label)]),'',...result.issues.filter(i=>!i.lineId).map(i=>i.label),...blocks,...gbsIssues].join('\n')
  downloadTextFile('TarifePro-V52-kontrol-raporu.txt',text,'text/plain;charset=utf-8')
 }
 return <section id="preflight52" className="space-y-4 rounded-xl border border-teal-500 bg-white p-4 text-sm text-slate-900 dark:bg-slate-900 dark:text-white">
 <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="text-lg font-bold">V52 · Akıllı beyan ve ön izin merkezi</h2><p>Kalem düzeyinde kapsam kontrolü, belge kanıtı ve insan onayı.</p></div><button disabled={!lines.length} className={button} onClick={report}>Kontrol raporu indir</button></div>
 <div className="grid gap-2 sm:grid-cols-4">{[['Kalem',lines.length],['V52 engeli',result.blocks.length],['İnceleme uyarısı',result.review.length],['GBS alan eksikleri',gbsIssues.length]].map(([label,n])=><div className="rounded-lg bg-slate-100 p-3 text-slate-900" key={label}><p>{label}</p><strong className="text-2xl">{n}</strong></div>)}</div>
 <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>jump('beyan-evrak-klasoru')}>Belge klasörü</button><button className={button} onClick={()=>jump('approval')}>Son kontrol ve onay</button><button className={button} onClick={()=>jump('gbs43')}>GBS hazırlığı</button></div>
 <details className="rounded border p-3"><summary className="cursor-pointer font-semibold">Belge tutarlılığı · {result.issues.filter(i=>i.module==='docs').length} bulgu</summary>{result.issues.filter(i=>i.module==='docs').map(i=><p key={i.id} className="border-b py-2">{i.severity==='block'?'Engel':'Elle inceleme'} · {i.label}</p>)}<p>Okunamayan alanlar belgeyle elle kontrol edilir; OCR sonucu kesin kanıt sayılmaz.</p></details>
 {gbsIssues.length>0&&<details className="rounded border p-3"><summary className="cursor-pointer font-semibold">GBS alan kontrolü · {gbsIssues.length} eksik</summary>{gbsIssues.map((s,i)=><p key={i}>{s}</p>)}</details>}<p className="text-xs">GBS taslağı canlı GBS şeması değildir; ülke ve belge kodlarının nihai eşlemesi GBS ekranında yapılır. İzin belgesi kodu tahmin edilmez.</p>
 {!lines.length?<p>Belge ayrıştırarak veya elle beyan kalemi oluşturarak başlayın.</p>:<>
 <div className="grid gap-2 sm:grid-cols-2"><label>Risk filtresi<select className={box} value={filter} onChange={e=>{setFilter(e.target.value);setView('');querySet(false)}}><option value="">Tüm kalemler</option>{['Engel','İnceleme','Kontrol tamamlandı'].map(x=><option key={x}>{x}</option>)}</select></label><label>Kalem<select className={box} value={l?.id||''} onChange={e=>{choose(e.target.value);setView('');querySet(false)}}>{displayed.map(r=><option key={r.line.id} value={r.line.id}>{r.line.lineNo} · {r.line.gtip||'GTİP yok'} · {r.line.rawDescription} · {r.level}</option>)}</select></label></div>
 {!row||!l?<p>Bu filtrede kalem yok.</p>:<>
 <div className="rounded border p-3"><div className="flex flex-wrap justify-between gap-2"><strong>{l.lineNo}. {l.rawDescription||'Ürün tanımı eksik'}</strong><strong>{row.level}</strong></div><p>{l.gtip||'GTİP seçilmedi'} · {l.originCountryOverride||header.originCountry||'Menşe eksik'} · {l.quantity} {l.unit}</p><p>{l.decision?.rationale?'Karar: '+l.decision.rationale:'GTİP kararı bekleniyor'}</p>
 {row.issues.map(i=><p key={i.id} className={i.severity==='block'?'text-amber-800 dark:text-amber-300':''}>{i.label}</p>)}
 <button className={button} onClick={()=>querySet(!query)}>{query?'GTİP adaylarını gizle':'Gerekçeli GTİP adaylarını getir'}</button> <button className={button} onClick={()=>jump('declaration-line-'+l.id)}>Kalemi düzenle</button>
 {query&&<div className="space-y-2 pt-2"><p>Fatura HS ve ürün tanımından katalog adayları. Sıralama hukuki bağlayıcılık veya doğruluk yüzdesi değildir.</p>{link('Gümrük resmî kaynağı',sites['Gümrük ve Rüsumat Dairesi'])}
 {suggestions.map(s=>{const entry=datedRows.get(s.item.rawCode+'|'+(l.originRegimeOverride||header.originRegime));return <div key={s.item.rawCode} className="flex flex-wrap items-center justify-between gap-2 border-b py-2"><span><b>{s.item.gtip}</b> · {s.item.description}<small className="block">{s.reason}</small>{entry?link('Tarihli cetvel · '+entry.edition.name,entry.row.source||entry.edition.source):<small className="block">Tarihli resmî cetvel eşleşmesi yok · elle doğrulayın</small>}</span><button className={button} disabled={readOnly} onClick={()=>onSuggest(l.id,s.item.rawCode)}>Aday olarak kaydet</button></div>})}{!suggestions.length&&<p>GTİP adayı bulunamadı; teknik bilgileri tamamlayın.</p>}</div>}</div>
 <details className="rounded border p-3"><summary className="cursor-pointer font-semibold">Kurum araştırma adayları · {row.authorities.length}</summary>{row.authorities.map(a=><div className="border-b py-2" key={a.name}><b>{a.name}</b><p>{a.values[4]||'Telefon eksik'} · {a.values[5]||'E-posta eksik'}</p>{a.values[11]&&link('Başvuru',a.values[11])}{a.source&&link('Kurum kaynağı',a.source)}{a.guides.map(g=><span key={g.url}>{link(g.title,g.url)}</span>)}</div>)}</details>
 <div className="space-y-2"><h3 className="font-semibold">Ürün ve menşe izin kontrol listesi</h3><p>Her aday için kapsamı inceleyin. Sonuç ve resmî dayanağı kaydedin. Ürün, menşe, miktar, belge veya tescil tarihi değişirse önceki teyit geçersiz olur.</p>{row.candidates.map(c=>{
 const state=reviewState52(c,l,row.scope,reviewer)
 return <article key={c.id} className="space-y-1 rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><strong>{c.title}</strong><span>{({pending:'Bekliyor',clear:'Kapsam incelendi / izin gerekmiyor',permit:'İzin gerekiyor',blocked:'Çözülmemiş kısıt'} as Record<string,string>)[state]}</span></div>
 <p>{c.authority} · {c.detail}</p>{link('Mevzuat dayanağı',c.source)}{c.kind==='origin'&&<>{link('Türkiye cetveli',law+'#page=24')}{link('Üçüncü ülkeler cetveli',law+'#page=23')}</>}
 <details><summary>Belge adayları · {c.docs.length}</summary>{c.docs.map(d=><p key={d}>{d}</p>)}</details>
 <button disabled={readOnly} className={button} onClick={()=>edit(c)}>Kapsamı incele</button> <button disabled={readOnly||(l.permitTasks?.length||0)>=12} className={button} onClick={()=>task(c)}>İzin görevi ekle</button>
 {candidate?.id===c.id&&view==='review'&&<div className="my-2 space-y-2 rounded bg-slate-100 p-3 text-slate-900"><label>Sonuç<select className={box} value={outcome} onChange={e=>setOutcome(e.target.value as Review52['outcome'])}><option value="clear">Kapsamı inceledim; izin gerekmiyor</option><option value="permit">İzin / belgeli istisna gerekiyor</option><option value="blocked">Yasak veya çözülmemiş kısıt</option></select></label><label>Gerekçe / madde / istisna<textarea rows={3} className={box} value={reason} maxLength={1200} onChange={e=>setReason(e.target.value)}/></label><label>İncelenen resmî kaynak URL<input className={box} value={source} maxLength={500} onChange={e=>setSource(e.target.value)}/></label><p>İnceleyen: {reviewer||'İnceleyen kullanıcı eksik'}</p><button className={button} disabled={readOnly||!reviewer.trim()||reason.trim().length<8||!source52(source)} onClick={save}>Teyidi kaydet</button> <button className={button} onClick={()=>setView('')}>Vazgeç</button></div>}
 </article>})}</div>
 <details className="rounded border p-3" open={view==='tasks'||undefined}><summary className="cursor-pointer font-semibold">İzin belgesi, geçerlilik ve miktar · {l.permitTasks?.length||0} görev</summary>
 <p>Belgeyi permit/izin kategorisinde yükleyip ilişkilendirin. Aynı yetkili kurum ve izin referansı için beyan içindeki tüm miktarlar toplanır. Beyan dışındaki kullanım ayrıca kurumdan teyit edilmelidir.</p>
 {(l.permitTasks||[]).map((t,i)=>{const m=t.meta52||{};return <fieldset disabled={readOnly} key={i} className="my-2 grid gap-2 rounded border p-3 sm:grid-cols-2">
 <legend>{i+1}. {t.document||'İzin görevi'}</legend>
 <div className="sm:col-span-2"><p>Bağlı adaylar (aynı izin birden fazla kapsamı karşılayabilir)</p>{row.candidates.map(c=>{const ids=[...new Set([...(m.candidateIds||[]),...(m.candidateId?[m.candidateId]:[])])];return <label key={c.id} className="block"><input type="checkbox" checked={ids.includes(c.id)} onChange={e=>updateTask(i,{}, {candidateId:undefined,candidateIds:e.target.checked?[...ids,c.id]:ids.filter(id=>id!==c.id)})}/> {c.title}</label>})}</div>
 {(['authority','document','reference','scope'] as const).map((k,j)=><label key={k}>{['Kurum','Belge adı','İzin referansı','GTİP kapsamı (2–12 hane)'][j]}<input className={box} maxLength={160} value={t[k]} onChange={e=>updateTask(i,{[k]:e.target.value})}/></label>)}
 <label>İlgili izin dosyası<select className={box} value={m.documentId||''} onChange={e=>updateTask(i,{}, {documentId:e.target.value||undefined})}><option value="">Belge seçin</option>{docs.filter(d=>d.category==='permit'&&!d.categoryUnconfirmed).map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
 <label>Düzenleme tarihi<input className={box} type="date" value={m.issuedOn||''} onChange={e=>updateTask(i,{}, {issuedOn:e.target.value})}/></label>
 <label>Geçerlilik sonu<input className={box} disabled={!!m.noExpiry} type="date" value={t.validUntil} onChange={e=>updateTask(i,{validUntil:e.target.value})}/></label>
 <label><input type="checkbox" checked={!!m.noExpiry} onChange={e=>updateTask(i,e.target.checked?{validUntil:''}:{},{noExpiry:e.target.checked})}/> Belge dayanağına göre süre sınırı yok</label>
 <label>İzin toplam miktarı<input className={box} disabled={!!m.noLimit} type="number" min="0" step="any" value={m.quantityLimit??''} onChange={e=>updateTask(i,{}, {quantityLimit:e.target.value===''?undefined:Number(e.target.value)})}/></label>
 <label>İzin miktar birimi<input className={box} disabled={!!m.noLimit} value={m.quantityUnit||''} onChange={e=>updateTask(i,{}, {quantityUnit:e.target.value})}/></label>
 <label><input type="checkbox" checked={!!m.noLimit} onChange={e=>updateTask(i,{}, {noLimit:e.target.checked,quantityLimit:e.target.checked?undefined:m.quantityLimit})}/> Belge dayanağına göre miktar sınırı yok</label>
 <label className="sm:col-span-2">Belge kapsamı, süre ve miktar dayanağı<textarea className={box} value={m.basis||''} maxLength={800} onChange={e=>updateTask(i,{}, {basis:e.target.value})}/></label>
 <label>Durum<select className={box} value={t.state} onChange={e=>updateTask(i,{state:e.target.value as PermitTask['state']})}><option value="missing">Eksik</option><option value="added">Eklendi</option><option value="verified">Belgeyi teyit ettim</option></select></label>
 <button className={button} onClick={()=>patch(l.id,{permitTasks:l.permitTasks?.filter((_,j)=>i!==j)})}>Görevi kaldır</button>
 </fieldset>})}</details>
 </>}</>}
 </section>
}
