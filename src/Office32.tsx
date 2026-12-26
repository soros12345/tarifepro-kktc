import {Broker44} from "./Broker44"
import {useEffect,useState} from 'react'
import {records,role,entries,readSlot,writeSlot,demo} from './utils/cloud'
const field='block min-w-0 w-full rounded-lg border bg-white p-2 text-slate-900'
const btn='rounded-lg bg-teal-800 px-3 py-2 text-white disabled:opacity-50'
const panel='space-y-3 rounded-xl border p-4'
const stages=['Belge bekliyor','Hazırlanıyor','Kontrolde','Tamamlandı']
const blank={name:'',tax:'',contact:'',email:'',phone:'',address:''}
type Job={title:string,staff:string,due:string,status:string,slot:string}
type Row={id:string,label:string,cents:number,date:string,due:string,type:string}
type Client=typeof blank & {id:string,jobs:Job[],rows:Row[]}
const money=(n:number)=>(n/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'})
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia'}).format(new Date())
const uuid=()=>crypto.randomUUID()
async function api(body?:object){
 const res=await fetch('/api/client32',body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})
 if(!res.ok)throw Error()
 return res.json()
}
function Upload({send}:{send:(f:{name:string,data:string})=>Promise<unknown>}){
 const [msg,note]=useState('')
 return <label className="block">PDF, JPEG veya PNG · en çok 5 MB<input className={field} type="file" accept="application/pdf,image/jpeg,image/png" disabled={msg==='Yükleniyor…'} onChange={async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return
 if(!['application/pdf','image/jpeg','image/png'].includes(file.type)||file.size>5000000)return note('Dosya biçimini ve boyutunu kontrol edin.')
 note('Yükleniyor…')
 try{const data=await new Promise<string>((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=no;r.readAsDataURL(file)})
 await send({name:file.name,data});note('Belge kaydedildi.')}catch{note('Yükleme başarısız.')}
 }}/>{msg}</label>
}
export function Portal32(){
 const [v,set]=useState<{name:string,jobs:Job[]}>(),[msg,note]=useState('Yetki kontrol ediliyor…')
 useEffect(()=>{api().then(set).catch(()=>note('Portal erişimi doğrulanamadı. Oturumunuzu ve firma yetkinizi kontrol edin.'))},[])
 return <main className="mx-auto max-w-2xl space-y-4 p-6"><h1 className="text-xl font-bold">TarifePro · Müşteri portalı</h1>{v?<><h2>{v.name}</h2>{v.jobs.map((j,i)=><p className={panel} key={i}>{j.title} · {j.status} · {j.due}</p>)}<Upload send={api}/></>:msg}</main>
}
function balance(c:Client,type:string){return c.rows.filter(r=>r.type===type).reduce((n,r)=>n+r.cents,0)}
export function Office32({dossiers}:{dossiers:import("./types/dossier").CustomsDossier[]}){
 const [all,set]=useState<Client[]>(()=>JSON.parse(records.getItem('office32')||'[]')),[id,pick]=useState(all[0]?.id||''),[tab,go]=useState(0),[msg,note]=useState('')
 const [info,edit]=useState(blank),[search,q]=useState(''),[members,team]=useState<string[]>([])
 const [job,task]=useState({title:'',staff:'',due:'',status:stages[0],slot:''})
 const [line,change]=useState({label:'',price:'',qty:'1',type:'Teklif',due:''})
 const [grants,permissions]=useState<{email:string,client:string}[]>([]),[address,mail]=useState(''),[,refresh]=useState(0)
 const c=all.find(x=>x.id===id)
 const locked=role==='reader'
 useEffect(()=>{if(demo)return
 if(role==='admin'){api().then(permissions).catch(()=>note('Portal listesi alınamadı.'));fetch('/api/ops').then(r=>r.json()).then(d=>team((d.members||[]).map((x:any)=>x.email))).catch(()=>{})}},[])
 function update(next:Client){
 if(locked)return
 const list=[next,...all.filter(x=>x.id!==next.id)]
 try{records.setItem('office32',JSON.stringify(list));set(list);pick(next.id);note('Cihaza kaydedildi. Merkezi eşitleme durumunu üst çubuktan izleyin.')}catch{note('Kaydedilemedi.')}
 }
 function choose(k:string){pick(k);go(0);edit(blank);mail('');note('');task({title:'',staff:'',due:'',status:stages[0],slot:''});change({label:'',price:'',qty:'1',type:'Teklif',due:''})}
 async function grant(email:string,client:string){
 try{await api({email,client});permissions(await api());mail('');note('Portal yetkileri güncellendi.')}catch{note('Yetki değişmedi. Adres, ekip üyeliği veya mevcut yetkiyi kontrol edin.')}
 }
 const due=c?balance(c,'Hizmet')-balance(c,'Tahsilat'):0
 const amount=Math.round(Number(line.price)*100)*Number(line.qty)
 const docs=entries.filter(e=>e.slot.startsWith('report-client-')&&e.label==='Portal · '+id)
 const text=c?'Merhaba '+(c.contact||c.name)+',\n'+c.jobs.map(j=>j.title+' · '+j.status+' '+j.due).join('\n')+'\nCari bakiye '+money(due):''
 const jobs=all.flatMap(x=>x.jobs.map(j=>({...j,client:x})))
 return <div className="mx-auto max-w-7xl space-y-4 p-4 text-sm">
 <header className="rounded-xl bg-slate-900 p-5 text-white"><h1 className="text-xl font-bold">Müşteri ve Ofis Yönetimi</h1><p>{all.length} firma · {jobs.filter(j=>j.status!==stages[3]).length} açık iş · {jobs.filter(j=>j.status!==stages[3]&&j.due&&j.due<today()).length} gecikmiş iş</p></header>
 <details className={panel}><summary className="cursor-pointer font-semibold">Ofis iş panosu</summary><div className="grid gap-3 md:grid-cols-4">{stages.map(s=><div key={s}><b>{s}</b>{jobs.filter(j=>j.status===s).map((j,i)=><button className="my-2 block w-full rounded border p-2 text-left" key={i} onClick={()=>{choose(j.client.id);go(1)}}>{j.client.name} · {j.title}<br/>{j.staff} · {j.due}</button>)}</div>)}</div></details>
 <div className="grid gap-4 md:grid-cols-[240px_minmax(0,1fr)]"><aside className={panel}>
 <button className={btn} disabled={locked} onClick={()=>choose('')}>＋ Yeni firma</button><input className={field} placeholder="Firma veya vergi no" value={search} onChange={e=>q(e.target.value)}/>
 {all.filter(x=>(x.name+' '+x.tax).toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr'))).map(x=><button key={x.id} className={'block w-full break-words rounded border p-2 text-left '+(x===c?'bg-teal-100 text-teal-950':'')} onClick={()=>choose(x.id)}>{x.name}<br/>{x.tax}</button>)}</aside>
 <section className={panel}><h2 className="text-lg font-bold">{c?.name||'Yeni firma'}</h2>
 <p role="status">{msg}</p>
 {c&&<Broker44 key={c.id} rows={dossiers} c={c} locked={locked} offer={price=>{go(2);change({label:"Müşavirlik hizmeti",price,qty:"1",type:"Teklif",due:""})}}/>}
 {c&&<nav className="flex flex-wrap gap-2">{['Firma','İşler','Teklif ve cari','Belgeler','Portal ve bildirim'].map((s,i)=><button key={s} className={tab===i?btn:'rounded border p-2'} onClick={()=>go(i)}>{s}</button>)}</nav>}
 {tab===0&&<fieldset key={id} disabled={locked} className="grid gap-3 sm:grid-cols-2">{Object.entries({name:'Firma adı',tax:'Vergi no',contact:'Yetkili',phone:'Telefon',email:'E-posta',address:'Adres'}).map(([k,v])=><label key={k}>{v}<input className={field} value={(info===blank&&c?c:info)[k as keyof typeof blank]} onChange={e=>edit({...((info===blank&&c)?c:info),[k]:e.target.value})}/></label>)}
 <button className={btn} disabled={!info.name.trim()||!info.tax.trim()} onClick={()=>{if(all.some(x=>x.id!==id&&x.tax.trim()===info.tax.trim()))return note('Vergi numarası zaten kayıtlı.')
 update({...info,id:c?.id||uuid(),jobs:c?.jobs||[],rows:c?.rows||[]});edit(blank)}}>Firma kaydet</button></fieldset>}
 {c&&tab===1&&<fieldset disabled={locked} className="space-y-3">
 <p>İş başlığı, durum ve hedef tarih portalda müşteriye görünür.</p>
 <input className={field} placeholder="İş başlığı" value={job.title} onChange={e=>task({...job,title:e.target.value})}/>
 <input className={field} list="staff32" placeholder="Sorumlu personel" value={job.staff} onChange={e=>task({...job,staff:e.target.value})}/><datalist id="staff32">{members.map(m=><option key={m}>{m}</option>)}</datalist>
 <label>Hedef tarih<input className={field} type="date" value={job.due} onChange={e=>task({...job,due:e.target.value})}/></label>
 <select className={field} value={job.slot} onChange={e=>task({...job,slot:e.target.value})}><option value="">Beyan bağla (isteğe bağlı)</option>{entries.filter(e=>e.slot.startsWith('case-')).map(e=><option key={e.slot} value={e.slot}>{e.label}</option>)}</select>
 <button disabled={!job.title.trim()||!job.staff.trim()} className={btn} onClick={()=>{update({...c,jobs:[job,...c.jobs]});task({...job,title:'',slot:''})}}>İş ata</button>
 {c.jobs.map((j,i)=><div key={i} className={panel}>{j.title} · {j.staff} · {j.due} · {entries.find(e=>e.slot===j.slot)?.label}
 <select className={field} value={j.status} onChange={e=>update({...c,jobs:c.jobs.map((t,k)=>i===k?{...t,status:e.target.value}:t)})}>{stages.map(s=><option key={s}>{s}</option>)}</select></div>)}</fieldset>}
 {c&&tab===2&&<>
 <div className="grid gap-2 sm:grid-cols-3">{['Hizmet','Tahsilat','Bakiye'].map(x=><div key={x} className={panel}>{x}<p className="font-bold">{money(x==='Bakiye'?due:balance(c,x))}</p></div>)}</div>
 <fieldset disabled={locked} className="grid gap-2 sm:grid-cols-2">
 <select className={field} value={line.type} onChange={e=>change({...line,type:e.target.value})}>{['Teklif','Hizmet','Tahsilat'].map(s=><option key={s}>{s}</option>)}</select>
 <input className={field} placeholder="Açıklama / referans" value={line.label} onChange={e=>change({...line,label:e.target.value})}/>
 <label>Adet<input className={field} type="number" min="1" value={line.qty} onChange={e=>change({...line,qty:e.target.value})}/></label>
 <label>Birim tutar TL<input className={field} type="number" step=".01" min="0" value={line.price} onChange={e=>change({...line,price:e.target.value})}/></label>
 <label>Vade / geçerlilik<input className={field} type="date" value={line.due} onChange={e=>change({...line,due:e.target.value})}/></label>
 <button className={btn} disabled={!line.label.trim()||!Number.isSafeInteger(amount)||amount<=0||!Number.isInteger(+line.qty)||+line.qty<1||!/^\d+(\.\d{1,2})?$/.test(line.price)} onClick={()=>{update({...c,rows:[{id:uuid(),label:line.label+' · '+line.qty+' × '+money(Math.round(+line.price*100)),date:today(),due:line.due,type:line.type,cents:amount},...c.rows]});change({...line,label:'',price:'',qty:'1'})}}>Kaydet · {money(amount)}</button></fieldset>
 <p>Teklifler bakiyeye dahil edilmez. Tahsilatlar firma bakiyesinden düşülür. Negatif bakiye müşteri alacağıdır.</p>
 {c.rows.some(r=>r.type==='Teklif')&&<div className={panel} id="offer32"><h2 className="text-xl font-bold">Hizmet teklifi · {today()}</h2><p>{c.name} · {c.contact} · {c.address}</p>
 {c.rows.filter(r=>r.type==='Teklif').map(r=><p key={r.id}>{r.label} · {money(r.cents)} {r.due&&' · Son gün '+r.due}</p>)}<b>Toplam {money(balance(c,'Teklif'))}</b><p>Bu belge fatura değildir. Vergiler ayrıca hesaplanmamıştır.</p>
 <button className={btn+' print:hidden'} onClick={()=>window.print()}>Yazdır / PDF</button><style>{'@media print{body:has(#offer32) *{visibility:hidden}body:has(#offer32) #offer32,body:has(#offer32) #offer32 *{visibility:visible}#offer32{position:absolute;top:0;left:0;width:100%;background:white;color:black}}'}</style></div>}
 {c.rows.map(r=><div className="border-t py-2" key={r.id}>{r.date} · {r.type} · {r.label} · {money(r.cents)} · {r.due}
 {r.type==='Teklif'&&!locked&&<button className="ml-2 underline" onClick={()=>{if(confirm('Teklif kalemi cari hesaba hizmet olarak işlensin mi?'))update({...c,rows:c.rows.map(x=>x===r?{...x,type:'Hizmet',date:today()}:x)})}}>Hizmete dönüştür</button>}
 {r.type==='Teklif'&&!locked&&<button className="ml-2 underline" onClick={()=>update({...c,rows:c.rows.filter(x=>x!==r)})}>Tekliften çıkar</button>}</div>)}</>}
 {c&&tab===3&&<>{!locked&&!demo&&<Upload key={id} send={async f=>{await writeSlot('report-client-'+uuid(),'Portal · '+id,{...f,client:id});refresh(x=>x+1)}}/>}
 <p>{docs.length} belge · Portal yüklemelerini görmek için sayfayı yenileyin.</p>
 {docs.map(e=><button key={e.slot} className="block underline" onClick={async()=>{try{const v=await readSlot(e.slot);if(v.client!==id||!/^data:(application\/pdf|image\/(png|jpeg));base64,/.test(v.data))throw Error()
 const a=document.createElement('a');a.href=v.data;a.download=v.name.replace(/[^\p{L}0-9 _-]/gu,'_')+(v.data.startsWith('data:application')?'.pdf':v.data.startsWith('data:image/png')?'.png':'.jpg');a.click()}catch{note('Belge indirilemedi.')}}}>Belge indir · {new Date(e.changed).toLocaleString('tr-TR')}</button>)}</>}
 {c&&tab===4&&<><p>Portal için özel site erişimi ve ayrı müşteri yetkisi gerekir. Müşteriyi ekip üyesi yapmayın. Yetkili müşteri kendi oturumuyla siteyi açtığında portalı görür.</p>
 {role==='admin'&&!demo&&<><input type="email" className={field} placeholder="Müşterinin oturum e-postası" value={address} onChange={e=>mail(e.target.value)}/><button className={btn} disabled={!address.trim()} onClick={()=>grant(address,id)}>Portal yetkisi ver</button>
 {grants.filter(g=>g.client===id).map(g=><p key={g.email}>{g.email} <button className="underline" onClick={()=>grant(g.email,'')}>Yetkiyi kaldır</button></p>)}</>}
 <h3 className="font-bold">Güncel bildirim taslağı</h3><textarea className={field} rows={6} readOnly value={text}/><p>Alıcıyı ve bakiyeyi kontrol edin. Otomatik gönderim yapılmaz.</p>
 {!locked&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)&&<a className={btn} href={'mailto:'+encodeURIComponent(c.email)+'?subject=TarifePro&body='+encodeURIComponent(text)}>E-posta taslağı aç</a>}
 {!locked&&<button className="ml-2 underline" onClick={()=>navigator.clipboard.writeText(text).then(()=>note('Mesaj kopyalandı.')).catch(()=>note('Metni elle seçin.'))}>WhatsApp için kopyala</button>}</>}
 </section></div></div>
}
