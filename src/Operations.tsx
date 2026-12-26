import {Tracking515} from './Tracking515'
import {Law27} from './Law27'
import {useState,useEffect} from 'react'
import {entries,readSlot,role,writeSlot,demo} from './utils/cloud'
type Row=Record<string,string>
type Data={members:Row[],jobs:Row[],backups:Row[],laws:Row[]}
const button='rounded-lg border border-slate-300 px-3 py-2 font-medium hover:bg-blue-50 hover:text-blue-900 disabled:opacity-50'
async function api(path:string,body?:object){
 const r=await fetch('/api/'+path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})
 if(!r.ok)throw Error(r.status===409?'Yeni sürüm var. Sayfayı yenileyin.':'İşlem tamamlanamadı. Erişim ve bağlantıyı kontrol edin.')
 return r.json()
}
const when=(s:string)=>new Date(s).toLocaleString('tr-TR',{timeZone:'Asia/Nicosia'})
const editable='input:not([type]),input[type=text],input[type=number],input[type=date],input[type=search],input[type=email],input[type=checkbox],textarea,select'
function moduleSensitive(el:HTMLElement){return el instanceof HTMLInputElement&&el.type==='checkbox'&&/onay|kontrol ettim|karşılaştırdım|doğrula|teyit/i.test(el.closest('label')?.innerText||'')}
function fields(){
 return [...document.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>(editable)].filter(el=>{
 if((moduleSensitive(el))||!el.closest('main')||!el.offsetWidth||el.disabled||el.closest('[role=dialog]'))return false
 return !/token|secret|password|anahtar|parola|şifre|api.key|access.key/i.test([el.name,el.id,el.getAttribute('placeholder'),el.getAttribute('aria-label'),el.parentElement?.innerText.slice(0,150)].join(' '))
 })
}
function identify(el:HTMLElement,i:number){return [el.tagName,el.id,el.getAttribute('aria-label')||el.parentElement?.querySelector('label')?.textContent?.slice(0,50),i].join('/')}
export function Operations({module,label}:{module:string,label:string}){
 const [tab,open]=useState(''),[data,set]=useState<Data>(),[rows,show]=useState<Row[]>([]),[notice,say]=useState(''),[busy,wait]=useState(false),[email,mail]=useState(''),[level,choose]=useState('reader'),[day,date]=useState(''),[status,stamp]=useState(''),[filter,search]=useState('')
 const admin=role==='admin'
 const slot='stateform-'+module
 async function refresh(){set(await api('ops'))}
 async function task(fn:()=>Promise<void>){wait(true);say('');try{await fn()}catch(e){say((e as Error).message)}finally{wait(false)}}
 useEffect(()=>{
 if(demo||role==='reader')return
 let timer:number,queue:object|undefined,live=true
 const flush=()=>{if(!queue)return;const v=queue;queue=undefined
 void writeSlot(slot,label,v).then(()=>{if(live)stamp('Form kaydedildi')},()=>{if(live)stamp('Form eşitlenemedi')})}
 function track(e:Event){
 const t=e.target
 if(!(t instanceof HTMLElement)||!t.closest('main')||!t.matches(editable)||!e.isTrusted)return
 const nodes=fields()
 if(!nodes.some(el=>el===t))return
 const values=nodes.map((el,i)=>({key:identify(el,i),value:el instanceof HTMLInputElement&&el.type==='checkbox'?String(el.checked):el.value.slice(0,25000)}))
 queue={module,values};stamp('Kaydediliyor…');clearTimeout(timer);timer=window.setTimeout(flush,950)
 }
 stamp('')
 document.addEventListener('input',track);document.addEventListener('change',track);window.addEventListener('pagehide',flush)
 return()=>{live=false;clearTimeout(timer);flush();document.removeEventListener('input',track);document.removeEventListener('change',track);window.removeEventListener('pagehide',flush)}
 },[module])
 async function reload(){
 const form=await readSlot(slot),nodes=fields()
 if(form.module!==module||nodes.length!==form.values.length||nodes.some((el,i)=>identify(el,i)!==form.values[i].key))throw Error('Ekran yapısı farklı. Önce aynı sekmeyi ve kayıt düzenini açın.')
 if(!confirm('Kaydedilmiş form değerleri açık alanlara uygulansın mı?'))return
 nodes.forEach((el,i)=>{const val=form.values[i].value
 if(el instanceof HTMLInputElement&&el.type==='checkbox'){if(el.checked!==(val==='true'))el.click();return}
 if(el.value!==val){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value')?.set?.call(el,val);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}))}})
 say('Form uygulandı. Değerleri kontrol edin.')
 }
 async function select(t:string){
 open(t);show([]);date('');search('');await refresh()
 if(t==='Geçmiş')show(await api('ops?action=history'))
 }
 async function restore(r:Row){
 if(!confirm(r.label+' kaydının seçilen sürümü geri alınsın mı? Güncel sürüm geçmişte korunacak.'))return
 await api('ops?action=restore',{slot:r.slot,rev:r.rev,day,current:entries.find(e=>e.slot===r.slot)?.rev||'new'})
 location.reload()
 }
 if(demo)return null
 return <section className="my-2 rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900">
 <div className="flex flex-wrap items-center gap-2"><strong className="mr-2">{admin?'Yönetici':role==='editor'?'Düzenleyici':'Görüntüleyici'}</strong>
 {(admin?['Yedekler','Geçmiş','Ekip','Mevzuat takibi']:['Geçmiş','Mevzuat takibi']).map(t=><button disabled={busy} key={t} className={button+(tab===t?' bg-blue-700 text-white':'')} onClick={()=>task(async()=>tab===t?open(''):select(t))}>{t}</button>)}
 {role!=='reader'&&entries.some(e=>e.slot===slot)&&<button className={button} onClick={()=>task(reload)}>Son formu getir</button>}
 <span className="text-xs" role="status">{busy?'İşleniyor…':notice||status}</span></div>
 {tab&&data&&<div className="mt-3 max-h-96 space-y-2 overflow-auto border-t pt-3">
 {tab==='Ekip'&&<><p>Önce rolü kaydedin. Site erişimi ayrıca verilir. Ekip üyeleri ortak arşivdeki belgeleri görebilir. Yalnız yönetici eski sürümleri geri alabilir.</p>
 <div className="flex flex-wrap gap-2"><input type="email" className={button} placeholder="Hesap e-postası" value={email} onChange={e=>mail(e.target.value)}/><select aria-label="Yetki" value={level} onChange={e=>choose(e.target.value)}><option value="reader">Görüntüleyici</option><option value="editor">Düzenleyici</option></select>
 <button className={button} onClick={()=>task(async()=>{await api('ops?action=member',{email,role:level});mail('');await refresh()})}>Rolü kaydet</button></div>
 {data.members.map(m=><div key={m.email}>{m.email} · {m.role==='editor'?'Düzenleyici':'Görüntüleyici'} <button className={button} onClick={()=>task(async()=>{if(confirm('Ekip yetkisi kaldırılsın mı?')){await api('ops?action=member',{email:m.email,role:'remove'});await refresh()}})}>Kaldır</button></div>)}</>}
 {['Yedekler','Mevzuat takibi'].includes(tab)&&<>{admin&&<button className={button} disabled={busy} onClick={()=>task(async()=>{try{await api('daily?task='+(tab==='Yedekler'?'backup':'law'),{})}finally{await refresh()}})}>{tab==='Yedekler'?'Şimdi yedekle':'Kaynakları tara'}</button>}
 {tab==='Yedekler'&&admin&&<button className={button} disabled={busy} onClick={()=>task(async()=>{const v=await api('daily?task=verify',{});say('Yedek yapısı doğrulandı · '+v.objects+' kopya · '+v.total+' kayıt. Geri yükleme yapılmadı.')})}>Yedek bütünlüğünü kontrol et</button>}
 {data.jobs.filter(j=>j.job===(tab==='Yedekler'?'backup':'law')).map(j=>{const v=JSON.parse(j.result);return <div key={j.job}>{when(j.changed)} · {v.ok?(v.partial?'Kısmi tarama':'Tamamlandı'):'Eksik / yeniden deneyin'} {v.states?.map((s:string)=><p className="text-xs" key={s}>{s}</p>)}</div>})}</>}
 {tab==='Yedekler'&&<><p>Veritabanı ve belgeler · Günlük yedekler aynı bulut hesabında tutulur. Merkezi arşiv kayıtlarını tek tek geri yükleyebilirsiniz.</p>
 {data.backups.map(r=><button key={r.day} className={button} onClick={()=>task(async()=>{show(await api('ops?action=snapshot&day='+encodeURIComponent(r.day)));date(r.day)})}>{when(r.created)} · {r.total} satır / {r.objects} dosya</button>)}</>}
 {tab==='Mevzuat takibi'&&<><Tracking515 watch={JSON.parse(data.jobs.find(j=>j.job==='law')?.result||'{}').institutionWatch||{}}/><Law27/><p>Resmî Gazete ve mevzuat bağlantıları inceleme için listelenir. Vergi oranları otomatik değişmez. Kaynak erişimi başarısızsa liste eksik olabilir.</p>
 {data.laws.map(r=><a className="block break-words border-t py-2 text-blue-600 underline" target="_blank" rel="noreferrer" key={r.url} href={r.url}>{r.title} · {r.source} · {when(r.discovered)}</a>)}</>}
 {(tab==='Geçmiş'||day)&&<><input aria-label="Sürüm ara" className={button} placeholder="Kayıt ara" value={filter} onChange={e=>search(e.target.value)}/>
 {!rows.length&&<p>Kayıt bulunamadı.</p>}
 {rows.filter(r=>r.label.toLowerCase().includes(filter.toLowerCase())).map(r=><div key={r.rev} className="flex flex-wrap items-center justify-between gap-2 border-t py-2"><span>{r.label} · {when(r.changed)} {r.actor?' · Değiştiren '+r.actor:''}</span>{admin&&<button disabled={busy} className={button} onClick={()=>task(()=>restore(r))}>Geri al</button>}</div>)}</>}
 </div>}
 </section>
}
