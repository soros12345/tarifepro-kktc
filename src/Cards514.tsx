import {useState,useEffect} from 'react'
import {labels514,org2026,gazette2026} from './data/cards514'
import {profiles515 as profiles514,matches515 as matchProfiles514,orgIndex515,orgNote515,type Watch515} from './data/review515'
import {Tracking515} from './Tracking515'
import {demo} from './utils/cloud'
import {clean38} from './utils/memory38'
import {downloadTextFile} from './utils/csvHelper'
const field='w-full min-w-0 rounded-lg border bg-white p-2 text-slate-900'
const link=(title:string,url:string)=><a key={title} className="mr-3 inline-block text-teal-800 underline dark:text-teal-300" href={url} target="_blank" rel="noreferrer">{title} ↗</a>
export function Cards514(){
 const [q,set]=useState(''),[parent,filter]=useState(''),[gap,choose]=useState(''),[only,toggle]=useState(false),[sourceFilter,chooseSource]=useState('')
 const [watch,saveWatch]=useState<Watch515>({}),[loading,wait]=useState(!demo)
 useEffect(()=>{if(demo)return;let active=true;fetch('/api/ops').then(r=>{if(!r.ok)throw Error();return r.json()}).then(v=>{if(active)saveWatch(JSON.parse(v.jobs?.find((j:{job:string})=>j.job==='law')?.result||'{}').institutionWatch||{})}).catch(()=>{}).finally(()=>{if(active)wait(false)});return()=>{active=false}},[])
 const code=/^\d{2,12}$/.test(q.replace(/[.\s]/g,'')), hits=code?matchProfiles514(q):[]
 const list=profiles514.filter(r=>(!sourceFilter||r.level===sourceFilter)&&(!only||r.values[3])&&(!parent||r.parent===parent)&&(!gap||(gap==='any'?r.missing:!r.values[Number(gap)]))&&(code?hits.includes(r):clean38([r.name,r.parent,r.values[9],r.values[5]].join(' ')).includes(clean38(q))))
 function report(){
 const rows=list.map(r=>[r.name,r.parent,r.level+' · '+r.note,...labels514.filter((_,i)=>!r.values[i])].join(' · '))
 downloadTextFile('Kurum-eksikleri.txt',['Kurum, bağlı yapı ve boş alanlar',...rows].join('\n'),'text/plain;charset=utf-8')
 }
 return <div className="space-y-3">
 <p>113 mevcut kart ve 2 yeni teşkilat kaydı / adayı. Doluluk yalnız veri varlığını gösterir. Görev, belge ve kod önerileri yerleşik rehberden gelir. Birleşik kurum kayıtlarında görev dağılımını kaynaktan kontrol edin.</p>
 <aside className="rounded-lg border border-amber-500 p-3"><strong>Güncel teşkilat teyidi</strong><p>{orgNote515}</p>{link('2026 tüzüğü',org2026)}{link('Resmî Gazete 179',gazette2026)}{link('Resmî yayın dizini',orgIndex515)}<p>Personel Dairesi arşiv kaydı korundu; Kamu Yönetimi ve İnsan Kaynakları Başkanlığı eklendi. Sağlık Hizmetleri Dairesi teyit bekleyen adaydır.</p></aside>
 <p>{profiles514.length} kart · {profiles514.filter(r=>r.level==='kurum').length} kurum kaynağı · {profiles514.filter(r=>r.level==='belge').length} ek belgeyle desteklenen · {profiles514.filter(r=>r.level==='aday').length} aday · {profiles514.filter(r=>r.level==='eksik').length} kaynak eksik. İletişim, görev ve başvuru bilgileri ayrı değerlendirilir.</p>
 <Tracking515 watch={watch} loading={loading}/>
 <div className="grid gap-2 sm:grid-cols-2">
 <input className={field} value={q} onChange={e=>set(e.target.value)} placeholder="Kurum, bakanlık veya GTİP ara"/>
 <select aria-label="Bakanlık" className={field} value={parent} onChange={e=>filter(e.target.value)}><option value="">Tüm gruplar</option>{[...new Set(profiles514.map(r=>r.parent).filter(Boolean))].map(p=><option key={p}>{p}</option>)}</select>
 <select aria-label="Eksik alan" className={field} value={gap} onChange={e=>choose(e.target.value)}><option value="">Tüm kayıtlar</option><option value="any">Eksik bilgisi olanlar</option>{labels514.map((n,i)=><option key={n} value={i}>{n} eksik</option>)}</select><select aria-label="Kurum kaynağı" className={field} value={sourceFilter} onChange={e=>chooseSource(e.target.value)}><option value="">Tüm kaynak durumları</option><option value="kurum">Kurum kaynağı</option><option value="belge">Ek resmî belge / arşiv</option><option value="aday">Güncel teyit bekleyen aday</option><option value="eksik">Kaynak eksik</option></select></div>
 <div className="flex flex-wrap justify-between gap-2"><strong>{list.length} / {profiles514.length} kayıt</strong><label><input type="checkbox" checked={only} onChange={e=>toggle(e.target.checked)}/> Gümrük ilişkisi tanımlı</label><button disabled={!list.length} className="underline" onClick={report}>Eksik alan raporu indir</button></div>
 <div className="max-h-[65vh] overflow-auto">{list.map(r=><details className="border-b py-3" key={r.name}><summary className="cursor-pointer font-semibold">{r.name} · {15-r.missing}/15 dolu <span className="text-amber-700 dark:text-amber-300"> · {r.missing} eksik · {({kurum:'Kurum kaynağı',belge:'Resmî belge / arşiv',aday:'Teyit bekliyor',eksik:'Kaynak eksik'} as Record<string,string>)[r.level]}</span></summary>
 <p>{r.note}</p><p className="py-2">{r.type} · {r.links.map(([title,url])=>link(title,url))}</p>
 <dl className="grid gap-2 sm:grid-cols-2">{labels514.map((k,i)=>{
 const v=r.values[i]
 return <div key={k} className="min-w-0 break-words rounded-lg bg-slate-100 p-3 text-slate-900"><dt className="font-semibold">{k}</dt><dd>{!v?<span className="text-amber-800">Bilgi eksik</span>:/^https?:\/\//.test(v)?link(i===11?'Başvuruyu aç':new URL(v).hostname,v):v}</dd></div>
 })}</dl></details>)}</div></div>
}

export function InstitutionMatches514({code}:{code:string}){
 if(!code)return null
 const hits=matchProfiles514(code)
 return <details className="rounded-lg border p-3"><summary className="cursor-pointer font-semibold">V51.5 · {hits.length} kurum araştırma adayı</summary>
 <p>Fasıl ve cetvel eşleşmeleri ön izin zorunluluğu oluşturmaz. Her ürün için kapsam ve güncel şartlar ayrıca incelenir.</p>
 {!hits.length&&<p>Eşleşme bulunmadı; elle inceleyin.</p>}
 {hits.map(r=><details key={r.name} className="border-b py-2"><summary className="cursor-pointer">{r.name}</summary>
 <p>{r.values[10]||'Belge bilgisi eksik'}</p><p>{r.values[4]||'Telefon eksik'} · {r.values[5]||'E-posta eksik'}</p>
 {r.links.filter(([title])=>!title.includes('arşiv')&&!title.includes('2026 tüzüğü')).map(([title,url])=>link(title,url))}
 {r.values[11]?link('Başvuru / form',r.values[11]):<p>Doğrudan başvuru formu eksik.</p>}
 {r.guides.map(g=><div key={g.url}><p>{g.title} · {g.note}</p>{g.docs.map(d=><p key={d}>• {d}</p>)}</div>)}<p>Ücret: {r.values[12]||'Güncel ücret teyit edilmedi'} · Süre: {r.values[13]||'Geçerlilik teyit edilmedi'}</p>
 </details>)}</details>
}
