import assert from 'node:assert/strict'
import {rank38,bank38} from '../src/utils/memory38'
const a={description:'car key',brand:'XYZ',model:'abc',supplier:'Co'}
assert(rank38(a,{...a,description:'araç anahtarı'})!.reasons.length===4)
assert(!rank38(a,{description:'soap',supplier:'Co'}))
const rows:any=[{importer:'1',approvedAt:'2026-10-01',lines:[{input:{gtip:'1234.56',quantity:2,fobAmount:10},decision:{code:'123456'},initialCode:'122222',result:{totalTaxesTry:20}}]}]
assert.equal(bank38(rows,'2').length,0)
assert.equal(bank38(rows,'1')[0].price,5)
assert.equal(bank38(rows,'1')[0].old,'122222')
rows[0].lines[0].decision=undefined
assert.equal(bank38(rows,'1').length,0)
console.log('V38 OK')
import {compare38} from '../src/utils/memory38'
const history:any=[{...a,price:5,unit:'kg',code:'123456',currency:'EUR'}]
assert.equal(compare38(history,a,'123456','KG','EUR').length,1)
assert.equal(compare38(history,a,'123456','kg','USD').length,0)
assert.equal(compare38(history,a,'123456','adet','EUR').length,0)
