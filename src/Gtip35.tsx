import {LawEvidence762,RateMatrix762} from './Law762'
import {summarizeLaw762,rateMatrix762,type LawSummary762} from './utils/law762'
import {differences,decisionState} from './utils/review36'
import {useState,useEffect,useMemo} from 'react'
import type {TariffItem as Item,OriginRegime} from './types/tariff'
import {TGTC_CHAPTERS,TGTC_SECTIONS} from './data/tgtcSections'
import {getItemAuthorities} from './utils/kktcTariffRules'
import {detectStatutoryItemExemptions} from './data/kktcExemptions'
import {TariffSearchEngine} from './utils/searchEngine'
import {type Edition,resolvedEditionRows,officialSource} from './utils/tariffEdition'
import {history29} from './utils/expert29'
import {type Law,covers} from './utils/law31'
import {entries,role,records} from './utils/cloud'
import {aiRequest} from './utils/aiRequest'
import {technical,dictionary,guide,paths,casOk,codeRelation} from './utils/gtip35'
const box='block min-w-0 w-full rounded-lg border bg-white p-2 text-slate-900'
const btn='rounded-lg border px-3 py-2 disabled:opacity-50'
const card='min-w-0 space-y-3 rounded-xl border p-4'
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia'}).format(new Date())
const regimes={third_country:'Üçüncü ülke',tr_origin:'Türkiye',eu_eur1:'AB',sta_origin:'STA'}
const links={'Türkiye BTB':'https://uygulama.gtb.gov.tr/BTBBasvuru/BtbWebArama','AB EBTI':'https://ec.europa.eu/taxation_customs/dds2/ebti/ebti_consultation.jsp?Lang=en','ABD CROSS':'https://rulings.cbp.gov/','WCO':'https://www.wcotradetools.org/'}
const blank={region:'KKTC',number:'',date:'',until:'',status:'İncelenecek',source:'',product:'',text:'',other:'',reason:'',previous:'',translation:''}
type Decision=typeof blank & {id:string,code:string}
function read(key:string,fallback:any){try{return JSON.parse(records.getItem(key)||'null')??fallback}catch{return fallback}}
export function Gtip35({items,editions,selected,select,calc,open,expert,transfer}:{transfer:(v:string)=>void,items:Item[],editions:Edition[],selected:Item|null,select:(i:Item)=>void,calc:(i:Item)=>void,open:(v:string)=>void,expert:()=>void}){
 const [q,search]=useState(''),[sec,section]=useState(''),[ch,chapter]=useState(''),[hd,heading]=useState(''),[tab,go]=useState(0)
 const [date,when]=useState(today()),[regime,setRegime]=useState<OriginRegime>('third_country')
 const [lawSummaries,setLawSummaries]=useState<LawSummary762[]>([]),[laws,load]=useState<Law[]>([]),[notice,note]=useState('Arşiv okunuyor…')
 const [kind,choose]=useState<keyof typeof paths>('Komple eşya'),[answers,fill]=useState(['','','']),[product,name]=useState(''),[rule,apply]=useState(0)
 const [data,save]=useState<Decision[]>(()=>read('decisions35',[])),[form,set]=useState(blank),[msg,tell]=useState(''),[busy,wait]=useState(false)
 const engine=useMemo(()=>new TariffSearchEngine(items),[items])
 const hits=useMemo(()=>{const list=q.trim()?engine.search(technical(q)).results.map(r=>r.item):items
 return list.filter(i=>(!sec||i.sectionId===sec)&&(!ch||i.chapterCode===ch)&&(!hd||i.headingCode===hd))},[q,sec,ch,hd,items,engine])
 const table=useMemo(()=>resolvedEditionRows(editions,date),[editions,date])
 useEffect(()=>{let live=true
 async function get(){
 const docs:Law[]=[];let errors=0
 for(const entry of entries.filter(e=>e.slot.startsWith('report-law-'))){
 if(!live)return
 try{const r=await fetch('/api/cases?slot='+encodeURIComponent(entry.slot));if(!r.ok)throw Error()
 const d:Law=await r.json();if(officialSource(d.url)&&Array.isArray(d.pages)&&Array.isArray(d.codes))docs.push(d)
 }catch{errors++}
 }
 if(live){setLawSummaries(summarizeLaw762(docs));load(docs.filter(d=>!d.pending&&d.reviewed).map(d=>({...d,pages:[],pdf:undefined})));note(errors?errors+' belgeye erişilemedi.':'')}
 }
 void get();return()=>{live=false}},[])
 const i=items.find(x=>x.rawCode===selected?.rawCode)||selected||items[0]
 if(!i)return <p>Cetvel yükleniyor…</p>
 const code=i.rawCode,t=i.taxes,chapterInfo=TGTC_CHAPTERS.find(x=>x.code===i.chapterCode)
 const dated=table.get(code+'|'+regime),history=history29(editions,code)
 const related=date?laws.filter(d=>covers(d,code,date)):[]
 const agencies=getItemAuthorities(i),exempt=detectStatutoryItemExemptions(code,i.chapterCode,i.headingCode,i.description.toLowerCase(),t)
 const refs=read('refs30',[]).filter((x:any)=>{try{return JSON.parse(x.key)[0]===code}catch{return false}})
 const saved=read('expert29',[]).filter((x:any)=>x.code===code)
 const prior=Object.entries(read('tp24history',{})).filter(([,v])=>v===code)
 const decisions=data.filter(d=>d.code===code||d.previous===code||d.code.startsWith(code.slice(0,6)))
 const heads=new Map(items.filter(x=>x.chapterCode===ch).map(x=>[x.headingCode,x.headingTitle]))
 const rates={gv:({third_country:t.gvThirdCountry,tr_origin:t.gvTR,eu_eur1:t.gvEU,sta_origin:t.gvSTA})[regime],kdv:t.kdv,fif:t.fif,gtsf:t.gtsf,bandrol:t.bandrol,stopaj:t.stopaj,rihtim:t.rihtim}
 const changes=dated?differences(dated.row,rates):[]
 const exact=decisions.filter(d=>d.code===code)
 const usable=exact.filter(d=>decisionState(d,date)==='Kontrol edildi')
 const issues:[number,string][]=[]
 if(!date)issues.push([1,'İnceleme tarihini seçin.'])
 if(!dated)issues.push([1,'Bu tarih ve menşe için onaylı satır bulunamadı.'])
 for(const change of changes)issues.push([1,change])
 if(dated?.row.rules.length)issues.push([1,'Özel vergi kurallarını ayrıca inceleyin.'])
 if(notice)issues.push([2,notice])
 if(!related.length)issues.push([2,'Mevzuat eşleşmesi yok. Kapsamı ayrıca doğrulayın.'])
 if(agencies.length)issues.push([2,agencies.length+' kurum için izin durumunu kontrol edin.'])
 if(!product.trim())issues.push([3,'Ürün adını girin.'])
 answers.forEach((v,j)=>{if(!v.trim())issues.push([3,paths[kind][j]+' bilgisini tamamlayın.'])})
 if(kind==='Kimyasal'&&answers[0]&&!casOk(answers[0]))issues.push([3,'CAS numarasını düzeltin.'])
 if(!usable.length)issues.push([4,'Tam kodla eşleşen, tarih aralığında kontrol edilmiş karar yok.'])
 const report=[i.gtip+' · '+i.description,date+' · '+regimes[regime],product+' · '+kind,...answers.map((a,j)=>paths[kind][j]+' · '+(a||'Eksik')),
 dated?'Cetvel · '+dated.edition.name+' · '+(dated.row.source||dated.edition.source):'',
 ...related.map(d=>'Mevzuat adayı · '+d.title+' · '+d.url),
 ...exact.map(d=>d.number+' · '+d.product+' · '+decisionState(d,date)+' · '+d.source),
 'İncelenecek konular',...issues.map(x=>'• '+x[1]),'Manuel kontrol gerekir.'].filter(Boolean).join('\n')
 function reset(){section('');chapter('');heading('')}
 function pick(x:Item){if(form!==blank&&!confirm('Kaydedilmemiş karar alanları temizlensin mi?'))return;select(x);set(blank);tell('');go(0)}
 function persist(rows:Decision[]){try{records.setItem('decisions35',JSON.stringify(rows));save(rows);set(blank);tell('Karar cihazda kaydedildi. Eşitleme durumunu üst çubuktan kontrol edin.')}catch{tell('Kayıt başarısız.')}}
 async function translate(){
 if(!confirm('Yalnızca karar metni çeviri için Google Gemini’ye gönderilsin mi?'))return
 wait(true)
 try{const r=await aiRequest('/api/ai/translate-ruling',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:form.text,allowGeminiTransfer:true})});const v=await r.json()
 if(!r.ok||!v.text)tell(v.error||'Çeviri alınamadı.');else set({...form,translation:v.text})}catch{tell('Çeviri bağlantısı kurulamadı.')}finally{wait(false)}
 }
 return <div className="mx-auto max-w-7xl space-y-4 p-4 text-sm">
 <header className="rounded-2xl bg-slate-900 p-5 text-white"><h1 className="text-2xl font-bold">GTİP 360°</h1><p>Tarife ağacı · Ürün incelemesi · Karar arşivi</p></header>
 <div className="grid gap-4 lg:grid-cols-[310px_minmax(0,1fr)]"><aside className={card}>
 <input className={box} placeholder="GTİP / ürün / English" value={q} onChange={e=>search(e.target.value)}/>
 {technical(q)!==q.toLowerCase()&&<p>Aranan ifade · {technical(q)}</p>}
 <select aria-label="Bölüm" className={box} value={sec} onChange={e=>{section(e.target.value);chapter('');heading('')}}><option value="">Bütün bölümler</option>{TGTC_SECTIONS.map(s=><option key={s.id} value={s.id}>{s.id} · {s.title}</option>)}</select>
 <select aria-label="Fasıl" className={box} value={ch} onChange={e=>{chapter(e.target.value);heading('')}}><option value="">Tüm fasıllar</option>{TGTC_CHAPTERS.filter(c=>!sec||c.sectionId===sec).map(c=><option key={c.code} value={c.code}>{c.code} · {c.title}</option>)}</select>
 <select aria-label="Pozisyon" className={box} value={hd} disabled={!ch} onChange={e=>heading(e.target.value)}><option value="">Tüm pozisyonlar</option>{[...heads].map(([k,v])=><option key={k} value={k}>{k} · {v}</option>)}</select>
 <button className={btn} onClick={()=>{reset();search('')}}>Filtreleri temizle</button>
 <p>{hits.length} sonuç · ilk 60 kayıt</p>
 <div className="max-h-64 overflow-auto lg:max-h-[55vh]">{hits.slice(0,60).map(x=><button disabled={busy} key={x.rawCode} className={'block w-full border-t p-2 text-left '+(code===x.rawCode?'bg-teal-100 text-teal-950':'')} onClick={()=>pick(x)}><b>{x.gtip}</b><br/>{x.description}</button>)}</div>
 <details><summary>İngilizce – Türkçe sözlük</summary>{Object.entries(dictionary).map(([k,v])=><button className="block text-left underline" key={k} onClick={()=>{reset();search(k)}}>{k} · {v}</button>)}</details></aside>
 <section className={card+' break-words'}>
 <p>Bölüm {i.sectionId} / Fasıl {i.chapterCode} / {i.headingCode} / HS {code.slice(0,6)}</p>
 <h2 className="text-xl font-bold">{i.gtip} · {i.description}</h2>
 <div className="grid gap-2 sm:grid-cols-2"><label>İnceleme tarihi<input className={box} type="date" value={date} onChange={e=>when(e.target.value)}/></label><label>Menşe rejimi<select className={box} value={regime} onChange={e=>setRegime(e.target.value as OriginRegime)}>{Object.entries(regimes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
 <nav className="flex flex-wrap gap-2">{['Kapsam','Vergi ve menşe','Mevzuat ve izin','Sınıflandırma','Kararlar','Kıymet ve geçmiş','Beyan ön kontrolü'].map((s,n)=><button key={s} className={btn+(tab===n?' bg-teal-800 text-white':'')} onClick={()=>go(n)}>{s}</button>)}</nav>
 {tab===6&&<>
 <h3 className="font-bold text-lg">Beyan ön kontrolü · {issues.length} inceleme konusu</h3>
 <p>Her satır ilgili sekmeyi açar. Uyarılar tavsiye niteliğindedir. Kararların ürüne uygunluğunu ayrıca doğrulayın.</p>
 {issues.map(([n,v],j)=><button key={j} className="block w-full rounded-lg bg-amber-50 p-3 text-left text-amber-950" onClick={()=>go(n)}>{v} →</button>)}
 <details><summary>Kaynaklar ve inceleme notu</summary><p className="whitespace-pre-wrap break-words">{report}</p></details>
 <button disabled={busy||!date} className={btn+' bg-teal-800 text-white'} onClick={()=>{if(form===blank||confirm('Kaydedilmemiş karar alanları temizlensin mi?'))transfer(report)}}>Notu beyan ekranında göster</button>
 <p>Önceki geçici notun yerini alır. Beyan kalemleri değişmez.</p>
 </>}
 {tab===0&&<>
 <h3 className="font-bold">{chapterInfo?.title} · {i.headingTitle}</h3><p>Ölçü birimi · {i.unit||'Belirtilmemiş'}</p>
 <p>Fasıl rehberi · {chapterInfo?.notes||'Kayıt yok'}</p>
 <p>Arama terimleri · {i.keywords?.join(', ')}</p>
 <div className="grid grid-cols-2 gap-2">{[dated?'Onaylı tarihli satır':'Tarihli satır yok',related.length+' mevzuat adayı',agencies.length+' kurum',decisions.length+' ilişkili karar'].map(v=><div key={v} className="rounded-lg bg-slate-100 p-3 text-slate-900">{v}</div>)}</div>
 <p>İstisnalar · {dated?.row.exceptions||'Tarihli istisna bilgisi yok. Kapsamı kaynaktan doğrulayın.'}</p>
 {dated?.row.notes.map((n,j)=><p key={j}>{n.level} · {n.reference} · {n.text}</p>)}
 <button className={btn} onClick={()=>open(i.gtip)}>Cetvelde aç</button></>}
 {tab===1&&<><details className="rounded border p-3"><summary className="font-bold">Vergi, fon, ölçü ve matrah matrisi</summary><RateMatrix762 matrix={rateMatrix762(editions,date,code,regime,table)}/></details><p>{i.originNotes}</p><table className="w-full text-left"><thead><tr><th>Vergi</th><th>Katalog %</th><th>Tarihli %</th></tr></thead><tbody>{Object.entries(rates).map(([k,v])=><tr className="border-t" key={k}><td>{k.toUpperCase()}</td><td>{v}</td><td>{dated?.row.rates[k as keyof typeof rates]??'—'}</td></tr>)}</tbody></table>
 <p>Katalog değerleri tahmini olabilir. Çizgi eksik oranı gösterir.</p>
 {dated&&<p>{dated.edition.name} · {dated.edition.from} – {dated.edition.until} · {dated.row.source||dated.edition.source}</p>}
 {dated?.row.rules.map((r,j)=><p key={j}>{r.tax} · %{r.percent} · {r.fixed} TL / {r.unit} · Asgari {r.minimum} · Eşik {r.threshold} · {r.source}</p>)}
 <h3 className="font-bold">Muafiyet kontrolü</h3>{!exempt.length&&<p>Katalogda öneri yok.</p>}{exempt.map((e,j)=><p key={j}>{e.tax} · {e.articleCode} · {e.title} · {e.note}</p>)}
 <button className={btn} onClick={()=>calc(i)}>Katalogla ön hesap aç</button><p>Tarih ve menşe seçimini hesap ekranında tekrar kontrol edin.</p></>}
 {tab===2&&<><details className="rounded border p-3" open><summary className="font-bold">Madde zinciri ve kaynak kanıtı</summary><LawEvidence762 summaries={lawSummaries} date={date} code={code}/></details><p>{notice} Kod ve tarih eşleşmesi ön inceleme içindir. Kayıt yokluğu izin veya yasak bulunmadığını göstermez.</p>
 {related.map(d=><p key={d.id}><a className="underline" target="_blank" rel="noreferrer" href={d.url}>{d.title}</a> · {d.from} · {d.origin} · {d.procedure} · {d.agency}</p>)}
 {agencies.map(x=><p key={x.id}>{x.ministry} · {x.department} · {x.permitStage}</p>)}
 {i.controls.map((v,j)=><p key={j}>{v.type} · {v.summary} · {v.reference}</p>)}</>}
 {tab===3&&<>
 <label>Ürün veya ticari isim<input className={box} value={product} onChange={e=>name(e.target.value)}/></label>
 <label>Sunum biçimi<select className={box} value={kind} onChange={e=>{choose(e.target.value as keyof typeof paths);fill(['','',''])}}>{Object.keys(paths).map(x=><option key={x}>{x}</option>)}</select></label>
 {paths[kind].map((question,j)=><label className="block" key={j}>{question}<input className={box} value={answers[j]} onChange={e=>fill(answers.map((v,n)=>n===j?e.target.value:v))}/></label>)}
 {kind==='Kimyasal'&&answers[0]&&<p>{casOk(answers[0])?<a className="underline" target="_blank" rel="noreferrer" href={'https://commonchemistry.cas.org/detail?cas_rn='+answers[0]}>CAS biçimi geçerli · Maddeyi araştır ↗</a>:'CAS kontrol basamağını doğrulayın.'}</p>}
 <button className={btn} disabled={!product.trim()} onClick={()=>{reset();search([product,...answers.slice(kind==='Kimyasal'?1:0)].join(' ').trim())}}>Adayları solda listele</button>
 <button className={btn} onClick={expert}>Fotoğraf, katalog, marka ve barkod araştırması</button>
 <details open><summary>Genel yorum kuralları · İnceleme soruları</summary>{guide.map((s,j)=><button key={j} className={'block w-full rounded p-2 text-left '+(j===rule?'bg-teal-100 text-teal-950':'')} onClick={()=>apply(j)}>GİK {j+1} · {s}</button>)}</details>
 <p>Kanıt durumu · {answers.filter(v=>v.trim()).length}/3 özellik · {dated?'Tarihli satır var':'Tarihli satır eksik'} · {related.length} mevzuat bağlantısı · {prior.length} geçmiş ürün</p>
 <button className={btn} onClick={()=>{set({...form,product,reason:[form.reason,'GİK '+(rule+1)+' · '+kind,...answers.map((v,j)=>paths[kind][j]+' · '+(v||'Eksik'))].filter(Boolean).join('\n')});go(4)}}>Gerekçe taslağını karara taşı</button></>}
 {tab===4&&<>
 <p>Yabancı kararlar araştırma içindir. Geçerlilik ve iptal durumunu kaynağından kontrol ederek kaydedin.</p>
 <div className="flex flex-wrap gap-2">{Object.entries(links).map(([k,v])=><a className={btn} target="_blank" rel="noreferrer" href={v} key={k}>{k} ↗</a>)}</div>
 <fieldset disabled={busy||role==='reader'} className="grid gap-2 sm:grid-cols-2">
 <label>Kaynak<select className={box} value={form.region} onChange={e=>set({...form,region:e.target.value})}>{['KKTC',...Object.keys(links),'Diğer'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Durum<select className={box} value={form.status} onChange={e=>set({...form,status:e.target.value})}>{['İncelenecek','Kontrol edildi','İptal'].map(x=><option key={x}>{x}</option>)}</select></label>
 {Object.entries({number:'Karar numarası',product:'Ürün adı',source:'Kaynak / belge no',date:'Karar tarihi',until:'Son geçerlilik günü',other:'Karardaki HS kodu',previous:'Önceki 12 haneli GTİP'}).map(([k,v])=><label key={k}>{v}<input type={['date','until'].includes(k)?'date':'text'} className={box} value={form[k as keyof typeof blank]} onChange={e=>set({...form,[k]:e.target.value})}/></label>)}
 {form.other&&<p>{codeRelation(code,form.other)}</p>}
 {Object.entries({text:'Karar metni',translation:'Türkçe çeviri · kontrol edin',reason:'Gerekçe ve kanıtlar'}).map(([k,v])=><label className="sm:col-span-2" key={k}>{v}<textarea className={box} rows={3} maxLength={12000} value={form[k as keyof typeof blank]} onChange={e=>set({...form,[k]:e.target.value,...(k==='text'?{translation:''}:{})})}/></label>)}
 <button className={btn} disabled={!form.text.trim()} onClick={translate}>Gemini ile Türkçeye çevir</button>
 <button className={btn} disabled={!form.number.trim()||!form.product.trim()||!form.source.trim()||!form.date||!!form.until&&form.until<form.date||!!form.previous&&!/^\d{12}$/.test(form.previous.replace(/[. ]/g,''))} onClick={()=>persist([{...form,previous:form.previous.replace(/[. ]/g,''),id:crypto.randomUUID(),code},...data.filter(x=>!(x.code===code&&x.number===form.number&&x.region===form.region))])}>Kaydet / aynı numarayı güncelle</button></fieldset>
 <p role="status">{msg}</p>
 {decisions.map(d=><details className="border-t py-2" key={d.id}><summary>{d.region} · {d.number} · {d.product} · {decisionState(d,date)} · {d.code}</summary>
 <p>{d.date} – {d.until} · {d.source} · {d.other}</p>
 {data.some(x=>x.id!==d.id&&x.product.trim().toLocaleLowerCase('tr')===d.product.trim().toLocaleLowerCase('tr')&&(x.other||x.code).replace(/\D/g,'').slice(0,6)!==(d.other||d.code).replace(/\D/g,'').slice(0,6))&&<p>Benzer adla farklı HS kodu kayıtlı. Kararları inceleyin.</p>}
 <p className="whitespace-pre-wrap">{[d.reason,d.text,d.translation].join('\n')}</p>
 {d.code===code&&<button className={btn} disabled={busy} onClick={()=>{const {id,code,...fields}=d;set(fields)}}>Düzenle</button>}</details>)}</>}
 {tab===5&&<>
 <h3 className="font-bold">Tarihli cetveller · {history.length}</h3>
 {history.map(({e,r},j)=><p key={j}>{e.from} – {e.until} · {e.name} · {regimes[r.regime]} · {r.description} · {e.source}</p>)}
 {decisions.filter(x=>x.previous).map(d=><p key={d.id}>{d.previous} → {d.code} · {d.source} · {d.status}</p>)}
 <h3 className="font-bold">Emsal kayıtları · {refs.length}</h3>
 {refs.map((x:any,j:number)=>{const [,origin,unit,currency,term]=JSON.parse(x.key);return <p key={j}>{x.product} · {origin} · {term} · {x.price} {currency}/{unit} · {x.date} · {x.source}</p>})}
 <h3 className="font-bold">Firma ürünleri · {saved.length} · Onay geçmişi · {prior.length}</h3>
 {saved.map((x:any,j:number)=><p key={j}>{x.firm} · {x.product} · {x.brand} · {x.reference}</p>)}
 {prior.map(([k])=><p key={k}>{readKey(k)}</p>)}</>}
 </section></div></div>
}
function readKey(k:string){try{return JSON.parse(k).slice(1).join(' · ')}catch{return ''}}
