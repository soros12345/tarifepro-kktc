import type {DeclarationDocumentFile as Doc, DeclarationHeaderData as Header, DeclarationLineItem as Line} from '../types/tariff'
import type {Issue52} from './preflight52'
import {clean38} from './memory38'
export const guideStages=['docs','header','lines','review','approval'] as const
export const required66=[
 {key:'invoice',title:'Ticari fatura',description:'Satıcı, alıcı, ürünler, miktarlar ve bedeller.'},
 {key:'packing_list',title:'Çeki listesi',description:'Kap adedi, brüt ve net ağırlıklar.'},
 {key:'origin',title:'Menşe belgesi',description:'Eşyanın menşe ülkesi ve varsa tercih dayanağı.'},
 {key:'transport',title:'Taşıma belgesi',description:'Konşimento, taşıma referansı ve taşıyan bilgisi.'},
] as const
export function docGuide66(docs:Doc[]){
 return required66.map(d=>({...d,present:docs.some(x=>x.category===d.key&&!x.categoryUnconfirmed),read:docs.some(x=>x.category===d.key&&!x.categoryUnconfirmed&&x.rows?.some(r=>r.text.trim()))}))
}
export function headerGuide66(h:Header,lines:Line[]){
 return [
 {label:'İthalatçı ve vergi numarası',ready:!!(h.importerName.trim()&&h.importerTaxNo.trim())},
 {label:'İhracatçı ve ülkesi',ready:!!(h.exporterName.trim()&&h.exporterCountry.trim())},
 {label:'Fatura numarası ve tarihi',ready:!!(h.invoiceNumber.trim()&&h.invoiceDate)},
 {label:'Tescil tarihi',ready:!!h.declarationRegistrationDate},
 {label:'Menşe ülkesi',ready:!!h.originCountry.trim()||!!lines.length&&lines.every(l=>!!l.originCountryOverride?.trim())},
 {label:'Teslim şekli ve taşıma numarası',ready:!!(h.incoterm.trim()&&h.transportDocNo.trim())},
 {label:'Kap, brüt ve net ağırlık',ready:h.declaredPackageCount>0&&h.declaredGrossWeightKg>0&&h.declaredNetWeightKg>0},
 {label:'Kur ve tarih teyidi',ready:h.currency==='TRY'?h.exchangeRate===1:!!(h.exchangeRate>0&&h.exchangeRateSource&&h.exchangeRateDate&&h.exchangeRateDate===h.declarationRegistrationDate&&h.exchangeRateChecked&&h.exchangeRateRule)},
 ]
}
export function lineGuide66(lines:Line[]){
 return lines.map(l=>({id:l.id,no:l.lineNo,description:l.rawDescription,code:l.gtip,confirmed:!!(l.gtip&&l.confirmedGtip===l.gtip&&l.isCatalogMatched&&l.decision?.code===l.gtip&&l.decision?.rationale?.trim()&&l.decision?.source?.trim()),quantityReady:!!(l.quantity>0&&l.unit.trim()&&l.totalFob>0)}))
}
export function blockerGuide66(blocks:string[],issues:Issue52[],lines:Line[]){
 return [...new Set(blocks)].map(label=>{
  const normalized=clean38(label)
  const issue=issues.find(i=>'V52 · '+i.label===label)
  const line=lines.find(l=>l.id===issue?.lineId)||lines.find(l=>l.lineNo===Number(label.match(/Kalem\s+(\d+)\b/i)?.[1]))
  const lineTarget=line?'declaration-line-'+line.id:'declaration-lines'
  // Prefer the structured finding over text heuristics. Unknown findings stay visible at approval.
  let target='approval',group='Onay ve diğer kontroller'
  const route=(t:string,g:string)=>{target=t;group=g}
  if(issue?.module==='docs')route(issue.id.startsWith('cons-')?'consistency66':'beyan-evrak-klasoru','Belgeler')
  else if(issue?.module==='gtip')route(lineTarget,'GTİP ve kalemler')
  else if(issue?.module==='permit'||issue?.module==='origin')route(issue.id.endsWith('origin-missing')||issue.id.endsWith('exporter-missing')?'trade-header':'preflight52','İzin ve kapsam')
  else if(/tarife formulu|cetvel ile farkli|tarihli cetvel|1905|oran/.test(normalized)&&line)route('preflight52','Tarife ve mevzuat')
  else if(/izin|kapsam|yasak/.test(normalized)&&!/goruntuleyici|ornek ortam/.test(normalized))route('preflight52','İzin ve kapsam')
  else if(/gtip|miktar|birim|mal bedeli|kalem/.test(normalized)&&line)route(lineTarget,'GTİP ve kalemler')
  else if(/yukleyin|fatura ekleyin|belge turu|evraklar eksik/.test(normalized))route('beyan-evrak-klasoru','Belgeler')
  else if(/kur|ithalatci|ihracatci|konsimento numarasi|teslim sekli|kap sayisi|brut ve net agirlik/.test(normalized)&&!/kontrol kutusu|resmi kaynak/.test(normalized))route('trade-header','Firma ve taşıma bilgileri')
  else if(/vergi|toplam/.test(normalized)&&!/kontrol kutusu|dayanagi teyidi/.test(normalized))route('tax-summary','Vergi kontrolü')
  return {label,target,group}
 })
}
