import {InstitutionMatches514} from "./Cards514"
import {Bank513} from "./Bank513"
import {Sources51} from "./Directory51"
import {useState,useMemo} from 'react'
import type {DeclarationLineItem as Line,TariffItem} from './types/tariff'
import {KKTC_PRODUCT_PERMIT_RULES as rules} from './data/kktcInstitutions'
import {getItemAuthorities} from './utils/kktcTariffRules'
import {within42,expiry42} from './utils/permit42'
export function Permit42({lines,items,date,patch}:{lines:Line[],items:Map<string,TariffItem>,date:string,patch:(id:string,p:Partial<Line>)=>void}){
 const [id,set]=useState(''),[filter,choose]=useState('')
 const day=date||new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia'}).format(new Date())
 const list=useMemo(()=>lines.map(l=>{
 const code=l.gtip.replace(/[. ]/g,'')
 const item=items.get(code)
 const matches=rules.filter(r=>within42(r.gtipRange,code))
 const agencies=item?getItemAuthorities(item):[]
 const tasks=l.permitTasks||[]
 const urgent=tasks.some(t=>t.state!=='verified'||expiry42(t.validUntil,day)!=='30 günden fazla')
 const restricted=matches.some(r=>r.regimeStatus.includes('Yasak'))||agencies.some(a=>a.permitStage.includes('Yasak'))
 return {l,code,matches,agencies,tasks,urgent,restricted}
 }),[lines,items,day])
 const shown=list.filter(x=>!filter||(filter==='risk'?x.restricted:filter==='task'?x.urgent:filter==='prior'?x.matches.some(r=>r.regimeStatus==='Ön İzin Zorunlu'):[...x.matches.map(r=>r.primaryAuthority+' '+r.secondaryAuthorities.join(' ')),...x.agencies.map(a=>a.department+' '+a.ministry)].some(v=>v.includes(filter))))
 const row=shown.find(x=>x.l.id===id)||shown[0]
 const box='w-full min-w-0 rounded-lg border bg-white p-2'
 return <details id="permit43" className="rounded-xl border border-teal-300 bg-white p-4 text-sm text-slate-900">
 <summary className="cursor-pointer font-bold text-teal-900">İzin ve Yasaklar Merkezi · {list.filter(x=>x.restricted).length} yasak / kota adayı · {list.filter(x=>x.urgent).length} kalemde görev uyarısı</summary>
 <div className="mt-3 space-y-3">
 <p>Yerleşik rehberdeki GTİP aralıkları geniş olabilir. Ürün, menşe ve işlem kapsamını güncel resmî kaynakla doğrulayın. Eşleşme olmaması serbest ithalat anlamına gelmez.</p>
 <div className="grid gap-2 sm:grid-cols-2">
 <select aria-label="İzin filtresi" className={box} value={filter} onChange={e=>choose(e.target.value)}><option value="">Tüm kalemler</option><option value="risk">Yasak / kota / özel izin</option><option value="prior">Ön izin</option><option value="task">Açık görev veya süre uyarısı</option>{['Sağlık','Veteriner','Zirai Karantina','Tarım','BTHK','Çevre'].map(k=><option key={k}>{k}</option>)}</select>
 <select aria-label="İzin kalemi" className={box} value={row?.l.id||''} onChange={e=>set(e.target.value)}>{shown.map(x=><option key={x.l.id} value={x.l.id}>{x.l.lineNo} · {x.code} · {x.l.rawDescription}</option>)}</select></div>
 {!row?<p>{lines.length?'Filtreyle eşleşen kalem yok.':'Önce beyan kalemi ekleyin.'}</p>:<>
 <p className="font-bold">Görevler · {date?'Tescil tarihi':'Bugün'} {day}</p>
 {row.tasks.map((t,j)=><p key={j} className="rounded bg-slate-100 p-2">{t.document} · {t.state==='verified'?'Teyit edildi':'Açık'} · {t.validUntil} · {expiry42(t.validUntil,day)}</p>)}
 <p>Görevleri kalem inceleme ekranında tamamlayın. Açık veya tescilde süresi geçmiş görevler iç onayı engeller.</p>
 <InstitutionMatches514 code={row.code}/>
 <Bank513 compact code={row.code} desc={row.l.rawDescription}/>
 <Sources51 code={row.code} existing={row.tasks.map(t=>t.document)} full={row.tasks.length>=12} add={(authority,document)=>patch(row.l.id,{permitTasks:[...row.tasks,{document,authority,scope:row.code,assignee:"",due:"",validUntil:"",reference:"",state:"missing"}]})}/>
 {row.agencies.map(a=><p key={a.id+a.department} className={a.severity==='kritik'?'font-bold text-red-800':''}>{a.department} · {a.permitStage}</p>)}
 {!row.matches.length&&<p>Belge listesi için aralık eşleşmesi yok. Elle inceleyin.</p>}
 {row.matches.map(r=><article key={r.id} className="space-y-2 rounded-lg border p-3">
 <strong className={r.regimeStatus.includes('Yasak')?'text-red-800':'text-teal-800'}>{r.regimeStatus} · {r.productGroup}</strong>
 <p>{r.gtipRange} · {r.primaryAuthority}</p><p>{r.secondaryAuthorities.join(' · ')}</p>
 <p>{r.tradeRegimeNote}</p>
 {r.requiredDocuments.map(doc=>{
 const exists=row.tasks.some(t=>t.document===doc&&t.authority===r.primaryAuthority)
 return <button type="button" key={doc} className={box+' text-left text-teal-800 disabled:text-slate-500'} disabled={exists||row.tasks.length>=12} onClick={()=>patch(row.l.id,{permitTasks:[...row.tasks,{document:doc,authority:r.primaryAuthority,scope:row.code,assignee:'',due:'',validUntil:'',reference:'',state:'missing'}]})}>{exists?'Görevde':row.tasks.length>=12?'Görev sınırı doldu':'+ Göreve ekle'} · {doc}</button>
 })}</article>)}
 </>}
 </div></details>
}
