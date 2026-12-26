import {scan672} from './lawScan672'
import {officialPDF672,relevant672,sources672} from '../src/utils/law672'
import {watch515} from "./watch515"
import {watch513} from "./watch513"
import type {Database} from './sharedDeclarations'
import type {VehicleBucket} from './vehicleWorkspace'
import {cases} from './caseStore'
type Row=Record<string,string>
type DB=Database
const now=()=>new Date().toISOString()
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia'}).format(new Date())
const reply=(o:unknown,status=200)=>Response.json(o,{status,headers:{'Cache-Control':'private,no-store'}})
async function list(db:DB,sql:string,...args:string[]){return (await db.prepare(sql).bind(...args).all<Row>()).results}
export async function access(req:Request,db:DB){
 const id=req.headers.get('oai-authenticated-user-id')||'',email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()||''
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email))),x=>x.toString(16).padStart(2,'0')).join('')
 if(id&&(hash==='58530ccc6937091e594de1f44c60f2e11ff6ea4ed80cc847646f1c034b2210e8'||id==='0bc4a9cb-781c-4261-a7af-efa9e0468992'))return {team:id,email:email||'Yönetici',role:'admin'}
 const user=id&&email?await db.prepare('SELECT team,role FROM tp_members WHERE email=?').bind(email).first<Row>():null
 return {team:user?.team||'',role:user?.role||'',email}
}
const tables=['tp_case_store','tp_versions','tp_members','shared_declarations','vehicle_workspaces','vehicle_documents','trade_product_cards','trade_workflow_settings','declaration_growth','tp_law','tp_portal']
const legacyTables=[...tables]
tables.push('tp_case_dupe_keys','tp_case_dupe_index')
const obj=(owner:string,rev:string)=>'v25/'+encodeURIComponent(owner)+'/'+rev
const bytes=(x:unknown)=>new TextEncoder().encode(JSON.stringify(x)).buffer as ArrayBuffer
async function backup(db:DB,b:VehicleBucket,manual:boolean){
 const date=day(),prior=await db.prepare('SELECT * FROM tp_daily WHERE day=?').bind(date).first<Row>()
 if(prior&&!manual)return {ok:true,day:date,objects:prior.objects,total:prior.total,reused:true}
 const data:Record<string,Row[]>={}
 for(const t of tables)data[t]=await list(db,'SELECT * FROM '+t)
 const keys=new Set([...data.tp_case_store,...data.tp_versions].map(x=>obj(x.owner,x.rev)))
 for(const d of data.vehicle_documents)keys.add(d.dossier_id+'/'+d.id)
 let count=0
 for(const key of keys){
 const dest='copies/'+key
 const stored=await b.get(dest);if(stored){await stored.body.cancel?.()}else{
 const item=await b.get(key)
 if(!item)throw Error('Eksik belge')
 await b.put(dest,await new Response(item.body).arrayBuffer())
 }
 count++
 }
 const total=Object.values(data).reduce((n,a)=>n+a.length,0),created=now(),path='daily/'+date+'/'+crypto.randomUUID()
 await b.put(path,bytes({created,data,keys:[...keys]}))
 const check=await b.get(path)
 if(!check||JSON.parse(await new Response(check.body).text()).created!==created)throw Error('Yedek doğrulanamadı')
 await db.prepare('INSERT OR REPLACE INTO tp_daily(day,created,total,objects,path) VALUES(?,?,?,?,?)').bind(manual?date+' '+created.slice(11,23):date,created,total,count,path).run()
 return {ok:true,day:date,created,total,objects:count}
}
// Read-only restore preflight; no records disclosed or restored.
async function verifyBackup(db:DB,b:VehicleBucket){
 const [row]=await list(db,'SELECT * FROM tp_daily ORDER BY created DESC LIMIT 1')
 if(!row)return {ok:false,error:'Yedek kaydı yok'}
 const file=await b.get(row.path)
 if(!file)return {ok:false,error:'Yedek bildirimi yok'}
 const manifest=JSON.parse(await new Response(file.body).text())
 const data=manifest.data,keys=manifest.keys
 if(!data||!Array.isArray(keys)||!legacyTables.every(t=>Array.isArray(data[t]))||!tables.every(t=>data[t]===undefined||Array.isArray(data[t])))return {ok:false,error:'Yedek yapısı eksik'}
 const expected=new Set([...data.tp_case_store,...data.tp_versions].map((x:Row)=>obj(x.owner,x.rev)))
 for(const d of data.vehicle_documents)expected.add(d.dossier_id+'/'+d.id)
 const total=tables.reduce((n,t)=>n+(data[t]?.length||0),0)
 if(total!==Number(row.total)||keys.length!==Number(row.objects)||expected.size!==keys.length||new Set(keys).size!==keys.length||!keys.every((k:string)=>expected.has(k))||manifest.created!==row.created)return {ok:false,error:'Yedek kayıt sayısı veya referansları uyuşmuyor'}
 let missing=0
 for(const key of keys){const copy=await b.get('copies/'+key);if(!copy)missing++;else await copy.body.cancel?.()}
 return {ok:missing===0,day:row.day,objects:keys.length,total,missing,scope:'Referans ve kopya mevcudiyeti; gerçek geri yükleme yapılmadı'}
}
export async function scan(db:DB,extra:{url:string,title:string}[]=[]){
 const [prior]=await list(db,"SELECT result FROM tp_runs WHERE job='law'")
 const previous=prior?JSON.parse(prior.result):{}
 const {states:sourceStates,found}=await scan672(previous.sources672||{})
 const incoming=new Map<string,string>()
 const states=sources672.map(s=>s.name+' · '+(sourceStates[s.id].state==='error'?'Erişim sağlanamadı':sourceStates[s.id].count+' PDF bağlantısı'))
 for(const x of extra.slice(0,40)){
  if(typeof x.url!=='string'||typeof x.title!=='string')continue
  const url=officialPDF672(x.url)
  if(url&&(url.includes('basimevi.gov.ct.tr')||relevant672(x.title+' '+url)))incoming.set(url,x.title.replace(/<[^>]+>/g,' ').slice(0,240))
 }
 const known=new Set((await list(db,'SELECT url FROM tp_law')).map(x=>x.url))
 const merged=new Map([...incoming,...found]),pending=[...merged].filter(([url])=>!known.has(url)).slice(0,40)
 let added=0
 for(let i=0;i<pending.length;i+=20){
  const chunk=pending.slice(i,i+20)
  const r=await db.prepare('INSERT OR IGNORE INTO tp_law VALUES '+chunk.map(()=>'(?,?,?,?)').join(',')).bind(...chunk.flatMap(([url,title])=>[url,title,now(),new URL(url).hostname])).run()
  added+=r.meta.changes
 }
 const checks=await watch513(previous.linkTags||{},Number(previous.watch513Cursor)||0,16),inst=await watch515(previous.institutionWatch||{})
 return {ok:merged.size>0,added,seen:merged.size,states:[...states,...checks.states,'V51.5 · '+inst.checked+' kurum bağlantısı denendi · '+inst.covered+'/'+inst.total+' bağlantı tarama geçmişinde · '+inst.failed+' erişim belirsiz · '+inst.changes+' yeni sürüm işareti'],sources672:sourceStates,sourceHistory672:[{at:now(),checked:sources672.length,ok:Object.values(sourceStates).filter(s=>s.state==='ok').length,added},...(Array.isArray(previous.sourceHistory672)?previous.sourceHistory672:[])].slice(0,30),watch513Cursor:checks.next,linkTags:checks.tags,institutionWatch:inst.entries,partial:inst.failed>0||checks.failed>0||states.some(x=>x.includes('sağlanamadı')||x.includes('· 0 PDF'))}
}
export async function maintenance(req:Request,db:DB,b:VehicleBucket,admin:boolean){
 const path=new URL(req.url),task=path.searchParams.get('task')||''
 if(!['backup','law','check','verify'].includes(task)||req.method!=='POST'||req.headers.get('content-type')!=='application/json')return reply({},400)
 if(task==='verify'){try{const result=await verifyBackup(db,b);return reply(result,result.ok?200:409)}catch{return reply({ok:false,error:'Yedek doğrulanamadı'},503)}}
 if(task==='check')return reply({jobs:await list(db,'SELECT * FROM tp_runs'),last:await list(db,'SELECT day,created,total,objects FROM tp_daily ORDER BY created DESC LIMIT 1')})
 const input=await req.json() as {links?:{url:string,title:string}[]}
 let result
 try{result=task==='backup'?await backup(db,b,admin):await scan(db,Array.isArray(input.links)?input.links:[])}
 catch{const saved=await db.prepare('SELECT result FROM tp_runs WHERE job=?').bind(task).first<Row>();let old={};try{old=saved?JSON.parse(saved.result):{}}catch{};result={...old,ok:false,partial:true,added:0,error:'İşlem tamamlanamadı. Son geçerli kayıt korundu.'}}
 await db.prepare('INSERT OR REPLACE INTO tp_runs VALUES(?,?,?)').bind(task,now(),JSON.stringify(result)).run()
 return reply(result,result.ok?200:503)
}
export async function ops(req:Request,db:DB,b:VehicleBucket,user:Awaited<ReturnType<typeof access>>){
 const {role,email,team}=user,u=new URL(req.url),action=u.searchParams.get('action')
 const admin=role==='admin'
 if(req.method==='GET'){
 if(action==='history')return reply(await list(db,'SELECT slot,label,rev,changed,actor FROM tp_versions WHERE owner=? ORDER BY changed DESC LIMIT 200',team))
 if(action==='snapshot'&&admin){
 const row=await db.prepare('SELECT path FROM tp_daily WHERE day=?').bind(u.searchParams.get('day')||'').first<Row>()
 const copy=row&&await b.get(row.path)
 if(!copy)return reply({},404)
 const manifest=JSON.parse(await new Response(copy.body).text())
 return reply(manifest.data.tp_case_store.filter((x:Row)=>x.owner===team))
 }
 return reply({role,team,members:admin?await list(db,'SELECT email,role FROM tp_members WHERE team=?',team):[],backups:admin?await list(db,'SELECT day,created,total,objects FROM tp_daily ORDER BY created DESC LIMIT 40'):[],jobs:await list(db,'SELECT * FROM tp_runs'),laws:await list(db,'SELECT * FROM tp_law ORDER BY discovered DESC')})
 }
 if(!admin||req.method!=='POST'||req.headers.get('content-type')!=='application/json')return reply({},403)
 const v=await req.json() as Row
 if(action==='member'){
 const member=v.email.trim().toLowerCase()
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member)||member===email||!['editor','reader','remove'].includes(v.role))return reply({},400)
 if(v.role!=='remove'&&await db.prepare('SELECT email FROM tp_portal WHERE email=?').bind(member).first())return reply({},409)
 if(v.role==='remove')await db.prepare('DELETE FROM tp_members WHERE email=? AND team=?').bind(member,team).run()
 else await db.prepare('INSERT OR REPLACE INTO tp_members VALUES(?,?,?,?)').bind(member,v.role,team,now()).run()
 return reply({ok:true})
 }
 if(action==='restore'){
 let meta=await db.prepare('SELECT label FROM tp_versions WHERE owner=? AND slot=? AND rev=?').bind(team,v.slot,v.rev).first<Row>()
 if(!meta&&v.day){
 const row=await db.prepare('SELECT path FROM tp_daily WHERE day=?').bind(v.day).first<Row>()
 const copy=row&&await b.get(row.path)
 if(copy)meta=JSON.parse(await new Response(copy.body).text()).data.tp_case_store.find((x:Row)=>x.owner===team&&x.rev===v.rev&&x.slot===v.slot)
 }
 if(!meta)return reply({},404)
 const key=obj(team,v.rev),file=await b.get(key)||await b.get('copies/'+key)
 if(!file)return reply({},404)
 const target=new URL('/api/cases',u);target.searchParams.set('slot',v.slot);target.searchParams.set('name',meta.label)
 return cases(new Request(target,{method:'PUT',headers:{'content-type':'application/json','if-match':v.current||'new'},body:await new Response(file.body).arrayBuffer()}),db,b,team,email)
 }
 return reply({},400)
}

export async function lawPDF(req:Request,db:DB){
 const url=new URL(req.url).searchParams.get('url')||''
 if(req.method!=='GET'||!url.startsWith('https://'))return reply({},400)
 if(!officialPDF672(url)||!await db.prepare('SELECT url FROM tp_law WHERE url=?').bind(url).first())return reply({},403)
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)})
 const max=17*1024*1024
 if(!r.ok||!r.body)return reply({},502)
 if(Number(r.headers.get('content-length'))>max)return reply({},413)
 const reader=r.body.getReader(),chunks:Uint8Array[]=[]
 let size=0
 for(;;){
 const {done,value}=await reader.read()
 if(done)break
 size+=value.length
 if(size>max){await reader.cancel();return reply({},413)}
 chunks.push(value)
 }
 const data=new Uint8Array(size)
 let pos=0
 for(const part of chunks){data.set(part,pos);pos+=part.length}
 if(new TextDecoder().decode(data.slice(0,5))!=='%PDF-')return reply({},422)
 return new Response(data,{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="mevzuat.pdf"','Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}})
}
