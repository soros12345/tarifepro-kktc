import type {Database} from './sharedDeclarations'
import type {VehicleBucket} from './vehicleWorkspace'
type Key={hash:string,kind:string}
type Case={header?:{importerTaxNo?:string,exporterName?:string,invoiceNumber?:string},docs?:{category?:string,categoryUnconfirmed?:boolean,base64Data?:string}[]}
const norm=(v:unknown)=>typeof v==='string'?v.normalize('NFKC').toLocaleLowerCase('tr').replace(/ı/g,'i').replace(/[^\p{L}\p{N}]/gu,''):''
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')
export async function duplicateKeys(value:Case):Promise<Key[]>{
 const h=value?.header,keys:Key[]=[]
 const add=async(kind:string,content:string)=>keys.push({kind,hash:await hash(kind+'\0'+content)})
 const buyer=norm(h?.importerTaxNo),seller=norm(h?.exporterName)
 if(buyer&&seller&&typeof h?.invoiceNumber==='string'){
  const refs=h.invoiceNumber.split(/\s+\/\s+/).map(norm).filter(Boolean)
  for(const ref of new Set(refs))await add('invoice-reference',JSON.stringify([buyer,seller,ref]))
 }
 const docs=Array.isArray(value?.docs)?value.docs:[]
 for(const doc of docs)if(doc?.category==='invoice'&&!doc.categoryUnconfirmed&&typeof doc.base64Data==='string'&&doc.base64Data.length)await add('invoice-file',doc.base64Data)
 return [...new Map(keys.map(k=>[k.hash,k])).values()]
}
async function indexLegacy(db:Database,b:VehicleBucket,owner:string){
 const gap=' FROM tp_case_store c LEFT JOIN tp_case_dupe_index i ON i.owner=c.owner AND i.slot=c.slot WHERE c.owner=? AND c.slot LIKE \'case-%\' AND (i.rev IS NULL OR i.rev<>c.rev)'
 const rows=(await db.prepare('SELECT c.slot,c.rev'+gap+' LIMIT 8').bind(owner).all<{slot:string,rev:string}>()).results
 for(const row of rows){
  const f=await b.get('v25/'+encodeURIComponent(owner)+'/'+row.rev)
  if(!f)throw Error('missing-case')
  const keys=await duplicateKeys(JSON.parse(await new Response(f.body).text()))
  await db.prepare('UPDATE tp_case_store SET dupe_keys=?,dupe_guard=0 WHERE owner=? AND slot=? AND rev=?').bind(JSON.stringify(keys),owner,row.slot,row.rev).run()
 }
 if(await db.prepare('SELECT c.slot'+gap+' LIMIT 1').bind(owner).first())throw Error('index-pending')
}
export async function guardCase(db:Database,b:VehicleBucket,owner:string,body:ArrayBuffer){
 await indexLegacy(db,b,owner)
 return JSON.stringify(await duplicateKeys(JSON.parse(new TextDecoder().decode(body))))
}
export async function findConflict(db:Database,owner:string,slot:string,encoded:string){
 return await db.prepare("SELECT slot,kind FROM tp_case_dupe_keys WHERE owner=? AND slot<>? AND hash IN (SELECT json_extract(value,'$.hash') FROM json_each(?)) LIMIT 1").bind(owner,slot,encoded).first<{slot:string,kind:string}>()
}
