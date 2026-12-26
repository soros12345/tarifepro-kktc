import assert from 'node:assert/strict'
import {groups,shipment,template,scenario} from '../src/utils/desk28'
import {createInitialDeclarationHeader,buildDeclarationLine} from '../src/utils/declarationEngine'
const h={...createInitialDeclarationHeader(),originCountry:'TR',currency:'TRY' as const,invoiceNumber:'OLD',importerName:'Test'}
const l={...buildDeclarationLine({header:h,items:[],id:'a',lineNo:1,rawDescription:'Test',hsFromInvoice:'',suggestedGtip:'',quantity:2,unit:'kg',totalFob:50,grossWeightKg:3,netWeightKg:2,packageCount:1}),confirmedGtip:'12345678',gtip:'12345678'}
const b={...l,id:'b'}
assert.equal(groups(h,[l,b])[0].amount,100)
for(const change of [{originCountryOverride:'DE'},{gvRate:l.gvRate+1},{permitTasks:[{}]},{confirmedGtip:undefined}])assert.equal(groups(h,[l,{...b,...change} as any]).length,2)
assert.equal(shipment('root/abc/f.pdf','f.pdf'),'abc')
assert.equal(shipment('','abc__1.pdf'),'abc')
const t=template(h,[l],[])
assert.notEqual(t.header.caseId,h.caseId)
assert.equal(t.header.invoiceNumber,'')
assert.equal(t.docs.length,0)
assert.equal(t.lines[0].confirmedGtip,undefined)
assert.equal(t.lines[0].quantity,0)
const item={rawCode:'22222222',gtip:'22222222',description:'test',taxes:{gvThirdCountry:10,gvTR:0,fif:0,gtsf:0,bandrol:0,rihtim:0,stopaj:0,kdv:0}} as any
const before=JSON.stringify(l)
assert(scenario(h,[l],l.id,item,'third_country').totalTaxesTry>scenario(h,[l],l.id,item,'tr_origin').totalTaxesTry)
assert.equal(JSON.stringify(l),before)
console.log('V28 sevkiyat, gruplama, ayırma, kopyalama ve simülasyon geçti')
