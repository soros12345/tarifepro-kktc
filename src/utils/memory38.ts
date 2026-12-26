import {technical} from './gtip35'
import type {Replay} from './tariffEdition'
export const clean38=(s='')=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim()
export const digits38=(s='')=>s.replace(/\D/g,'')
export type Query38={description:string,brand?:string,sku?:string,model?:string,supplier?:string}
export function rank38(a:Query38,b:Query38){
 const same=(k:keyof Query38)=>!!clean38(a[k])&&clean38(a[k])===clean38(b[k])
 const x=clean38(technical(a.description||'')),y=clean38(technical(b.description||''))
 const words=new Set(x.split(' ').filter(w=>w.length>1)),other=new Set(y.split(' ').filter(w=>w.length>1))
 const common=[...words].filter(w=>other.has(w)).length
 const reasons:string[]=[]
 let score=0
 if(x&&x===y){score+=60;reasons.push('Aynı açıklama')}
 else if(common&&common>=Math.max(words.size,other.size)/2){score+=Math.round(35*common/Math.max(words.size,other.size));reasons.push('Benzer açıklama')}
 if(same('sku')){score+=55;reasons.push('Ürün kodu')}
 if(same('model')){score+=35;reasons.push('Model')}
 if(!score&&(x||clean38(a.sku)||clean38(a.model)))return null
 if(same('brand')){score+=20;reasons.push('Marka')}
 if(same('supplier')){score+=15;reasons.push('Tedarikçi')}
 if(!score&&(clean38(a.brand)||clean38(a.supplier)))return null
 return {score,reasons}
}
export function bank38(rows:Replay[],importer:string){
 if(!importer.trim())return []
 return rows.filter(r=>r.importer?.trim()===importer.trim()&&r.approvedAt).flatMap(r=>r.lines.flatMap(l=>{
 const code=digits38(l.input.gtip)
 if(!code||digits38(l.decision?.code)!==code)return []
 const old=digits38(l.initialCode)
 return [{code,old:old&&old!==code?old:'',date:r.approvedAt,description:l.input.description||'',brand:l.brand,model:l.model,sku:l.sku,supplier:r.supplier,origin:l.originCountry,unit:l.input.unit,currency:l.input.currency,price:l.input.quantity>0?l.input.fobAmount/l.input.quantity:null,tax:l.result.totalTaxesTry}]
 })).sort((a,b)=>b.date.localeCompare(a.date))
}
export function compare38(rows:ReturnType<typeof bank38>,q:Query38,code:string,unit:string,currency:string){
 if(!code||!clean38(unit)||!clean38(q.description))return []
 return rows.filter(r=>r.code===code&&r.currency===currency&&clean38(r.unit)===clean38(unit)&&
 clean38(r.description)===clean38(q.description)&&(['brand','sku','model'] as const).every(k=>clean38(q[k])===clean38(r[k]))&&
 r.price!=null&&Number.isFinite(r.price)&&r.price>0).sort((a,b)=>b.date.localeCompare(a.date))
}
