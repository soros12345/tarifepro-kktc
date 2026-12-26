import {useState} from 'react'
import {fundKeys671,fundNames671} from '../utils/funds671'
import {workbookPath,type WorkbookSource} from '../utils/tariffWorkbook'
import {downloadTextFile} from '../utils/csvHelper'
const sources=[
 ['GKKP · 13/1981, Madde 6 (2025 birleştirilmiş metin)','https://mevzuat.gov.ct.tr/Portals/48/KKTC%20Guvenlik%20Kuvvetleri%20Guclendirme%20Kurumu%20Yasas.pdf','Tütün ile motorlu araç matrahları farklıdır. Sonraki emirname ve istisna kontrolü gerekir.'],
 ['Genel Tarım Sigortası · 27.08.2026 birleştirilmiş tüzük','https://mevzuat.gov.ct.tr/Portals/48/Genel%20Tarm%20Sigortas%20Fonu%20Bitkisel%20Uretim%20Zorunlu%20Sigorta%20Tuzugu27_08_26.pdf','Madde 12 ve ek cetvel; toplam fatura bedeli ve GTİP kapsamı ayrı doğrulanmalı.'],
 ['Turizm teşvik · Resmî Gazete','https://basimevi.gov.ct.tr/','16/1987 ve dönemsel emirnameler; akaryakıt miktarları ve sona erme tarihleri kontrol edilmeli.'],
 ['GBS tarife maketi','https://giris.gbs.gov.ct.tr/tarife-maketi','GTİP, menşe, vergi birimi ve yürürlük kaydı için resmî kontrol.'],
]
export function FundReview671(){
 const [query,setQuery]=useState(''),[source,setSource]=useState<WorkbookSource>(),[message,setMessage]=useState('')
 const code=query.replace(/[.\s]/g,'').trim()
 const rows=/^\d{12}$/.test(code)?source?.rows.filter(r=>String(r[1]??'').replace(/[.\s]/g,'')===code)??[]:[]
 async function load(){try{const r=await fetch(workbookPath);if(!r.ok)throw Error('Dosya açılamadı.');setSource(await r.json());setMessage('')}catch(e){setMessage((e as Error).message)}}
 function template(){
  const rules=fundKeys671.map(key=>({key,source:'',article:'',from:'',until:'',status:'',scope:'',proof:'',basis:'',includeTaxes:[],percent:null,fixedTry:null,unit:'adet',kdvIncluded:null}))
  const t={name:'V67.1 doğrulanacak cetvel',source:'',from:'',until:'',partial:true,rows:[{code:code||'000000000000',description:'',regime:'third_country',rates:{},rules:[],notes:[],keywords:[],exceptions:'',fundRules:rules}]}
  downloadTextFile('v67.1-fon-cetvel-sablonu.json',JSON.stringify(t,null,2),'application/json')
 }
 return <details className="rounded-lg border p-4"><summary className="cursor-pointer font-semibold">V67.1 · Ek mali yükümlülükler ve yürürlük kontrolü</summary>
 <div className="mt-3 space-y-3">
 <p className="text-sm">Excel son değişiklik: 17.12.2025. Değerler inceleme amaçlıdır; yeni aktif oran yok. 26.12.2026 ve sonrası ithalat onayı için üç fonun tarihli, onaylı ve kaleme uygulanmış dayanağı gerekir. Sıfır, muafiyet ve uygulanmaz kayıtları ayrı teyit edilir.</p>
 <div className="grid gap-2 sm:grid-cols-3">{fundKeys671.map((key,i)=><div className="rounded border p-3" key={key}><span className="text-sm">{fundNames671[key]}</span><strong className="block text-lg">{[182,2121,66][i].toLocaleString('tr-TR')}</strong><span className="text-xs">Excel sıfırdan farklı sayısal satır</span></div>)}</div>
 <div className="flex flex-wrap gap-2 items-end"><label>12 haneli GTİP<input className="block rounded border bg-transparent px-2 py-1" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Örn. 240210000000"/></label>
 <button className="rounded border px-3 py-1.5" onClick={()=>void load()} type="button">Excel kaynağını aç</button><button className="rounded border px-3 py-1.5" onClick={template} type="button">Teyitli cetvel şablonu indir</button></div>
 {source&&/^\d{12}$/.test(code)&&<div className="overflow-auto"><table className="w-full text-sm"><thead><tr>{['Satır','Eşya',...fundKeys671.map(k=>fundNames671[k])].map(k=><th className="p-2 text-left" key={k}>{k}</th>)}</tr></thead><tbody>{rows.map(r=><tr className="border-t" key={r[0]}>{[r[0],r[2],r[10],r[12],r[13]].map((v,i)=><td className="p-2" key={i}>{String(v??'').trim()||'Boş / teyitsiz'}</td>)}</tr>)}</tbody></table>{!rows.length&&<p>Excel'de eşleşme yok. Resmî cetvel teyidi gerekir.</p>}{rows.length>1&&<p>Mükerrer kod. Eşya açıklamasına göre resmî kaynakla ayırın.</p>}</div>}
 <p className="text-sm">Şablon doğrulanmamış değer içermez ve doldurulmadan kabul edilmez. GTİP ve rejim bazında üç kuralı, kaynak belge ve maddeyi, tarihleri, matrahı (invoice/cif/cif_plus), varsa önceki vergi bileşenlerini, TL maktu oranı ve birimini, KDV dahil durumunu doldurun; muaf/uygulanmaz için gerekçe ve belge referansı zorunludur. Tarihli cetvel bölümünden inceleyip onaylayın. KDV'ye bağımlı döngüsel matrah ve başka dövizli maktu tutarlar ayrıca doğrulanmalıdır; otomatik varsayılmaz.</p>
 <ul className="space-y-2 text-sm">{sources.map(([name,url,note])=><li key={url}><a href={url} className="underline" target="_blank" rel="noreferrer">{name}</a><div>{note}</div></li>)}</ul>
 {message&&<p role="status">{message}</p>}
 </div></details>
}
