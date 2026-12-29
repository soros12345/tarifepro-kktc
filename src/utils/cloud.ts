import {useState,useEffect} from 'react'
export type Entry={slot:string,rev:string,label:string,changed:string}
export const demo=new URLSearchParams(location.search).get('demo')==='1'||(typeof import.meta!=='undefined'&&import.meta.env?.DEV)
const versions=new Map<string,string>(),pending=new Map<string,Promise<void>>(),errors=new Set<string>(),unread=new Set<string>()
let indexLoaded=false
export let entries:Entry[]=[],message=demo?'Örnek ortam · sunucuya yazılmaz':'Bağlanıyor'
function notify(){message=errors.size?'Eşitleme tamamlanmadı · cihaz kaydını koruyun':pending.size?'Kaydediliyor…':(!demo&&unsyncedCount()>0)?'Eşitleme tamamlanmadı · cihaz kaydını koruyun':'Merkezi arşiv bağlı';window.dispatchEvent(new Event('tp-sync'))}
export async function readSlot(slot:string){
 const r=await fetch('/api/cases?slot='+encodeURIComponent(slot),{signal:AbortSignal.timeout(20000)})
 if(!r.ok)throw Error('Kayıt açılamadı')
 const v=await r.json(),rev=r.headers.get('X-Revision');if(!rev)throw Error('Kayıt sürümü eksik');versions.set(slot,rev);return v
}
export class DuplicateCaseError extends Error {
 constructor(public slot:string){super('Mükerrer beyan engellendi. Mevcut kaydı beyan arşivinden açın.')}
}
export function writeSlot(slot:string,label:string,v:unknown){
 if(demo)return Promise.resolve()
 if(!indexLoaded||unread.has(slot)||!['admin','editor'].includes(role))return Promise.reject(Error('Yazma yetkisi doğrulanmadı'))
 const job=(pending.get(slot)||Promise.resolve()).catch(()=>{}).then(async()=>{
 const r=await fetch('/api/cases?'+new URLSearchParams({slot,name:label}),{method:'PUT',headers:{'Content-Type':'application/json','If-Match':versions.get(slot)||'new'},body:JSON.stringify(v),signal:AbortSignal.timeout(30000)})
 if(!r.ok){
 const reason=await r.json().catch(()=>({}))
 if(r.status===409&&reason.error==='DUPLICATE_CASE')throw new DuplicateCaseError(reason.slot)
 if(reason.error==='DUPLICATE_CHECK_UNAVAILABLE')throw Error('Mükerrerlik kontrolü tamamlanmadı; tekrar deneyin.')
 throw Error(r.status===409?'Sürüm çakışması · yeniden yükleyin':'Merkezi kayıt başarısız')
 }
 const e:Entry=await r.json();versions.set(slot,e.rev);entries=[e,...entries.filter(a=>a.slot!==slot)];errors.delete(slot)
 })
 pending.set(slot,job);notify()
 const finish=()=>{if(pending.get(slot)===job)pending.delete(slot);notify()}
 job.then(finish,e=>{if(e instanceof DuplicateCaseError)errors.delete(slot);else errors.add(slot);finish()})
 return job
}
export let role='unknown',team=''
export let prefix=demo?'tp25-demo:':'tp25:'
const dirtyPrefix=()=>prefix+'__pending:'
const dirtyKey=(k:string)=>dirtyPrefix()+k
type Dirty={id:string;rev:string;removed:boolean}
function marker(k:string):Dirty|null{try{return JSON.parse(localStorage.getItem(dirtyKey(k))||'null')}catch{return null}}
export function unsyncedCount(){return Object.keys(localStorage).filter(k=>k.startsWith(dirtyPrefix())).length}
function persist(k:string,v:string|null){
 if(!demo&&!['admin','editor'].includes(role))return
 if(records.getItem(k)===v)return
 const old=marker(k),m:Dirty={id:crypto.randomUUID(),rev:old?.rev||versions.get('state-'+k)||'new',removed:v===null}
 try{
  if(!demo)localStorage.setItem(dirtyKey(k),JSON.stringify(m))
  if(v===null)localStorage.removeItem(prefix+k);else localStorage.setItem(prefix+k,v)
 }catch{try{if(old)localStorage.setItem(dirtyKey(k),JSON.stringify(old));else localStorage.removeItem(dirtyKey(k))}catch{}errors.add('state-'+k);notify();throw Error('Cihaz depolaması dolu; kayıt tamamlanmadı')}
 if(demo)return
 if(old&&!pending.has('state-'+k)){errors.add('state-'+k);notify();return}
 void send(k,m,v)
}
async function send(k:string,m:Dirty,v:string|null){
 const slot='state-'+k
 try{
  await writeSlot(slot,k,v)
  const latest=marker(k)
  if(latest?.id===m.id)localStorage.removeItem(dirtyKey(k))
  else if(latest)localStorage.setItem(dirtyKey(k),JSON.stringify({...latest,rev:versions.get(slot)||m.rev}))
 }catch{errors.add(slot)}finally{notify()}
}
export async function retryUnsynced(){
 if(demo||!indexLoaded||!['admin','editor'].includes(role))return
 for(const full of Object.keys(localStorage).filter(k=>k.startsWith(dirtyPrefix()))){
  const k=full.slice(dirtyPrefix().length),m=marker(k),slot='state-'+k
  if(!m||pending.has(slot))continue
  // Never overwrite a newer remote revision simply because the user reloaded.
  if((versions.get(slot)||'new')!==m.rev){errors.add(slot);continue}
  await send(k,m,m.removed?null:records.getItem(k))
 }
 if(!unsyncedCount())errors.delete('local-pending')
 notify()
}
export const records={
 getItem:(k:string)=>localStorage.getItem(prefix+k),
 setItem(k:string,v:string){persist(k,v)},
 removeItem(k:string){persist(k,null)}
}
export async function connect(){
 if(demo)return
 try{
 const auth=await fetch('/api/ops',{signal:AbortSignal.timeout(9000)})
 if(!auth.ok){role=auth.status===403?'blocked':'unavailable';throw Error()}
 const me=await auth.json()
 role=me.role;team=me.team
 prefix=role==='admin'?'tp25:':'tp26:'+team+':'+role+':'

 const r=await fetch('/api/cases',{signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error()
 entries=await r.json();if(!Array.isArray(entries))throw Error();indexLoaded=true
 for(const e of entries)if(e.slot.startsWith('stateform-'))versions.set(e.slot,e.rev)
 const states=entries.filter(e=>e.slot.startsWith('state-')&&!e.slot.startsWith('state-tariff-'))
 for(const e of states)versions.set(e.slot,e.rev)
 for(let i=0;i<states.length;i+=6)await Promise.all(states.slice(i,i+6).map(async e=>{
 const k=e.slot.slice(6),key=prefix+k
 if(marker(k)){errors.add(e.slot);return}
 try{const v=await readSlot(e.slot);if(v===null)localStorage.removeItem(key);else if(typeof v==='string')localStorage.setItem(key,v)}catch{errors.add(e.slot);unread.add(e.slot)}
 }))
 if(unsyncedCount())errors.add('local-pending')

 }catch{if(role==='unknown')role='unavailable';errors.add('connection')}
 notify()
}
export function useRecord<T>(key:string,init:T|(()=>T)){
 const [v,set]=useState<T>(()=>{const raw=records.getItem(key);if(raw)try{return JSON.parse(raw) as T}catch{errors.add('state-'+key);unread.add('state-'+key)}return typeof init==='function'?(init as ()=>T)():init})
 useEffect(()=>{records.setItem(key,JSON.stringify(v))},[v])
 return [v,set] as const
}
