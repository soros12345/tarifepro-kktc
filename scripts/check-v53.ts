import assert from 'node:assert/strict'
import {prepare53,stats53} from '../src/utils/prepare53'
import {createInitialDeclarationHeader,buildDeclarationLine,recalculateDeclaration,buildConsistencyReport} from '../src/utils/declarationEngine'
import {audit52,gbsDraft52} from '../src/utils/preflight52'
import type {DeclarationDocumentFile} from '../src/types/tariff'
const h={...createInitialDeclarationHeader(),currency:'TRY' as const,exchangeRate:1,invoiceNumber:'EXAMPLE',declarationRegistrationDate:'2026-12-25'}
const docs:DeclarationDocumentFile[]=[{id:'a',name:'test.pdf',mimeType:'application/pdf',sizeBytes:1,category:'invoice',categoryUnconfirmed:false,base64Data:'AA=='}]
const line=buildDeclarationLine({id:'line',lineNo:1,rawDescription:'Örnek ürün',hsFromInvoice:'',suggestedGtip:'',quantity:2,unit:'adet',totalFob:100,netWeightKg:1,grossWeightKg:2,packageCount:1,header:h,items:[]})
const read=async(d:DeclarationDocumentFile[],header:typeof h,progress:(done:number,total:number)=>void)=>{
 assert.notEqual(d,docs);assert(d[0].categoryUnconfirmed)
 d[0].categoryUnconfirmed=false;d[0].rows=[];progress(1,1)
 return {nextHeader:header,builtLines:[{...line,confirmedGtip:'fake',decision:{code:'fake'} as any,review52:{a:{} as any}}],foundContentTypes:['invoice' as const],summary:'test',observations:[]}
}
const phases:string[]=[]
const run=()=>prepare53(docs,h,read as any,()=>true,s=>phases.push(s))
const result=await run()
assert.equal(result.transfer.builtLines.length,1)
assert.equal(result.transfer.builtLines[0].confirmedGtip,undefined)
assert.equal(result.transfer.builtLines[0].decision,undefined)
assert.equal(result.transfer.builtLines[0].review52,undefined)
assert.equal(result.transfer.nextHeader.exchangeRateChecked,false)
assert.equal(docs[0].rows,undefined)
assert(phases.some(s=>s.includes('1 / 1')))
assert.equal((await run()).transfer.builtLines.length,1)
await assert.rejects(()=>prepare53(docs,h,read as any,()=>false,()=>{}),/dosya değişti/)
await assert.rejects(()=>prepare53([],h,read as any,()=>true,()=>{}),/yükleyin/)
await assert.rejects(()=>prepare53(docs,h,async(d,h,p)=>({...await read(d,h as any,p),builtLines:[]}),()=>true,()=>{}),/kalemi bulunamadı/)
await assert.rejects(()=>prepare53(docs,h,async()=>{throw Error('OCR başarısız')},()=>true,()=>{}),/OCR başarısız/)
await assert.rejects(()=>prepare53(docs,h,async(d,h,p)=>{const r=await read(d,h as any,p);d[0].categoryUnconfirmed=true;return r},()=>true,()=>{}),/türlerini/)
const {lines,totals}=recalculateDeclaration(result.transfer.nextHeader,result.transfer.builtLines)
const consistency=buildConsistencyReport(result.transfer.nextHeader,lines,totals,result.docs,result.transfer.foundContentTypes)
const audit=audit52(result.transfer.nextHeader,lines,result.docs,[],'',consistency.rows)
assert(audit.blocks.length>0)
assert.equal(stats53(lines,h,audit.blocks.map(b=>b.label),totals.totalTaxesTry).estimate,null)
assert.equal(stats53(lines,h,[],0).pending,1)
assert.throws(()=>gbsDraft52(h,lines,result.docs,false,[]))
console.log('V53 OK · tek akış, belge kopyası, aday GTİP, tekrar, eski taslak koruması, hesap/denetim, onay kapısı')
