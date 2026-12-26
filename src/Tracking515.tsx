import {useState} from 'react'
import {profiles515,watchUrls515,type Watch515} from './data/review515'
import {downloadTextFile} from './utils/csvHelper'
const urls=watchUrls515()
export function Tracking515({watch,loading=false}:{watch:Watch515;loading?:boolean}){
 const [filter,set]=useState('')
 const rows=[...urls].map(([url,names])=>({url,names,...watch[url]}))
 const shown=rows.filter(x=>!filter||(filter==='pending'?!x.checked:filter==='changed'?!!x.changeAt:x.state===filter))
 const changed=rows.filter(x=>x.changeAt)
 const checked=rows.filter(x=>x.checked)
 const affected=profiles515.filter(p=>changed.some(c=>c.names.includes(p.name)))
 return <details className="space-y-2 rounded-lg border p-3"><summary className="cursor-pointer font-semibold">V51.5 · Kurum bağlantı takibi</summary>
 <p>{loading?'Son tarama yükleniyor…':checked.length+' / '+rows.length+' bağlantıda kontrol geçmişi · '+rows.filter(x=>x.state==='unknown').length+' erişim belirsiz · '+changed.length+' değişiklik işareti'}</p>
 <p>Günlük mevzuat çalışmasında en eski 12 bağlantı denenir. İlk tam tur birden çok gün alır. HEAD yanıtı yalnız erişim ve sunucu etiketini gösterir; içeriği veya güncel mevzuatı doğrulamaz. Yönlendirmeler izlenmez.</p>
 <label>Durum <select className="rounded border bg-white p-1 text-slate-900" value={filter} onChange={e=>set(e.target.value)}><option value="">Tümü</option><option value="pending">Henüz denenmedi</option><option value="unknown">Erişim belirsiz</option><option value="ok">Erişildi</option><option value="changed">Değişiklik işareti</option></select></label>
 <button className="ml-3 underline" onClick={()=>downloadTextFile('TarifePro-kaynak-takibi.txt',shown.map(r=>[r.names.join(', '),r.url,r.checked||'Henüz denenmedi',r.detail||'',r.changeAt||''].join(' · ')).join('\n'),'text/plain;charset=utf-8')}>Raporu indir</button>
 <div className="max-h-64 overflow-auto">{shown.map(r=><div className="border-b py-2 break-words" key={r.url}><a href={r.url} target="_blank" rel="noreferrer" className="underline">{r.names.join(' · ')}</a><p>{r.checked?new Date(r.checked).toLocaleString('tr-TR',{timeZone:'Asia/Famagusta'})+' · '+r.detail:'Henüz denenmedi'}{r.changeAt?' · Son değişim işareti: '+new Date(r.changeAt).toLocaleString('tr-TR',{timeZone:'Asia/Famagusta'}):''}</p></div>)}</div>
 {changed.length>0&&<div><strong>İncelenecek alanlar</strong><p>Sunucu etiketi değişen kurumlar için yalnız aday GTİP kapsamı. Resmî metni inceleyip GTİP ve yürürlük tarihini onaylayın; ardından Mevzuat ve Denetim Merkezi'nde etki raporunu çalıştırın.</p>{affected.map(r=><p key={r.name}>{r.name} · {r.values[9]||'GTİP kapsamı belirlenmedi'}</p>)}</div>}
 </details>
}
