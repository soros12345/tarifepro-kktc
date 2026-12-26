import {Cards514} from './Cards514'
import {Bank513} from "./Bank513"
import {useState} from 'react'
import {directory,sites,controls,org,law,match51} from './data/directory51'
import {GBS_CUSTOMS_OFFICES} from './data/gbsCodes'
import {clean38} from './utils/memory38'
const link=(url:string,title:string)=><a key={title} className="mr-3 inline-block py-1 text-teal-800 underline dark:text-teal-300" href={url} target="_blank" rel="noreferrer">{title} ↗</a>
const card='rounded-lg border p-3 space-y-2'
export function Sources51({code='',add,existing=[],full=false}:{code?:string,add?:(a:string,b:string)=>void,existing?:string[],full?:boolean}){
 const matches=code?match51(code):add?[]:controls
 return <section className={card}>
 <strong>İthalat · Dördüncü Cetvel · {matches.length} araştırma başlığı</strong>
 <p>25 Kasım 2026 metni · Madde 8. GTİP aralıkları uygulamanın önerisidir. Ürün tanımı, istisnalar ve daha sonraki değişiklikleri kontrol edin. Eşleşme yoksa da izin gerekebilir.</p>
 {link(law+'#page=25','Cetveli aç')}{link(sites['Devlet Basımevi'],'Resmî Gazete')}
 {/^87/.test(code)&&link(sites['Araç ithali · Formlar'],'Araç ithal formları')}
 {matches.map(([section,page,authority,range,goods,site])=>{
 const doc='IV/'+section+' · '+(section==='L'?'Uygunluk belgesi':section==='K'?'Ön izin ve uygunluk':'Ön izin')
 const exists=existing.includes(doc)
 return <details key={section} className={card}><summary className="cursor-pointer font-semibold">{section} · {authority}</summary>
 <p>{goods}</p><p>Aday kodlar · {range}</p>
 {link(law+'#page='+page,'IV/'+section+' · s. '+page)}
 {site&&link(sites[site],site==='Yenilenebilir Enerji Kurulu'?'İthal ön izin başvurusu':site)}
 {section==='İ'&&link(sites['YEK · Formlar'],'YEK formları')}
 {section==='K'&&link(sites['Ticaret Dairesi · Online işlemler'],'Online işlemler')}
 {!site&&<p>Doğrudan başvuru formu doğrulanmadı.</p>}
 {add&&<button type="button" className="block rounded-lg bg-teal-800 p-2 text-white disabled:opacity-50" disabled={exists||full} onClick={()=>add(authority,doc)}>{exists?'Görevde':full?'Görev sınırı doldu':'Kapsamı inceledim · Görev ekle'}</button>}
 </details>})}</section>
}
export function Directory51(){
 const [code,change]=useState('')
 return <details className="space-y-3 rounded-xl border border-teal-500 p-4 text-sm">
 <summary className="cursor-pointer font-semibold">V51.5 · Kurum dizini, gümrük şubeleri ve başvuru kaynakları</summary>
 <p>2024 teşkilat ve idari koordinasyon arşivinden alınan kayıtlar · 2026 güncellik uyarıları kartlarda gösterilir. Kurum bağlantısı tek başına izin yetkisi göstermez. Güncel teşkilat ve başvuru adresini teyit edin.</p>
 <Cards514/>
 <details className={card}><summary>Gümrük şubeleri · {GBS_CUSTOMS_OFFICES.length} uygulama kaydı</summary><p>Şube adlarını ve kodları GBS’de teyit edin. Bu liste tüm kapıları kapsamaz.</p>{GBS_CUSTOMS_OFFICES.map(x=><p key={x.code}>{x.gbsLabel}</p>)}</details>
 <details className={card}><summary>Kurum bağlantıları ve formlar</summary>{Object.entries(sites).map(([name,url])=>link(url,name))}<p>Bağlantıların anlık erişimi ve başvuru kabulü doğrulanmadı.</p></details>
 <input className="w-full rounded border bg-white p-2 text-slate-900" placeholder="GTİP ile cetvelde ara · boşsa tüm başlıklar" value={code} onChange={e=>change(e.target.value)}/>
 <Bank513 code={code.trim()}/><Sources51 code={code.trim()}/></details>
}
