import {Operations} from './Operations';import {role} from './utils/cloud'
import {useState,useEffect} from 'react'
import {NAV_ITEMS} from './components/TopBar'
import {demo,message,records,entries,writeSlot,readSlot,unsyncedCount,retryUnsynced} from './utils/cloud'
export function quote(){try{const v=JSON.parse(records.getItem('fx')||'null');if(v&&v.rates&&typeof v.rates==='object')return v}catch{}return {rates:{},source:'',date:''}}
export function fx(code:string):number{return code==='TRY'?1:Number(quote().rates[code])||0}
export function Control({module,refresh}:{module:string,refresh:()=>void}){
const [date,pick]=useState(quote().date||new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia'}).format(new Date()))
const [pendingCount,setPendingCount]=useState(unsyncedCount),[status,sync]=useState(message),[notice,note]=useState(''),[waiting,set]=useState(false)
useEffect(()=>{const f=()=>{sync(message);setPendingCount(unsyncedCount())};window.addEventListener('tp-sync',f);return()=>window.removeEventListener('tp-sync',f)},[])
async function fetchRates(){
 set(true);note('')
 try{const r=await fetch('/api/rates/kktc-mb/history?date='+date)
 const q=await r.json()
 if(!r.ok||q.effectiveDate!==date||q.fallback||!['USD','EUR','GBP'].every(k=>Number.isFinite(q.rates?.[k])&&q.rates[k]>0))throw Error()
 records.setItem('fx',JSON.stringify({date,rates:q.rates,source:q.source}));refresh()
 }catch{note('Seçilen tarih doğrulanamadı. Mevcut kur değişmedi.')}finally{set(false)}
}
const q=quote()
const old=Object.keys(localStorage).filter(k=>k.startsWith('tarifepro_')||k==='tp24history')
const [report,view]=useState('')
const label=NAV_ITEMS.find(n=>n.id===module)?.label||module
useEffect(()=>view(''),[module])
async function archive(){
 const body=document.querySelector('main')?.innerText
 if(!body)return
 const values=Array.from(document.querySelectorAll<HTMLElement>('main input:not([type]),main input[type=text],main input[type=number],main input[type=date],main textarea,main select')).filter(el=>el.offsetWidth>0).map(el=>{
 const name=el.getAttribute('aria-label')||el.closest('label')?.innerText||el.parentElement?.querySelector('label')?.innerText||''
 return /token|şifre|anahtar|parola|secret|password|api/i.test(name)?'':name+' '+(el as HTMLInputElement).value
 }).filter(Boolean)
 try{await writeSlot('report-'+module+'-'+crypto.randomUUID(),label,{body,values,quote:q});note('Modül raporu arşivlendi.')}catch{note('Rapor merkezi arşive yazılamadı.')}
}
return <div className="no-print tp-control">
<div className="tp-control-main">
<details className="tp-control-alert w-full"><summary className="cursor-pointer font-semibold">Ön hesap · tarihli tarife ve oranları teyit edin (1905 KDV dahil)</summary><p>Ön hesap · Katalogdaki bazı oranlar fasıl veya pozisyondan tahmin edilir. Özellikle 1905 için varsayılan %0 KDV’ye dayanmayın. Tarihli cetveli ve ürün şartlarını doğrulayın.</p></details>
<strong>{demo?'ÖRNEK ORTAM • Kayıtlar ayrıdır':'V76.22 · '+status}</strong>
<a className="underline" target="_blank" href={demo?'/':'/?demo=1'}>{demo?'Çalışma alanı':'Örnekleri aç'}</a>
<span>{q.date?q.source+' · '+q.date+' · USD '+fx('USD')+' / EUR '+fx('EUR')+' / GBP '+fx('GBP'):'Ortak kur seçilmedi'}</span>
<input type="date" aria-label="Ortak kur tarihi" value={date} onChange={e=>pick(e.target.value)}/>
<button className="rounded bg-blue-700 px-3 py-2 text-white" disabled={waiting} onClick={fetchRates}>{waiting?'Sorgulanıyor':'KKTC kurunu al'}</button>
<span role="alert">{notice}</span>{!demo&&pendingCount>0&&<div role="alert" className="w-full rounded border border-amber-400 p-2 text-amber-800 dark:text-amber-200">{pendingCount} cihaz kaydı henüz eşitlenmedi. Yeni sunucu sürümü otomatik olarak üzerine yazılmaz. <button className="underline font-semibold" onClick={()=>void retryUnsynced()}>Eşitlemeyi tekrar dene</button></div>}
{['valuation','preflight','btb','export_origin','currency_risk','optimizer','demurrage','letter_of_credit','penalties','aeo','comparator'].includes(module)&&<strong className="text-amber-700 dark:text-amber-300">Senaryo / ön inceleme · örnek değerleri kontrol edin</strong>}
</div>
<details className="tp-control-tools"><summary>İşlem araçları ve modül arşivi</summary><Operations module={module} label={label}/>{role==='admin'&&old.length>0&&<details><summary>V24 cihaz kayıtları · {old.length} liste</summary><p>Örneklerle karışmış olabilecek eski kayıtlar korunur. Yeni kayıtlarla otomatik birleştirilmez.</p>{old.map(k=><details key={k}><summary>{k}</summary><pre className="max-h-48 overflow-auto whitespace-pre-wrap">{localStorage.getItem(k)}</pre></details>)}</details>}
{!demo&&<details className="mt-1"><summary className="cursor-pointer font-semibold text-blue-600">Modül arşivi · {label}</summary>
<p>Görünen rapor ve form değerleri ekip arşivine kaydedilir. Beyan belgeleri ayrıca otomatik saklanır.</p>
<button className="my-2 rounded border px-3 py-2" disabled={role==='reader'} onClick={archive}>Bu görünümü kaydet</button>
{entries.filter(e=>e.slot.startsWith('report-'+module+'-')).map(e=><button key={e.slot} className="mx-2 underline" onClick={async()=>{try{const v=await readSlot(e.slot);view([v.body,...v.values].join('\n'))}catch{note('Rapor açılamadı')}}}>{new Date(e.changed).toLocaleString('tr-TR')}</button>)}
{report&&<pre className="max-h-64 whitespace-pre-wrap overflow-auto p-3">{report}</pre>}
</details>}</details></div>
}
