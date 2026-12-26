import type {DeclarationHeaderData as H,DeclarationLineItem as L,DeclarationDocumentFile as D,OriginRegime} from '../types/tariff'
import {levyKeys,validDate,officialSource,resolvedEditionRows,type Edition} from './tariffEdition'
import {fundKeys671} from './funds671'
const digits=(s:string)=>s.replace(/\D/g,'')
export const motorVehicle76=(code:string)=>/^(870[1-5]|8711)/.test(digits(code))
export function age76(first:string,arrival:string,years:number){
 if(!validDate(first)||!validDate(arrival)||arrival<first||![5,12,13,25].includes(years))return 'Tarih veya sınıf teyidi gerekli'
 const year=Number(first.slice(0,4))+years,month=Number(first.slice(5,7)),d=Number(first.slice(8,10))
 const last=new Date(Date.UTC(year,month,0)).getUTCDate()
 const anniversary=String(year)+'-'+first.slice(5,7)+'-'+String(Math.min(last,d)).padStart(2,'0')
 return arrival>=anniversary?'Süre dolmuş görünüyor · uzman/istisna kontrolü':'Süre dolmamış görünüyor · izin kararı değildir'
}
export function rateCoverage76(editions:Edition[],date:string,gtip:string,regime:OriginRegime){
 const match=resolvedEditionRows(editions,date).get(digits(gtip)+'|'+regime)
 return coverageRow76(match,date)
}
export function coverageRow76(match:ReturnType<typeof resolvedEditionRows> extends Map<string,infer V>?V|undefined:never,date:string){
 const issues:string[]=[]
 if(!validDate(date))issues.push('Tescil tarihi eksik')
 if(!match){issues.push('Onaylı, tarihli cetvel satırı yok');return {match,issues}}
 const {row,edition}=match
 if(!edition.approvedBy||!officialSource(row.source||edition.source)||new URL(row.source||edition.source).pathname.length<2)issues.push('Cetvel onayı / resmî belge dayanağı eksik')
 for(const k of levyKeys)if(!Number.isFinite(row.rates[k])||row.rates[k]!<0)issues.push(k.toUpperCase()+' oranı eksik')
 if(!row.fundRules||fundKeys671.some(k=>!row.fundRules!.some(r=>r.key===k&&r.from<=date&&r.until>=date)))issues.push('Üç ek fonun tarihli dayanağı eksik')
 return {match,issues}
}
export function docQuality76(docs:D[],hashes:string[]){
 const seen=new Set<string>()
 return docs.map((d,i)=>{
  const issues:string[]=[]
  if(d.categoryUnconfirmed||!d.category)issues.push('Belge türü teyidi')
  if(!d.rows?.some(r=>r.page>0&&r.text.trim()))issues.push('Metin/sayfa kanıtı yok')
  const hash=hashes[i]
  if(!hash||! /^[a-f0-9]{64}$/i.test(hash))issues.push('Dosya özeti eksik')
  else if(seen.has(hash.toLowerCase()))issues.push('Tekrarlı dosya')
  if(hash)seen.add(hash.toLowerCase())
  return {id:d.id,name:d.name,issues,pages:new Set(d.rows?.filter(x=>x.text.trim()).map(x=>x.page)).size}
 })
}
export function declarationReadiness76(h:H,lines:L[],docs:D[],hashes:string[],editions:Edition[],blocks:string[],gbsIssues:string[],approved:boolean,ready:boolean){
 const date=h.declarationRegistrationDate||'',table=resolvedEditionRows(editions,date)
 const documents=docQuality76(docs,hashes)
 const rows=lines.map(l=>{
  const rates=coverageRow76(table.get(digits(l.gtip)+'|'+(l.originRegimeOverride||h.originRegime)),date)
  const exact=/^\d{12}$/.test(digits(l.gtip))&&l.confirmedGtip===l.gtip&&l.decision?.code===l.gtip
  return {id:l.id,line:l.lineNo,gtip:l.gtip,exact,issues:rates.issues,source:rates.match?.row.source||rates.match?.edition.source||'',edition:rates.match?.edition.name||'',vehicle:motorVehicle76(l.gtip)}
 })
 const missing=['invoice','packing_list','origin','transport'].filter(k=>!docs.some(d=>d.category===k&&!d.categoryUnconfirmed))
 return {documents,rows,missing,blocks:[...new Set(blocks)],gbsIssues:[...new Set(gbsIssues)],approved,ready,stage:ready?'GBS hazırlığı':approved?'GBS alan kontrolü':blocks.length?'İnceleme bekliyor':'İç onay bekliyor'}
}
export function batchDuplicate76(jobs:{name:string;work?:{header:H}}[]){
 const seen=new Map<string,string[]>()
 const norm=(s:string)=>s.trim().toLocaleLowerCase('tr')
 for(const j of jobs){const h=j.work?.header;if(!h||!h.importerTaxNo?.trim()||!h.exporterName?.trim()||!h.invoiceNumber?.trim())continue
 const key=[h.importerTaxNo,h.exporterName,h.invoiceNumber].map(norm).join('|')
 seen.set(key,[...(seen.get(key)||[]),j.name])}
 return [...seen.values()].filter(a=>a.length>1)
}

export function reportCoverage76(entries:unknown[],expected:string[]){
 const valid=new Set(expected),seen=new Set<string>()
 if(!Array.isArray(entries)||entries.length>60000)throw Error('Rapor biçimi geçersiz')
 const accepted=new Set(['eşleşti','alan değeri eşleşti','atlandı','dosya alanına verildi; kabulü elle teyit','fark var','durduruldu; elle kontrol','bekliyor'])
 let repeated=0,issues=0,verified=0,files=0,skipped=0
 for(const value of entries){
  const x=value as {groupId?:string;key?:string;status?:string}
  if(!x||typeof x.groupId!=='string'||typeof x.key!=='string'||!valid.has(x.groupId+'|'+x.key)||typeof x.status!=='string'||!accepted.has(x.status))throw Error('Rapor alanı veya durum pakete ait değil')
  const id=x.groupId+'|'+x.key
  if(seen.has(id))repeated++
  seen.add(id)
  if(x.status==='eşleşti'||x.status==='alan değeri eşleşti')verified++
  else if(x.status==='atlandı')skipped++
  else if(x.status==='dosya alanına verildi; kabulü elle teyit')files++
  else issues++
 }
 return {total:entries.length,verified,files,skipped,issues,unique:seen.size,expected:valid.size,missing:valid.size-seen.size,repeated}
}
