import assert from 'node:assert/strict'
import {bans,checkBan,exports51,contacts} from '../src/data/bank513'
import {watch513} from '../worker/watch513'
assert.equal(bans.length,16)
assert.equal(new Set(exports51.map(x=>x[0])).size,4)
assert.equal(Object.keys(contacts).length,14)
assert(checkBan('401211').some(x=>x.num===2))
assert(checkBan('','hurda metal').some(x=>x.num===3))
assert(!checkBan('842410','yangın tüpü').length)
async function test(){
let tag='a'
globalThis.fetch=async (_,init)=>{
 if(init?.method!=='HEAD'||init.redirect!=='manual'||init.headers)throw Error()
 return new Response(null,{headers:{etag:tag}})
}
const first=await watch513()
assert.equal(first.failed,0)
tag='b'
const second=await watch513(first.tags)
assert(second.states.length>10)
globalThis.fetch=async()=>new Response(null,{status:302})
const third=await watch513(second.tags)
assert(third.failed>10)
assert.deepEqual(third.tags,second.tags)
console.log('V51.3 OK',third.failed)
}
test().catch(e=>{console.error(e);process.exitCode=1})
