import assert from 'node:assert/strict'
import {changes,covers,historic} from '../src/utils/law31'
import {createInitialDeclarationHeader,buildDeclarationLine} from '../src/utils/declarationEngine'
const d={codes:['84'],from:'2026-01-01',until:'2026-12-31'} as any
assert(covers(d,'8401.00',d.from)&&covers(d,'8401.00',d.until))
assert(!covers(d,'8401','2027-01-01')&&!covers(d,'8501',d.from))
assert.deepEqual(changes('Madde 1. Aynı\nGEÇİCİ MADDE 2. Eski','Madde\n1. Aynı\nGEÇİCİ MADDE 2. Yeni\nMadde 3. Ek').map(x=>x.k),['Geçici madde 2','Madde 3'])
const h={...createInitialDeclarationHeader(),stampDutyTry:0}
const l={...buildDeclarationLine({header:h,items:[],id:'x',lineNo:1,rawDescription:'Test',hsFromInvoice:'',suggestedGtip:'',quantity:1,unit:'kg',totalFob:100,grossWeightKg:1,netWeightKg:1,packageCount:1}),gtip:'840100000000'}
const row={code:l.gtip,regime:h.originRegime,rules:[],rates:{gv:10,fif:0,gtsf:0,rihtim:0,bandrol:0,stopaj:0,kdv:0}}
const e={...d,approvedAt:d.from,rows:[row]}
assert.equal(historic(h,[l],[e],d.from,2).result?.totals.totalGvTry,20)
assert(!historic(h,[l],[e],d.from,0).result)
assert(!historic(h,[l],[e],'2027-01-01',2).result)
assert(!historic(h,[l],[{...e,rows:[{...row,rates:{gv:10}}]}],d.from,2).result)
console.log('V31 tarih, etki, madde farkı ve eksik oran testleri geçti')
