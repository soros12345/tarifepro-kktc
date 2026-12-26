import { cleanGrowthRecord, recordKinds, type GrowthRecord,type RecordKind } from '../tradeGrowth';
import {payload,type Database} from './sharedDeclarations';

const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function tradeGrowth(request:Request,db?:Database){
  const user=request.headers.get('oai-authenticated-user-id');
  if(!user)return json({error:'ChatGPT oturumu gerekli.'},401);
  if(!db)return json({error:'Ticari geliştirme veritabanı bağlı değil.'},503);
  if(request.method==='GET'){
    const rows=await db.prepare('SELECT id,kind,data,revision,updated_at FROM declaration_growth WHERE owner_id=? ORDER BY updated_at DESC LIMIT 500')
      .bind(user).all<Omit<GrowthRecord,'data'>&{data:string}>();
    return json(rows.results.map(row=>({...row,data:JSON.parse(row.data)})));
  }
  if(request.method!=='POST')return json({error:'Yöntem desteklenmiyor.'},405);
  if(request.headers.get('Origin')!==new URL(request.url).origin||!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')??''))
    return json({error:'İstek kaynağı geçersiz.'},403);
  let input:Record<string,unknown>;
  try{input=await payload(request);}catch{return json({error:'İstek okunamadı.'},400);}
  if(input.kind==='comparison'){
    if(!Array.isArray(input.scenarios)||input.scenarios.length!==2)return json({error:'İki senaryo gerekli.'},400);
    let pair:GrowthRecord[];
    try{
      const now=new Date().toISOString();
      pair=input.scenarios.map(data=>({id:crypto.randomUUID(),kind:'scenario',data:cleanGrowthRecord('scenario',data),revision:1,updated_at:now}));
    }catch(error){return json({error:(error as Error).message},400);}
    const result=await db.prepare(`WITH candidates(id,data,updated_at) AS (VALUES (?,?,?),(?,?,?))
      INSERT INTO declaration_growth(id,owner_id,kind,data,revision,updated_at)
      SELECT id,?,'scenario',data,1,updated_at FROM candidates
      WHERE (SELECT COUNT(*) FROM declaration_growth WHERE owner_id=?) <= 498`)
      .bind(...pair.flatMap(row=>[row.id,JSON.stringify(row.data),row.updated_at]),user,user).run();
    return result.meta.changes===2?json(pair,201):json({error:'İki yeni kayıt için yer kalmadı.'},409);
  }
  const {id,kind,revision}=input;
  if(typeof kind!=='string'||!recordKinds.includes(kind as RecordKind)||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||
    !Number.isSafeInteger(revision)||Number(revision)<0)return json({error:'Kayıt bilgisi geçersiz.'},400);
  if(input.remove===true){
    const result=await db.prepare('DELETE FROM declaration_growth WHERE owner_id=? AND kind=? AND id=? AND revision=?').bind(user,kind,id,Number(revision)).run();
    return result.meta.changes?json({id}):json({error:'Kayıt değişmiş. Listeyi yenileyin.'},409);
  }
  let clean;
  try{clean=cleanGrowthRecord(kind as RecordKind,input.data);}catch(error){return json({error:(error as Error).message},400);}
  const data=JSON.stringify(clean);
  const now=new Date().toISOString();
  const result=revision===0?await db.prepare('INSERT OR IGNORE INTO declaration_growth(id,owner_id,kind,data,revision,updated_at) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM declaration_growth WHERE owner_id=?) < 500')
    .bind(id,user,kind,data,1,now,user).run():await db.prepare('UPDATE declaration_growth SET data=?,revision=revision+1,updated_at=? WHERE id=? AND owner_id=? AND kind=? AND revision=?')
    .bind(data,now,id,user,kind,Number(revision)).run();
  return result.meta.changes?json({id,kind,data:clean,revision:Number(revision)+1,updated_at:now}):
    json({error:'Kayıt değişmiş veya 500 kayıt sınırı dolmuş. Listeyi yenileyin.'},409);
}
