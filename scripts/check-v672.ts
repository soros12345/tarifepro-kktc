import assert from 'node:assert/strict'
import {sources672,officialPDF672,evidenceIssues672,candidates672} from '../src/utils/law672'
import {discover672,scan672} from '../worker/lawScan672'
assert.equal(sources672.length,12)
assert(!officialPDF672('https://evil.example/x.pdf'))
assert(!officialPDF672('https://mevzuat.gov.ct.tr.evil.example/a.pdf'))
assert(!officialPDF672('https://user@mevzuat.gov.ct.tr/a.pdf'))
assert(!officialPDF672('https://mevzuat.gov.ct.tr/a.html'))
assert.equal(officialPDF672('/a.pdf?x=1&amp;y=2#page=1','https://mevzuat.gov.ct.tr/'),'https://mevzuat.gov.ct.tr/a.pdf?x=1&y=2')
const html='<a href="/a.pdf">Gümrük vergisi</a><a href="/b.pdf">Alakasız</a><a href="https://evil.example/x.pdf">Gümrük</a>'
assert.equal(discover672(html,'https://mevzuat.gov.ct.tr/').size,1)
let body=html
globalThis.fetch=async()=>new Response(body)
const a=await scan672({},'2026-12-26T01:00:00Z')
assert.equal(a.states.law.state,'ok')
body='<a href="/c.pdf">KDV</a>'
const b=await scan672(a.states,'2026-12-27T01:00:00Z')
assert.equal(b.states.law.added,1);assert.equal(b.states.law.removed,1)
body=''
const c=await scan672(b.states)
assert.equal(c.states.law.state,'empty');assert.deepEqual(c.states.law.urls,b.states.law.urls)
globalThis.fetch=async()=>new Response(null,{status:503})
const f=await scan672(b.states)
assert.equal(f.states.law.state,'error');assert.equal(f.states.law.lastSuccess,b.states.law.lastSuccess)
const d={id:'a',title:'Test',kind:'Tüzük',url:'https://mevzuat.gov.ct.tr/a.pdf',from:'2026-01-01',until:'',codes:['84'],pages:['Madde 1. GTİP 8401.20.00.00.00 gümrük vergisi matrahı.']}
const ev={article:'Madde 1',page:1,quote:'GTİP 8401.20.00.00.00 gümrük vergisi',effect:'Test',oldValue:'A',newValue:'B',scope:'Test',from:'2026-01-01',until:'',codes:['840120000000']}
assert.equal(evidenceIssues672(d,ev).length,0)
assert(evidenceIssues672(d,{...ev,quote:'Uydurulmuş kaynak metni'}).length)
assert(evidenceIssues672(d,{...ev,from:'2026-02-31'}).length)
assert(evidenceIssues672(d,{...ev,codes:[]}).length)
assert(candidates672(d).length)
console.log('V67.2 source whitelist, delta, partial/failed scans, source quote and scope checks OK')
