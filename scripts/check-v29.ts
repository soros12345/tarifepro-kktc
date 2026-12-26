import assert from 'node:assert/strict'
import {validGTIN,questions,history29} from '../src/utils/expert29'
for(const b of ['4006381333931','036000291452','96385074','10012345000017'])assert(validGTIN(b),b)
for(const b of ['4006381333930','00000000','123','abc'])assert(!validGTIN(b))
assert(questions('araç anahtarı').includes('Elektronik kumanda'))
assert(questions('ambalaj').includes('Alüminyum'))
const data=['2025','2026'].map(from=>({from,rows:[{code:'1234.56'},{code:'1234.57'}]}))
assert.deepEqual(history29(data as any,'123456').map(x=>x.e.from),['2026','2025'])
console.log('V29 barkod, soru dalları ve tarihli cetvel testleri geçti')
