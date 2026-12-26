import {guardCase,findConflict} from './duplicateGuard'
import type {Database} from './sharedDeclarations'
import type {VehicleBucket} from './vehicleWorkspace'
export async function cases(req:Request,db:Database|undefined,b:VehicleBucket|undefined,owner:string,actor:string){
 const respond=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
 if(!owner)return respond({},401)
 if(!db||!b)return respond({},503)
 const u=new URL(req.url),slot=u.searchParams.get('slot')
 if(!slot&&req.method==='GET')return respond((await db.prepare('SELECT slot,rev,label,changed FROM tp_case_store WHERE owner=? ORDER BY changed DESC').bind(owner).all()).results)
 if(!slot||!/^(stateform-[a-z_]+|report-[a-z_]+-[a-f0-9-]{36}|(case|error)-[a-f0-9-]{36}|state-[a-zA-Z0-9_.:-]{1,128})$/.test(slot))return respond({},400)
 const old=await db.prepare('SELECT rev,label,changed FROM tp_case_store WHERE owner=? AND slot=?').bind(owner,slot).first<{rev:string,label:string,changed:string}>()
 const key=(r:string)=>'v25/'+encodeURIComponent(owner)+'/'+r
 if(req.method==='GET'){
 if(!old)return respond({},404)
 const file=await b.get(key(old.rev))
 return file?new Response(file.body,{headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Revision':old.rev}}):respond({},503)
 }
 if(req.method!=='PUT'||req.headers.get('content-type')!=='application/json'||(req.headers.get('origin')&&req.headers.get('origin')!==u.origin))return respond({},403)
 if((old?.rev||'new')!==req.headers.get('if-match'))return respond({},409)
 const limit=48*1024*1024
 if(Number(req.headers.get('content-length'))>limit)return respond({},413)
 const data=await req.arrayBuffer()
 if(data.byteLength>limit)return respond({},413)
 let encoded='[]';const checked=slot.startsWith('case-')?1:0
 if(checked){
  try{
   encoded=await guardCase(db,b,owner,data)
   const conflict=await findConflict(db,owner,slot,encoded)
   if(conflict)return respond({error:'DUPLICATE_CASE',...conflict},409)
  }catch{return respond({error:'DUPLICATE_CHECK_UNAVAILABLE'},503)}
 }
 const rev=crypto.randomUUID(),label=(u.searchParams.get('name')||slot).slice(0,140),now=new Date().toISOString()
 if(old)await db.prepare('INSERT OR IGNORE INTO tp_versions(owner,slot,rev,label,changed,actor) VALUES(?,?,?,?,?,?)').bind(owner,slot,old.rev,old.label,old.changed,actor).run()
 await b.put(key(rev),data)
 let result
 try{
  // Trigger rechecks and synchronizes identities atomically with the revision CAS.
  result=old?await db.prepare('UPDATE tp_case_store SET rev=?,label=?,changed=?,dupe_keys=?,dupe_guard=? WHERE owner=? AND slot=? AND rev=?').bind(rev,label,now,encoded,checked,owner,slot,old.rev).run():await db.prepare('INSERT OR IGNORE INTO tp_case_store(owner,slot,rev,label,changed,dupe_keys,dupe_guard) VALUES(?,?,?,?,?,?,?)').bind(owner,slot,rev,label,now,encoded,checked).run()
 }catch(e){
  await b.delete(key(rev))
  if(checked){
   const conflict=await findConflict(db,owner,slot,encoded)
   if(conflict)return respond({error:'DUPLICATE_CASE',...conflict},409)
   return respond({error:'DUPLICATE_CHECK_UNAVAILABLE'},503)
  }
  throw e
 }
 if(!result.meta.changes){await b.delete(key(rev));return respond({},409)}

 return respond({slot,rev,label,changed:now})
}
