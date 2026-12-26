import type {DeclarationHeaderData as H,DeclarationLineItem as L,DeclarationDocumentFile as D,SourceRow,OriginRegime,TaxCalculationInput,TaxCalculationResult} from '../types/tariff'
import {buildTaxInputForLine,recalculateDeclaration} from './declarationEngine'
import {clean38,digits38} from './memory38'
import {levyKeys,missingLevyMeasurement,validDate,type Replay,type Edition,resolvedEditionRows} from './tariffEdition'
import {audit52,reviewState52,gbsDraft52} from './preflight52'
import {lawChanges} from '../data/customsLaw'
import {STOPAJ_EXEMPTION_RULES,KDV_EXEMPTION_RULES,FIF_EXEMPTION_RULES,IMPORTER_STATUS_PRESETS} from '../data/kktcExemptions'
import {fingerprint} from './check27'

// 55: reconstruct PDF physical rows with actual page provenance, never invent digits.
export function rows55(rows:SourceRow[]){
 const pages=new Map<number,SourceRow[]>()
 for(const r of rows)if(r.text.trim()&&Number.isFinite(r.y)&&Number.isFinite(r.x)&&r.page>0){const a=pages.get(r.page)||[];a.push(r);pages.set(r.page,a)}
 return [...pages].sort(([a],[b])=>a-b).flatMap(([page,rs])=>{
  const list:{y:number;h:number;cells:SourceRow[]}[]=[]
  for(const r of [...rs].sort((a,b)=>a.y-b.y||a.x-b.x)){
   const last=list[list.length-1],tol=Math.min(.012,Math.max(.0015,Math.min(Math.abs(r.h)||.004,last?.h||.004)*.6))
   if(last&&Math.abs(r.y-last.y)<=tol)last.cells.push(r)
   else list.push({y:r.y,h:Math.abs(r.h)||.004,cells:[r]})
  }
  return list.map(l=>({page,text:l.cells.sort((a,b)=>a.x-b.x).map(r=>r.text.trim()).join(' ')}))
 })
}
const norm=clean38
const code=digits38
const fields=(l:L)=>[l.rawDescription,l.productCode,l.productBrand,l.productModel,l.productMaterial].map(norm)
const oldFields=(l:Replay['lines'][number])=>[l.input.description,l.sku,l.brand,l.model,l.material].map(norm)
const exact=(a:string[],b:string[])=>a[0]!==''&&a.every((v,i)=>v===b[i])
export function precedent56(h:H,l:L,archive:Replay[]){
 if(!norm(h.importerTaxNo)||!norm(h.exporterName))return []
 const groups=new Map<string,{code:string;cases:Set<string>;date:string}>()
 for(const r of archive){
  if(!r.approvedAt||!r.reviewer||!r.reference||r.importer!==h.importerTaxNo||norm(r.reference)===norm(h.invoiceNumber)||norm(r.supplier)!==norm(h.exporterName)||!validDate(r.registrationDate)||!validDate(h.declarationRegistrationDate)||r.registrationDate>h.declarationRegistrationDate)continue
  for(const p of r.lines){
   const c=code(p.input.gtip)
   if(!/^\d{12}$/.test(c)||code(p.decision?.code)!==c||!exact(fields(l),oldFields(p)))continue
   const g=groups.get(c)||{code:c,cases:new Set<string>(),date:''};g.cases.add(norm(r.reference));if(r.registrationDate>g.date)g.date=r.registrationDate;groups.set(c,g)
  }
 }
 return [...groups.values()].map(g=>({code:g.code,count:g.cases.size,date:g.date})).sort((a,b)=>b.count-a.count||b.date.localeCompare(a.date))
}
// 57: date-aware candidates from maintained source metadata; no automatic legal conclusion.
export function changes57(h:H,lines:L[]){
 const date=h.declarationRegistrationDate||''
 return lawChanges.flatMap(c=>{
  const ls=lines.filter(l=>c.prefixes.some(p=>code(l.gtip).startsWith(p)))
  if(!ls.length||!(c.regimes as readonly string[]).includes('ithalat'))return []
  return [{id:c.id,title:c.title,source:c.url,from:c.from,until:c.until,lines:ls.map(l=>l.lineNo),state:!validDate(date)?'Tarih eksik':date<c.from?'İleri tarih':c.until&&date>c.until?'Sona ermiş':'Tarih aralığında'}]
 })
}
// 58: separate arithmetic implementation, limited to the standard tax formula.
const cents=(n:number)=>Math.round((n+Number.EPSILON)*100)/100
const near=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=.011
export function check58(input:TaxCalculationInput,result:TaxCalculationResult){
 const issues:string[]=[]
 const eq=(label:string,a:number,b:number)=>{if(!near(a,b))issues.push(label+' · '+a+' / '+b+' TL')}
 const numeric=[input.exchangeRate,input.quantity,input.fobAmount,input.freightAmount,input.insuranceAmount,input.domesticExpensesTry,input.stampDutyTry,input.gvRate,input.fifRate,input.fifPerUnitTry,input.gtsfRate,input.bandrolRate,input.rihtimRate,input.stopajRate,input.kdvRate]
 if(numeric.some(n=>!Number.isFinite(n)||n<0)||input.quantity<=0||(input.currency!=='TRY'&&input.exchangeRate<=0))return {state:'Eksik veri',issues:['Hesap girdilerini doğrulayın.']}
 const cf=cents(input.fobAmount+input.freightAmount+input.insuranceAmount),c=cents(cf*(input.currency==='TRY'?1:input.exchangeRate))
 eq('CIF döviz',cf,result.cifForeign);eq('CIF TL',c,result.cifTry)
 eq('Toplam vergi',cents(result.gvTry+result.fifTry+result.gtsfTry+result.bandrolTry+result.rihtimTry+result.stopajTry+result.kdvTry+result.stampDutyTry+(result.funds671?.totalTry??0)),result.totalTaxesTry)
 eq('Toplam maliyet',cents(c+result.totalTaxesTry+result.domesticExpensesTry),result.totalCostTry)
 eq('KDV matrahı',cents(c+result.gvTry+result.fifTry+result.gtsfTry+result.bandrolTry+result.rihtimTry+result.domesticExpensesTry+(result.funds671?.kdvAdditionTry??0)),result.kdvBaseTry)
 eq('Yurt içi gider',cents(input.domesticExpensesTry),result.domesticExpensesTry);eq('Damga',cents(input.stampDutyTry),result.stampDutyTry)
 if(input.fundRules){
  const found=result.funds671?.funds??[];
  if(result.funds671?.issues.length||found.length!==3)issues.push('V67.1 · Fon kuralı veya ölçü teyidi eksik.');
  eq('Fon toplamı',cents(found.reduce((n,f)=>n+f.amountTry,0)),result.funds671?.totalTry??0);
  eq('Fonların KDV katkısı',cents(found.filter(f=>f.kdvIncluded).reduce((n,f)=>n+f.amountTry,0)),result.funds671?.kdvAdditionTry??0);
  const known={gv:result.gvTry,fif:result.fifTry,gtsf:result.gtsfTry,bandrol:result.bandrolTry,rihtim:result.rihtimTry,stopaj:result.stopajTry,stamp:result.stampDutyTry};
  for(const rule of input.fundRules){
   const f=found.find(x=>x.key===rule.key);
   if(!f)continue;
   const base=rule.basis==='invoice'?input.invoiceTry:rule.basis==='cif'?c:c+rule.includeTaxes.reduce((n,k)=>n+known[k],0);
   const unit=input.unit.trim().toLocaleLowerCase('tr-TR');
   const qty=rule.fixedTry===0?0:rule.unit==='net kg'?input.netWeightKg:rule.unit==='brüt kg'?input.grossWeightKg:rule.unit==='litre'?(['lt','l','litre','liter'].includes(unit)?input.quantity:undefined):rule.unit==='1000 adet'?(['1000 ad.','1000 adet','1.000 adet'].includes(unit)?input.quantity:input.quantity/1000):input.quantity;
   eq(rule.key,rule.status==='taxable'?cents((rule.percent?(base??NaN)*rule.percent/100:0)+rule.fixedTry*(qty??NaN)):0,f.amountTry);
   if(f.kdvIncluded!==rule.kdvIncluded)issues.push(rule.key+' · KDV kapsam farkı.');
  }
 }
 if(input.fundRules||input.levyRules?.length||Object.keys(input.planTax||{}).length)return {state:issues.length?'Fark':'Özel formül · kısmi kontrol',issues}
 const preset=IMPORTER_STATUS_PRESETS.find(p=>p.id===input.importerStatus)
 const stop=STOPAJ_EXEMPTION_RULES.find(r=>r.id===(input.stopajExemptionId??preset?.stopajExemptionId))
 const fif=FIF_EXEMPTION_RULES.find(r=>r.id===(input.fifExemptionId??preset?.fifExemptionId))
 const kdv=KDV_EXEMPTION_RULES.find(r=>r.id===(input.kdvExemptionId??preset?.kdvExemptionId))
 if(!stop||!fif||!kdv)return {state:issues.length?'Fark':'Muafiyet · kısmi kontrol',issues}
 const gv=cents(c*input.gvRate/100),f=cents(fif.effectType==='exempt_zero'?0:c*input.fifRate/100+input.quantity*input.fifPerUnitTry),g=cents((c+gv)*input.gtsfRate/100),b=cents(c*input.bandrolRate/100),r=cents(c*input.rihtimRate/100),s=cents(stop.effectType==='exempt_zero'?0:c*input.stopajRate/100)
 const kbase=cents(c+gv+f+g+b+r+cents(input.domesticExpensesTry)),kr=kdv.effectType==='exempt_zero'?0:kdv.effectType==='cap_rate'&&kdv.fixedRate!==undefined?Math.min(kdv.fixedRate,input.kdvRate):input.kdvRate
 for(const [label,a,v] of [['GV',gv,result.gvTry],['FİF',f,result.fifTry],['GTSF',g,result.gtsfTry],['Bandrol',b,result.bandrolTry],['Rıhtım',r,result.rihtimTry],['Stopaj',s,result.stopajTry],['KDV',cents(kbase*kr/100),result.kdvTry]] as [string,number,number][])eq(label,a,v)
 return {state:issues.length?'Fark':'Aritmetik uyumlu',issues}
}
export function taxes58(h:H,lines:L[]){return lines.map(l=>({line:l.lineNo,id:l.id,...check58(buildTaxInputForLine(h,l),l.calcResult)}))}
// 59: grouped application checklist from existing candidate and review scope.
export function permits59(audit:ReturnType<typeof audit52>,reviewer:string){
 const groups=new Map<string,{authority:string,title:string,source:string,docs:string[],rows:{line:number,id:string,state:string}[]}>()
 for(const r of audit.results)for(const c of r.candidates){
  const key=JSON.stringify([c.authority,c.title,c.source,c.docs]);const g=groups.get(key)||{authority:c.authority,title:c.title,source:c.source,docs:c.docs,rows:[]}
  g.rows.push({line:r.line.lineNo,id:r.line.id,state:reviewState52(c,r.line,r.scope,reviewer)});groups.set(key,g)
 }
 return [...groups.values()].sort((a,b)=>a.authority.localeCompare(b.authority,'tr'))
}
export function valuation60(h:H,l:L,archive:Replay[]){
 if(!norm(h.importerTaxNo)||!norm(h.exporterName)||!norm(l.originCountryOverride||h.originCountry)||!norm(l.unit)||!/^\d{12}$/.test(code(l.gtip)))return null
 const observations=new Map<string,{sum:number;qty:number}>()
 for(const r of archive){
  if(!r.approvedAt||!r.reviewer||!r.reference||norm(r.reference)===norm(h.invoiceNumber)||r.importer!==h.importerTaxNo||norm(r.supplier)!==norm(h.exporterName)||!validDate(r.registrationDate)||!validDate(h.declarationRegistrationDate)||r.registrationDate>h.declarationRegistrationDate)continue
  // Distinct invoices only; duplicate archive versions must not inflate sample.
  const key=norm(r.reference);if(observations.has(key))continue
  const ps=r.lines.filter(p=>code(p.input.gtip)===code(l.gtip)&&code(p.decision?.code)===code(l.gtip)&&exact(fields(l),oldFields(p))&&norm(p.originCountry)===norm(l.originCountryOverride||h.originCountry)&&norm(p.input.unit)===norm(l.unit)&&p.input.currency===h.currency&&Number.isFinite(p.input.fobAmount)&&p.input.fobAmount>0&&Number.isFinite(p.input.quantity)&&p.input.quantity>0)
  if(ps.length)observations.set(key,{sum:ps.reduce((s,p)=>s+p.input.fobAmount,0),qty:ps.reduce((s,p)=>s+p.input.quantity,0)})
 }
 const values=[...observations.values()].map(p=>p.sum/p.qty).sort((a,b)=>a-b),n=values.length
 if(n<3||!(l.quantity>0&&l.totalFob>0))return null
 const median=(values[Math.floor((n-1)/2)]+values[Math.ceil((n-1)/2)])/2,price=l.totalFob/l.quantity,delta=(price/median-1)*100
 return {n,median,min:values[0],max:values[n-1],price,delta}
}
// 61: sandbox calculation changes only copied headers/lines. Alternate regimes need dated rows.
export function simulate61(h:H,lines:L[],plan:Parameters<typeof recalculateDeclaration>[2],editions:Edition[],fxPct:number,freightPct:number,regime:OriginRegime|'same'){
 if(!validDate(h.declarationRegistrationDate)||!h.incoterm||!lines.length||lines.some(l=>!/^\d{12}$/.test(code(l.gtip))||l.confirmedGtip!==l.gtip||!(l.quantity>0&&l.totalFob>0))||!(h.currency==='TRY'||h.exchangeRate>0)||![fxPct,freightPct].every(v=>Number.isFinite(v)&&v>=-90&&v<=200))return {issue:'Geçerli tescil tarihi, GTİP teyidi, tutar, teslim ve kur gerekli.'}
 if((h.totalFreightAmount>0&&h.freightRateTry!==undefined&&!(h.freightRateTry>0))||(h.totalInsuranceAmount>0&&h.insuranceRateTry!==undefined&&!(h.insuranceRateTry>0)))return {issue:'Ayrı dövizli navlun veya sigorta kuru eksik.'}
 const next={...h,exchangeRate:h.currency==='TRY'?1:h.exchangeRate*(1+fxPct/100),totalFreightAmount:h.totalFreightAmount*(1+freightPct/100)}
 if(regime==='same')return {result:recalculateDeclaration(next,lines,plan).totals}
 const table=resolvedEditionRows(editions,h.declarationRegistrationDate)
 const copy:L[]=[]
 for(const l of lines){
  const m=table.get(code(l.gtip)+'|'+regime)
  if(!m||levyKeys.some(k=>!Number.isFinite(m.row.rates[k]))||m.row.rules.some(r=>missingLevyMeasurement(r,buildTaxInputForLine(next,l))))return {issue:'Kalem '+l.lineNo+' · alternatif rejim için eksiksiz tarihli cetvel ve ölçü gerekli.'}
  copy.push({...l,originRegimeOverride:regime,tariffApplied:{edition:m.edition.id,date:h.declarationRegistrationDate,source:m.row.source||m.edition.source,code:m.row.code,regime,rates:m.row.rates,rules:m.row.rules,fundRules:m.row.fundRules}})
 }
 return {result:recalculateDeclaration({...next,originRegime:regime},copy,plan).totals}
}
// 62: bounded queue, preserves result order and does not let one failure stop other jobs.
export async function queue62<T>(jobs:T[],limit:number,run:(v:T,i:number)=>Promise<void>){
 let next=0;const errors:{index:number;error:unknown}[]=[]
 await Promise.all(Array.from({length:Math.min(jobs.length,Math.max(1,Math.min(3,Math.floor(limit)||1)))},async()=>{for(;;){const i=next++;if(i>=jobs.length)return;try{await run(jobs[i],i)}catch(error){errors.push({index:i,error})}}}))
 return errors.sort((a,b)=>a.index-b.index)
}
export async function duplicate62(docs:D[]){
 const seen=new Set<string>()
 for(const d of docs){const hash=await fingerprint(d.base64Data);if(seen.has(hash))throw Error('Aynı belge içeriği iki kez yüklendi: '+d.name);seen.add(hash)}
}
// 54: immutable approved export, no page selectors assumed, no credentials or submission instructions.
export function transfer54(h:H,lines:L[],docs:D[],approved:boolean,hashes:string[]){
 const draft=gbsDraft52(h,lines,docs,approved,hashes)
 return {...draft,schema:'TarifePro-V54-transfer',mode:'draft',submit:false,fields:draft.fields.map((f,i)=>({...f,sequence:i+1,selector:null,verified:false})),notice:'GBS ekranında alan eşlemesini ve sonuçları yetkili kullanıcı doğrular. Canlı GBS aktarımı veya tescil yapılmaz.'}
}
// 63: merge exact issues, do not imply an empty list is an official clearance.
export function audit63(blocks:string[],review:string[],taxes:ReturnType<typeof taxes58>){
 const entries=new Map<string,{severity:'Engel'|'İnceleme',label:string}>()
 for(const label of blocks)entries.set(label,{severity:'Engel',label})
 for(const t of taxes)for(const issue of t.issues){const label='V58 · Kalem '+t.line+' · '+issue;entries.set(label,{severity:t.state==='Fark'?'Engel':'İnceleme',label})}
 for(const label of review)if(!entries.has(label))entries.set(label,{severity:'İnceleme',label})
 return [...entries.values()].sort((a,b)=>a.severity.localeCompare(b.severity,'tr'))
}
