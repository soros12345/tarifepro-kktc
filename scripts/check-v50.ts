import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NAV_ITEMS,DOMAIN_TABS} from '../src/components/TopBar'
const ids=NAV_ITEMS.map(x=>x.id)
const type=readFileSync('src/types/tariff.ts','utf8').split('export type AppModuleId =')[1].split(';')[0]
assert.deepEqual(ids.slice().sort(),Array.from(type.matchAll(/'([^']+)'/g),x=>x[1]).sort())
assert.equal(new Set(ids).size,ids.length)
assert.equal(new Set(DOMAIN_TABS.map(t=>t.id)).size,8)
for(const t of DOMAIN_TABS)assert(NAV_ITEMS.some(n=>n.category===t.id))
const app=readFileSync('src/App.tsx','utf8')
for(const id of ids)assert(new RegExp("(activeModule|m)\\s*===\\s*'"+id+"'").test(app),id)
console.log('V50 OK',ids.length)
