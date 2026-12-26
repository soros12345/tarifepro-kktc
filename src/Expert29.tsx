import {Study45} from "./Study45"
import {useMemo,useState} from 'react'
import {records,role} from './utils/cloud'
import {TariffSearchEngine} from './utils/searchEngine'
import {history29,questions,validGTIN} from './utils/expert29'
import {TGTC_CHAPTERS} from './data/tgtcSections'
import {aiRequest} from './utils/aiRequest'
import {extract} from './Law27'
import {readAndOptimizeDocumentFile} from './components/DocumentParserPanel'
import type {TariffItem as Item,DeclarationDocumentFile as Doc} from './types/tariff'
import type {Edition} from './utils/tariffEdition'
const field='min-w-0 w-full rounded-lg border bg-transparent p-2'
const btn='rounded-lg border px-3 py-2 hover:border-teal-600 disabled:opacity-50'
const card='min-w-0 space-y-3 rounded-xl border border-slate-300 p-4'
const initial={firm:'',product:'',brand:'',barcode:'',material:'',usage:'',kind:'',reference:''}
type Product=typeof initial & {code:string,date:string}
export function Expert29({items,editions,open,calc,rulings}:{items:Item[],editions:Edition[],open:(v:string)=>void,calc:(i:Item)=>void,rulings:()=>void}){
 const [form,set]=useState(initial),[query,search]=useState(''),[chosen,choose]=useState<Item[]>([])
 const [library,save]=useState<Product[]>(()=>JSON.parse(records.getItem('expert29')||'[]'))
 const [msg,note]=useState(''),[busy,wait]=useState(false),[photo,image]=useState<File>(),[rows,show]=useState<Awaited<ReturnType<typeof extract>>>([]),[filter,find]=useState('')
 const engine=useMemo(()=>new TariffSearchEngine(items),[items])
 const hits=useMemo(()=>query?engine.search(query).results.slice(0,16):[],[engine,query])
 const {product,firm,barcode,brand,kind,usage,material,reference}=form
 function loadProduct(x:Product){
 const {code,date,...fields}=x
 set(fields);search(code);const i=items.find(i=>i.rawCode===code);if(i)add(i)
 note(i?'Kayıtlı öneri açıldı.':'Kayıtlı kod güncel cetvelde bulunamadı.')
 }
 const valid=validGTIN(barcode)
 const matches=library.filter(x=>(!barcode||x.barcode===barcode)&&x.firm.toLocaleLowerCase('tr').includes(firm.toLocaleLowerCase('tr'))&&x.brand.toLocaleLowerCase('tr').includes(brand.toLocaleLowerCase('tr')))
 function add(i:Item){choose(a=>a.some(x=>x.rawCode===i.rawCode)?a:[i,...a].slice(0,3))}
 function store(i:Item){
 const row={...form,code:i.rawCode,date:new Date().toLocaleDateString('tr-TR')}
 const next=[row,...library.filter(x=>!(x.firm===firm&&x.product===product&&x.brand===brand&&x.barcode===barcode&&x.code===row.code))]
 try{records.setItem('expert29',JSON.stringify(next));save(next);note('Ürün öneri olarak kaydedildi.')}catch{note('Kayıt yapılamadı.')}
 }
 async function read(f:File){
 show([]);find('');image(undefined);note('');wait(true);set(a=>({...a,barcode:''}))
 try{
 if(f.size>17000000)throw Error()
 if(f.type.startsWith('image/')){
 image(f)
 const Detector=(window as any).BarcodeDetector
 if(Detector)try{
 const bitmap=await createImageBitmap(f)
 const found=await new Detector().detect(bitmap).finally(()=>bitmap.close())
 const hit=found.find((v:any)=>validGTIN(v.rawValue))
 if(hit)set(a=>({...a,barcode:hit.rawValue}))
 }catch{}
 }
 const lines=await extract(f);show(lines)
 const gtin=lines.flatMap(x=>x.text.match(/\b\d{8,14}\b/g)||[]).find(validGTIN)
 if(gtin)set(a=>({...a,barcode:gtin}))
 note(lines.length?'Ürün adını veya teknik terimi seçin.':'Metin bulunamadı.')
 }catch{note('Metin okunamadı. 17 MB altında net bir belge seçin veya elle arayın.')}finally{wait(false)}
 }
 async function analyze(){
 if(!photo||!confirm('Seçilen fotoğraf, ürün adı, malzeme ve kullanım bilgisi Google Gemini’ye gönderilsin mi?'))return
 wait(true)
 try{
 const d=await readAndOptimizeDocumentFile(photo,photo.type as Doc['mimeType'])
 const r=await aiRequest('/api/ai/classify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({photo:d.base64Data,mime:d.mimeType,allowGeminiTransfer:true,query:product||'Fotoğraftaki eşya',material,usage})})
 const data=await r.json();if(!r.ok){note(data.error||'Servis kullanılamıyor.');return}
 const codes=new Set(data.candidates.map((c:any)=>String(c.gtipCode).replace(/\D/g,'')))
 const list=items.filter(i=>codes.has(i.rawCode)).slice(0,3)
 choose(list);note(list.length?'Görsel önerileri karşılaştırma alanında. Kaynak belgelerle doğrulayın.':'Cetvelde tam kod eşleşmesi yok.')
 }catch{note('Görsel analizi tamamlanamadı.')}finally{wait(false)}
 }
 const url='https://www.google.com/search?q='+encodeURIComponent(brand+' teknik katalog üretici filetype:pdf')
 return <main className="mx-auto max-w-7xl space-y-4 p-3 text-sm md:p-6">
 <header className="rounded-2xl bg-slate-900 p-5 text-white"><p className="text-xs font-bold tracking-widest text-teal-300">TARİFE PRO · V29</p><h1 className="my-1 text-2xl font-bold">GTİP Uzmanlık Merkezi</h1><p>Ürünü tanımlayın, adayları karşılaştırın ve seçiminizi firma kütüphanesine kaydedin.</p></header>
 <div className="grid gap-4 lg:grid-cols-2"><section className={card}><h2 className="font-bold">1 · Ürün ve teknik özellikler</h2>
 <div className="grid grid-cols-2 gap-2">{Object.entries({firm:'Firma',product:'Ürün',brand:'Marka ve model',barcode:'Barkod / GTIN',material:'Ana malzeme',usage:'Kullanım amacı'}).map(([k,v])=><label key={k}>{v}<input className={field} value={form[k as keyof typeof initial]} onChange={e=>set({...form,[k]:k==='barcode'?e.target.value.replace(/\s/g,''):e.target.value,...(k==='product'?{kind:''}:{})})}/></label>)}</div>
 {valid&&library.filter(x=>x.barcode===barcode).map((x,j)=><button className={btn} key={j} onClick={()=>loadProduct(x)}>Barkod eşleşmesi · {x.firm} · {x.product} · {x.code}</button>)}
 {barcode&&<p>{valid?'Kontrol basamağı geçerli · '+matches.length+' filtrelenmiş kayıt':'GTIN uzunluğunu ve kontrol basamağını doğrulayın.'}</p>}
 <div className="flex flex-wrap gap-2">{brand&&<a className={btn} target="_blank" rel="noreferrer" href={url}>Üretici kataloğunu webde ara ↗</a>}<a className={btn} target="_blank" rel="noreferrer" href="https://www.gs1.org/services/verified-by-gs1">GS1 sorgusu ↗</a></div>
 <button className={btn} onClick={()=>{set(initial);choose([]);search('');show([]);image(undefined);note('')}} disabled={busy}>Yeni ürün</button><p>Hangi tanım ürüne en yakın?</p><div className="flex flex-wrap gap-2">{questions(product).map(k=><button key={k} className={btn+(kind===k?' bg-teal-800 text-white':'')} onClick={()=>set({...form,kind:k===kind?'':k})}>{k}</button>)}</div>
 {kind&&<p>{/aksam|aksesuar|mahfaza/i.test(kind)?'Hangi cihazda kullanılıyor? Kullanım amacına ekleyin.':/elektr/i.test(kind)?'Güç ve iletim işlevini belirtin.':'Bileşim ve temel işlevi belirtin.'}</p>}
 <button className="rounded-lg bg-teal-800 px-4 py-2 text-white" onClick={()=>search([product,kind,material,usage].filter(Boolean).join(' '))}>Yanıtlardan aday bul</button></section>
 <section className={card}><h2 className="font-bold">2 · Fotoğraf, barkod veya teknik katalog</h2>
 <input className="max-w-full" disabled={busy} type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void read(f);e.target.value=''}}/>
 <p>PDF ve etiket metni cihazda okunur. Barkod tarama desteği tarayıcıya bağlıdır. Görsel sınıflandırma için Gemini bağlantısı gerekir.</p>
 {photo&&<button className={btn} disabled={busy} onClick={analyze}>Fotoğraftan GTİP önerisi al</button>}
 {busy&&<p>İşleniyor…</p>}<p role="status">{msg}</p>
 {!!rows.length&&<><input className={field} placeholder="Katalog metninde ara" value={filter} onChange={e=>find(e.target.value)}/><div className="max-h-48 overflow-auto">{rows.filter(r=>r.text.toLowerCase().includes(filter.toLowerCase())).map((r,j)=><button key={j} className="block w-full break-words border-b p-2 text-left" onClick={()=>search(r.text.slice(0,150))}>s. {r.page} · {r.text}</button>)}</div></>}</section></div>
 <section className={card}><h2 className="font-bold">3 · Cetvelde ara ve en fazla üç aday seç</h2>
 <input className={field} value={query} placeholder="GTİP veya sözcük yazın" onChange={e=>search(e.target.value)}/>
 {query&&!hits.length&&<p>Eşleşme yok. Daha kısa bir tanım deneyin.</p>}
 <div className="max-h-56 overflow-auto">{hits.map(({item:i,matchReason})=><button key={i.rawCode} className="block w-full border-b p-2 text-left hover:underline" onClick={()=>add(i)}><b>＋ {i.gtip}</b> · {i.description} <small>{matchReason}</small></button>)}</div>
 <p>Oranlar cetveldeki adayları karşılaştırmak içindir. Tarihli dayanağı, muafiyetleri ve menşe koşullarını ayrıca kontrol edin.</p>
 <div className="grid gap-2 md:grid-cols-3">{chosen.map(i=>{
 const ch=TGTC_CHAPTERS.find(c=>c.code===i.chapterCode),t=i.taxes,history=history29(editions,i.rawCode)
 return <article key={i.rawCode} className={card+' break-words'}><button className="float-right underline" onClick={()=>choose(chosen.filter(x=>x!==i))}>Kaldır</button><b>{i.gtip}</b><p>{i.description}</p>
 <p>GV (%) · Üçüncü ülke {t.gvThirdCountry} · TR {t.gvTR} · AB {t.gvEU} · STA {t.gvSTA}</p><p>KDV %{t.kdv} · FİF %{t.fif} · {i.unit}</p>
 <details><summary className="cursor-pointer font-semibold">Fasıl ve pozisyon notları</summary><p>{ch?.title} · {ch?.notes||'Fasıl notu yok'}</p><p>{i.headingCode} · {i.headingTitle}</p><p>{i.originNotes}</p>{history.flatMap(({r})=>r.notes||[]).map((n,j)=><p key={j}>{n.level} · {n.reference} · {n.text}</p>)}</details>
 <details><summary className="cursor-pointer font-semibold">Kayıtlı cetvel geçmişi ({history.length})</summary>{!history.length&&<p>Bu kod için tarihli kayıt yok.</p>}{history.map(({e,r},j)=><p className="border-b py-2" key={j}>{e.from} – {e.until||'…'} · {e.name} · {r.regime} · {r.description} · {Object.entries(r.rates).map(([k,v])=>k+' %'+v).join(' · ')} · {e.source}</p>)}</details>
 <div className="flex flex-wrap gap-2"><button className={btn} onClick={()=>open(i.gtip)}>Cetvel</button><button className={btn} onClick={()=>calc(i)}>Hesapla</button>
 <button disabled={role==='reader'||!firm.trim()||!product.trim()||!!barcode&&!valid} className={btn} onClick={()=>store(i)}>Firmaya kaydet</button></div></article>
 })}</div></section>
 <section className={card}><h2 className="font-bold">4 · Karar araştırması ve firma ürünleri</h2>
 <p>Yabancı kararları araştırma amacıyla inceleyin. Karar referansını kaydetmeden önce kaynakta doğrulayın.</p>
 <div className="flex flex-wrap gap-2"><a className={btn} target="_blank" rel="noreferrer" href="https://rulings.cbp.gov/">ABD · CROSS ↗</a><a className={btn} target="_blank" rel="noreferrer" href="https://ec.europa.eu/taxation_customs/dds2/ebti/ebti_consultation.jsp?Lang=en">AB · EBTI ↗</a><button className={btn} onClick={rulings}>BTB kütüphanesi</button></div>
 <input className={field} placeholder="Karar numarası, kaynak veya eski GTİP referansı" value={reference} onChange={e=>set({...form,reference:e.target.value})}/>
 <p>Firma ve ürün adını girip aday kartından kaydedin. Liste firma, marka ve barkoda göre süzülür. Kayıtlar öneridir.</p>
 <div className="max-h-64 overflow-auto">{matches.map((x,j)=><button key={j} className="block w-full break-words border-t py-2 text-left" onClick={()=>{loadProduct(x);window.scrollTo(0,0)}}>{x.firm} · {x.product} · {x.brand} · {x.barcode} · {x.code} · {x.date} · {x.reference}</button>)}</div></section>
 <Study45 key={JSON.stringify([firm,product,brand,barcode])} items={chosen} form={form}/>
 </main>
}
