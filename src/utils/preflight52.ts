import {fundIssues671} from './funds671'
import type {DeclarationHeaderData as H,DeclarationLineItem as L,DeclarationDocumentFile as D,ConsistencyCheckRow,TariffItem} from '../types/tariff'
import {KKTC_PRODUCT_PERMIT_RULES} from '../data/kktcInstitutions'
import {law,match51,sites} from '../data/directory51'
import {checkBan} from '../data/bank513'
import {matches515} from '../data/review515'
import {within42} from './permit42'
import {officialSource,validDate} from './tariffEdition'
import {normalizeTr, type TariffSearchEngine} from './searchEngine'
import {technical} from './gtip35'
import {GBS_CUSTOMS_OFFICES,GBS_DOCUMENT_CODES,mapUnitToGbsCode} from '../data/gbsCodes'
import {fields41} from './gbs41'
import type {PermitTask} from './declarationReview'
export type Review52={outcome:'clear'|'permit'|'blocked';reason:string;source:string;scope:string;reviewer:string;at:string}
export type Candidate52={id:string;title:string;authority:string;source:string;kind:'origin'|'permit'|'restriction';docs:string[];detail:string}
export type PermitMeta52={candidateId?:string;candidateIds?:string[];verifiedScope?:string;documentId?:string;issuedOn?:string;noExpiry?:boolean;quantityLimit?:number;quantityUnit?:string;noLimit?:boolean;basis?:string}
export type Issue52={id:string;lineId?:string;label:string;severity:'block'|'review'|'info';module:string}
const code52=(s:string)=>/^[\d.\s]*$/.test(s||'')?(s||'').replace(/[.\s]/g,''):''
const strict=(s:string)=>/^\d{12}$/.test(code52(s))
const nonempty=(v?:string)=>!!v?.trim()
const finite=(v:number)=>Number.isFinite(v)
const normalized=(v:string)=>normalizeTr(v||'')
const formSources=new Set(['www.bthk.org','bthk.org','www.ktemo.org','ktemo.org','www.ktimo.com.tr','ktimo.com.tr'])
export function source52(s:string){
 const official:boolean=officialSource(s);if(official){try{return new URL(s).pathname!=='/'}catch{return false}}
 try{const u=new URL(s);return s.length<=500&&u.protocol==='https:'&&formSources.has(u.hostname)&&!u.username&&!u.password&&u.pathname!=='/'}catch{return false}
}
function stamp52(value:unknown){
 const text=JSON.stringify(value)
 let a=2166136261,b=0x9e3779b9
 for(let i=0;i<text.length;i++){const n=text.charCodeAt(i);a=Math.imul(a^n,16777619);b=Math.imul(b^n,2246822519)}
 return 'v52:'+text.length+':'+(a>>>0).toString(16)+':'+(b>>>0).toString(16)
}
export function taskScope52(h:H,l:L,t:PermitTask,docs:D[],hashes:string[],reviewer:string){
 const {verifiedScope,...m}=t.meta52||{}
 return stamp52([scope52(h,l,docs,hashes),reviewer,t.authority,t.document,t.reference,t.scope,t.validUntil,m])
}
export function scope52(h:H,l:L,docs:D[],hashes:string[]){
 return stamp52(['52.1',h.declarationRegistrationDate,h.originCountry,h.originDocType,h.originRegime,h.exporterCountry,h.invoiceNumber,h.invoiceDate,h.importerTaxNo,h.importerName,h.exporterName,h.importerStatus,h.transportDocNo,h.portOfEntry,h.transportMode,h.incoterm,h.currency,l.gtip,l.rawDescription,l.hsFromInvoice,l.productCode,l.productModel,l.productMaterial,l.productBrand,l.originCountryOverride,l.originRegimeOverride,l.originProof,l.originCoverage,l.quantity,l.unit,l.totalFob,l.netWeightKg,l.grossWeightKg,l.packageCount,candidates52(h,l).map(c=>[c.id,c.source,c.title,c.docs]),docs.map((d,i)=>[d.id,d.category,!!d.categoryUnconfirmed,hashes[i]||''])])
}
export function candidates52(h:H,l:L):Candidate52[]{
 const c=code52(l.gtip),country=l.originCountryOverride||h.originCountry
 const out:Candidate52[]=[{id:'origin',title:'Menşe, gönderici ülke, rejim ve ülke kısıtlamaları',authority:'Gümrük ve Rüsumat Dairesi / Ticaret Dairesi',source:law+'#page=44',kind:'origin',docs:['Menşe belgesi','Ürün ve menşe ülkesine ait güncel kısıtlama dayanağı'],detail:'Menşe: '+(country||'eksik')+' · İhracatçı ülkesi: '+(h.exporterCountry||'eksik')+' · II, III ve X. cetvel; ülke/ürün istisnaları ve dönemsel kotalar. Sonuç resmî kaynaktan insan tarafından teyit edilir.'}]
 for(const [section,page,authority,range,goods] of match51(c))out.push({id:'iv-'+section,title:'IV/'+section+' · '+goods,authority,source:law+'#page='+page,kind:'permit',docs:['Ön izin / uygunluk belgesi (kapsama göre)'],detail:'Aday kod kapsamı '+range+'; ürünün özel özelliklerini doğrulayın.'})
 for(const rule of KKTC_PRODUCT_PERMIT_RULES.filter(r=>within42(r.gtipRange,c))){
  out.push({id:rule.id,title:rule.productGroup,authority:rule.primaryAuthority,source:law+'#page=25',kind:/Yasak|Kota/.test(rule.regimeStatus)?'restriction':'permit',docs:rule.requiredDocuments,detail:'Yerleşik rehber adayı · '+rule.regimeStatus+' · '+rule.gtipRange+'. Güncel mevzuata ve ürün kapsamına göre doğrulayın.'})
 }
 if(c||l.rawDescription)for(const b of checkBan(c,l.rawDescription))out.push({id:'x-'+b.num,title:'X/'+b.num+' · '+b.text,authority:'Ticaret Dairesi / yetkili merci',source:law+'#page='+b.page,kind:'restriction',docs:['Yasak kapsamı veya belgeli istisna dayanağı'],detail:'Kod veya ürün sözcüğü eşleşmesi; otomatik yasak kararı değildir.'})
 // No-hit is not clearance: every line must be reviewed.
 if(out.length===1)out.push({id:'manual',title:'Diğer ön izin / yasak kapsamı',authority:'Ticaret Dairesi ve ilgili kurumlar',source:law+'#page=25',kind:'permit',docs:['İşleme özgü belge (varsa)'],detail:'Otomatik aday bulunmadı; bu durum serbest ithalat anlamına gelmez.'})
 return out
}
export function reviewState52(c:Candidate52,l:L,scope:string,reviewer:string){
 const v=l.review52?.[c.id]
 if(!v||v.scope!==scope||v.reviewer!==reviewer||!reviewer||typeof v.reason!=='string'||v.reason.trim().length<8||!source52(v.source)||!['clear','permit','blocked'].includes(v.outcome))return 'pending'
 return v.outcome
}
export function taskIssues52(h:H,lines:L[],docs:D[],hashes:string[],reviewer:string):Issue52[]{
 const out:Issue52[]=[]
 const groups=new Map<string,{line:L;task:PermitTask;index:number}[]>()
 const date=h.declarationRegistrationDate||''
 const put=(l:L,index:number,label:string)=>out.push({id:l.id+'-task-'+index+'-'+label,lineId:l.id,label:'Kalem '+l.lineNo+' · '+label,severity:'block',module:'permit'})
 for(const l of lines)for(const [i,t] of (l.permitTasks||[]).entries()){
  const m=t.meta52||{}
  if(t.state!=='verified'){put(l,i,'İzin görevi açık: '+(t.document||'belge adı eksik'));continue}
  if(!reviewer||m.verifiedScope!==taskScope52(h,l,t,docs,hashes,reviewer))put(l,i,'İzin belge teyidi eski veya eksik; V52 panelinden yeniden teyit edin')
  if(!nonempty(t.authority)||!nonempty(t.document)||!nonempty(t.reference))put(l,i,'İzin kurum / belge / referans eksik')
  const c=code52(t.scope),lineCode=code52(l.gtip)
  if(!/^\d{2}(\d{2}){0,5}$/.test(c)||!lineCode.startsWith(c))put(l,i,'İzin GTİP kapsamı kalemi kapsamıyor veya geçersiz')
  if(!m.documentId||!docs.some(d=>d.id===m.documentId&&d.category==='permit'&&!d.categoryUnconfirmed))put(l,i,'Teyitli izin dosyası ilişkilendirilmedi')
  if(!validDate(date))put(l,i,'Tescil tarihi geçersiz')
  if(m.issuedOn&&(!validDate(m.issuedOn)||m.issuedOn>date))put(l,i,'İzin düzenleme tarihi geçersiz / tescilden sonra')
  if(t.validUntil){if(!validDate(t.validUntil)||t.validUntil<date||(m.issuedOn&&t.validUntil<m.issuedOn))put(l,i,'İzin süresi dolmuş veya geçersiz');if(m.noExpiry)put(l,i,'Geçerlilik süresi ve süresiz işareti çelişiyor')}
  else if(!m.noExpiry||!m.basis?.trim())put(l,i,'İzin geçerlilik sonu veya süresiz olduğuna dair dayanak gerekli')
  if(m.noLimit){if(m.quantityLimit!==undefined||!m.basis?.trim())put(l,i,'Miktar sınırı durumu çelişkili veya dayanak eksik')}
  else if(!finite(m.quantityLimit??NaN)||!(m.quantityLimit!>0)||!mapUnitToGbsCode(m.quantityUnit||'')||mapUnitToGbsCode(m.quantityUnit||'')!==mapUnitToGbsCode(l.unit)||!finite(l.quantity)||l.quantity<=0)put(l,i,'İzin miktarı / birimi eksik veya kalem birimiyle uyuşmuyor')
  if(!m.basis?.trim()||m.basis.trim().length<5)put(l,i,'İzin kapsam ve miktar teyit dayanağı gerekli')
  if(t.reference&&t.authority){const key=normalized(t.authority)+'|'+normalized(t.reference);const g=groups.get(key)||[];g.push({line:l,task:t,index:i});groups.set(key,g)}
 }
 for(const g of groups.values()){
  const first=g[0].task.meta52||{},signature=(t:PermitTask)=>JSON.stringify([t.meta52?.noLimit||false,t.meta52?.quantityLimit,mapUnitToGbsCode(t.meta52?.quantityUnit||''),t.meta52?.documentId,t.validUntil,t.meta52?.noExpiry||false,t.meta52?.issuedOn||''])
  const same=g.every(e=>signature(e.task)===signature(g[0].task)),unique=new Set(g.map(e=>e.line.id)).size===g.length
  const sum=g.reduce((n,e)=>n+e.line.quantity,0)
  if(!same||!unique||(!first.noLimit&&finite(first.quantityLimit??NaN)&&sum>first.quantityLimit!+0.000001)){
   for(const e of g)put(e.line,e.index,!same?'Ortak izin referansında miktar, belge veya tarih bilgisi çelişkili':!unique?'Aynı kalemde tekrar eden izin referansı':'Ortak izin miktarı aşıldı: '+sum+' / '+first.quantityLimit)
  }
 }
 return out
}
export function documentChecks52(h:H,docs:D[],rows:ConsistencyCheckRow[]):Issue52[]{
 const out:Issue52[]=[]
 const required=[['invoice','Fatura'],['packing_list','Çeki listesi'],['origin','Menşe belgesi'],['transport','Taşıma belgesi']]
 for(const [key,label] of required){
  const files=docs.filter(d=>d.category===key&&!d.categoryUnconfirmed)
  if(!files.length)out.push({id:'doc-'+key,label:label+' eksik',severity:'block',module:'docs'})
  else if(!files.some(d=>d.rows?.some(r=>r.text.trim())))out.push({id:'read-'+key,label:label+' · okunmuş metin bulunamadı, belgeyi elle karşılaştırın',severity:'review',module:'docs'})
 }
 for(const d of docs){
  if(d.categoryUnconfirmed){out.push({id:'unknown-'+d.id,label:d.name+' · belge türü teyit edilmedi',severity:'block',module:'docs'});continue}
  const text=(d.rows||[]).map(x=>x.text).join(' ').toUpperCase()
  const ids=[...new Set(Array.from(text.matchAll(/(?:INVOICE|FATURA)\s*(?:NO\.?|NUMBER|#)\s*[:#]?\s*([A-Z0-9./-]*\d[A-Z0-9./-]*)/g),m=>m[1]))]
  if(ids.length&&h.invoiceNumber&& !ids.some(v=>normalized(v)===normalized(h.invoiceNumber)))out.push({id:'ref-'+d.id,label:d.name+' · okunan fatura referansı '+ids.slice(0,4).join(', ')+' başlıktan farklı; elle inceleyin',severity:'review',module:'docs'})
 }
 for(const r of rows)if(r.status!=='uyumlu')out.push({id:'cons-'+r.id,label:r.metricLabel+' · '+r.deltaSummary,severity:r.status==='kritik'?'block':'review',module:'docs'})
 return out
}
export function audit52(h:H,lines:L[],docs:D[],hashes:string[],reviewer:string,rows:ConsistencyCheckRow[]){
 const issues=documentChecks52(h,docs,rows),tasks=taskIssues52(h,lines,docs,hashes,reviewer)
 const results=lines.map(l=>{
  const c=candidates52(h,l),scope=scope52(h,l,docs,hashes)
  const local:Issue52[]=[]
  const add=(id:string,label:string,severity:Issue52['severity'],module:string)=>local.push({id:l.id+'-'+id,lineId:l.id,label:'Kalem '+l.lineNo+' · '+label,severity,module})
  if(!strict(l.gtip)||!l.isCatalogMatched||l.confirmedGtip!==l.gtip||l.decision?.code!==l.gtip||!l.decision?.rationale?.trim()||!l.decision?.source?.trim())add('gtip','12 haneli cetvel kodu, karar gerekçesi ve dayanak gerekli','block','gtip')
  const country=l.originCountryOverride||h.originCountry
  if(!country?.trim())add('origin-missing','Menşe ülkesi eksik','block','origin')
  if((l.originRegimeOverride||h.originRegime)==='tr_origin'&&!['tr','tc','turkiye','turkey','turkiye cumhuriyeti'].includes(normalized(country)))add('origin-diff','Türkiye tercih rejimi ile menşe kaydı karşılaştırılmalı','review','origin')
  if(!h.exporterCountry?.trim())add('exporter-missing','İhracatçı ülkesi eksik','block','origin')
  if((l.originRegimeOverride||h.originRegime)!=='third_country'&&!l.originProof?.trim()&&!['mense_tr','eur1','atr','mense_third'].includes(h.originDocType))add('proof','Tercihli rejim için belge dayanağı teyit edilmeli','block','origin')
  const hs=code52(l.hsFromInvoice)
  if(hs.length>=6&&strict(l.gtip)&&hs.slice(0,6)!==code52(l.gtip).slice(0,6))add('hs','Fatura HS kodu ve seçilen GTİP farklı; karar gerekçesini inceleyin','review','gtip')
  for(const v of c){
   const state=reviewState52(v,l,scope,reviewer)
   if(state==='pending')add(v.id,v.title+' · kapsam teyidi bekliyor','block',v.kind==='origin'?'origin':'permit')
   else if(state==='blocked')add(v.id,v.title+' · kısıt / yasak çözülmedi','block','permit')
   else if(state==='permit'&&!(l.permitTasks||[]).some(t=>(t.meta52?.candidateId===v.id||t.meta52?.candidateIds?.includes(v.id))&&t.state==='verified'))add(v.id,v.title+' · teyitli izin görevi bağlı değil','block','permit')
  }
  local.push(...tasks.filter(t=>t.lineId===l.id))
  issues.push(...local)
  return {line:l,candidates:c,scope,issues:local,authorities:matches515(l.gtip),level:local.some(i=>i.severity==='block')?'Engel':local.some(i=>i.severity==='review')?'İnceleme':'Kontrol tamamlandı'}
 })
 return {results,issues,blocks:issues.filter(i=>i.severity==='block'),review:issues.filter(i=>i.severity==='review')}
}
export function suggestions52(engine:TariffSearchEngine,l:L){
 const hs=code52(l.hsFromInvoice),queries=[hs.length>=6?hs.slice(0,12):'',technical([l.rawDescription,l.productMaterial,l.productModel].filter(Boolean).join(' ')).trim()].filter(Boolean)
 const map=new Map<string,{item:TariffItem;reason:string}>()
 for(const q of queries)for(const r of engine.search(q).results.slice(0,5)){
  if(!strict(r.item.rawCode))continue
  const old=map.get(r.item.rawCode)
  const reason=(q===queries[0]&&hs.length>=6?'Fatura HS araması':'Ürün tanımı / malzeme araması')+' · '+r.matchReason
  map.set(r.item.rawCode,{item:r.item,reason:old?old.reason+' · '+reason:reason})
 }
 return [...map.values()].slice(0,8)
}
export function gbsIssues52(h:H,lines:L[],docs:D[]){
 const out:string[]=[]
 if(!GBS_CUSTOMS_OFFICES.some(o=>h.portOfEntry.trim()===o.gbsLabel||h.portOfEntry.trim()===o.code))out.push('Gümrük kapısını GBS kayıtlı listesinden seçin.')
 if(!['sea','air','land'].includes(h.transportMode))out.push('Taşıma şekli eksik veya geçersiz.')
 if(!validDate(h.invoiceDate)||!validDate(h.declarationRegistrationDate))out.push('Fatura ve tescil tarihleri doğrulanmalı.')
 if(h.invoiceDate>String(h.declarationRegistrationDate))out.push('Fatura tarihi tescil tarihinden sonra.')
 if(!nonempty(h.exporterName)||!nonempty(h.exporterCountry)||!nonempty(h.importerName)||!nonempty(h.importerTaxNo)||!nonempty(h.invoiceNumber)||!nonempty(h.transportDocNo)||!nonempty(h.incoterm))out.push('GBS başlık alanları eksik.')
 if(!['USD','EUR','GBP','JPY','TRY'].includes(h.currency)||!finite(h.exchangeRate)||h.exchangeRate<=0||(h.currency==='TRY'&&h.exchangeRate!==1))out.push('GBS döviz ve kur alanı geçersiz.')
 if(!lines.length||new Set(lines.map(l=>l.lineNo)).size!==lines.length)out.push('Kalem sıraları eksik veya tekrarlı.')
 for(const l of lines)if(!strict(l.gtip)||!nonempty(l.rawDescription||l.matchedDescription)||!nonempty(l.originCountryOverride||h.originCountry)||!mapUnitToGbsCode(l.unit)||!Number.isInteger(l.lineNo)||l.lineNo<1||![l.quantity,l.totalFob,l.grossWeightKg,l.netWeightKg,l.allocatedFreight,l.allocatedInsurance,l.calcResult.totalTaxesTry].every(v=>finite(v)&&v>=0)||!(l.quantity>0&&l.totalFob>0)||l.netWeightKg>l.grossWeightKg)out.push('Kalem '+l.lineNo+' · GBS alanı geçersiz.')
 if((h.declarationRegistrationDate||'')>='2026-12-26'||lines.some(l=>l.tariffApplied?.fundRules))for(const l of lines){
   const a=l.tariffApplied;
   const valid=!!a&&a.date===h.declarationRegistrationDate&&a.code===l.gtip.replace(/\D/g,'')&&a.regime===(l.originRegimeOverride??h.originRegime);
   if(!valid)out.push('Kalem '+l.lineNo+' · V67.1 tarihli fon teyidi eksik.');
   else out.push(...fundIssues671(h.declarationRegistrationDate!,a?.fundRules,a?.fundRules,l.calcResult.funds671).map(i=>'Kalem '+l.lineNo+' · '+i));
   if(l.planTax?.kdv!==undefined&&(l.calcResult.funds671?.kdvAdditionTry??0)>0)out.push('Kalem '+l.lineNo+' · Özel KDV planı fon matrahıyla teyit edilmeli.');
 }
 if(docs.some(d=>d.categoryUnconfirmed))out.push('Sınıflandırılmamış evrak var.')
 if(['invoice','packing_list','origin','transport'].some(k=>!docs.some(d=>d.category===k&&!d.categoryUnconfirmed)))out.push('Zorunlu ana evraklar eksik.')
 return out
}
export function gbsDraft52(h:H,lines:L[],docs:D[],approved:boolean,hashes:string[]){
 if(!approved||hashes.length!==docs.length||hashes.some(v=>!/^[a-f0-9]{64}$/i.test(v))||gbsIssues52(h,lines,docs).length)throw Error('GBS taslağı onaylanmadı veya eksik.')
 return {schema:'TarifePro-V52-draft',mode:'draft',submit:false,requiresHumanReview:true,notice:'GBS canlı şeması değildir. Kod, ülke, belge ve alan eşlemesini GBS ekranında doğrulayın.',fields:[...fields41(h,lines),{group:'Başlık',key:'registrationDate',label:'Tescil tarihi',value:h.declarationRegistrationDate!},{group:'Başlık',key:'customsOfficeCode',label:'Gümrük şube kodu (GBS ekranında teyit)',value:GBS_CUSTOMS_OFFICES.find(o=>[o.gbsLabel,o.code].includes(h.portOfEntry.trim()))!.code}],documents:docs.map((d,i)=>({id:d.id,name:d.name,category:d.category,sha256:hashes[i]||'',code:null,codeCandidates:GBS_DOCUMENT_CODES.filter(c=>c.category===d.category).map(c=>({code:c.code,label:c.label})),requiresCodeReview:true,reference:d.category==='invoice'?h.invoiceNumber:d.category==='transport'?h.transportDocNo:null})),permits:lines.flatMap(l=>(l.permitTasks||[]).map(t=>({line:l.lineNo,gtip:l.gtip,authority:t.authority,document:t.document,reference:t.reference,validUntil:t.validUntil,quantityLimit:t.meta52?.quantityLimit,quantityUnit:t.meta52?.quantityUnit,documentId:t.meta52?.documentId})))}
}
