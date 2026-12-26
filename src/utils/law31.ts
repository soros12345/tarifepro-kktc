import {coverageRow76} from './customs76'
import {fundIssues671} from './funds671'
import type {Evidence672} from './law672'
import {levyKeys,missingLevyMeasurement,resolvedEditionRows,validDate,type Edition} from './tariffEdition'
import {buildTaxInputForLine,recalculateDeclaration} from './declarationEngine'
import type {DeclarationHeaderData as H,DeclarationLineItem as L} from '../types/tariff'
export type Law={evidence672?:(Evidence672&{reviewedAt:string})[],pdf?:string,pending?:boolean,reviewed?:string,agency?:string,origin?:string,procedure?:string,reference?:string,related?:string,digest?:string,id:string,title:string,kind:string,url:string,from:string,until:string,codes:string[],pages:string[]}
export const covers=(law:Law,code:string,date:string)=>law.codes.some(c=>/^\d{2}(\d{2}){0,5}$/.test(c)&&code.replace(/\D/g,'').startsWith(c))&&validDate(date)&&validDate(law.from)&&date>=law.from&&(!law.until||validDate(law.until)&&date<=law.until)
export function articles(text:string){
 const map=new Map<string,string>()
 let key='Giriş'
 for(const line of text.normalize('NFC').replace(/((?:MADDE|Madde|madde))\s*\n\s*(?=\d)/g,'$1 ').split('\n')){
 const m=line.trim().match(/^((?:(?:GEÇİCİ|Geçici|geçici)\s+)?(?:MADDE|Madde|madde))\s*[-.:]?\s*(\d+(?:\s*\/\s*[A-Za-z])?)(?=\s|[.():-]|$)/u)
 if(m)key=(m[1].includes(' ')?'Geçici madde ':'Madde ')+m[2].replace(/\s/g,'')
 map.set(key,((map.get(key)||'')+' '+line).trim().replace(/\s+/g,' '))
 }
 return map
}
export function changes(a:string,b:string){
 const left=articles(a),right=articles(b)
 return [...new Set([...left.keys(),...right.keys()])].filter(k=>left.get(k)!==right.get(k)).map(k=>({k,a:left.get(k),b:right.get(k)}))
}
export function historic(h:H,lines:L[],editions:Edition[],date:string,rate:number){
 const table=resolvedEditionRows(editions,date)
 const issues:string[]=[]
 if(!validDate(date))issues.push('Geçerli hesap tarihi gerekli.')
 if(h.totalFreightAmount>0&&h.freightRateTry!==undefined&&!(h.freightRateTry>0))issues.push('Navlun kuru eksik.')
 if(h.totalInsuranceAmount>0&&h.insuranceRateTry!==undefined&&!(h.insuranceRateTry>0))issues.push('Sigorta kuru eksik.')
 if(h.currency!=='TRY'&&!(rate>0))issues.push('Tarih için pozitif kur girin.')
 if(!lines.length)issues.push('Kalem yok.')
 const head={...h,declarationRegistrationDate:date,exchangeRate:h.currency==='TRY'?1:rate}
 const next=lines.map(l=>{
 const code=l.gtip.replace(/\D/g,''),regime=l.originRegimeOverride||h.originRegime
 const match=table.get(code+'|'+regime)
 if(!match){issues.push(l.lineNo+'. kalem için onaylı cetvel satırı yok.');return l}
 const {row,edition}=match
 if(date>='2026-12-26')issues.push(...coverageRow76(match,date).issues.map(x=>l.lineNo+'. kalem · '+x))
 const absent=levyKeys.filter(k=>!Number.isFinite(row.rates[k]))
 if(absent.length)issues.push(l.lineNo+'. kalem eksik oranlar · '+absent.join(', '))
 if(row.rules.some(r=>missingLevyMeasurement(r,buildTaxInputForLine(head,l))))issues.push(l.lineNo+'. kalem maktu ölçü eksik.')
 if(!(l.quantity>0&&l.totalFob>0))issues.push(l.lineNo+'. kalem miktar veya bedel eksik.')
 return {...l,planTax:undefined,planTrace:undefined,tariffApplied:{edition:edition.id,date,source:row.source||edition.source,code,regime,rates:row.rates,rules:row.rules,fundRules:row.fundRules}}
 })
 if(issues.length)return {issues,result:undefined}
 const result=recalculateDeclaration(head,next)
 if(date>='2026-12-26')for(const l of result.lines){const funds=l.tariffApplied?.fundRules;issues.push(...fundIssues671(date,funds,funds,l.calcResult.funds671).map(x=>l.lineNo+'. kalem · '+x))}
 return {issues,result:issues.length?undefined:result}
}
