import {useMemo,useState} from 'react'
import {summarizeLaw762,queryLaw762,coverage762,rateMatrix762,type LawSummary762} from './utils/law762'
import type {Law} from './utils/law31'
import type {Edition} from './utils/tariffEdition'
import type {OriginRegime,TariffItem} from './types/tariff'
import {downloadTextFile} from './utils/csvHelper'
const field='w-full min-w-0 rounded-lg border bg-white p-2 text-slate-900'
const btn='rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50'
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia'}).format(new Date())
export function RateMatrix762({matrix}:{matrix:ReturnType<typeof rateMatrix762>}){
 return <div className="space-y-2"><p>{matrix.edition||'Onaylı tarihli cetvel satırı yok'}. Aşağıdaki matrah adları hesap motorunun mevcut yöntemini gösterir; mevzuat teyidi değildir.</p>{matrix.issues.map(s=><p key={s} className="text-amber-700 dark:text-amber-300">{s}</p>)}
 <div className="overflow-auto"><table className="w-full text-sm text-left"><thead><tr className="border-b"><th>Vergi / fon</th><th>Matrah / ölçü</th><th>Oran / maktu</th><th>Kaynak</th></tr></thead><tbody>{matrix.taxes.map(t=><tr key={t.key} className="border-b"><td className="p-2">{t.label}</td><td>{t.basis}{t.rule?' · '+t.rule.unit:''}</td><td>{t.percent===undefined?'Eksik':'%'+t.percent}{t.rule?' · özel %'+t.rule.percent+' + '+t.rule.fixed+' TL; eşik '+t.rule.threshold+'; asgari '+t.rule.minimum:''}</td><td>{t.source?<a href={t.source} className="underline" target="_blank" rel="noreferrer">Cetvel / kural</a>:'Eksik'}</td></tr>)}{matrix.funds.map(f=><tr key={f.key} className="border-b"><td className="p-2">{f.label}</td><td>{f.rule?f.rule.basis+' · '+f.rule.unit+' · KDV '+(f.rule.kdvIncluded?'dahil':'hariç'):'Eksik'}</td><td>{f.rule?f.rule.status+' · %'+f.rule.percent+' + '+f.rule.fixedTry+' TL':'Eksik'}</td><td>{f.rule?<a href={f.rule.source} target="_blank" rel="noreferrer" className="underline">{f.rule.article}</a>:'Eksik'}</td></tr>)}</tbody></table></div><p>İstisna kapsamı: {matrix.exceptions||'Tarih ve ürün bazlı teyit gerekli'}</p>
 {matrix.funds.filter(f=>f.rule).map(f=><p key={f.key} className="text-sm">{f.label}: {f.rule!.scope} · {f.rule!.from}–{f.rule!.until} {f.rule!.proof?' · Kanıt: '+f.rule!.proof:''}</p>)}
 </div>
}
export function LawEvidence762({summaries,date,code,query=''}:{summaries:LawSummary762[];date:string;code:string;query?:string}){
 const r=useMemo(()=>queryLaw762(summaries,date,code,query),[summaries,date,code,query])
 return <div className="space-y-2">
 <div className="flex flex-wrap gap-2 text-sm"><span>{r.active.length} tarih aralığında madde adayı</span><span>· {r.conflicts} çelişki adayı</span><span>· {r.unlinked.length} eksik belge</span></div>
 {!r.valid&&<p>Geçerli tarih ve GTİP öneki girin.</p>}
 {!r.evidence.length&&<p>Madde düzeyinde arşiv eşleşmesi yok. Bu, ilgili mevzuatın bulunmadığını veya eşyanın serbest olduğunu göstermez.</p>}
 {r.chains.slice(0,40).map(g=><details key={g.key} className="rounded border p-2"><summary className="font-semibold">{g.article} · {g.rows.length} kayıt {g.conflicts.length?'· Çelişki adayı':''}</summary><p className="text-sm">İlişkili belge zinciri, yürürlükteki birleştirilmiş kanun metni değildir. Eski/yeni hükmü ve ek kapsamı asıl belgelerden karşılaştırın.</p>{g.rows.map(e=><article className="border-t py-2" key={e.id}><a className="underline font-semibold" href={e.url} target="_blank" rel="noreferrer">{e.title}</a> · {e.reference||'Kayıt numarası eksik'} · s. {e.record.page}<p>{e.record.from} – {e.record.until||'Son tarih teyidi gerekli'}</p><p className="break-words">{e.record.quote}</p><div className="grid gap-1 sm:grid-cols-2"><p className="rounded bg-slate-100 p-2 text-slate-900">Önce: {e.record.oldValue}</p><p className="rounded bg-teal-50 p-2 text-teal-950">Sonra: {e.record.newValue}</p></div><p>{e.record.effect} · {e.record.scope} · GTİP {e.record.codes.join(', ')}</p></article>)}</details>)}
 <details><summary>Diğer tarihli veya eksik teyitli kayıtlar ({r.evidence.length-r.active.length})</summary>{r.evidence.filter(e=>!r.active.some(a=>a.id===e.id)).slice(0,80).map(e=><p key={e.id} className="border-t py-2">{e.title} · {e.record.article} · s. {e.record.page} · {e.state} · {e.issues.join(' · ')}</p>)}</details>
 <details><summary>Eksik madde bağlantıları ({r.unlinked.length})</summary>{r.unlinked.slice(0,80).map(d=><p key={d.id}>{d.title} · {d.issues.join(' · ')||'Madde kaydı yok'}</p>)}</details>
 </div>
}
export function Law762({laws,items,editions}:{laws:Law[];items:TariffItem[];editions:Edition[]}){
 const [date,when]=useState(today),[code,setCode]=useState(''),[query,setQuery]=useState(''),[regime,setRegime]=useState<OriginRegime>('third_country')
 const summaries=useMemo(()=>summarizeLaw762(laws),[laws]),coverage=useMemo(()=>coverage762(summaries,date,items),[summaries,date,items]),matrix=useMemo(()=>rateMatrix762(editions,date,code,regime),[editions,date,code,regime])
 return <section className="space-y-3 rounded-xl border p-4"><h2 className="text-lg font-bold">Madde zinciri, GTİP ve yürürlük denetimi</h2>
 <div className="grid gap-2 sm:grid-cols-3">{[['Arşiv belgesi',summaries.length],['Madde önekiyle eşleşen GTİP',coverage.linked],['Madde eşleşmesi eksik',coverage.unlinked]].map(([l,n])=><div className="rounded border p-3" key={l}><div>{l}</div><b className="text-xl">{n}</b></div>)}</div>
 <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"><label>İnceleme tarihi<input type="date" className={field} value={date} onChange={e=>when(e.target.value)}/></label><label>GTİP / fasıl<input className={field} value={code} maxLength={12} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label><label>Terimlerle mevzuat ara<input className={field} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Örn. ithalat izin"/></label><label>Menşe rejimi<select className={field} value={regime} onChange={e=>setRegime(e.target.value as OriginRegime)}><option value="third_country">Üçüncü ülke</option><option value="tr_origin">Türkiye</option><option value="eu_eur1">AB</option><option value="sta_origin">STA</option></select></label></div>
 <LawEvidence762 summaries={summaries} date={date} code={code} query={query}/>
 {code.length===12&&<RateMatrix762 matrix={matrix}/>}
 <button className={btn} onClick={()=>downloadTextFile('TarifePro-mevzuat-kapsam.json',JSON.stringify({date,code,query,coverage,results:queryLaw762(summaries,date,code,query),automaticActivation:false},null,2),'application/json')}>Madde ve kapsam raporu indir</button>
 </section>
}
