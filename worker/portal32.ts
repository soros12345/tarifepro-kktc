import {cases} from './caseStore'
import type {Database} from './sharedDeclarations'
import type {VehicleBucket} from './vehicleWorkspace'
const reply=(o:unknown,status=200)=>Response.json(o,{status,headers:{'Cache-Control':'private,no-store'}})
export async function portal32(req:Request,db:Database,b:VehicleBucket,user:{role:string,email:string,team:string}){
 const denied=()=>reply({},403)
 const {role,email}=user
 if(role==='admin'){
 if(req.method==='GET')return reply((await db.prepare('SELECT email,client FROM tp_portal WHERE team=?').bind(user.team).all()).results)
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return denied()
 const v=await req.json() as {email:string,client:string}
 const address=v.email.trim().toLowerCase()
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address))return reply({},400)
 if(!v.client)await db.prepare('DELETE FROM tp_portal WHERE team=? AND email=?').bind(user.team,address).run()
 else{
 if(!/^[a-f0-9-]{36}$/.test(v.client)||await db.prepare('SELECT role FROM tp_members WHERE email=?').bind(address).first())return denied()
 const r=await db.prepare('INSERT OR IGNORE INTO tp_portal(email,team,client) VALUES(?,?,?)').bind(address,user.team,v.client).run()
 if(!r.meta.changes)return reply({},409)
 }
 return reply({ok:true})
 }
 if(role||!email||!req.headers.get('oai-authenticated-user-id'))return denied()
 const grant=await db.prepare('SELECT team,client FROM tp_portal WHERE email=?').bind(email).first<{team:string,client:string}>()
 if(!grant)return denied()
 const base=new URL('/api/cases',req.url)
 base.searchParams.set('slot','state-office32')
 const res=await cases(new Request(base),db,b,grant.team,email)
 if(!res.ok)return denied()
 const data=JSON.parse(await res.json() as string)
 const client=data.find((x:any)=>x.id===grant.client)
 if(!client)return denied()
 if(req.method==='GET')return reply({name:client.name,jobs:client.jobs.map((x:any)=>({title:x.title,status:x.status,due:x.due}))})
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json')return denied()
 base.searchParams.set('slot','report-client-'+crypto.randomUUID())
 base.searchParams.set('name','Portal · '+grant.client)
 return upload32(req,base,db,b,grant.team,email,grant.client)
}
async function upload32(req:Request,url:URL,db:Database,b:VehicleBucket,team:string,email:string,client:string){
 const v=await req.json() as {name:string,data:string}
 if(typeof v.name!=='string'||typeof v.data!=='string'||v.data.length>7000000||!/^data:(application\/pdf;base64,JVBER|image\/png;base64,iVBOR|image\/jpeg;base64,\/9j\/)[a-zA-Z0-9+/=]+$/.test(v.data))return reply({},400)
 const r=await cases(new Request(url,{method:'PUT',headers:{'content-type':'application/json','if-match':'new'},body:JSON.stringify({name:v.name.slice(0,140),data:v.data,client,email})}),db,b,team,email)
 return reply({ok:r.ok},r.status)
}
