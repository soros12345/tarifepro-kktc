import assert from 'node:assert/strict'
import {age76,motorVehicle76,rateCoverage76,docQuality76,batchDuplicate76,reportCoverage76} from '../src/utils/customs76'
import {dryRun76} from '../public/gbs-v64-local.mjs'
assert(motorVehicle76('8703.21.10.00.00'));assert(!motorVehicle76('8708.10'))
assert(age76('2021-12-26','2026-12-25',5).includes('dolmamış'))
assert(age76('2021-12-26','2026-12-26',5).includes('dolmuş'))
assert(age76('2024-02-29','2029-02-28',5).includes('dolmuş'))
assert(age76('2020-02-30','2026-01-01',5).includes('teyidi'))
assert(rateCoverage76([],'2026-12-26','870321100000','third_country').issues.length)
const e:any={id:'e',name:'test',source:'https://mevzuat.gov.ct.tr/x.pdf',from:'2026-01-01',until:'2026-12-31',approvedAt:'2026-01-01',approvedBy:'test',rows:[{code:'870321100000',regime:'third_country',rates:{gv:0}}]}
assert(rateCoverage76([e],'2026-12-26','870321100000','third_country').issues.some(x=>x.includes('KDV')))
const doc:any={id:'1',name:'sample',category:'invoice',rows:[{page:1,text:'test'}]}
assert.equal(docQuality76([doc],['a'.repeat(64)])[0].issues.length,0)
assert(docQuality76([doc,{...doc,id:'2'}],['a'.repeat(64),'a'.repeat(64)])[1].issues.includes('Tekrarlı dosya'))
assert(docQuality76([{...doc,rows:[]}],[])[0].issues.length===2)
const header:any={importerTaxNo:'123',exporterName:'X',invoiceNumber:'A'}
assert.deepEqual(batchDuplicate76([{name:'01',work:{header}},{name:'02',work:{header}}]),[['01','02']])
const rows=[{groupId:'header',key:'x',status:'eşleşti'}]
assert.equal(reportCoverage76(rows,['header|x','header|y']).missing,1)
assert.equal(reportCoverage76([...rows,...rows],['header|x']).repeated,1)
assert.throws(()=>reportCoverage76(rows,['header|z']))
const p:any={schema:'TarifePro-V64-package',version:64,mode:'draft',submit:false,requiresHumanReview:true,transferId:'test',includesFiles:false,documents:[],groups:[{id:'header',kind:'header',fields:[{key:'x',value:'secret-demo',mode:'write'}]}]}
const m:any={schema:'TarifePro-V64-mapping',version:64,groups:[{groupId:'header',bindings:[{key:'x',action:'fill',selector:'#x',verified:true}]}],templates:[]}
const r=dryRun76(p,m)
assert.equal(r.sections[0].planned,1);assert.equal(r.network,false);assert(!JSON.stringify(r).includes('secret-demo'))
assert.equal(dryRun76(p,{...m,groups:[]}).sections[0].planned,0)
console.log('V68–76 OK · vehicle candidate/date, tariff coverage, document fingerprint, batch duplicates, mapping dry-run, report scope')
