import assert from 'node:assert/strict'
import {inspect37,pair37,sameBill} from '../src/utils/audit37'
const bill=['a 12','42','X']
assert(sameBill(bill,['A12','42','X']))
assert(!sameBill(bill,['A12','43','X']))
const rows=[10,11,40].map((totalFob,i)=>({totalFob,quantity:1,unit:'kg',gtip:'12345678',hsFromInvoice:'123457',lineNo:i+1,calcResult:{totalTaxesTry:0},netWeightKg:2,grossWeightKg:1})) as any
assert.equal(inspect37(rows).price.length,1)
assert.equal(inspect37(rows).critical.length,3)
assert.equal(inspect37(rows).risk.length,6)
rows[2].unit='adet'
assert.equal(inspect37(rows).price.length,0)
const docs=['origin','transport'].map(category=>({category,rows:[{text:'Invoice No. A12'}]})) as any
assert(pair37(docs)[0].includes('aynı'))
docs[1].rows[0].text='Invoice No. A13'
assert(pair37(docs)[0].includes('Fark'))
console.log('V37 OK')
