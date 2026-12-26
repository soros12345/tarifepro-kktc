import assert from 'node:assert/strict'
import {package64,mapping64} from '../src/utils/gbs64'
import {createInitialDeclarationHeader,buildDeclarationLine,recalculateDeclaration} from '../src/utils/declarationEngine'
import {fingerprint} from '../src/utils/check27'
import type {DeclarationDocumentFile} from '../src/types/tariff'
import {validatePackage,prepare,exactURL,preflight,execute,ensureRows} from '../public/gbs-v64-local.mjs'
const h={...createInitialDeclarationHeader(),invoiceNumber:'DEMO',invoiceDate:'2026-12-24',declarationRegistrationDate:'2026-12-25',importerName:'Örnek',importerTaxNo:'123456',exporterName:'Örnek Satıcı',exporterCountry:'TR',originCountry:'TR',transportDocNo:'BL-001',currency:'TRY' as const,exchangeRate:1,incoterm:'FOB'}
const base=buildDeclarationLine({id:'l',lineNo:1,rawDescription:'Örnek ürün',hsFromInvoice:'',suggestedGtip:'',quantity:2,unit:'adet',totalFob:100,grossWeightKg:2,netWeightKg:1,packageCount:1,header:h,items:[]})
const lines=recalculateDeclaration(h,[{...base,gtip:'271019000000',confirmedGtip:'271019000000',productBrand:'Test'},{...base,id:'l2',lineNo:2,gtip:'271019000000',confirmedGtip:'271019000000'}]).lines
const docs:DeclarationDocumentFile[]=['invoice','packing_list','origin','transport'].map((c,i)=>({id:'d'+i,name:c+'.pdf',category:c as DeclarationDocumentFile['category'],mimeType:'application/pdf',sizeBytes:1,base64Data:btoa(String(i)),categoryUnconfirmed:false}))
const hashes=await Promise.all(docs.map(d=>fingerprint(d.base64Data)))
await assert.rejects(()=>package64(h,lines,docs,false,hashes,true))
await assert.rejects(()=>package64(h,lines,docs,true,hashes.map(()=> 'a'.repeat(64)),true),/bütünlüğü/)
const p=await package64(h,lines,docs,true,hashes,true)
const noFiles=await package64(h,lines,docs,true,hashes,false)
assert.equal(p.submit,false);assert.equal(p.groups.filter(g=>g.kind==='line').length,2);assert.equal(validatePackage(p).size,4);assert.equal(validatePackage(noFiles).size,0)
assert(!JSON.stringify(noFiles).includes('base64Data'));assert.equal(p.groups.find(g=>g.kind==='line')!.fields.find(f=>f.key==='totalTaxesTry')!.mode,'compare')
const bad=structuredClone(p);bad.documents[0].base64Data=btoa('x');assert.throws(()=>validatePackage(bad),/SHA-256/)
const m=mapping64(p);assert(!JSON.stringify(m).includes('Örnek Satıcı'));assert.throws(()=>prepare(p,m,'header'),/En az bir/)
const bind=(b:any,action:string,selector:string,codeMap?:Record<string,string>)=>{b.action=action;b.selector=selector;b.verified=true;if(codeMap)b.codeMap=codeMap}
const head=m.groups[0].bindings
bind(head.find(x=>x.key==='importerName'),'fill','#name')
bind(head.find(x=>x.key==='currency'),'select','#currency',{TRY:'TL'})
bind(head.find(x=>x.key==='registrationDate'),'compare','#date')
const header=prepare(p,m,'header');const curr=header.entries[0].fields.find(f=>f.key==='currency');assert(curr&&'value' in curr);assert.equal(curr.value,'TL')
const invalid=structuredClone(m);bind(invalid.groups[0].bindings.find(x=>x.key==='registrationDate'),'fill','#date');assert.throws(()=>prepare(p,invalid,'header'),/yazılamaz/)
const tm=m.templates.find(x=>x.kind==='line')!
;(tm as any).rowSelector='.row'
;(tm as any).addRowSelector='#add'
bind(tm.bindings.find(x=>x.key==='commercialDescription'),'fill','.description')
const lp=prepare(p,m,'line');assert.equal(lp.entries.length,2);assert.equal(lp.rowMode,true)
const dm=m.templates.find(x=>x.kind==='document')!
;(dm as any).rowSelector='.document'
bind(dm.bindings.find(x=>x.key==='documentCode'),'select','.code',{invoice:'380',packing_list:'380',origin:'380',transport:'380'})
bind(dm.bindings.find(x=>x.key==='file'),'upload','.upload')
const missingCode=structuredClone(m);delete (missingCode.templates.find(x=>x.kind==='document')!.bindings.find(x=>x.key==='documentCode') as any).codeMap.transport;assert.throws(()=>prepare(p,missingCode,'document'),/Boş veya doğrulanmamış/);
const dp=prepare(p,m,'document');assert.equal(dp.entries.length,4);const attached=dp.entries[0].fields.find(f=>f.key==='file');assert(attached&&'file' in attached);assert.equal(attached.file.buffer.toString(),'0')
assert.throws(()=>prepare(noFiles,m,'document'),/Dosya içeren/)
assert.throws(()=>exactURL('http://example.test/gbs'));assert.throws(()=>exactURL('https://user:pw@example.test/gbs'))
const url=exactURL('https://example.test/gbs')
const values:Record<string,string>={'css=#date':h.declarationRegistrationDate!}
let upload=0,created=0
const loc=(key:string):any=>({
 count:async()=>key==='css=.row'?created:1,
 isVisible:async()=>!key.endsWith('.upload'),isEnabled:async()=>true,
 nth:(i:number)=>loc(key+'['+i+']'),locator:(s:string)=>loc(key+'/'+s),
 waitFor:async()=>{},click:async()=>{created++},
 evaluate:async(fn:Function)=>{
  if(key==='css=#add')return true
  if(fn.toString().includes('e.tagName.toLowerCase'))return []
  if(fn.toString().includes('options:'))return {tag:key.endsWith('currency')||key.endsWith('.code')?'SELECT':'INPUT',type:key.endsWith('.upload')?'file':'text',disabled:false,readOnly:false,options:[{v:'TL',disabled:false},{v:'380',disabled:false}],multiple:false,files:0}
  return values[key]||''
 },
 fill:async(v:string)=>{values[key]=v},selectOption:async(v:{value:string})=>{values[key]=v.value},inputValue:async()=>values[key],
 setInputFiles:async(f:any)=>{assert(f.buffer.length>0);upload++}
})
const page:any={url:()=>url.href,locator:(key:string)=>key==='css=.document'?{...loc(key),count:async()=>4}:loc(key)}
const report:any[]=[]
await preflight(page,url,header);await execute(page,url,header,report)
assert.equal(values['css=#name'],h.importerName);assert.equal(values['css=#currency'],'TL');assert(report.some(x=>x.status==='eşleşti'))
await assert.rejects(()=>ensureRows(page,url,lp,async()=>false),/eksik/)
await ensureRows(page,url,lp,async()=>true);assert.equal(created,2)
await execute(page,url,lp,report);assert.equal(values['css=.row[1]/css=.description'],'Örnek ürün')
await execute(page,url,dp,report);assert.equal(upload,4)
await assert.rejects(()=>execute({...page,url:()=> 'https://wrong.test/gbs'},url,header,report),/adres/)
values['css=#date']='wrong';await assert.rejects(()=>execute(page,url,header,report),/uyuşmadı/)
assert(report.some(x=>x.status==='fark var'));assert(!JSON.stringify(report).includes(h.importerName))
console.log('V64 OK · iç onay, belge bütünlüğü, dosya dahil etme tercihi, eşleme, satır ekleme, dosya/alan testi, fark ve gezinme engeli')
