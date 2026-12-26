import {payload,type Database} from './sharedDeclarations';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function tariffImpact(request:Request,db?:Database){
  const owner=request.headers.get('oai-authenticated-user-id');
  if(!owner)return json({error:'Oturum gerekli.'},401);
  if(!db)return json({error:'Ortak veritabanı bağlı değil.'},503);
  if(request.method!=='POST')return json({error:'Yöntem desteklenmiyor.'},405);
  if(request.headers.get('Origin')!==new URL(request.url).origin||!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')??''))
    return json({error:'İstek kaynağı geçersiz.'},403);
  let codes:unknown;
  try{codes=(await payload(request)).codes;}catch{return json({error:'GTİP verisi okunamadı.'},400);}
  if(!Array.isArray(codes)||!codes.length||codes.length>30000||codes.some(code=>typeof code!=='string'||!/^\d{12}$/.test(code)))
    return json({error:'1–30.000 geçerli GTİP gerekli.'},400);
  const values=JSON.stringify([...new Set(codes)]);
  const [drafts,products]=await Promise.all([
    db.prepare(`WITH changed(code) AS (SELECT value FROM json_each(?))
      SELECT company,reference,updated_at FROM shared_declarations AS declaration WHERE owner_id=? AND EXISTS(
        SELECT 1 FROM json_each(declaration.snapshot,'$.lines') AS line
        WHERE replace(json_extract(line.value,'$.gtip'),'.','') IN (SELECT code FROM changed)
      ) ORDER BY updated_at DESC LIMIT 100`).bind(values,owner).all(),
    db.prepare(`WITH changed(code) AS (SELECT value FROM json_each(?))
      SELECT tax_no,json_extract(card,'$.sku') AS sku,json_extract(card,'$.description') AS description,json_extract(card,'$.gtip') AS gtip
      FROM trade_product_cards WHERE owner_id=? AND json_extract(card,'$.gtip') IN (SELECT code FROM changed)
      ORDER BY updated_at DESC LIMIT 100`).bind(values,owner).all(),
  ]);
  return json({drafts:drafts.results,products:products.results});
}
