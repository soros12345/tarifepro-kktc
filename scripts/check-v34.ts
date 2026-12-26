import assert from 'node:assert/strict'
import {signals,indexLaw,overlap,status,consolidate} from '../src/utils/law34'
const s=signals('GÜMRÜK TÜZÜĞÜ\nFasıl 84 GTİP 8401.20.00.00.00 İTHALAT İZNİ 12/2026')
assert.deepEqual(s.codes.sort(),['84','840120000000'])
assert(s.tags.includes('ithalat'))
assert.equal(s.kind,'Tüzük')
assert.deepEqual(s.refs,['12/2026'])
const d={id:'a',from:'2026-01-01',until:'',codes:['84'],pages:['Madde 1. (1) Bir','(2) İki']} as any
assert.equal(indexLaw(d).at(-1)?.clause,'(2)')
assert.equal(indexLaw(d).at(-1)?.article,'Madde 1')
assert(overlap(d,{...d,id:'b',codes:['8401']}))
assert(!overlap(d,{...d,id:'b',pending:true}))
assert.equal(status({...d,pending:true},d.from),'Taslak')
assert.equal(status({...d,until:'2026-02-01'},'2026-03-01'),'Sona erdi')
assert(!consolidate('Madde 1. eski','Madde 1. yeni').includes('eski'))
console.log('V34 indeks, GTİP, sürüm, kapsam ve tarih testleri geçti')
