import assert from 'node:assert/strict'
import {audit52,candidates52,scope52,reviewState52,taskScope52,taskIssues52,documentChecks52,gbsIssues52,gbsDraft52,suggestions52,source52} from '../src/utils/preflight52'
import {GBS_CUSTOMS_OFFICES} from '../src/data/gbsCodes'
const h:any={declarationRegistrationDate:'2026-12-25',originCountry:'TR',originRegime:'third_country',originDocType:'mense_tr',exporterCountry:'TR',exporterName:'Örnek',importerName:'Örnek Firma',importerTaxNo:'123456',invoiceNumber:'TEST123',invoiceDate:'2026-12-24',transportDocNo:'BL123',portOfEntry:GBS_CUSTOMS_OFFICES[1].gbsLabel,transportMode:'sea',currency:'TRY',exchangeRate:1,incoterm:'FOB'}
const doc=(id:string,category:string,text='INVOICE NO: TEST123')=>({id,name:id+'.pdf',category,rows:[{page:1,text}],base64Data:'AA=='})
const docs:any=[doc('f','invoice'),doc('p','packing_list'),doc('o','origin'),doc('t','transport'),doc('i','permit')]
const hashes=docs.map((_:any,i:number)=>String(i).repeat(64))
const line=(id='a',lineNo=1,q=4):any=>({id,lineNo,gtip:'8517.12.00.00.00',rawDescription:'Cep telefonu',hsFromInvoice:'851712',isCatalogMatched:true,confirmedGtip:'8517.12.00.00.00',decision:{code:'8517.12.00.00.00',rationale:'Ürün teknik dosyası',source:'Cetvel ve fasıl notu'},quantity:q,unit:'adet',totalFob:400,grossWeightKg:4,netWeightKg:3,allocatedFreight:0,allocatedInsurance:0,calcResult:{totalTaxesTry:0}})
const actor='Test'
const l=line()
assert(source52('https://mevzuat.gov.ct.tr/ornek.pdf'))
assert(!source52('https://mevzuat.gov.ct.tr.example.com/abc'))
assert(!source52('https://bthk.org@evil.test/a'))
assert(candidates52(h,l).some(c=>c.id==='iv-E'))
assert(candidates52(h,{...l,gtip:'4012.11.00.00.00',rawDescription:'Kaplama lastik'}).some(c=>c.id==='x-2'))
assert(candidates52(h,{...l,gtip:'',rawDescription:'test'}).some(c=>c.id==='manual'))
assert(audit52(h,[l],docs,hashes,actor,[]).blocks.length>0)
const candidate=candidates52(h,l).find(c=>c.id==='iv-E')!
const scope=scope52(h,l,docs,hashes)
for(const c of candidates52(h,l))l.review52={...l.review52,[c.id]:{outcome:c.id===candidate.id?'permit':'clear',reason:'Kaynak metin kontrol edildi.',source:c.source,scope,reviewer:actor,at:'2026-12-25'}}
assert.equal(reviewState52(candidate,l,scope,actor),'permit')
assert.equal(reviewState52(candidate,l,scope52({...h,originCountry:'DE'},l,docs,hashes),actor),'pending')
assert.equal(reviewState52(candidate,l,scope52(h,{...l,quantity:5},docs,hashes),actor),'pending')
assert.equal(reviewState52(candidate,l,scope52(h,l,docs,hashes.map((x:string,i:number)=>i===0?'f'.repeat(64):x)),actor),'pending')
assert(audit52(h,[l],docs,hashes,actor,[]).blocks.some(i=>i.label.includes('izin görevi')))
const permit=(l:any,limit=10,end='2026-12-25')=>{
 const t:any={authority:'BTHK',document:'Ön izin',scope:'851712',reference:'TEST-1',validUntil:end,state:'verified',meta52:{candidateIds:[candidate.id],documentId:'i',issuedOn:'2026-12-24',quantityLimit:limit,quantityUnit:'adet',basis:'Belge miktar ve süre alanı'}}
 t.meta52.verifiedScope=taskScope52(h,l,t,docs,hashes,actor);return t
}
l.permitTasks=[permit(l)]
assert.equal(taskIssues52(h,[l],docs,hashes,actor).length,0)
assert.equal(audit52(h,[l],docs,hashes,actor,[]).blocks.length,0)
assert(audit52(h,[{...l,review52:{...l.review52,origin:{...l.review52.origin,outcome:'blocked'}}}],docs,hashes,actor,[]).blocks.some(i=>i.label.includes('çözülmedi')))
const l2=line('b',2,7);l2.permitTasks=[permit(l2)]
assert(taskIssues52(h,[l,l2],docs,hashes,actor).some(i=>i.label.includes('Ortak izin miktarı aşıldı')))
l2.quantity=6;l2.permitTasks=[permit(l2)]
assert.equal(taskIssues52(h,[l,l2],docs,hashes,actor).length,0)
l2.permitTasks=[permit(l2,9)]
assert(taskIssues52(h,[l,l2],docs,hashes,actor).some(i=>i.label.includes('çelişkili')))
l2.permitTasks=[permit(l2,10,'2026-12-24')]
assert(taskIssues52(h,[l2],docs,hashes,actor).some(i=>i.label.includes('süresi dolmuş')))
assert(taskIssues52(h,[l],docs.slice(0,4),hashes.slice(0,4),actor).some(i=>i.label.includes('dosyası')))
assert(taskIssues52({...h,declarationRegistrationDate:'2026-12-26'},[l],docs,hashes,actor).some(i=>i.label.includes('eski')))
assert(documentChecks52(h,[doc('f','invoice','INVOICE NO: TEST555') as any],[]).some(i=>i.label.includes('başlıktan farklı')))
assert(documentChecks52(h,[],[]).filter(i=>i.severity==='block').length===4)
assert.equal(gbsIssues52(h,[l],docs).length,0)
assert(gbsIssues52({...h,transportMode:'unknown',portOfEntry:'Bilinmeyen'},[l],docs).length>=2)
assert.throws(()=>gbsDraft52(h,[l],docs,false,hashes))
assert.throws(()=>gbsDraft52(h,[l],docs,true,[]))
const out=gbsDraft52(h,[l],docs,true,hashes)
assert.equal(out.submit,false)
assert.equal(out.documents.find(d=>d.category==='permit')?.code,null)
assert.equal(out.documents.find(d=>d.category==='permit')?.codeCandidates.length,2)
assert(!JSON.stringify(out).includes('base64Data'))
const fakeItem:any={rawCode:'851712000000',gtip:'8517.12.00.00.00',description:'Test telefon'}
const suggest=suggestions52({search:()=>({results:[{item:fakeItem,matchReason:'HS eşleşmesi'}]})} as any,l)
assert.equal(suggest.length,1)
assert(suggest[0].reason.includes('HS'))
console.log('V52.1–V52.10 OK · kapsam, belge, menşe, süre, ortak miktar, risk, GTİP, onay, GBS, rapor')
