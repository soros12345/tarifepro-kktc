import {fundNames671} from './funds671'
import type {DeclarationHeaderData as H,DeclarationLineItem as L,DeclarationDocumentFile as D} from '../types/tariff'
import {gbsDraft52} from './preflight52'
import {fingerprint} from './check27'
export const LIMIT64=17*1024*1024
export type Field64={key:string;label:string;value:string;mode:'write'|'compare';coded?:boolean;file?:boolean;requiresMapping?:boolean}
export type Group64={id:string;kind:'header'|'line'|'document'|'permit';label:string;fields:Field64[]}
const compareKeys=new Set(['totalTaxesTry','itemNumber','registrationDate'])
const codeKeys=new Set(['customsOffice','customsOfficeCode','exporterCountry','transportMode','deliveryTerms','currency','originCountry','supplementaryUnitCode','originRegime','originDocType','importerStatus','documentCode','bankTransferCurrency','paymentMethod','authority','document','quantityUnit'])
function field(key:string,label:string,value:unknown,mode:Field64['mode']='write'):Field64{
 return {key,label,value:value===undefined||value===null||typeof value==='number'&&!Number.isFinite(value)?'':String(value),mode,coded:codeKeys.has(key)||undefined}
}
function extras(h:H):Field64[]{
 return [
 field('containerOrPlateNo','Konteyner / plaka',h.containerOrPlateNo),field('deliveryOrderNo','Ordino',h.deliveryOrderNo),field('originCountry','Menşe ülkesi',h.originCountry),field('originDocType','Menşe belgesi türü',h.originDocType),field('originRegime','Menşe rejimi',h.originRegime),field('importerStatus','İthalatçı statüsü',h.importerStatus),field('paymentMethod','Ödeme şekli',h.paymentMethod),field('bankTransferAmount','Banka transfer tutarı',h.bankTransferAmount),field('bankTransferCurrency','Banka transfer dövizi',h.bankTransferCurrency),field('declaredPackageCount','Kap sayısı',h.declaredPackageCount),field('declaredGrossWeightKg','Brüt ağırlık kg',h.declaredGrossWeightKg),field('declaredNetWeightKg','Net ağırlık kg',h.declaredNetWeightKg),field('totalFreightAmount','Toplam navlun',h.totalFreightAmount),field('totalInsuranceAmount','Toplam sigorta',h.totalInsuranceAmount),field('domesticExpensesTry','Yurt içi masraf TL',h.domesticExpensesTry),field('stampDutyTry','Damga TL',h.stampDutyTry,'compare')]
}
function lineExtras(l:L):Field64[]{
 return [field('productCode','Ürün kodu',l.productCode),field('productBrand','Marka',l.productBrand),field('productModel','Model',l.productModel),field('productMaterial','Malzeme',l.productMaterial),field('packageCount','Kap',l.packageCount),field('originRegime','Kalem menşe rejimi',l.originRegimeOverride),field('originProof','Menşe kanıtı',l.originProof),field('valuationAdjustment','Kıymet düzeltmesi',l.valuationAdjustment),...(['gvTry','fifTry','gtsfTry','bandrolTry','rihtimTry','stopajTry','kdvBaseTry','kdvTry','cifTry','totalCostTry'] as const).map(k=>field(k,k,l.calcResult[k],'compare')),...(l.calcResult.funds671?.funds??[]).map(f=>field('fund671_'+f.key,fundNames671[f.key],f.amountTry,'compare'))]
}
// GBS scheme not assumed. Exact approved values and original stored bytes are carried in an explicit local download.
export async function package64(h:H,lines:L[],docs:D[],approved:boolean,hashes:string[],includeFiles:boolean){
 const draft=gbsDraft52(h,lines,docs,approved,hashes)
 const seen=new Set<string>()
 let bytes=0
 const files=await Promise.all(draft.documents.map(async(d,i)=>{
  const doc=docs[i],data=doc.base64Data
  if(!doc.id||seen.has(doc.id))throw Error('Belge kimliği tekrarlı veya eksik.')
  seen.add(doc.id)
  if(!/^[A-Za-z0-9+/]+={0,2}$/.test(data)||data.length>Math.ceil(LIMIT64/3)*4+4)throw Error('Belge içeriği geçersiz veya boyut sınırı aşıldı.')
  const size=atob(data).length;bytes+=size
  if(bytes>LIMIT64)throw Error('Toplam belge sınırı 17 MB.')
  if(await fingerprint(data)!==d.sha256.toLowerCase())throw Error('Belge bütünlüğü değişti: '+doc.name)
  return {...d,mimeType:doc.mimeType,sizeBytes:size,...(includeFiles?{base64Data:data}:{})}
 }))
 const groups:Group64[]=[{id:'header',kind:'header',label:'Başlık',fields:[...draft.fields.filter(f=>f.group==='Başlık').map(f=>field(f.key,f.label,f.value,compareKeys.has(f.key)?'compare':'write')),...extras(h)]}]
 for(const l of [...lines].sort((a,b)=>a.lineNo-b.lineNo)){
  const label='Kalem '+l.lineNo
  groups.push({id:'line:'+l.lineNo,kind:'line',label,fields:[...draft.fields.filter(f=>f.group===label).map(f=>field(f.key,f.label,f.value,compareKeys.has(f.key)?'compare':'write')),...lineExtras(l)]})
 }
 for(const d of files)groups.push({id:'doc:'+d.id,kind:'document',label:d.name,fields:[{...field('documentCode','GBS belge kodu (türden teyitli eşleme)',d.category),requiresMapping:true},field('reference','Belge referansı',d.reference),{...field('file','Belge dosyası',d.name),file:true}]})
 for(const [i,p] of draft.permits.entries())groups.push({id:'permit:'+i,kind:'permit',label:'İzin · Kalem '+p.line,fields:[field('line','Kalem',p.line,'compare'),field('gtip','GTİP',p.gtip,'compare'),field('authority','Kurum',p.authority),field('document','İzin türü',p.document),field('reference','İzin referansı',p.reference),field('validUntil','Geçerlilik tarihi',p.validUntil),field('quantityLimit','Miktar sınırı',p.quantityLimit),field('quantityUnit','Miktar birimi',p.quantityUnit)]})
 return {schema:'TarifePro-V64-package',version:64,transferId:crypto.randomUUID(),createdAt:new Date().toISOString(),mode:'draft',submit:false,requiresHumanReview:true,includesFiles:includeFiles,groups,documents:files,notice:'Onaylı iç taslak. GBS şeması doğrulanmamıştır. Boş alanları uydurmayın; vergi ve sistem tarihleri yalnız karşılaştırılır. Dosyalar TarifePro’da saklanan kopyalardır.'}
}
export type Package64=Awaited<ReturnType<typeof package64>>
export function mapping64(p:Package64){
 const binding=(f:Field64)=>({key:f.key,selector:null,action:'skip',verified:false,...(f.coded?{codeMap:{}}:{})})
 const group=(g:Group64)=>({groupId:g.id,bindings:g.fields.map(binding)})
 const templates=['line','document','permit'].flatMap(kind=>{
 const fields=new Map<string,Field64>()
 for(const g of p.groups.filter(g=>g.kind===kind))for(const f of g.fields)fields.set(f.key,f)
 return fields.size?[{kind,rowSelector:null,addRowSelector:null,bindings:[...fields.values()].map(binding)}]:[]
 })
 return {schema:'TarifePro-V64-mapping',version:64,groups:p.groups.filter(g=>g.kind==='header').map(group),templates,notice:'Seçicileri yalnız yetkili GBS formunda doğrulayın. action: fill, select, check, compare, upload veya skip. Kod dönüşümü codeMap üzerinden açıkça teyit edilir. Belge kodunun kaynak değeri belge kategorisidir; codeMap içinden gerçek GBS kodu zorunlu eşlenir. Farklı kod gereken tekil belge için codeByGroup kullanılabilir.'}
}
