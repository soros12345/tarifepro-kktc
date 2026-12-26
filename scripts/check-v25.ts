import assert from 'node:assert/strict'
import {estimate,calculateImportTaxes} from '../src/utils/taxCalculator'
import {officialSource,validDate} from '../src/utils/tariffEdition'
import {mapUnitToGbsCode} from '../src/data/gbsCodes'
for(const cif of [0,1.03,317.25,120000.77]){
 const got=estimate(cif,7,3,2,1,1,4,16)
 const expected=calculateImportTaxes({gtip:'',description:'Ön hesap',currency:'USD',exchangeRate:1,fobAmount:cif,freightAmount:0,insuranceAmount:0,quantity:1,unit:'adet',originRegime:'third_country',importerStatus:'commercial',domesticExpensesTry:0,stampDutyTry:0,gvRate:7,fifRate:3,fifPerUnitTry:0,gtsfRate:2,bandrolRate:1,rihtimRate:1,stopajRate:4,kdvRate:16})
 assert.deepEqual(got,expected)
}
assert.equal(mapUnitToGbsCode('BOX'),'')
assert.equal(mapUnitToGbsCode('pcs'),'C62')
assert.equal(mapUnitToGbsCode('kg'),'KGM')
assert(officialSource('https://basimevi.gov.ct.tr/Portals/6/2026/97.pdf'))
assert(!officialSource('https://basimevi.gov.ct.tr.example.org/'))
assert(!validDate('2026-02-29'))
console.log('V25 kontrolleri geçti')
