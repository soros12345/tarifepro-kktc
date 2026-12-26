import assert from 'node:assert/strict'
import {profiles515,matches515,evidence515,watchUrls515,guides515} from '../src/data/review515'
import {watch515,batch515} from '../worker/watch515'
assert.equal(profiles515.length,115)
assert.equal(new Set(profiles515.map(r=>r.name)).size,115)
assert.equal(Object.keys(evidence515).length,7)
assert.equal(profiles515.filter(r=>r.level==='aday').length,1)
assert.equal(profiles515.filter(r=>r.level==='eksik').length,0)
for(const r of profiles515){assert.equal(r.values.length,15);assert.equal(r.missing,r.values.filter(v=>!v).length)}
assert(matches515('8517.12').some(r=>r.name.includes('BTHK')))
assert(matches515('842410').some(r=>r.name==='İtfaiye Bölüm Müdürlüğü'))
assert(matches515('30').some(r=>r.name==='İlaç ve Eczacılık Dairesi'))
assert(matches515('3402').some(r=>r.name==='Temel Sağlık Hizmetleri Dairesi'))
assert(matches515('3004').some(r=>r.name==='Veteriner Dairesi'))
assert.equal(matches515('abc').length,0)
assert(guides515['Temel Sağlık Hizmetleri Dairesi'][0].url.endsWith('.pdf'))
assert(watchUrls515().size>100)
let tag='v1',calls=0
globalThis.fetch=async (url,init)=>{assert(String(url).startsWith('https://'));assert.equal(init?.redirect,'manual');assert.equal(init?.method,'HEAD');assert(!init?.headers);calls++;return new Response(null,{headers:{etag:tag}})}
let r=await watch515({},'2026-12-25T01:00:00Z')
assert.equal(calls,batch515);assert.equal(r.covered,batch515)
let second=await watch515(r.entries,'2026-12-26T01:00:00Z')
assert.equal(second.covered,batch515*2)
assert.equal(second.changes,0)
let all=second
for(let i=0;i<Math.ceil(all.total/batch515);i++)all=await watch515(all.entries,new Date(Date.UTC(2027,0,i+1)).toISOString())
assert.equal(all.covered,all.total)
tag='v2'
const changed=await watch515(all.entries,'2027-02-01T01:00:00Z')
assert.equal(changed.changes,batch515)
globalThis.fetch=async()=>new Response(null,{status:302})
const failed=await watch515(changed.entries,'2027-02-02T01:00:00Z')
assert.equal(failed.failed,batch515)
assert.equal(failed.covered,failed.total)
assert(Object.values(failed.entries).some(e=>e.changeAt))
console.log('V51.5 OK',profiles515.length,'cards',all.total,'unique source links')
