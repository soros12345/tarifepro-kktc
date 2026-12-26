import {payload,type Database} from './sharedDeclarations';
import type {IntakeEnvironment} from './tradeIntake';

const response=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function tradeWorkflow(request:Request,env:IntakeEnvironment & {DB?:Database}){
  const user=request.headers.get('oai-authenticated-user-id');
  const email=request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()??'';
  if(!user)return response({error:'Oturum gerekli.'},401);
  const url=new URL(request.url);
  const write=request.method==='POST';
  if(!write&&request.method!=='GET')return response({error:'Yöntem desteklenmiyor.'},405);
  if(write&&(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json')))
    return response({error:'Geçersiz istek.'},403);
  const data=write?await payload(request):undefined;

  if(url.pathname.endsWith('/portal')){
    if(!email||email!==env.TRADE_OPERATOR_EMAIL?.toLowerCase())return response({error:'Portal yönetimi işletmeci hesabına açıktır.'},403);
    if(!env.TRADE_PUBLIC_URL||!env.TRADE_INTAKE_SECRET)return response({error:'Ticaret Rehberi bağlantısı gerekli.'},503);
    const remote=new URL('/api/portal-operator',env.TRADE_PUBLIC_URL);
    if(remote.protocol!=='https:'||!remote.hostname.endsWith('.chatgpt.site'))return response({error:'Portal adresi geçersiz.'},503);
    const id=url.searchParams.get('id');
    if(id)remote.searchParams.set('id',id);
    const result=await fetch(remote,{method:request.method,headers:{Authorization:'Bearer '+env.TRADE_INTAKE_SECRET,'Content-Type':'application/json'},
      body:write?JSON.stringify(data):undefined,redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!result.headers.get('Content-Type')?.includes('application/json'))return response({error:'Müşteri portalı yayın bağlantısı henüz etkin değil.'},503);
    const resultBody=await result.json() as Record<string,unknown>;
    if(result.status===404&&resultBody.error==='Sayfa bulunamadı.')return response({error:'Müşteri portalı yayın bağlantısı henüz etkin değil.'},503);
    if(write&&result.ok&&typeof resultBody.token==='string'){
      return response({link:new URL('/#evrak='+resultBody.token,remote).href,id:resultBody.id},201);
    }
    return response(resultBody,result.status);
  }

  const db=env.DB;
  if(!db)return response({error:'Ortak veritabanı bağlı değil.'},503);
  if(url.pathname.endsWith('/settings')){
    if(!write){
      const rows=await db.prepare('SELECT kind, entry FROM trade_workflow_settings WHERE owner_id=? ORDER BY updated_at DESC LIMIT 100')
        .bind(user).all<{kind:string;entry:string}>();
      return response(rows.results.map(row=>({kind:row.kind,entry:JSON.parse(row.entry)})));
    }
    const kind=data?.kind;
    const entry=data?.entry as Record<string,unknown>|undefined;
    if(!entry||!['notice','layout'].includes(String(kind)))return response({error:'Ayar geçersiz.'},400);
    const fields=kind==='notice'?['title','prefix','date','until','url','effect']:['supplier','language','skuLabel','quantityLabel','amountLabel'];
    if(fields.some(key=>typeof entry[key]!=='string'||String(entry[key]).length>500))return response({error:'Alanları kontrol edin.'},400);
    let key:string;
    if(kind==='notice'){
      let source:URL;
      try {source=new URL(String(entry.url));}catch{return response({error:'Resmî kaynak gerekli.'},400);}
      if(source.protocol!=='https:'||!source.hostname.endsWith('.gov.ct.tr')||!/^\d{2,12}$/.test(String(entry.prefix))||!/^\d{4}-\d{2}-\d{2}$/.test(String(entry.date)))
        return response({error:'Resmî kaynak, GTİP ve yürürlük tarihi gerekli.'},400);
      key=JSON.stringify([entry.url,entry.prefix,entry.date]);
    }else{
      if(!String(entry.supplier).trim()||!['Türkçe','İngilizce','Japonca'].includes(String(entry.language)))return response({error:'Tedarikçi ve belge dili gerekli.'},400);
      key=String(entry.supplier).trim().toUpperCase();
    }
    const values=Object.fromEntries(fields.map(field=>[field,entry[field]]));
    if(data?.remove===true){
      await db.prepare('DELETE FROM trade_workflow_settings WHERE owner_id=? AND kind=? AND entry_key=?').bind(user,String(kind),key).run();
    }else{
      await db.prepare('INSERT INTO trade_workflow_settings(owner_id,kind,entry_key,entry,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(owner_id,kind,entry_key) DO UPDATE SET entry=excluded.entry,updated_at=excluded.updated_at')
        .bind(user,String(kind),key,JSON.stringify(values),new Date().toISOString()).run();
    }
    return response({ok:true});
  }
  if(url.pathname.endsWith('/summary')&&!write){
    const rows=await db.prepare('SELECT company,reference,snapshot,updated_at FROM shared_declarations WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 100')
      .bind(user).all<{company:string;reference:string;snapshot:string;updated_at:string}>();
    return response(rows.results.map(({snapshot,...row})=>{
      const parsed=JSON.parse(snapshot);
      return {...row, workflow:parsed.header?.tradeWorkflow ? {
        due:parsed.header.tradeWorkflow.due, stage:parsed.header.tradeWorkflow.stage, customer:parsed.header.tradeWorkflow.customer,
        processed:parsed.header.tradeWorkflow.processed,
      } : {}, documentCount:Array.isArray(parsed.documents)?parsed.documents.length:0};
    }));
  }

  const tax=String(write?data?.tax??'':url.searchParams.get('tax')??'').trim();
  if(!/^\d{5,20}$/.test(tax))return response({error:'Firma vergi numarası gerekli.'},400);
  let scope=user;
  const dossier=url.searchParams.get('dossier');
  if(dossier&&!write){
    const row=await db.prepare("SELECT owner_id, snapshot FROM shared_declarations WHERE id = ? AND (owner_id = ? OR (reviewer_email <> '' AND reviewer_email = ?))")
      .bind(dossier,user,email).first<{owner_id:string;snapshot:string}>();
    if(!row||String(JSON.parse(row.snapshot).header?.importerTaxNo??'').trim()!==tax)return response({error:'Firma kataloğuna erişim yok.'},403);
    scope=row.owner_id;
  }
  if(!write){
    const result=await db.prepare('SELECT card, updated_at, history FROM trade_product_cards WHERE owner_id = ? AND tax_no = ? ORDER BY updated_at DESC LIMIT 250')
      .bind(scope,tax).all<{card:string;updated_at:string;history:string}>();
    return response(result.results.map(({card,updated_at,history})=>({...JSON.parse(card),updated_at,history:JSON.parse(history)})));
  }
  const cards=data?.cards;
  if(!Array.isArray(cards)||!cards.length||cards.length>100)return response({error:'En fazla 100 ürün kartı kaydedilebilir.'},400);
  for(const card of cards){
    if(!card||!['sku','model','material','origin','unit','gtip','description','rationale','documents'].every((field)=>typeof card[field]==='string'&&card[field].length<=600)||
        !['sku','model','material','origin','unit','rationale'].every((field)=>card[field].trim())||!/^\d{12}$/.test(card.gtip))return response({error:'Ürün kartı alanları geçersiz.'},400);
  }
  for(const card of cards){
    const key=JSON.stringify([card.sku,card.model,card.material,card.origin,card.unit].map((field:string)=>field.trim().toUpperCase()));
    await db.prepare("INSERT INTO trade_product_cards (owner_id,tax_no,product_key,card,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(owner_id,tax_no,product_key) DO UPDATE SET history = json_insert(CASE WHEN json_array_length(history)>=10 THEN json_remove(history, '$[0]') ELSE history END, '$[#]', json_object('card',json(card),'at',updated_at)), card=excluded.card,updated_at=excluded.updated_at WHERE card<>excluded.card")
      .bind(user,tax,key,JSON.stringify(card),new Date().toISOString()).run();
  }
  return response({count:cards.length});
}
