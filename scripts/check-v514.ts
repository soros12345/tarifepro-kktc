import assert from 'node:assert/strict'
import {profiles514 as p,labels514,matchProfiles514} from '../src/data/cards514'
assert.equal(labels514.length,15)
assert.equal(new Set(p.map(r=>r.name)).size,113)
for(const r of p){
 assert.equal(r.values.length,15)
 assert.equal(r.values.filter(Boolean).length+r.missing,15)
 for(const [,url] of r.links)assert.equal(new URL(url).protocol,'https:')
}
assert(p.find(r=>r.name==='Ticaret Dairesi')?.values[13])
assert(!p.find(r=>r.name==='Veteriner Dairesi')?.values[13])
assert(p.find(r=>r.name.includes('(BTHK)'))?.values[11].endsWith('.pdf'))
assert(matchProfiles514('8517.12').some(r=>r.name.includes('BTHK')))
assert(matchProfiles514('8424.10').some(r=>r.name==='İtfaiye Bölüm Müdürlüğü'))
assert(matchProfiles514('abc').length===0)
assert(p.some(r=>!r.source))
console.log('V51.4 OK',p.length,'cards',p.filter(r=>r.source).length,'institution sources')
