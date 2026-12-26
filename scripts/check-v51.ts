import assert from 'node:assert/strict'
import {directory,controls,sites,match51} from '../src/data/directory51'
assert.equal(new Set(directory.map(r=>r.name)).size,109)
assert.equal(controls.length,14)
assert(match51('8424.10.00.00.00').some(r=>r[0]==='I'))
assert(match51('8541.43').some(r=>r[0]==='İ'))
assert(match51('7214').some(r=>r[0]==='L'))
assert(!match51('abc').length)
for(const r of controls)if(r[5])assert(sites[r[5]])
console.log('V51 OK')
