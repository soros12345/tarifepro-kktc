import type {DeclarationLineItem as Line,DeclarationDocumentFile as Doc} from '../types/tariff'
const norm=(s:string)=>(s||'').trim().toUpperCase().replace(/\s+/g,'')
export function sameBill(a:string[],b:string[]){
 return a.length===3&&a.every((v,i)=>!!norm(v)&&norm(v)===norm(b[i]))
}
export function pair37(docs:Doc[]){
 const ids=(category:string)=>new Set(docs.filter(d=>!d.categoryUnconfirmed&&d.category===category).flatMap(d=>{
 const text=(d.rows||[]).map(r=>r.text).join(' ').toUpperCase()
 return [...Array.from(text.matchAll(/\b[A-Z]{4}\d{7}\b/g),m=>'Konteyner '+m[0]),...Array.from(text.matchAll(/(?:INVOICE|FATURA)\s*(?:NO\.?|NUMBER|#)\s*[:#]?\s*([A-Z0-9./-]*\d[A-Z0-9./-]*)/g),m=>'Fatura '+m[1])]
 }))
 const a=ids('origin'),b=ids('transport')
 const rows=['Fatura','Konteyner'].flatMap(k=>{
 const x=[...a].filter(v=>v.startsWith(k)),y=[...b].filter(v=>v.startsWith(k))
 return x.length&&y.length?[x.every(v=>b.has(v))&&y.every(v=>a.has(v))?k+' referansları aynı':x.join(', ')+' / '+y.join(', ')+' · Fark var']:[]
 })
 return rows.length?rows:['Karşılaştırılabilir fatura veya konteyner referansı okunamadı. Elle kontrol edin.']
}
export function inspect37(lines:Line[]){
 const critical:string[]=[],risk:string[]=[],price:string[]=[]
 const groups=new Map<string,number[]>()
 const values=lines.map(l=>{
 const label='Kalem '+l.lineNo+' · ',code=l.gtip.replace(/\D/g,''),hs=(l.hsFromInvoice||'').replace(/\D/g,'')
 if(!Number.isFinite(l.totalFob)||!Number.isFinite(l.quantity)||!Number.isFinite(l.calcResult.totalTaxesTry))critical.push(label+'Geçersiz bedel, miktar veya vergi toplamı.')
 if(l.netWeightKg>0&&l.grossWeightKg>0&&l.netWeightKg>l.grossWeightKg+0.0005)critical.push(label+'Net ağırlık brüt ağırlığı aşıyor.')
 if(!l.isCatalogMatched||!code)risk.push(label+'Cetvel eşleşmesini doğrulayın.')
 if(hs.length>=6&&code&&hs.slice(0,6)!==code.slice(0,6))risk.push(label+'Fatura HS kodu ile GTİP ilk altı hanesi farklı.')
 const key=code+'|'+norm(l.unit),value=l.totalFob/l.quantity
 if(code.length<6||!norm(l.unit)||!(value>0&&Number.isFinite(value)))return null
 if(!groups.has(key))groups.set(key,[])
 groups.get(key)!.push(value)
 return {key,value,label}
 })
 const medians=new Map<string,number>()
 for(const [k,g] of groups)if(g.length>=3){g.sort((a,b)=>a-b);medians.set(k,(g[Math.floor(g.length/2)]+g[Math.floor((g.length-1)/2)])/2)}
 for(const v of values)if(v){
 const m=medians.get(v.key)
 if(m&&(v.value>2*m||v.value<m/2))price.push(v.label+'Birim FOB '+v.value.toLocaleString('tr-TR',{maximumSignificantDigits:5})+' · Medyan '+m.toLocaleString('tr-TR',{maximumSignificantDigits:5}))
 }
 return {risk,price,critical,groups:medians.size}
}
