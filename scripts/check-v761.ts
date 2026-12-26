import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validateCatalog} from '../src/utils/catalogLoader'
import {calculateImportTaxes} from '../src/utils/taxCalculator'
import {check58} from '../src/utils/operations63'
import {hydrateOfficialTariffRow} from '../src/utils/kktcTariffRules'
import {TariffSearchEngine} from '../src/utils/searchEngine'
const data=validateCatalog(JSON.parse(readFileSync('public/data/tgtc_2026_kktc.json','utf8')))
assert.equal(data.rows.length,15718)
assert.throws(()=>validateCatalog({...data,rows:[data.rows[0],data.rows[0]]}))
assert.throws(()=>validateCatalog({...data,rows:[['bad','x','x',0]]}))
const hydrated=data.rows.map(([code,description,unit,gv])=>hydrateOfficialTariffRow(code,description,unit,gv,data.headings[code.slice(0,4)]||''))
const engine=new TariffSearchEngine(hydrated)
for(const i of [0,173,871,4000,9000,15717])assert.equal(engine.search(hydrated[i].rawCode).results[0]?.item.rawCode,hydrated[i].rawCode)
const base={gtip:'000000000001',description:'Synthetic',currency:'TRY' as const,exchangeRate:1,fobAmount:100,freightAmount:20,insuranceAmount:0,quantity:10,unit:'litre',originRegime:'third_country' as const,importerStatus:'commercial' as const,domesticExpensesTry:0,stampDutyTry:0,gvRate:10,fifRate:0,fifPerUnitTry:0,gtsfRate:0,bandrolRate:0,rihtimRate:0,stopajRate:0,kdvRate:10}
for(const currency of ['TRY','EUR','USD'] as const)for(const amount of [1,100,1234.56,10000])for(const quantity of [0.125,1,123.45]){
 const input={...base,currency,exchangeRate:currency==='TRY'?1:42.1234,fobAmount:amount,quantity}
 const result=calculateImportTaxes(input)
 assert.equal(check58(input,result).issues.length,0)
 assert(Number.isFinite(result.totalTaxesTry)&&result.totalTaxesTry>=0)
}
// isolated browser storage and server fixtures, no live data
const store:Record<string,string>={}
const storage=new Proxy({getItem:(k:string)=>store[k]??null,setItem:(k:string,v:string)=>{store[k]=v},removeItem:(k:string)=>{delete store[k]}},{ownKeys:()=>Object.keys(store),getOwnPropertyDescriptor:()=>({enumerable:true,configurable:true})})
Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true})
Object.defineProperty(globalThis,'location',{value:{search:''},configurable:true})
Object.defineProperty(globalThis,'window',{value:new EventTarget(),configurable:true})
let rev='r1',remote='original',fail=true,putCount=0
globalThis.fetch=async (raw,init)=>{
 const url=new URL(String(raw),'https://test.invalid')
 if(url.pathname==='/api/ops')return Response.json({role:'admin',team:'test'})
 if(url.pathname==='/api/cases'&&!url.searchParams.get('slot'))return Response.json([{slot:'state-test',rev,label:'test',changed:'now'}])
 if(init?.method==='PUT'){
  putCount++
  if(fail)return new Response(null,{status:503})
  if(new Headers(init.headers).get('If-Match')!==rev)return new Response(null,{status:409})
  remote=JSON.parse(String(init.body));rev='r'+(Number(rev.slice(1))+1)
  return Response.json({slot:'state-test',rev,label:'test',changed:'now'})
 }
 return Response.json(remote,{headers:{'X-Revision':rev}})
}
const cloud=await import('../src/utils/cloud')
await cloud.connect()
assert.equal(cloud.records.getItem('test'),'original')
cloud.records.setItem('test','local edit')
await new Promise(r=>setTimeout(r,30))
assert.equal(cloud.unsyncedCount(),1)
await cloud.connect()
assert.equal(cloud.records.getItem('test'),'local edit')
rev='r2';remote='other editor'
await cloud.connect()
fail=false
const before=putCount
await cloud.retryUnsynced()
assert.equal(putCount,before)
assert.equal(remote,'other editor')
assert.equal(cloud.records.getItem('test'),'local edit')
rev='r1';remote='original'
await cloud.connect()
await cloud.retryUnsynced()
assert.equal(remote,'local edit')
assert.equal(cloud.unsyncedCount(),0)
console.log('V76.1–10 OK · 15718 catalog rows, six exact searches, 36 arithmetic scenarios, failed-write persistence, conflict and retry')
