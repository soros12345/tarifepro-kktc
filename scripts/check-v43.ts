import assert from 'node:assert/strict'
import {flow43} from '../src/utils/flow43'
const l:any={gtip:'1234'}
const next=(unknown=0,checked=false,blocks=1,approved=false)=>flow43([l],'TR','2026-12-25',0,unknown,checked,blocks,approved).next
assert.equal(next(1),'docs')
assert.equal(next(),'code')
l.confirmedGtip=l.gtip
l.decision={code:l.gtip}
l.permitTasks=[{state:'verified',validUntil:'2026-12-24'}]
assert.equal(next(),'permit')
l.permitTasks=[]
assert.equal(next(),'draft')
assert.equal(next(0,true),'audit')
assert.equal(next(0,true,0),'approval')
assert.equal(next(0,true,0,true),'gbs')
console.log('V43 OK')
