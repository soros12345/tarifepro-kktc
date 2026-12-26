import {norm,signals,indexLaw} from './law34'
import {validDate} from './tariffEdition'
import type {Law} from './law31'
export const sources672=[
 {id:'gazette',name:'Devlet Basımevi',url:'https://basimevi.gov.ct.tr/',scope:'Resmî Gazete',all:true},
 {id:'law',name:'Merkezi Mevzuat Dairesi',url:'https://mevzuat.gov.ct.tr/',scope:'Yasa ve tüzükler'},
 {id:'trade',name:'Ticaret Dairesi',url:'https://ticaret.gov.ct.tr/',scope:'İthalat / ihracat'},
 {id:'trade-law',name:'Ticaret Dairesi · Dış ticaret mevzuatı',url:'https://ticaret.gov.ct.tr/MEVZUAT/DI%C5%9E-T%C4%B0CARET-MEVZUATI',scope:'Dış ticaret mevzuatı',all:true},
 {id:'tax',name:'Gelir ve Vergi Dairesi',url:'https://vergi.gov.ct.tr/mevzuat/',scope:'KDV, stopaj, istisna',all:true},
 {id:'finance',name:'Maliye Bakanlığı',url:'https://maliye.gov.ct.tr/',scope:'Vergi ve mali düzenleme'},
 {id:'customs',name:'Gümrük ve Rüsumat · e-Devlet',url:'https://www.edevlet.gov.ct.tr/gumruk-ve-rusumat-dairesi',scope:'Kurum bilgisi / yönlendirme'},
 {id:'health',name:'İlaç ve Eczacılık Dairesi',url:'https://saglik.gov.ct.tr/BAKANLIK/BAKANLI%C4%9EIMIZA-BA%C4%9ELI-DA%C4%B0RELER/%C4%B0LA%C3%87-VE-ECZACILIK-DA%C4%B0RES%C4%B0',scope:'İthal ön izin'},
 {id:'agriculture',name:'Tarım Dairesi',url:'https://tarimdairesi.gov.ct.tr/',scope:'Bitkisel ürün ve ithalat izinleri'},
 {id:'veterinary',name:'Veteriner Dairesi',url:'https://veteriner.gov.ct.tr/',scope:'Hayvan ve hayvansal ürün izinleri'},
 {id:'industry',name:'Sanayi Dairesi',url:'https://sanayi.gov.ct.tr/MEVZUAT',scope:'Sanayi sicili ve ihracat destekleri',all:true},
 {id:'environment',name:'Çevre Koruma Dairesi',url:'https://cevre.gov.ct.tr/tr-tr/MEVZUAT',scope:'Çevre / ithalat'}
] as const
const hosts=new Set(sources672.map(s=>new URL(s.url).origin))
export function officialPDF672(raw:string,base?:string){
 try{const u=new URL(raw.replaceAll('&amp;','&'),base);if(!hosts.has(u.origin)||u.username||u.password||!u.pathname.toLowerCase().endsWith('.pdf'))return;u.hash='';return u.href}catch{}
}
export const relevant672=(v:string)=>/gumruk|ithal|tarife|ihrac|mense|vergi|fon|kambiyo|kdv|muaf|istisna|izin|yasak|kisit|stopaj|emirname|cetvel/.test(norm(v))
export type SourceState672={checked:string;state:'ok'|'empty'|'error';count:number;added:number;removed:number;urls:string[];detail:string;lastSuccess?:string;changeAt?:string}
export type Scan672=Record<string,SourceState672>
export type Evidence672={article:string;page:number;quote:string;effect:string;oldValue:string;newValue:string;scope:string;from:string;until:string;codes:string[]}
export function evidenceIssues672(d:Law,e:Evidence672){
 const issues:string[]=[]
 if(!e.article.trim()||!Number.isInteger(e.page)||e.page<1||e.page>d.pages.length||e.quote.trim().length<12||!norm(d.pages[e.page-1]||'').replace(/\s+/g,' ').includes(norm(e.quote).trim().replace(/\s+/g,' ')))issues.push('Madde, sayfa ve kaynak metninden birebir alıntı gerekli.')
 if(!validDate(e.from)||(e.until&&(!validDate(e.until)||e.until<e.from)))issues.push('Yürürlük aralığı geçersiz.')
 if(!e.scope.trim()||!e.effect.trim()||!e.oldValue.trim()||!e.newValue.trim())issues.push('Etki, kapsam, eski ve yeni hüküm gerekli (uygulanmaz ise belirtin).')
 if(!e.codes.length||e.codes.some(c=>!/^\d{2}(\d{2}){0,5}$/.test(c)))issues.push('Etkilenen GTİP öneklerini açıkça belirtin; belirsizse taslakta bırakın.')
 return issues
}
export function candidates672(d:Law){
 return indexLaw(d).filter(p=>relevant672(p.text)).slice(0,100).map(p=>({...p,...signals(p.text)}))
}
