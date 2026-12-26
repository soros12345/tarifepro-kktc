import type {Law} from './law31'
import {evidenceIssues672,type Evidence672} from './law672'
import {norm} from './law34'
import {officialSource,validDate,levyKeys,resolvedEditionRows,type Edition} from './tariffEdition'
import {coverageRow76} from './customs76'
import {fundKeys671,fundNames671} from './funds671'
import {taxNames,amountsByTax,type TaxCode} from './declarationReview'
import {buildTaxInputForLine} from './declarationEngine'
import {check58} from './operations63'
import {candidates52,gbsIssues52} from './preflight52'
import type {DeclarationHeaderData as H,DeclarationLineItem as L,DeclarationDocumentFile as D,TariffItem,OriginRegime} from '../types/tariff'
const digits=(s:string)=>s.replace(/[.\s]/g,'')
const prefix=(s:string)=>/^\d{2}(\d{2}){0,5}$/.test(s)
const content=(s:string)=>norm(s).replace(/\s+/g,' ').trim()
const questionWords=new Set(['hangi','nedir','neler','nelerdir','ne','ve','ile','icin','ilgili','bana','var','mi','nasil','olarak','hakkinda','goster','bul'])
export type LawEvidence762={id:string;lawId:string;root:string;title:string;url:string;reference:string;related:string;record:Evidence672&{reviewedAt:string};issues:string[]}
export type LawSummary762={id:string;title:string;url:string;reference:string;related:string;from:string;until:string;codes:string[];pending:boolean;reviewed:boolean;evidence:LawEvidence762[];issues:string[]}
function chain(d:Law,byId:Map<string,Law>){
 const visited=new Set([d.id]);let root=d
 while(root.related){
  if(visited.has(root.related))return {root:d.id,issue:'Belge bağlantısı döngü içeriyor'}
  const next=byId.get(root.related)
  if(!next)return {root:d.id,issue:'Bağlantılı asıl/değişiklik belgesi eksik'}
  visited.add(next.id);root=next
 }
 return {root:root.id,issue:''}
}
export function summarizeLaw762(laws:Law[]):LawSummary762[]{
 const byId=new Map(laws.map(d=>[d.id,d]))
 return laws.map(d=>{
  const link=chain(d,byId),issues:string[]=[]
  if(link.issue)issues.push(link.issue)
  if(!officialSource(d.url)||!d.digest||!/^([a-f0-9]{64})$/i.test(d.digest))issues.push('Resmî bağlantı veya PDF özeti eksik')
  if(d.pending||!d.reviewed)issues.push('Belge insan teyidi eksik')
  if(!validDate(d.from)||d.until&&(!validDate(d.until)||d.until<d.from))issues.push('Belgenin tarih aralığı eksik/geçersiz')
  if(!d.codes?.length)issues.push('Belge GTİP kapsamı eksik')
  const evidence=(Array.isArray(d.evidence672)?d.evidence672:[]).map((raw,i)=>{
   const malformed=!raw||!Array.isArray(raw.codes)||!raw.codes.every(c=>typeof c==='string')||!['article','quote','effect','oldValue','newValue','scope','from','until','reviewedAt'].every(k=>typeof (raw as any)[k]==='string')
   const r=malformed?{article:'Geçersiz kayıt',quote:'',effect:'',oldValue:'',newValue:'',scope:'',from:'',until:'',codes:[],page:0,reviewedAt:''}:raw
   const errors=[...issues,...(malformed?['Madde kayıt biçimi eksik']:[])]
   try{errors.push(...evidenceIssues672(d,r));if(!r.reviewedAt||!Number.isFinite(Date.parse(r.reviewedAt)))errors.push('Madde teyit kaydı eksik');if(validDate(d.from)&&r.from<d.from||d.until&&(!r.until||r.until>d.until))errors.push('Madde tarihi belge kapsamıyla uyuşmuyor');if(!r.codes.every(c=>d.codes.some(p=>prefix(p)&&c.startsWith(p))))errors.push('Madde GTİP kapsamı belge kapsamının dışında')}catch{errors.push('Madde kaydı geçersiz')}
   return {id:d.id+':'+i,lawId:d.id,root:link.root,title:d.title,url:d.url,reference:d.reference||'',related:d.related||'',record:r,issues:[...new Set(errors)]}
  })
  if(!evidence.length)issues.push('Madde bazlı kanıt kaydı yok')
  return {id:d.id,title:d.title,url:d.url,reference:d.reference||'',related:d.related||'',from:d.from,until:d.until,codes:(d.codes||[]).filter(prefix),pending:!!d.pending,reviewed:!!d.reviewed,evidence,issues}
 })
}
export function queryLaw762(summaries:LawSummary762[],date:string,rawCode='',search=''){
 const code=digits(rawCode),validCode=!code||prefix(code),valid=validDate(date)&&validCode,words=content(search).split(/[^a-z0-9]+/).filter(x=>x.length>1&&!questionWords.has(x))
 const evidence=summaries.flatMap(d=>d.evidence).filter(e=>{
  const r=e.record
  if(code&&(!validCode||!r.codes?.some(c=>prefix(c)&&(code.startsWith(c)||c.startsWith(code)))))return false
  const text=content([e.title,e.reference,r.article,r.quote,r.effect,r.scope,r.oldValue,r.newValue].join(' '))
  return words.every(w=>text.includes(w))
 }).map(e=>{
  const r=e.record
  const state=!validDate(date)||!validCode?'Tarih/GTİP teyidi':e.issues.length?'Eksik teyit':date<r.from?'İleri tarih':r.until&&date>r.until?'Sona ermiş kayıt':'Tarih aralığında · kapsam teyidi'
  return {...e,state}
 })
 const active=evidence.filter(e=>e.state==='Tarih aralığında · kapsam teyidi')
 const groups=new Map<string,typeof active>()
 for(const e of active){const key=e.root+'|'+content(e.record.article);groups.set(key,[...(groups.get(key)||[]),e])}
 const chains=[...groups].map(([key,rows])=>{
  const sorted=[...rows].sort((a,b)=>a.record.from.localeCompare(b.record.from)||a.id.localeCompare(b.id))
  const conflicts:string[]=[]
  for(let i=0;i<sorted.length;i++)for(let j=i+1;j<sorted.length;j++){
   const a=sorted[i].record,b=sorted[j].record
   if(!a.codes.some(x=>b.codes.some(y=>x.startsWith(y)||y.startsWith(x))))continue
   if(content(a.newValue)!==content(b.newValue)&&(a.from===b.from||content(a.newValue)!==content(b.oldValue)))conflicts.push(sorted[i].id+' / '+sorted[j].id)
  }
  // Never automatically consolidate different legal provisions or activate a rule.
  return {key,article:sorted[0].record.article,rows:sorted,conflicts}
 })
 const docs=summaries.filter(d=>!code||d.codes.some(c=>code.startsWith(c)||c.startsWith(code)))
 return {valid,evidence,active,chains,docs,unlinked:docs.filter(d=>!d.evidence.length||d.issues.length>0),conflicts:chains.reduce((n,c)=>n+c.conflicts.length,0)}
}
export function coverage762(summaries:LawSummary762[],date:string,items:TariffItem[]){
 const q=queryLaw762(summaries,date),prefixes=new Set(q.active.flatMap(e=>e.record.codes))
 let linked=0
 for(const item of items)if([2,4,6,8,10,12].some(n=>prefixes.has(item.rawCode.slice(0,n))))linked++
 return {total:items.length,linked,unlinked:items.length-linked}
}
export function rateMatrix762(editions:Edition[],date:string,code:string,regime:OriginRegime,table=resolvedEditionRows(editions,date)){
 const match=table.get(digits(code)+'|'+regime),coverage=coverageRow76(match,date)
 const r=match?.row,source=r?.source||match?.edition.source||''
 const bases:Record<string,string>={gv:'CIF',fif:'CIF ve/veya maktu',gtsf:'CIF + GV',bandrol:'CIF',rihtim:'CIF',stopaj:'CIF',kdv:'Hesap motorunun KDV matrahı'}
 const taxes=levyKeys.map(k=>{
  const rule=r?.rules?.find(x=>x.tax===k)
  return {key:k,label:taxNames[k],basis:bases[k],percent:r?.rates[k],source:rule?.source||source,article:'Madde teyidi ayrıca gerekli',rule:rule?{fixed:rule.fixed,unit:rule.unit,threshold:rule.threshold,minimum:rule.minimum,percent:rule.percent}:undefined}
 })
 const funds=fundKeys671.map(k=>({key:k,label:fundNames671[k],rule:r?.fundRules?.find(x=>x.key===k&&x.from<=date&&x.until>=date)}))
 return {source,edition:match?.edition.name||'',issues:coverage.issues,taxes,funds,exceptions:r?.exceptions||'',notes:r?.notes||[],matched:!!match}
}
const safeText=(x:unknown)=>typeof x==='string'?x:''
function literal(s:string){return content(s).replace(/[^a-z0-9]/g,'')}
export function fieldEvidence762(h:H,docs:D[]){
 const fields=[['invoiceNumber','Fatura numarası',h.invoiceNumber,['invoice']],['invoiceDate','Fatura tarihi',h.invoiceDate,['invoice']],['importerName','İthalatçı',h.importerName,['invoice','packing_list']],['exporterName','İhracatçı',h.exporterName,['invoice','origin']],['currency','Döviz',h.currency,['invoice']],['transportDocNo','Taşıma referansı',h.transportDocNo,['transport']],['originCountry','Menşe ülkesi',h.originCountry,['origin']],['incoterm','Teslim biçimi',h.incoterm,['invoice']]] as const
 return fields.map(([key,label,value,categories])=>{
  const target=literal(safeText(value)),hits:{fileId:string;name:string;page:number;sample:string}[]=[]
  if(target.length>=3)for(const d of docs.filter(d=>!d.categoryUnconfirmed&&(categories as readonly string[]).includes(d.category)))for(const r of d.rows||[]){
   if(hits.length>=5)break
   if(r.page>0&&literal(r.text).includes(target))hits.push({fileId:d.id,name:d.name,page:r.page,sample:r.text.slice(0,200)})
  }
  return {key,label,state:!value?'Eksik':hits.length?'Metinde aday eşleşme':'Belge satırında teyit gerekli',hits}
 })
}
export function appliedMatches762(h:H,l:L,current:ReturnType<typeof resolvedEditionRows> extends Map<string,infer V>?V|undefined:never){
 const a=l.tariffApplied,date=h.declarationRegistrationDate||'',code=digits(l.gtip),regime=l.originRegimeOverride||h.originRegime
 return !!a&&!!current&&a.date===date&&a.code===code&&a.regime===regime&&a.edition===current.edition.id&&a.source===(current.row.source||current.edition.source)&&JSON.stringify(a.rates)===JSON.stringify(current.row.rates)&&JSON.stringify(a.rules)===JSON.stringify(current.row.rules)&&JSON.stringify(a.fundRules)===JSON.stringify(current.row.fundRules)
}
export function declarationAudit762(h:H,lines:L[],docs:D[],laws:LawSummary762[],editions:Edition[]){
 const date=h.declarationRegistrationDate||'',table=resolvedEditionRows(editions,date)
 const fields=fieldEvidence762(h,docs)
 const result=lines.map(l=>{
  const regime=l.originRegimeOverride||h.originRegime,code=digits(l.gtip),matrix=rateMatrix762(editions,date,code,regime,table),law=code?queryLaw762(laws,date,code):queryLaw762([],date,'')
  const calc=l.calcResult,input=buildTaxInputForLine(h,l),arithmetic=check58(input,calc)
  const applied=appliedMatches762(h,l,table.get(code+'|'+regime))
  const amounts=Object.entries(amountsByTax).map(([k,field])=>({key:k,label:taxNames[k as TaxCode],amount:calc[field],basis:k==='kdv'?calc.kdvBaseTry:k==='gtsf'?calc.cifTry+calc.gvTry:k==='stamp'?undefined:calc.cifTry,source:k==='stamp'?'':applied?(matrix.taxes.find(x=>x.key===k)?.source||''):'',state:k==='stamp'?'Damga tutarı ayrıca teyit':applied&&!l.planTax?'Tarihli cetvel bağlı · muafiyet/formül teyidi':'Ön hesap / özel plan'}))
  const questions=[!l.confirmedGtip||digits(l.confirmedGtip)!==code||l.decision?.code!==l.gtip?'GTİP kararını teyit edin':null,!l.productMaterial?'Eşya malzemesi veya teknik niteliği nedir?':null,!l.originCountryOverride&&!h.originCountry?'Menşe ülkesi nedir?':null,!l.unit||l.quantity<=0?'Miktar ve ölçü birimi nedir?':null,!applied?'Tescil tarihindeki onaylı cetvel kaleme uygulandı mı?':null,...matrix.issues,...(law.conflicts?['Madde zincirinde çelişki adayı var']:[]),...(!law.active.length?['Madde bazlı mevzuat kanıtı bulunamadı']:[])].filter(Boolean) as string[]
  return {id:l.id,no:l.lineNo,code,matrix,law,applied,arithmetic,amounts,funds:calc.funds671?.funds||[],questions:[...new Set(questions)],candidates:candidates52(h,l),cost:{invoice:l.totalFob,freight:l.allocatedFreight,insurance:l.allocatedInsurance,cif:calc.cifTry,tax:calc.totalTaxesTry},exemptions:calc.appliedExemptionNotes||[]}
 })
 return {fields,lines:result,gbs:gbsIssues52(h,lines,docs),date,revisionCount:h.revisionHistory?.length||0,totals:{fob:lines.reduce((n,l)=>n+l.totalFob,0),navlun:lines.reduce((n,l)=>n+l.allocatedFreight,0),sigorta:lines.reduce((n,l)=>n+l.allocatedInsurance,0),tax:lines.reduce((n,l)=>n+l.calcResult.totalTaxesTry,0)}}
}
