import assert from 'node:assert/strict'
import {prevent46} from '../src/utils/prevent46'
const h:any={importerTaxNo:'1',currency:'TRY',exchangeRate:1,originCountry:'DE',originRegime:'tr_origin',docSourceMetrics:{invoiceTotalAmount:2000}}
const line:any={id:'a',lineNo:1,gtip:'120000',rawDescription:'Ürün',totalFob:10,quantity:1,unit:'kg',kdvExemptionId:'kdv_tariff'}
const messages=prevent46(h,[line,{...line,id:'b',lineNo:2}],[]).map(x=>x.label).join(' ')
for(const x of ['Mükerrer','100 kat','Türkiye rejimi','KDV'])assert(messages.includes(x))
assert(!messages.includes('Özel muafiyet'))
console.log('V46 OK')
