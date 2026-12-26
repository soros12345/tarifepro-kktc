import assert from 'node:assert/strict'
import {num,taxCheck,fingerprint} from '../src/utils/check27'
import {conflicts} from '../src/Review27'
for(const [s,n] of Object.entries({'0,125':.125,'0.125':.125,'1.250':0,'1,250':0,'1.250,75':1250.75,'1,250.75':1250.75,'12,34,5':0}))assert.equal(num(s),n)
assert(taxCheck([10,2.5],12.5))
assert(!taxCheck([10,2.5],12))
assert(!taxCheck([NaN],0))
assert.notEqual(await fingerprint('YQ=='),await fingerprint('Yg=='))
assert.equal(conflicts(['Invoice No: ABC','Invoice No: XYZ'].map(text=>({rows:[{text}]})) as any).length,1)
console.log('V27 sayılar, toplamlar, belge içeriği ve belge farkları geçti')
