import {reportCoverage76} from './utils/customs76'
import {useEffect,useMemo,useRef,useState} from 'react'
import type {DeclarationHeaderData as H,DeclarationLineItem as L,DeclarationDocumentFile as D} from './types/tariff'
import {package64,mapping64} from './utils/gbs64'
import {downloadTextFile} from './utils/csvHelper'
const button='rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-teal-50 disabled:opacity-40'
type Props={header:H;lines:L[];docs:D[];hashes:string[];ready:boolean;readOnly:boolean;jump:(id:string)=>void}
export function Gbs64({header,lines,docs,hashes,ready,readOnly,jump}:Props){
 const [files,setFiles]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[confirmed,setConfirmed]=useState('')
 const [lastPackage,setLastPackage]=useState<{id:string;scope:string;expected:string[]}|null>(null)
 const [report,setReport]=useState<ReturnType<typeof reportCoverage76>|null>(null)
 const scope=useMemo(()=>JSON.stringify([ready,header,lines,docs.map(d=>[d.id,d.category,d.name,d.categoryUnconfirmed]),hashes]),[ready,header,lines,docs,hashes])
 const current=useRef(scope);current.current=scope
 useEffect(()=>{setFiles(false);setConfirmed('');setReport(null);setLastPackage(null);setMessage('')},[scope])
 const allowed=ready&&!readOnly&&confirmed===scope&&!busy
 const permits=lines.reduce((n,l)=>n+(l.permitTasks?.length||0),0)
 async function download(kind:'package'|'mapping'){
  if(!allowed)return
  const at=scope
  if(kind==='package'&&!window.confirm(files?'Bu dosya müşteri bilgilerini ve belgelerin içeriklerini kapsar. Yalnız yetkili cihazda saklayın. Yerel paket indirilsin mi?':'Bu dosya müşteri ve beyan bilgilerini içerir, belge içermez. Yerel paket indirilsin mi?'))return
  setBusy(true);setMessage('Belge bütünlüğü doğrulanıyor…')
  try {
   const p=await package64(header,lines,docs,ready,hashes,kind==='package'&&files)
   if(current.current!==at)throw Error('Beyan değişti. İç onayı ve paket teyidini yenileyin.')
   const data=kind==='package'?p:mapping64(p)
   downloadTextFile(kind==='package'?'TarifePro-V64-paket.json':'TarifePro-V64-esleme.json',JSON.stringify(data,null,2),'application/json')
   if(kind==='package')setLastPackage({id:p.transferId,scope:at,expected:p.groups.flatMap(g=>g.fields.map(f=>g.id+'|'+f.key))});
   setMessage(kind==='package'?'Yerel paket indirildi. GBS’ye veri gönderilmedi.':'Alan eşleme şablonu indirildi. Gerçek GBS seçicilerini yetkili kullanıcı doğrulamalıdır.')
  }catch(e){setMessage(e instanceof Error?e.message:'Paket oluşturulamadı.')}finally{setBusy(false)}
 }
 async function readReport(f?:File){
  if(!f)return
  setReport(null)
  try{
   if(f.size>2*1024*1024)throw Error('Rapor boyut sınırını aşıyor.')
   const r=JSON.parse(await f.text())
   if(r.schema!=='TarifePro-V64-report'||r.submit!==false||!Array.isArray(r.report)||r.report.length>60000||r.report.some((x:unknown)=>!x||typeof x!=='object'||!('status' in x)||typeof x.status!=='string'))throw Error('V64 rapor biçimi geçersiz.')
   if(!lastPackage||lastPackage.scope!==scope||lastPackage.id!==r.transferId)throw Error('Rapor bu oturumda indirilen son V64 paketiyle eşleşmiyor. Başka kayıtla ilişkilendirilmedi.')
   setReport(reportCoverage76(r.report,lastPackage.expected))
  }catch(e){setMessage((e as Error).message)}
 }
 return <section id="gbs64" className="rounded-xl border-2 border-teal-500/60 bg-white p-4 text-slate-900 dark:border-teal-700 dark:bg-slate-900 dark:text-slate-100">
 <div className="flex flex-wrap justify-between gap-2"><div><h2 className="text-xl font-bold">GBS veri ve belge aktarımı · V74–V75</h2><p className="mt-1 text-sm">Yerel Playwright yordamı · Kullanıcı kontrollü taslak aktarımı</p></div><span className={'self-start rounded-lg px-3 py-2 text-sm font-semibold '+(ready?'bg-teal-100 text-teal-900':'bg-amber-100 text-amber-900')}>{ready?'İç onay tamamlandı':'İç onay / GBS kontrolü bekliyor'}</span></div>
 <div className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Başlık',1],['Kalem',lines.length],['Belge',docs.length],['İzin',permits]].map(([label,n])=><div className="rounded-lg border p-3" key={label}><p className="text-sm">{label}</p><b className="text-xl">{n}</b></div>)}</div>
 <div className="grid items-start gap-3 lg:grid-cols-2">
 <div className="space-y-3 rounded-lg border p-3 text-sm"><h3 className="font-semibold">Aktarım paketi</h3>
 {!ready?<p>Onay ve GBS alan kontrolü tamamlanmadan müşteri verisi içeren paket açılamaz.</p>:<><label className="flex items-start gap-2"><input type="checkbox" checked={confirmed===scope} disabled={readOnly||busy} onChange={e=>setConfirmed(e.target.checked?scope:'')}/> Yetkili kullanıcıyım; doğru beyanı seçip GBS kayıtlarını ve nihai tescili kendim kontrol edeceğim.</label>
 <label className="flex items-start gap-2"><input type="checkbox" checked={files} disabled={readOnly||busy} onChange={e=>setFiles(e.target.checked)}/> TarifePro’da saklanan belge kopyalarını pakete ekle (PDF/JPG/PNG/WebP; toplam 17 MB). Dosya içeriği açıkça seçilmeden pakete alınmaz.</label></>}
 <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>download('package')} disabled={!allowed}>{busy?'Hazırlanıyor…':'V64 paketi indir'}</button><button className={button} onClick={()=>download('mapping')} disabled={!allowed}>Eşleme şablonunu indir</button>{!ready&&<button className={button} onClick={()=>jump('approval')}>İç onaya git</button>}</div>
 <p>Belge tür kodları ve GBS’ye özgü seçenekler teyit edilmeden yazılmaz. Vergi ve sistem alanları karşılaştırma amaçlıdır.</p></div>
 <div className="space-y-3 rounded-lg border p-3 text-sm"><h3 className="font-semibold">Windows / yerel bilgisayar</h3>
 <div className="flex flex-wrap gap-2"><a className={button} href="/gbs-v64-local.mjs" download>Playwright aktarım aracı</a><a className={button} href="/gbs-v64-kurulum.bat" download>Windows kurulum BAT</a><a className={button} href="/gbs-v64-kilavuz.txt" download>Türkçe kılavuz</a></div>
 <p>İndirilen dosyaları aynı özel klasöre koyun. Node.js mevcutsa BAT dosyası yalnız yerel Playwright ve Chromium kurulumunu yapar. GBS ekranında seçicileri yetkili kullanıcı eşler.</p>
 <code className="block break-all rounded bg-slate-100 p-2 text-slate-900">node gbs-v64-local.mjs TarifePro-V64-paket.json TarifePro-V64-esleme.json</code>
 <code className="block break-all rounded bg-slate-100 p-2 text-slate-900">node gbs-v64-local.mjs TarifePro-V64-paket.json TarifePro-V64-esleme.json --dry-run</code><p>V74 çevrimdışı eşleme ön denetimi: tarayıcı açmaz, bağlantı kurmaz, müşteri verilerini yazdırmaz. Ekrandaki seçiciler yalnız gerçek yetkili GBS oturumunda teyit edilebilir.</p><p>GBS oturumu elle açılır. Eşlenen metin, sayı, seçim, onay kutusu, satır ve dosya alanları işlenir; otomatik tescil, parola kaydı veya gizli yükleme yapılmaz.</p></div>
 </div>
 <details className="mt-3 rounded-lg border p-3 text-sm"><summary className="cursor-pointer font-semibold">Yerel aktarım raporu (cihazda)</summary><p className="my-2">Bu oturumda indirilen son paketle eşleşen yerel raporu seçin. Yalnız durum sayıları görüntülenir; arşive yazılmaz ve GBS kabulünü ispatlamaz.</p><label className={button+' inline-block cursor-pointer'}>Rapor aç<input type="file" accept=".json,application/json" className="sr-only" onChange={e=>{void readReport(e.target.files?.[0]);e.target.value=''}}/></label>
 {report&&<p className="mt-2">{report.total} işlem · {report.verified} alan eşleşti · {report.files} dosya alanına verildi, kabul teyidi gerekli · {report.skipped} atlandı · {report.issues} inceleme · {report.unique}/{report.expected} benzersiz alan raporlandı · {report.missing} raporlanmadı · {report.repeated} tekrar. GBS kabulü değildir.</p>}</details>
 <p role="status" className="mt-2 text-sm">{message}</p>
 </section>
}
