import {useState} from 'react'
import type {DeclarationDocumentFile} from './types/tariff'
export async function extract(file:File){
 const data=await new Promise<string>((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(file)})
 const d:DeclarationDocumentFile={id:'local',name:file.name,category:'permit',explicitCategory:true,sizeBytes:file.size,mimeType:(file.type||'application/pdf') as DeclarationDocumentFile['mimeType'],base64Data:data}
 const {readLocal}=await import('./utils/localRead')
 await readLocal([d],[])
 return d.rows?.map(r=>({text:r.text.trim(),page:r.page})).filter(r=>r.text)||[]
}
type Rows=Awaited<ReturnType<typeof extract>>
function diff(a:Rows,b:Rows){
 const counts=new Map<string,number>()
 b.forEach(r=>counts.set(r.text,(counts.get(r.text)||0)+1))
 return a.filter(r=>{const n=counts.get(r.text)||0;if(!n)return true;counts.set(r.text,n-1);return false})
}
export function Law27(){
 const [names,name]=useState(['','']); const [docs,set]=useState<Rows[]>([[],[]]),[busy,wait]=useState(false),[msg,note]=useState(''),[q,query]=useState('')
 const both=docs.every(d=>d.length)
 return <details className="rounded border p-3"><summary className="cursor-pointer font-bold">Mevzuat PDF okuma ve karşılaştırma</summary>
 <p>Resmî bağlantıdan indirdiğiniz PDF’leri seçin. Metin ve taranmış sayfalar cihazda okunur. Satır düzeni ve OCR farkları yanıltabilir. Sonucu aslıyla kontrol edin.</p>
 {docs.map((_,i)=><label key={i} className="my-2 block">{i?'Yeni':'Eski'} PDF<input disabled={busy} className="block w-full" type="file" accept="application/pdf" onChange={async e=>{
 const f=e.target.files?.[0];if(!f)return
 e.target.value=''; name(names.map((v,j)=>i===j?f.name:v));wait(true);note('Okunuyor…')
 let rows:Rows=[]
 try{rows=await extract(f);if(!rows.length)throw Error();note('')}catch{note('PDF okunamadı. Şifresiz ve okunaklı bir dosya seçin.')}finally{set(docs.map((v,j)=>j===i?rows:v));wait(false)}
 }}/></label>)}
 <p role="status">{msg}</p><input className="w-full rounded border bg-transparent p-2" placeholder="Metin içinde ara" value={q} onChange={e=>query(e.target.value)}/>
 {docs.map((d,i)=>{
 const rows=(both?diff(d,docs[1-i]):d).filter(r=>r.text.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')))
 return <div key={i}><b>{i?'Yeni':'Eski'} metin · {names[i]} {both?'· yalnız bu sürümde':''} ({rows.length})</b><div className="max-h-48 overflow-auto">{rows.map((r,j)=><p className="break-words" key={j}>s. {r.page} · {r.text}</p>)}</div></div>
 })}</details>
}
