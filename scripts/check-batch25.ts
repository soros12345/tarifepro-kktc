import assert from 'node:assert/strict'
import {BATCH_LIMIT,BATCH_BYTES,BATCH_DEFAULT_WORKERS,groupBatch25,batchSize25} from '../src/utils/batch25'
import {queue62} from '../src/utils/operations63'
import {prepare53} from '../src/utils/prepare53'
import {createInitialDeclarationHeader,buildDeclarationLine,recalculateDeclaration} from '../src/utils/declarationEngine'
import type {DeclarationDocumentFile} from '../src/types/tariff'
const files=Array.from({length:25},(_,i)=>['invoice','packing_list','origin','transport'].map(name=>({name:name+'.pdf',type:'application/pdf',size:1024,webkitRelativePath:'root/SEVK'+String(i+1).padStart(2,'0')+'/'+name+'.pdf'}))).flat()
const groups=groupBatch25(files)
assert.equal(BATCH_LIMIT,25)
assert.equal(BATCH_DEFAULT_WORKERS,2)
assert.equal(groups.length,25)
assert(groups.every(g=>g[1].length===4))
assert.throws(()=>groupBatch25([...files,{...files[0],webkitRelativePath:'root/SEVK26/invoice.pdf'}]),/25/)
assert.throws(()=>groupBatch25([]))
assert.throws(()=>groupBatch25([{...files[0],webkitRelativePath:'',name:'invoice.pdf'}]))
assert.equal(groupBatch25(files.map(f=>({...f,name:f.webkitRelativePath.split('/')[1]+'__'+f.name,webkitRelativePath:''}))).length,25)
assert.doesNotThrow(()=>batchSize25([{...files[0],size:BATCH_BYTES}]))
assert.throws(()=>batchSize25([{...files[0],size:BATCH_BYTES+1}]),/17 MB/)
let active=0,peak=0
const results=new Map<string,string>()
const errors=await queue62(groups,3,async ([name,fs],i)=>{
 active++;peak=Math.max(peak,active)
 try{
  const h=createInitialDeclarationHeader()
  const docs:DeclarationDocumentFile[]=fs.map((f,j)=>({id:name+'-'+j,name:f.name,mimeType:'application/pdf',category:f.name.split('.')[0] as DeclarationDocumentFile['category'],categoryUnconfirmed:false,explicitCategory:true,base64Data:btoa(String(j)),sizeBytes:1}))
  const prepared=await prepare53(docs,h,async (copy,header,progress)=>{
   await new Promise(r=>setTimeout(r,2))
   if(i===8)throw Error('synthetic OCR error')
   const line=buildDeclarationLine({id:name+'-line',lineNo:1,rawDescription:'Synthetic test',hsFromInvoice:'',suggestedGtip:'',quantity:2,unit:'adet',totalFob:100,grossWeightKg:2,netWeightKg:1,packageCount:1,header,items:[]})
   progress(copy.length,copy.length)
   return {nextHeader:header,builtLines:[line],summary:'Test',observations:[],foundContentTypes:['invoice','packing_list','origin','transport']}
  },()=>true,()=>{})
  const result=recalculateDeclaration(prepared.transfer.nextHeader,prepared.transfer.builtLines)
  assert.equal(result.lines.length,1)
  assert.equal(result.lines[0].confirmedGtip,undefined)
  assert.equal(prepared.docs.length,4)
  assert(!prepared.transfer.nextHeader.exchangeRateChecked)
  results.set(name,prepared.transfer.nextHeader.caseId!)
 }finally{active--}
})
assert.equal(peak,3)
assert.equal(results.size,24)
assert.equal(new Set(results.values()).size,24)
assert.equal(errors.length,1)
assert.equal(errors[0].index,8)
const completed=new Set<number>()
await queue62(groups,2,async(_,i)=>{completed.add(i)})
assert.equal(completed.size,25)
console.log('V76.21 OK · 25 sevkiyat, 100 sentetik belge, 26 reddi, 17 MB sınırı, 3 paralel iş, 1 hata sonrası 24 başarılı taslak, 25/25 kuyruk')
