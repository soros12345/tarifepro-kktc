import assert from 'node:assert/strict'
import {calculateFunds671,validateFunds671,fundIssues671,type FundRule671} from '../src/utils/funds671'
import {calculateImportTaxes} from '../src/utils/taxCalculator'
import {readEdition} from '../src/utils/tariffEdition'
import {check58} from '../src/utils/operations63'
import {readFileSync} from 'node:fs'
const src='https://mevzuat.gov.ct.tr/Portals/48/test-fixture.pdf' // synthetic test only, never seeded
const shared={source:src,article:'Test madde',scope:'Test fixtures only',from:'2026-12-26',until:'2027-01-01',status:'taxable' as const,includeTaxes:[],percent:0,fixedTry:0,unit:'adet' as const,kdvIncluded:true}
const rules:FundRule671[]=[
 {...shared,key:'gkkp',basis:'cif_plus',includeTaxes:['gv'],percent:3},
 {...shared,key:'agriculturalInsurance',basis:'invoice',percent:2},
 {...shared,key:'tourismFund',basis:'cif',fixedTry:4,unit:'litre',kdvIncluded:false},
]
const input={date:'2026-12-26',invoiceTry:100,cifTry:120,quantity:10,unit:'litre',taxes:{gv:12,fif:0,gtsf:0,bandrol:0,rihtim:0,stopaj:0,stamp:0}}
const expected=calculateFunds671(rules,input)
assert.equal(expected.totalTry,45.96);assert.equal(expected.kdvAdditionTry,5.96);assert.equal(expected.funds.length,3)
assert.equal(calculateFunds671(rules,{...input,date:'2027-01-01'}).totalTry,45.96)
assert.equal(calculateFunds671(rules,{...input,date:'2027-01-02'}).totalTry,0)
assert.equal(calculateFunds671(rules,{...input,unit:'adet'}).funds.length,0)
assert.equal(calculateFunds671(rules,{...input,invoiceTry:undefined}).funds.length,0)
assert.equal(calculateFunds671(undefined,input).totalTry,0)
assert.throws(()=>validateFunds671([rules[0],rules[0],rules[2]]))
assert.throws(()=>validateFunds671(rules.map(r=>({...r,source:'https://example.com/a'}))))
assert.throws(()=>validateFunds671(rules.map(r=>({...r,includeTaxes:['kdv']}))))
assert.throws(()=>validateFunds671(rules.map(r=>({...r,kdvIncluded:undefined}))))
assert.throws(()=>validateFunds671(rules.map(r=>({...r,status:'exempt',percent:0,fixedTry:0}))))
const exempt=rules.map(r=>({...r,status:'not_applicable' as const,percent:0,fixedTry:0,proof:'Test only - nonapplicability'}))
assert.equal(calculateFunds671(exempt,input).funds.length,3)
assert.equal(calculateFunds671(exempt,input).totalTry,0)
assert.equal(fundIssues671(input.date,rules,rules,expected).length,0)
assert(fundIssues671(input.date,rules,undefined,expected).length)
assert(fundIssues671(input.date,rules,rules,calculateFunds671(rules,{...input,unit:'adet'})).length)
const base={gtip:'000000000001',description:'Synthetic',currency:'TRY' as const,exchangeRate:1,fobAmount:100,freightAmount:20,insuranceAmount:0,quantity:10,unit:'litre',originRegime:'third_country' as const,importerStatus:'commercial' as const,domesticExpensesTry:0,stampDutyTry:0,gvRate:10,fifRate:0,fifPerUnitTry:0,gtsfRate:0,bandrolRate:0,rihtimRate:0,stopajRate:0,kdvRate:10}
const legacy=calculateImportTaxes(base)
const result=calculateImportTaxes({...base,fundRules:rules,fundDate:input.date,invoiceTry:100})
assert.equal(result.kdvBaseTry,legacy.kdvBaseTry+5.96);assert.equal(result.totalTaxesTry,Math.round((legacy.totalTaxesTry+45.96+result.kdvTry-legacy.kdvTry)*100)/100)
assert.equal(result.funds671?.totalTry,45.96)
assert.equal(check58({...base,fundRules:rules,fundDate:input.date,invoiceTry:100},result).issues.length,0)
assert(check58({...base,fundRules:rules,fundDate:input.date,invoiceTry:100},{...result,totalTaxesTry:0}).issues.length)
const edition=readEdition({name:'Test',source:src,from:shared.from,until:shared.until,rows:[{code:'000000000001',description:'Test',regime:'third_country',rates:{},fundRules:rules}]})
assert.equal(edition.rows[0].fundRules?.length,3)
assert.throws(()=>readEdition({name:'Test',source:src,from:'2026-12-27',until:shared.until,rows:[{code:'000000000001',description:'Test',regime:'third_country',rates:{},fundRules:rules}]}))
const raw=JSON.parse(readFileSync('public/data/excel-vergiler-inceleme.json','utf8'))
assert.equal(raw.modified,'2025-12-17')
assert(raw.rows.length>35000)
console.log('V67.1 OK · 3 ayrı fon, fatura/CIF/CIF+vergi, maktu litre, muafiyet ve kanıt, yürürlük, KDV matrahı, eksik veri kilidi, toplam ve bağımsız kontrol.')
