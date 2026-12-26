import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import server from '../dist/server/index.js'
const db=new DatabaseSync(':memory:'),files=new Map()
for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+f,'utf8'))
const env={DB:{prepare:s=>({bind:(...args)=>{const q=db.prepare(s);return {all:()=>({results:q.all(...args)}),first:()=>q.get(...args),run:()=>({meta:q.run(...args)})}}})},BUCKET:{put:async(k,v)=>files.set(k,v),delete:async k=>files.delete(k),get:async k=>files.has(k)?{body:files.get(k)}:null}}
const admin=fs.readFileSync('worker/ops.ts','utf8').match(/id\s*===\s*['"]([a-f0-9-]{36})['"]/)[1]
async function api(path,method='GET',body,user=admin,rev='new'){
 const headers={'content-type':'application/json','If-Match':rev}
 if(user){headers['oai-authenticated-user-id']=user;headers['oai-authenticated-user-email']=user+'@example.invalid'}
 return server.fetch(new Request('https://test.invalid/api/'+path,{method,headers,body:JSON.stringify(body)}),env)
}
const slot='stateform-valuation',route='cases?slot='+slot
assert.equal((await api('cases','GET',undefined,'guest')).status,403)
for(const role of ['reader','editor'])assert.equal((await api('ops?action=member','POST',{email:role+'@example.invalid',role})).status,200)
assert.equal((await api(route,'PUT',{},'reader')).status,403)
assert.equal((await api('ops?action=member','POST',{},'editor')).status,403)
const first=await (await api(route,'PUT',{amount:2},'editor')).json()
assert.ok(first.rev)
assert.equal((await (await api(route,'GET',undefined,'reader')).json()).amount,2)
assert.equal((await api(route,'PUT',{amount:7})).status,409)
const backup=await (await api('daily?task=backup','POST',{},null)).json()
assert.equal(backup.ok,true)
assert.equal(backup.objects,1)
assert.equal((await (await api('daily?task=backup','POST',{},null)).json()).reused,true)
const checked=await (await api('daily?task=verify','POST',{},null)).json()
assert.equal(checked.ok,true);assert.equal(checked.objects,1);assert.equal(checked.missing,0)
const copyKey=[...files.keys()].find(k=>k.startsWith('copies/'))
const copy=files.get(copyKey);files.delete(copyKey)
assert.equal((await api('daily?task=verify','POST',{},null)).status,409)
files.set(copyKey,copy)
assert.equal((await api('daily?task=verify','POST',{},'reader')).status,403)

const next=await (await api(route,'PUT',{amount:7},admin,first.rev)).json()
const history=await (await api('ops?action=history')).json()
assert.equal(history[0].rev,first.rev)
const restore={slot,rev:first.rev,current:next.rev,day:backup.day}
assert.equal((await api('ops?action=restore','POST',restore,'editor')).status,403)
assert.equal((await api('ops?action=restore','POST',restore)).status,200)
assert.equal((await (await api(route)).json()).amount,2)
assert.equal((await api('ops?action=restore','POST',restore)).status,409)
assert.equal((await api('ops?action=member','POST',{email:'editor@example.invalid',role:'remove'})).status,200)
assert.equal((await api(route,'GET',undefined,'editor')).status,403)
globalThis.fetch=async()=>new Response('<a href="/Portals/6/2026/97.pdf">Gümrük tarifesi</a>')
const scan=await (await api('daily?task=law','POST',{},null)).json()
assert.ok(scan.added>0)
assert.equal((await (await api('daily?task=law','POST',{},null)).json()).added,0)
console.log('V26: erişim, kayıt, çakışma, yedek, geri alma ve mevzuat testleri geçti.')
const clients=['Alpha','Beta'].map(name=>({name,id:crypto.randomUUID(),rows:[{private:'secret'}],jobs:[{title:name,status:'Kontrolde',staff:'internal',due:''}]}))
assert.equal((await api('cases?slot=state-office32','PUT',JSON.stringify(clients))).status,200)
const email='client@example.invalid'
assert.equal((await api('client32','GET',undefined,'client')).status,403)
assert.equal((await api('client32','POST',{email,client:clients[0].id})).status,200)
assert.equal((await api('ops?action=member','POST',{email,role:'reader'})).status,409)
const customer=await (await api('client32?client='+clients[1].id,'GET',undefined,'client')).json()
assert.deepEqual(customer,{name:'Alpha',jobs:[{title:'Alpha',status:'Kontrolde',due:''}]})
assert.equal((await api('cases?slot=state-office32','GET',undefined,'client')).status,403)
assert.equal((await api('client32','POST',{name:'test.pdf',data:'data:application/pdf;base64,JVBERi0xLjQK',client:clients[1].id},'client')).status,200)
assert.equal((await (await api('cases')).json()).find(x=>x.slot.startsWith('report-client-')).label,'Portal · '+clients[0].id)
assert.equal((await api('client32','POST',{email,client:''})).status,200)
assert.equal((await api('client32','GET',undefined,'client')).status,403)
console.log('V32 portal ayrımı, belge yükleme ve yetki iptali geçti')
const lawRoute='cases?slot=report-law-'+crypto.randomUUID()
await api('ops?action=member','POST',{email:'editor@example.invalid',role:'editor'})
assert.equal((await api(lawRoute,'PUT',{pending:false},'editor')).status,403)
assert.equal((await api(lawRoute,'PUT',{pending:true})).status,200)
const link=db.prepare('SELECT url FROM tp_law LIMIT 1').get().url
const pdfPath='law-pdf?url='+encodeURIComponent(link)
assert.equal((await api('law-pdf?url='+encodeURIComponent('https://example.invalid/a.pdf'))).status,403)
assert.equal((await api(pdfPath)).status,422)
globalThis.fetch=async(url,options)=>{assert.equal(url,link);assert.equal(options.redirect,'error');return new Response('%PDF-1.4')}
assert.equal((await api(pdfPath)).status,200)
console.log('V34 yönetici, takip listesi ve PDF türü testleri geçti')
const caseRoute=()=> 'cases?slot=case-'+crypto.randomUUID()
const invoice=(number,data='synthetic-invoice-'+number,importer='TEST-100',seller='Synthetic Seller')=>({header:{importerTaxNo:importer,exporterName:seller,invoiceNumber:number},docs:[{category:'invoice',base64Data:btoa(data)},{category:'transport',base64Data:btoa('shared transport')}]})
const a=caseRoute(),p=await api(a,'PUT',invoice('INV-100'))
assert.equal(p.status,200);const aRev=(await p.json()).rev
assert.equal((await api(a,'PUT',invoice('INV-100'),admin,aRev)).status,200)
const duplicate=await api(caseRoute(),'PUT',invoice('inv 100','different file bytes'))
assert.equal(duplicate.status,409);assert.equal((await duplicate.json()).error,'DUPLICATE_CASE')
assert.equal((await api(caseRoute(),'PUT',invoice('INV-101','synthetic-invoice-INV-100'))).status,409)
assert.equal((await api(caseRoute(),'PUT',invoice('INV-102'))).status,200)
const parallel=await Promise.all([api(caseRoute(),'PUT',invoice('INV-RACE')),api(caseRoute(),'PUT',invoice('INV-RACE'))])
assert.deepEqual(parallel.map(x=>x.status).sort(),[200,409])
const team=db.prepare("SELECT owner FROM tp_case_store WHERE slot LIKE 'case-%' LIMIT 1").get().owner
const legacy=caseRoute().split('=')[1],legacyRev=crypto.randomUUID()
db.prepare('INSERT INTO tp_case_store(owner,slot,rev,label,changed) VALUES(?,?,?,?,?)').run(team,legacy,legacyRev,'Synthetic legacy',new Date().toISOString())
files.set('v25/'+encodeURIComponent(team)+'/'+legacyRev,new TextEncoder().encode(JSON.stringify(invoice('LEGACY-900'))).buffer)
const oldDuplicate=await api(caseRoute(),'PUT',invoice('LEGACY-900','different'))
assert.equal(oldDuplicate.status,409);assert.equal((await oldDuplicate.json()).slot,legacy)
assert.equal((await api('daily?task=verify','POST',{},null)).status,200)
console.log('V76.22: aynı dosya / fatura, eski arşiv, paralel istekler, ortak taşıma belgesi ve aynı kimlik düzenleme testleri geçti.')
const correction=caseRoute(),before=await api(correction,'PUT',invoice('CORRECTION-1'))
assert.equal(before.status,200)
const corrRev=(await before.json()).rev
assert.equal((await api(correction,'PUT',invoice('CORRECTION-2'),admin,corrRev)).status,200)
assert.equal((await api(caseRoute(),'PUT',invoice('CORRECTION-1'))).status,200)
console.log('V76.22 corrected invoice does not leave a stale reservation.')
