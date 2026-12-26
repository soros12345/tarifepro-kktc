import {recalculateDeclaration,invoiceCostFlags} from './declarationEngine'
import type {DeclarationHeaderData as Head,DeclarationLineItem as Line} from '../types/tariff'
export const defaults={containers:1,handling:0,port:0,days:0,daily:0,other:0,margin:20,shock:10,threshold:20}
export function scenario30(h:Head,lines:Line[],p:typeof defaults,term:string,basis:string,vol:Record<string,number>,plan?:Parameters<typeof recalculateDeclaration>[2]){
 const weights=lines.map(l=>basis==='volume'?vol[l.id]:basis==='weight'?l.grossWeightKg:l.totalFob)
 if(!lines.length||weights.some(n=>!(n>0))||lines.some(l=>!(l.quantity>0&&l.totalFob>0)))return
 const rate=h.currency==='TRY'?1:h.exchangeRate
 if(!(rate>0)||Object.values(p).some(v=>!Number.isFinite(v)||v<0)||p.margin>=100||p.shock>=100||p.threshold>100||!Number.isInteger(p.containers)||!Number.isInteger(p.days))return
 const extra=p.containers*(p.handling+p.port+p.days*p.daily)+p.other
 const head={...h,...(term?{incoterm:term,...invoiceCostFlags(term)}:{}),domesticExpensesTry:(h.domesticExpensesTry||0)+extra}
 const flags=invoiceCostFlags(head.incoterm)
 if(!(head.invoiceIncludesFreight??flags.invoiceIncludesFreight)&&head.totalFreightAmount>0&&head.freightRateTry!==undefined&&!(head.freightRateTry>0))return
 if(!(head.invoiceIncludesInsurance??flags.invoiceIncludesInsurance)&&head.totalInsuranceAmount>0&&head.insuranceRateTry!==undefined&&!(head.insuranceRateTry>0))return
 const run=(factor:number)=>recalculateDeclaration({...head,exchangeRate:rate*factor},lines,plan,weights)
 const base=run(1),cost=base.totals.grandTotalCostTry
 const sell=(v:number)=>Math.ceil(v*100/(1-p.margin/100)-1e-7)/100
 const rows=base.lines.map(l=>{const unit=l.calcResult.totalCostTry/l.quantity;return {l,unit,price:sell(unit)}})
 const revenue=rows.reduce((a,r)=>a+r.price*r.l.quantity,0)
 return {rows,extra,cost,revenue,profit:revenue-cost,totals:base.totals,rate,scenarios:h.currency==='TRY'?[]:[-p.shock,p.shock].map(n=>({n,rate:rate*(1+n/100),cost:run(1+n/100).totals.grandTotalCostTry}))}
}
export function median(values:number[]){
 const a=values.slice().sort((x,y)=>x-y),n=a.length
 return n?(a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2:0
}
