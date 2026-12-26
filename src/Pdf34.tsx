import {useEffect,useRef,useState} from 'react'
import {readSlot} from './utils/cloud'
import type {Law} from './utils/law31'
export async function archivePDF(file:File,id:string){
 const {writeSlot}=await import('./utils/cloud')
 const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(file)})
 const slot=id.replace('report-law-','report-lawpdf-')
 await writeSlot(slot,'Mevzuat PDF · '+file.name,{data})
 return slot
}
export function Pdf34({doc,page,close}:{doc:Law,page:number,close:()=>void}){
 const ref=useRef<HTMLCanvasElement>(null)
 const [msg,set]=useState('Sayfa yükleniyor…')
 useEffect(()=>{
 let live=true
 async function render(){
 if(!doc.pdf)return set('Bu eski kaydın PDF kopyası bulunmuyor.')
 const {data}=await readSlot(doc.pdf)
 const pdf=await import('pdfjs-dist')
 pdf.GlobalWorkerOptions.workerSrc='/pdf.js'
 const f=await pdf.getDocument({data:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),isEvalSupported:false}).promise
 try{
 const p=await f.getPage(page),canvas=ref.current
 if(!live||!canvas)return
 const viewport=p.getViewport({scale:1.4})
 canvas.width=viewport.width;canvas.height=viewport.height
 await p.render({canvasContext:canvas.getContext('2d')!,viewport}).promise
 if(live)set('')
 }finally{await f.destroy()}
 }
 render().catch(()=>live&&set('Arşiv sayfası açılamadı. Resmî kaynağı kontrol edin.'))
 return()=>{live=false}
 },[doc,page])
 return <div role="dialog" className="fixed inset-4 z-[110] overflow-auto rounded-xl bg-white p-4 text-black"><div className="sticky top-0 bg-white p-3"><button className="mr-4 rounded border p-2" onClick={close}>Kapat</button><a className="underline" href={doc.url.split('#')[0]+'#page='+page} target="_blank" rel="noreferrer">Kaynak · s. {page}</a></div>{msg}<canvas className="mx-auto max-w-full" ref={ref}/></div>
}
