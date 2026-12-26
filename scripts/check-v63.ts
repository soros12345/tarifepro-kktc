import assert from 'node:assert/strict'
import {rows55,precedent56,changes57,check58,permits59,valuation60,simulate61,queue62,duplicate62,transfer54,audit63,taxes58} from '../src/utils/operations63'
import {createInitialDeclarationHeader,buildDeclarationLine,buildTaxInputForLine,recalculateDeclaration} from '../src/utils/declarationEngine'
import {calculateImportTaxes} from '../src/utils/taxCalculator'
import {buildReplay} from '../src/utils/declarationReplay'
import {audit52} from '../src/utils/preflight52'
import type {DeclarationDocumentFile,DeclarationLineItem,SourceRow} from '../src/types/tariff'
import type {Replay} from '../src/utils/tariffEdition'
const h={...createInitialDeclarationHeader(),invoiceNumber:'NEW',invoiceDate:'2026-12-24',declarationRegistrationDate:'2026-12-25',importerName:'Örnek Alıcı',importerTaxNo:'123456',exporterName:'Örnek Satıcı',exporterCountry:'TR',originCountry:'TR',transportDocNo:'BL-001',currency:'TRY' as const,exchangeRate:1,incoterm:'FOB',totalFreightAmount:10,totalInsuranceAmount:5}
const doc=(i:number,category:DeclarationDocumentFile['category']):DeclarationDocumentFile=>({id:String(i),name:category+'.pdf',mimeType:'application/pdf',sizeBytes:1,category,base64Data:btoa(String(i)),categoryUnconfirmed:false})
const docs=[doc(1,'invoice'),doc(2,'packing_list'),doc(3,'origin'),doc(4,'transport')],hashes=docs.map((d,i)=>String(i).repeat(64))
const base=buildDeclarationLine({id:'l1',lineNo:1,rawDescription:'Örnek motor yağı',hsFromInvoice:'271019',suggestedGtip:'',quantity:2,unit:'adet',totalFob:100,netWeightKg:1,grossWeightKg:2,packageCount:1,header:h,items:[]})
const line:DeclarationLineItem={...base,gtip:'271019000000',suggestedGtip:'271019000000',confirmedGtip:'271019000000',isCatalogMatched:true,decision:{code:'271019000000',reason:'Örnek'} as any,gvRate:5,kdvRate:16,fifRate:2,fifPerUnitTry:1,rihtimRate:4,stopajRate:4,gtsfRate:2,bandrolRate:1}
const computed=recalculateDeclaration(h,[line]),l=computed.lines[0]
const input=buildTaxInputForLine(h,l),calc=calculateImportTaxes(input)
// V54: approved handoff; never submission or selectors.
assert.throws(()=>transfer54(h,[l],docs,false,hashes))
const transfer=transfer54(h,[l],docs,true,hashes)
assert.equal(transfer.submit,false);assert(transfer.fields.every(f=>f.selector===null&&!f.verified));assert(!JSON.stringify(transfer).includes('base64Data'))
// V55: preserve page and horizontal order, no merging across pages.
const sr=(page:number,x:number,y:number,text:string):SourceRow=>({page,x,y,text,w:.1,h:.012})
assert.deepEqual(rows55([sr(2,.3,.2,'2'),sr(1,.4,.2,'10.00'),sr(1,.1,.201,'Motor'),sr(1,.3,.2,'2'),sr(2,.1,.2,'Vida'),sr(1,.1,.25,'Total')]),[{page:1,text:'Motor 2 10.00'},{page:1,text:'Total'},{page:2,text:'Vida 2'}])
const replay=(ref:string,amount:number,c='271019000000'):Replay=>{
 const r=buildReplay({...h,invoiceNumber:ref,declarationRegistrationDate:'2026-11-01'},[{...l,gtip:c,decision:{...l.decision!,code:c},totalFob:amount}],[],'Yetkili')
 return r
}
const archive=[replay('A',80),replay('B',100),replay('C',120),replay('B',100)]
assert.equal(precedent56(h,l,archive)[0].count,3)
assert.equal(precedent56(h,l,[...archive,replay('D',150,'271020000000')]).length,2)
assert.equal(precedent56({...h,importerTaxNo:'other'},l,archive).length,0)
const hit=changes57(h,[l])
assert(hit.some(a=>a.state==='Tarih aralığında'))
assert(changes57({...h,declarationRegistrationDate:'2026-01-01'},[l]).some(a=>a.state==='İleri tarih'))
assert.equal(check58(input,calc).state,'Aritmetik uyumlu')
assert.equal(check58(input,{...calc,gvTry:calc.gvTry+1}).state,'Fark')
assert.equal(check58({...input,planTax:{gv:calc.gvTry}},calc).state,'Özel formül · kısmi kontrol')
const audit=audit52(h,[l],docs,hashes,'Yetkili',[])
assert(permits59(audit,'Yetkili').some(g=>g.rows.some(r=>r.state==='pending')))
const value=valuation60(h,l,archive)!
assert.equal(value.n,3);assert.equal(value.median,50);assert.equal(value.delta,0)
assert.equal(valuation60(h,l,archive.slice(0,2)),null)
assert.equal(valuation60({...h,currency:'EUR'},l,archive),null)
const original=JSON.stringify([h,l])
assert(simulate61(h,[l],undefined,[],0,100,'same').result!.grandTotalCostTry>computed.totals.grandTotalCostTry)
assert(simulate61(h,[l],undefined,[],0,0,'eu_eur1').issue)
assert.equal(JSON.stringify([h,l]),original)
let active=0,peak=0,done=0
const errors=await queue62([0,1,2,3,4,5],2,async(v)=>{active++;peak=Math.max(peak,active);try{await new Promise(r=>setTimeout(r,3));if(v===2)throw Error('test');done++}finally{active--}})
assert.equal(peak,2);assert.equal(done,5);assert.equal(errors[0].index,2)
await duplicate62(docs)
await assert.rejects(()=>duplicate62([...docs,{...docs[0],name:'copy.pdf'}]),/iki kez/)
assert.equal(audit63(['Eksik','Eksik'],['Eksik'],taxes58(h,[l])).filter(i=>i.label==='Eksik').length,1)
console.log('V54–V63 OK · aktarım kilidi, sayfa kanıtı, geçmiş, tarih, bağımsız aritmetik, izin, kıymet, senaryo, sınırlı kuyruk, denetim')
const runner=await import('../public/gbs-v54-local.mjs')
assert.throws(()=>runner.checkedGroup(transfer,'Başlık'))
assert.throws(()=>runner.targetURL('http://example.test'))
assert.throws(()=>runner.targetURL('https://u:p@example.test'))
assert.equal(runner.targetURL('https://example.test/form').pathname,'/form')
