import type {DeclarationHeaderData as Head,DeclarationLineItem as Line,TariffItem} from '../types/tariff'
import {createInitialDeclarationHeader,buildDeclarationLine,applyCatalogItemToLine,recalculateDeclaration} from './declarationEngine'
export function shipment(path:string,name:string){
 const p=path.split('/')
 return p.length>2?p[1]:name.includes('__')?name.split('__')[0].trim():p[0]||''
}
export function groups(h:Head,lines:Line[]){
 const map=new Map<string,Line[]>()
 for(const l of lines){
 const origin=l.originCountryOverride||h.originCountry
 const key=!origin||!l.gtip||l.confirmedGtip!==l.gtip||l.planTrace?.trace.length||l.planTrace?.problems.length||l.valuationAdjustment||l.permitTasks?.length?l.id:
 JSON.stringify([l.gtip,origin,l.originRegimeOverride||h.originRegime,l.originProof,l.originCoverage,l.unit,l.stopajExemptionId,l.kdvExemptionId,l.fifExemptionId,l.gvRate,l.fifRate,l.fifPerUnitTry,l.gtsfRate,l.bandrolRate,l.rihtimRate,l.stopajRate,l.kdvRate,l.tariffApplied,l.planFacts,l.productMaterial,l.tariffNotes])
 const a=map.get(key)||[];a.push(l);map.set(key,a)
 }
 return [...map.values()].map(rows=>({rows,qty:rows.reduce((a,l)=>a+l.quantity,0),amount:rows.reduce((a,l)=>a+l.totalFob,0),tax:rows.reduce((a,l)=>a+l.calcResult.totalTaxesTry,0)}))
}
export function template(h:Head,lines:Line[],items:TariffItem[]){
 const header={...createInitialDeclarationHeader(),importerName:h.importerName,importerTaxNo:h.importerTaxNo,exporterName:h.exporterName,exporterCountry:h.exporterCountry,currency:h.currency,incoterm:h.incoterm}
 return {header,docs:[],name:'Yeni taslak · '+h.importerName,summary:'Firma ve ürünler kopyalandı. Yeni sevkiyat bilgilerini girin.',lines:lines.map((l,i)=>({...buildDeclarationLine({header,items,id:crypto.randomUUID(),lineNo:i+1,rawDescription:l.rawDescription,unit:l.unit,hsFromInvoice:'',suggestedGtip:l.confirmedGtip||l.suggestedGtip,quantity:0,totalFob:0,grossWeightKg:0,netWeightKg:0,packageCount:0}),confirmedGtip:undefined,quantity:0,totalFob:0}))}
}
export function scenario(h:Head,lines:Line[],id:string,item:TariffItem,regime:Head["originRegime"],plan?:Parameters<typeof recalculateDeclaration>[2]){
 const next=lines.map(l=>l.id===id?applyCatalogItemToLine({...l,originRegimeOverride:regime,planTax:undefined,planTrace:undefined,tariffApplied:undefined,planFacts:undefined},item,h):l)
 return recalculateDeclaration(h,next,plan).totals
}
