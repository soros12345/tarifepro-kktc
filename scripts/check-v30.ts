import assert from 'node:assert/strict'
import {createInitialDeclarationHeader,buildDeclarationLine} from '../src/utils/declarationEngine'
import {scenario30,defaults,median} from '../src/utils/cost30'
const h={...createInitialDeclarationHeader(),exchangeRate:2,totalFreightAmount:12,totalInsuranceAmount:4}
const a=buildDeclarationLine({header:h,items:[],id:'a',lineNo:1,rawDescription:'Test',hsFromInvoice:'',suggestedGtip:'',quantity:2,unit:'kg',totalFob:50,grossWeightKg:3,netWeightKg:2,packageCount:1})
const lines=[a,{...a,id:'b',grossWeightKg:1}]
const before=JSON.stringify([h,lines])
const p={...defaults,containers:2,port:10,days:3,daily:5}
const run=(term:string,basis='volume')=>scenario30(h,lines,p,term,basis,{a:1,b:3})!
const f=run('FOB')
assert.equal(f.extra,50)
assert.equal(f.rows[0].l.allocatedFreight,3)
assert.equal(run('EXW','weight').rows[0].l.allocatedFreight,9)
assert.equal(run('FOB','fob').rows[1].l.allocatedFreight,6)
assert.equal(f.totals.totalCifTry,232)
assert.equal(run('CIF').totals.totalCifTry,200)
assert.equal(run('CFR').totals.totalCifTry,208)
assert(f.scenarios[0].cost<f.cost&&f.scenarios[1].cost>f.cost)
assert(f.profit/f.revenue>=.199999)
assert.equal(median([3,8,1,5]),4)
assert.equal(median([8,1,4]),4)
assert.equal(scenario30(h,lines,p,'','volume',{}),undefined)
assert.equal(JSON.stringify([h,lines]),before)
console.log('V30 maliyet, navlun, emsal, kur ve marj testleri geçti')
