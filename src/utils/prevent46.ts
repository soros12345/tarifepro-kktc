import type {DeclarationHeaderData as H,DeclarationLineItem as L} from '../types/tariff'
import type {Replay} from './tariffEdition'
import {bank38,clean38,digits38} from './memory38'
export function prevent46(h:H,lines:L[],archive:Replay[]){
 const warnings:{id:string,label:string}[]=[]
 const add=(label:string,l?:L)=>warnings.push({id:l?'declaration-line-'+l.id:'trade-header',label:(l?'Kalem '+l.lineNo+' · ':'')+label})
 if(h.bankTransferAmount>0&&h.bankTransferCurrency&&h.bankTransferCurrency!==h.currency)add('Ödeme ile fatura para birimleri farklı.')
 if(h.currency==='TRY'?h.exchangeRate!==1:!(h.exchangeRate>0)||!h.exchangeRateChecked||h.exchangeRateDate!==h.declarationRegistrationDate)add('Döviz kurunu ve tescil tarihini kontrol edin.')
 if(h.declaredNetWeightKg>h.declaredGrossWeightKg)add('Beyan net ağırlığı brüt ağırlıktan fazla.')
 const total=lines.reduce((s,l)=>s+l.totalFob,0),invoice=h.docSourceMetrics?.invoiceTotalAmount
 if(invoice&&total>0&&Math.abs(total-invoice)>.01){
 const ratio=Math.max(invoice/total,total/invoice)
 if([10,100,1000].some(n=>Math.abs(ratio/n-1)<.001))add('Fatura ve FOB toplamları arasında yaklaşık '+Math.round(ratio)+' kat fark var. Ondalık ayırıcıyı kontrol edin.')
 else add('Fatura ve FOB toplamları farklı. Teslim şekli, navlun ve sigortayı inceleyin.')
 }
 const history=new Map<string,number>(),seen=new Map<string,number>()
 const key=(v:unknown[])=>JSON.stringify(v.map(x=>String(x??'').trim().toLocaleLowerCase('tr')))
 for(const r of bank38(archive,h.importerTaxNo)){
 const k=key([r.code,r.sku,r.brand,r.model,r.description,r.unit,r.currency,r.origin,r.supplier])
 if(r.price&&r.price>0&&!history.has(k))history.set(k,r.price)
 }
 for(const l of lines){
 const code=digits38(l.gtip),origin=l.originCountryOverride||h.originCountry
 const k=key([code,l.productCode,l.productBrand,l.productModel,l.rawDescription,l.unit,h.currency,origin,h.exporterName])
 const signature=key([k,l.quantity,l.totalFob,l.netWeightKg,l.grossWeightKg])
 if(code&&l.rawDescription&&seen.has(signature))add('Kalem '+seen.get(signature)+' ile aynı ürün, tutar, miktar ve ağırlık. Mükerrer olabilir.',l)
 seen.set(signature,l.lineNo)
 const old=history.get(k),price=l.totalFob/l.quantity
 if(old&&price>0&&Number.isFinite(price)&&(price>2*old||price<old/2))add('Son onaylı birim FOB '+old.toFixed(3)+' → '+price.toFixed(3)+' '+h.currency+'. Birim ve ondalık ayırıcıyı doğrulayın.',l)
 if(l.netWeightKg>l.grossWeightKg)add('Net ağırlık brütü aşıyor.',l)
 const regime=l.originRegimeOverride||h.originRegime
 if(regime==='tr_origin'&&!['tr','tc','turkiye','turkey'].includes(clean38(origin)))add('Türkiye rejimiyle menşe kaydını karşılaştırın.',l)
 if(regime!=='third_country'&&!l.originProof&&!l.originCoverage?.reference)add('Tercihli rejim için kalem menşe kanıtını inceleyin.',l)
 const missing=Object.entries({GV:l.gvRate,KDV:l.kdvRate,FİF:l.fifRate,GTSF:l.gtsfRate,Bandrol:l.bandrolRate,Rıhtım:l.rihtimRate,Stopaj:l.stopajRate}).filter(([,v])=>!Number.isFinite(v)||v<0)
 if(missing.length)add('Eksik veya geçersiz oran · '+missing.map(([k])=>k).join(', '),l)
 if([l.kdvExemptionId,l.fifExemptionId,l.stopajExemptionId].some(v=>v&&!['kdv_tariff','fif_tariff','stopaj_standard'].includes(v)))add('Özel muafiyet seçildi. Belge ve kapsamını doğrulayın.',l)
 }
 return warnings
}
