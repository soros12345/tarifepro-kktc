import {public514} from "./data/contact514"
import {useState} from 'react'
import {checkBan,contacts,exports51} from './data/bank513'
import {law,sites} from './data/directory51'
import {within42} from './utils/permit42'
import {clean38} from './utils/memory38'
const link=(url:string,name:string)=><a className="mr-3 inline-block py-1 text-teal-800 underline dark:text-teal-300" target="_blank" rel="noreferrer" href={url}>{name} ↗</a>
const page=(p:number,label:string)=>link(law+'#page='+p,label)
export function Contact513({name}:{name:string}){
 const raw=public514[name]; const v=raw?[raw[1],raw[2],raw[0]]:contacts[name]
 return v?<p>{v[0]||"Telefon eksik"} · {v[1]||"E-posta eksik"} · {link(v[2],'İletişim kaynağı')}</p>:null
}
export function Bank513({code,desc='',compact=false}:{code:string,desc?:string,compact?:boolean}){
 const [q,find]=useState('')
 const hits=checkBan(code,desc),ex=exports51.filter(r=>!code||within42(r[2],code))
 return <section className="space-y-3 rounded-xl border p-3 text-sm break-words">
 <strong>V51.3 · İzin veri bankası</strong>
 <p>25 Kasım 2026 metni · Kodlar araştırma amaçlıdır. Ambalaj, bileşim, kullanım ve menşeyi ayrıca doğrulayın. Eşleşme olmaması serbestlik göstermez.</p>
 <details key={code+desc} open={!!(code||desc)&&!!hits.length}><summary className="cursor-pointer font-semibold text-amber-700">İthalat · X. Cetvel · {hits.length} {code||desc?'inceleme adayı':'başlık'}</summary>
 {hits.map(x=><p key={x.num} className="border-b py-2">{page(x.page,'X/'+x.num)}{x.text} · {x.range}</p>)}
 {page(44,'Tam liste ve ülke tabloları')}</details>
 {!compact&&<details><summary className="cursor-pointer font-semibold">İhracat · V. Cetvel · {ex.length} ürün grubu</summary>
 {ex.map(r=><p className="border-b py-2" key={r[2]}>{page(37,'V/'+r[0])}{r[1]} · {r[3]} · {r[2]}</p>)}
 {page(37,'Madde 24 kapsamı')}{page(41,'Konsinye ihraç izin örneği')}</details>}
 <details><summary className="cursor-pointer font-semibold">Süreler, istisnalar ve uygunluk ücretleri</summary>
 <p>{page(5,'Madde 6')}İthalatta onaydan itibaren genel süre 6 ay. Eşya süresinde gümrüğe geldiyse tamamlanamayan işlemler için 15 günlük hükmü inceleyin. İhracatta genel süre 60 gün. Bakanlık süreyi değiştirebilir. Bu süreleri kurum ön izinlerine otomatik uygulamayın.</p>
 <p>{page(8,'Madde 17')}Antrepoya aktarımda banka veya Bakanlık onaylı ithal izni istisnası, serbest dolaşıma girişten ayrı değerlendirilir.</p>
 <p>{page(34,'IV/K · EMO')}Alçak gerilim malzemesi %0,4 · Elektrikli aygıt %0,15 · Elektrikli el aleti %0,2. Aygıtta birim fiyat sınırı 5.000 USD. Uygunluk belgesinde asgari ücretin %2,5 alt sınırını ve fiyat farkını kontrol edin. Bu bilgiler vergi hesabına eklenmez.</p>
 <p>{page(35,'IV/K istisnaları')}Gerilim seviyesi, KIB-TEK ve Telekomünikasyon Dairesinin kendi kullanımına ilişkin özel kapsamı doğrulayın.</p>
 {page(23,'Üçüncü ülkeler · II')}{page(24,'Türkiye · III')}</details>
 <details><summary className="cursor-pointer font-semibold">Formlar ve kurum iletişimi</summary>
 {['Araç ithali · Formlar','Araç taahhütnamesi PDF','YEK · Formlar','YEK teknik standartları PDF','Yenilenebilir Enerji Kurulu','Ticaret Dairesi · Online işlemler'].map(k=><span key={k}>{link(sites[k],k)}</span>)}
 <p>Formun güncel sürümünü başvuru öncesi kurumdan doğrulayın.</p>
 <p>Ticaret belge işlemleri · 0392 228 33 41 / 113, 178. Şubeler · Lefkoşa 227 16 07 · Girne 815 40 61 · Güzelyurt 714 21 84 · Gazimağusa 365 55 90.</p>
 <input className="w-full rounded border bg-white p-2 text-slate-900" placeholder="İletişim ara" value={q} onChange={e=>find(e.target.value)}/>
 {Object.keys({...contacts,...public514}).filter(n=>clean38(n).includes(clean38(q))).map(n=><div key={n} className="border-b py-2"><b>{n}</b><Contact513 name={n}/></div>)}</details>
 </section>
}
