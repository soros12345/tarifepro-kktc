import type { Revision } from './declarationReview';
import type { DeclarationHeaderData, DeclarationLineItem } from '../types/tariff';

export const documentKinds = {invoice:'Fatura',packing_list:'Çeki listesi',transport:'Konşimento / taşıma',origin:'Menşe belgesi'} as const;
export type DocumentFact = {
  id:string; kind:keyof typeof documentKinds; file:string; page:number; row:string; sku:string;
  quantity?:number; unit?:string; currency?:string; weight?:number; packages?:number; origin?:string; hs?:string; uncertain?:boolean;
};
export type Schedule = {order:string; sku:string; unit:string; ordered:number; parts:{shipment:string; declaration:string; quantity:number}[]};
export type Cost = {label:string; quote?:number; forecast?:number; actual?:number; note:string};
export type LawNotice = {title:string; prefix:string; date:string; until:string; url:string; effect:string};
export type Correction = {reason:string; reference:string; documents:string; before:string; previous?:Revision; corrected?:Revision};
export type SupplierLayout = { supplier:string; language:'Türkçe'|'İngilizce'|'Japonca'; skuLabel:string; quantityLabel:string; amountLabel:string };
export type TradeWorkflow = {facts?:DocumentFact[]; costs?:Cost[]; orders?:Schedule[]; corrections?:Correction[]; notices?:LawNotice[]; supplierLayout?:SupplierLayout;
  due?:string; stage?:string; quota?:number; unitFee?:number; subscription?:number; customer?:string; processed?:number};
export const standardCosts=['Navlun','Sigorta','Vergi','Liman','Antrepo','Komisyon','Mal bedeli','Diğer'];
export const cleanKey=(value:string)=>value.trim().toUpperCase().replace(/\s+/g,' ');
export const cleanCode=(value:string)=>value.replace(/[.\s]/g,'');
const labels={quantity:'Miktar',unit:'Birim',currency:'Döviz',weight:'Brüt kg',packages:'Kap adedi',origin:'Menşe',hs:'HS kodu'} as const;

export function documentDifferences(facts:DocumentFact[],header:DeclarationHeaderData,lines:DeclarationLineItem[]) {
  const valid=facts.filter((fact)=>!fact.uncertain&&fact.file&&fact.page>0&&(fact.sku||!fact.row));
  const declaration=lines.map((line):DocumentFact=>({id:line.id,kind:'invoice',file:'Beyan',page:1,row:String(line.lineNo),
    sku:line.productCode??'',quantity:line.quantity,unit:line.unit,origin:line.originCountryOverride||header.originCountry,
    hs:line.confirmedGtip||line.gtip,weight:line.grossWeightKg||undefined,packages:line.packageCount||undefined}));
  const total:DocumentFact={id:'declaration-total',kind:'invoice',file:'Beyan toplamı',page:1,row:'',sku:'',
    weight:lines.reduce((sum,line)=>sum+line.grossWeightKg,0)||undefined,packages:lines.reduce((sum,line)=>sum+line.packageCount,0)||undefined,
    currency:header.currency,origin:header.originCountry};
  const groups=new Map<string,DocumentFact[]>();
  for(const entry of [...valid,...declaration,total]){
    if(!entry.sku&&entry.row)continue;
    const key=cleanKey(entry.sku);
    const group=groups.get(key)??[];
    group.push(entry);
    groups.set(key,group);
  }
  const result:{key:string; field:string; left:DocumentFact; right:DocumentFact; a:string|number; b:string|number}[]=[];
  for(const [key,group] of groups){
    if(key&&new Set(group.map(entry=>JSON.stringify([entry.file,entry.kind]))).size!==group.length)continue;
    group.forEach((left,i)=>group.slice(i+1).forEach((right)=>{
      if(left.file===right.file&&left.kind===right.kind)return;
      for(const field of Object.keys(labels) as (keyof typeof labels)[]){
        const a=left[field],b=right[field];
        if(a===undefined||a===''||b===undefined||b==='')continue;
        if(field==='quantity'&&left.unit&&right.unit&&cleanKey(left.unit)!==cleanKey(right.unit))continue;
        if(field==='hs'){
          const first=cleanCode(String(a)),second=cleanCode(String(b));
          if(!/^\d{6,12}$/.test(first)||!/^\d{6,12}$/.test(second)||first.startsWith(second)||second.startsWith(first))continue;
        } else if(typeof a==='number'&&typeof b==='number' ? Math.abs(a-b)<0.01 : cleanKey(String(a))===cleanKey(String(b))) continue;
        result.push({key,field:labels[field],left,right,a,b});
      }
    }));
  }
  return result;
}

export function remaining(order:Schedule) {
  return Math.round((order.ordered-order.parts.reduce((sum,part)=>sum+part.quantity,0))*1e8)/1e8;
}

export function matchingNotice(notice:LawNotice, date:string, lines:DeclarationLineItem[]) {
  return Boolean(date&&notice.date&&date>=notice.date&&(!notice.until||date<=notice.until)&&
    lines.some((line)=>cleanCode(line.confirmedGtip||line.gtip).startsWith(notice.prefix)));
}
