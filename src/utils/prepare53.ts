import type {DeclarationDocumentFile, DeclarationHeaderData, DeclarationLineItem} from '../types/tariff'
import type {ParsedDeclarationTransfer} from '../components/DocumentParserPanel'
import {duplicate62} from './operations63'
export type PrepareProgress = (label:string)=>void
export type SourceProgress = (done:number,total:number)=>void

// Read a private copy; do not mutate the open draft until a usable invoice was parsed.
export async function prepare53(docs:DeclarationDocumentFile[], header:DeclarationHeaderData,
 parse:(docs:DeclarationDocumentFile[],header:DeclarationHeaderData,progress:SourceProgress)=>Promise<ParsedDeclarationTransfer>,
 current:()=>boolean, progress:PrepareProgress){
 if(!docs.length)throw Error('Önce fatura ve diğer evrakları yükleyin.')
 await duplicate62(docs)
 const copies=docs.map(d=>({...d, rows:undefined, categoryUnconfirmed:!d.explicitCategory}))
 progress('Belge okuma başladı · 0 / '+copies.length)
 const transfer=await parse(copies,header,(done,total)=>progress('Belge okuma · '+done+' / '+total))
 if(!current())throw Error('Okuma sırasında açık dosya değişti. Sonuç uygulanmadı; yeniden başlatın.')
 if(copies.some(d=>d.categoryUnconfirmed))throw Error('Belge türlerini doğrulayın. Açık taslak korundu.')
 if(!copies.some(d=>d.category==='invoice')||!transfer.builtLines.length)throw Error('Okunabilir fatura kalemi bulunamadı. Açık taslak korundu; belgeyi düzeltin veya tablo ile kalem ekleyin.')
 // Never treat OCR or a catalog match as an operator decision.
 const builtLines=transfer.builtLines.map(l=>({...l,confirmedGtip:undefined,decision:undefined,permitTasks:undefined,review52:undefined,tariffApplied:undefined}))
 const nextHeader={...transfer.nextHeader,legalCheck:undefined,lawReview:undefined,permitReviews:undefined,taxReferences:undefined,assessmentRows:undefined,exchangeRateChecked:false}
 progress('GTİP önerileri, mevcut tarife hesabı ve denetim için taslak hazırlanıyor')
 return {docs:copies,transfer:{...transfer,nextHeader,builtLines}}
}
export function stats53(lines:DeclarationLineItem[],header:DeclarationHeaderData,blocks:string[],total:number){
 const suggested=lines.filter(l=>l.isCatalogMatched&&l.gtip).length
 return {suggested,pending:lines.filter(l=>!l.gtip||l.confirmedGtip!==l.gtip||l.decision?.code!==l.gtip).length,
 blocks:new Set(blocks).size, estimate:lines.length&&suggested===lines.length&&header.exchangeRate>0&&header.incoterm&&lines.every(l=>l.quantity>0&&l.totalFob>0)&&Number.isFinite(total)?total:null}
}
