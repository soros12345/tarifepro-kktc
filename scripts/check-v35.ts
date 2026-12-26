import assert from 'node:assert/strict'
import {technical,casOk,codeRelation,paths} from '../src/utils/gtip35'
assert.equal(technical('CAR KEY'),'araç anahtarı')
assert(casOk('7732-18-5'))
assert(!casOk('7732-18-6'))
assert(codeRelation('1234.56','12345678').includes('HS'))
assert.equal(codeRelation('123456','223456'),'Farklı fasıllar')
assert.equal(Object.keys(paths).length,8)
console.log('V35 OK')
