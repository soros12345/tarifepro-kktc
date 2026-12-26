import {profiles514,org2026,gazette2026} from './cards514'
import {law} from './directory51'
import {within42} from '../utils/permit42'

export const reviewDate515='25.12.2026'
export const orgIndex515='https://basimevi.gov.ct.tr/?M%2Flanguage%2Ftr-TR%2FDefault.aspx%3FLET=+'
export const orgNote515='17.09.2026 · R.G. 179 · A.E. 856 resmî yayın dizininde listeleniyor. PDF doğrudan açılamadı; bağlı yapı ve 2026 değişiklikleri kesinleştirilmedi.'
type Supplement={url:string;note:string;duty?:string}
export const evidence515:Record<string,Supplement>={
 'Devlet Senfoni Orkestra ve Korosu':{url:'https://dpo.gov.ct.tr/arsiv/Makroekonomik%20ve%20Sektorel%20Gelismeler/makro-eko-2023.pdf#page=195',note:'2023 DPO raporu; birim faaliyet gösteremez durumda olarak belirtilmiş. Cumhurbaşkanlığı Senfoni Orkestrası ayrı kurumdur. Güncel durum ve iletişim teyidi gerekli.'},
 'Tanıtma Dairesi':{url:'https://khk.gov.ct.tr/Portals/29/Genelgeler/mt32_2024.pdf#page=6',note:'Kamu Hizmeti Komisyonu yazısında Dışişleri Bakanlığı ve Tanıtma Dairesi geçer. Yazının iletişim bilgisi daireye ait değildir.'},
 'Su İşleri Dairesi':{url:'https://basimevi.gov.ct.tr/Portals/6/2026/12.pdf?ver=2026-01-06-122252-107#page=2',note:'2026 su kullanım ve dağıtım ücretlerine ilişkin değişiklik tüzüğü. İthalat izni veya güncel iletişim doğrulanmadı.',duty:'İçme ve zirai suyun kullanımı ve dağıtımı'},
 'Hemşirelik Meslek Yüksek Okulu':{url:'https://stat.gov.ct.tr/Portals/39/IST-YILLIK-2015.pdf#page=129',note:'2015 istatistik yıllığında Sağlık Bakanlığına bağlı okul olarak anılır. Güncel faaliyet ve iletişim teyidi gerekli.'},
 'Trafik ve Ulaştırma Hizmetleri Komisyonu':{url:'https://basimevi.gov.ct.tr/Portals/6/2016/68.pdf?ver=2021-04-03-144848-443#page=16',note:'Komisyonun kuruluşunu gösteren mevzuat; güncel üyelik, başvuru ve iletişim ayrı teyit gerektirir.',duty:'Trafik ve ulaştırma hizmetleri koordinasyonu'},
 'İskan Komitesi':{url:'https://basimevi.gov.ct.tr/Portals/6/2026/18.pdf?ver=2026-01-06-122252-107#page=37',note:'2026 Bakanlar Kurulu kararı komitenin varlığını destekler. İletişim ve güncel yetkiler ayrı teyit gerektirir.',duty:'İskân işleri'},
 'Personel Dairesi':{url:'https://kyik.gov.ct.tr/HAKKIMIZDA/AMA%C3%87-VE-G%C3%96REVLER/%C5%9EUBELER%C4%B0N-AMA%C3%87-VE-G%C3%96REVLER%C4%B0',note:'Arşiv adı; Başbakanlığın güncel şemasında Kamu Yönetimi ve İnsan Kaynakları Başkanlığı yer alır. Eski kayıt korunur; başkanlık ayrı kartta.'}
}
export const guides515:Record<string,{url:string;title:string;docs:string[];note:string;kind:'form'|'guide'|'law'}[]>={
 'Temel Sağlık Hizmetleri Dairesi':[{url:'https://tshd.gov.ct.tr/wp-content/uploads/sites/3/2025/02/ON-IZIN-BASVURU-DILEKCESI.pdf',title:'Ön izin başvuru dilekçesi',docs:['Fatura/proforma (iki nüsha; ilgili ürünler işaretli)','Çeki listesi ve sertifika (ürüne göre)','Firma ve menşe bilgileri'],note:'2025 tarihli form; ürün kapsamını ve güncel sürümü kurumdan teyit edin.',kind:'form'},{url:'https://tshd.gov.ct.tr/iletisim-2/',title:'Kimyasallar birimi iletişimi',docs:[],note:'Kimyasallar için birim iletişimidir; tüm daireye genellenmez.',kind:'guide'}],
 'İlaç ve Eczacılık Dairesi':[{url:'https://saglik.gov.ct.tr/Portals/9/Ilac%20Tbbi%20Malzeme_1.pdf',title:'İlaç ve tıbbi malzeme bilgi bankası kılavuzu',docs:['İthalatçı belgesi (firma başvurusu)','Ürün grubu ve belge bilgileri','Ön izin belgeleri (ürüne göre)'],note:'Kılavuzda örnek ödeme bilgisi bulunur; güncel ücret doğrulanmadan kullanılmaz.',kind:'guide'},{url:'https://saglik.gov.ct.tr/Portals/9/Ucucu%20Madde_1.pdf',title:'Uçucu madde başvuru kılavuzu',docs:['Ürün bilgi güvenlik formu ve kullanım amacı dilekçesi (kılavuzdaki uyuşturucu madde başvuru kapsamı)'],note:'Kılavuzdaki ürün ve işlem türünü doğrulayın.',kind:'guide'}],
 'Veteriner Dairesi':[{url:'https://mevzuat.gov.ct.tr/Portals/48/21-2019%20Veteriner%20Tbbi%20Urunler%20Yasas.pdf',title:'21/2019 Veteriner Tıbbi Ürünler Yasası',docs:[],note:'İthalat ve pazarlama izni kapsamını inceleyin; doğrudan başvuru formu değildir.',kind:'law'}],
 'Ticaret Dairesi':[{url:'https://ticaret.gov.ct.tr/GEREKL%C4%B0-BELGELER/%C4%B0thalat%C3%A7%C4%B1-ve-%C4%B0hracat%C3%A7%C4%B1-Belgeleri',title:'İthalatçı ve ihracatçı belgeleri',docs:[],note:'İşlem türüne göre belge ve başvuru yönlendirmesi.',kind:'form'},{url:'https://ekonomi.gov.ct.tr/Portals/16/SSS/SSS-TICARET.pdf?ver=2026-08-10-125109-663',title:'2026 Ticaret Dairesi SSS',docs:[],note:'Ön izin evraklarının yetkili bakanlığa göre değiştiğini açıklar.',kind:'guide'}],
 'Bilgi Teknolojileri ve Haberleşme Kurumu (BTHK)':[{url:'https://www.bthk.org/online-islemler/',title:'BTHK çevrimiçi hizmetleri',docs:[],note:'Sorgulama ve ödeme hizmetleri; ön izin başvurusuyla karıştırılmamalı.',kind:'guide'}],
 'Elektrik Mühendisleri Odası':[{url:'https://www.ktemo.org/files/yonetmelikler/Elektrik%20Malzemeleri%20%C4%B0thal%20%C3%96n%20%C4%B0zin.pdf',title:'Elektrik malzemeleri ithal ön izin yöntemi',docs:[],note:'İşlem ve güncel ücret koşullarını teyit edin.',kind:'guide'}]
}
const newRows=[
 {name:'Kamu Yönetimi ve İnsan Kaynakları Başkanlığı',parent:'Başbakanlık',source:evidence515['Personel Dairesi'].url,web:'https://kyik.gov.ct.tr/',duty:'Kamu teşkilatlanması, insan kaynakları ve mevzuat hazırlık desteği',note:'Başkanlığın kurumsal görev sayfası mevcut; güncel iletişim eksik.'},
 {name:'Sağlık Hizmetleri Dairesi',parent:'Sağlık',source:'https://cm.gov.ct.tr/Yasalar/4695496_yt.no-80-2-2022%20sa%C4%9Fl%C4%B1k%20hizmetleri%20Dairesi%20yasas%C4%B1.docx',web:'',duty:'',note:'Yeni kurum adayı; 60/2026 yasa ve 2026 teşkilat metninin resmî içeriğine doğrudan erişilemedi. Başvuru yetkisi atanmamıştır.'}
]
// Additional product headings from published forms/law are broad candidates, never a mandatory permit rule.
const extraRanges515:Record<string,string>={
 'Temel Sağlık Hizmetleri Dairesi':'24 · 34 · 38 · 39',
 'Veteriner Dairesi':'3002 · 3004',
 'İlaç ve Eczacılık Dairesi':'9021 · 9022'
}

export const profiles515=[...profiles514.map(r=>{
 const values=[...r.values],e=evidence515[r.name],guides=guides515[r.name]||[]
 if(e?.duty&&!values[2])values[2]=e.duty
 if(r.name==='Temel Sağlık Hizmetleri Dairesi'){values[4]='0392 227 10 21 (kimyasallar birimi)';values[5]='kimyasallar@gov.ct.tr (kimyasallar birimi)';values[6]='Bedrettin Demirel Cd 142, Lefkoşa 99010';values[11]=guides[0].url}
 if(r.name==='Elektrik Mühendisleri Odası')values[5]='emo@ktemo.org'
 const extra=extraRanges515[r.name]
 if(extra)values[9]=[values[9],'Ek ürün grubu adayları: '+extra].filter(Boolean).join(' · ')
 const note=e?.note||'Kurum kaynağı mevcut; bağlı yapı, görev kapsamı ve başvuru şartları güncel işlem öncesi teyit edilmeli.'
 const level=e?'belge':r.source?'kurum':'eksik'
 return {...r,range:[r.range,extra].filter(Boolean).join(' · '),values,missing:values.filter(v=>!v).length,level,note,guides,links:[...r.links,...(e?[['Ek resmî belge',e.url]]:[]),...guides.map(g=>[g.title,g.url])]}
 }),...newRows.map(r=>{
 const values=[r.name,r.parent,r.duty,'','','','',r.web,'','','','','','','25.12.2026 · '+r.note]
 return {name:r.name,parent:r.parent,type:'Yeni teşkilat kaydı / aday',page:0,source:r.source,range:'',chapters:[],values,missing:values.filter(v=>!v).length,level:r.web?'kurum':'aday',note:r.note,guides:[],links:[['Kurum / yasa kaynağı',r.source],['2026 teşkilat tüzüğü',org2026]]}
 })]
export function matches515(code:string){
 const normalized=code.replace(/[.\s]/g,'')
 if(!/^\d{2,12}$/.test(normalized))return []
 return profiles515.filter(r=>within42(r.range,normalized)||r.chapters.some(c=>within42(c,normalized))||r.name==='Gümrük ve Rüsumat Dairesi')
}
export function watchUrls515(){
 const result=new Map<string,string[]>()
 for(const r of profiles515)for(const u of [r.source,evidence515[r.name]?.url,r.values[11],...r.guides.map(g=>g.url)]){
  if(!u)continue
  try{const url=new URL(u);if(url.protocol!=='https:'||url.username||url.password)continue;url.hash='';const a=result.get(url.href)||[];if(!a.includes(r.name))a.push(r.name);result.set(url.href,a)}catch{}
 }
 for(const u of [org2026,gazette2026,orgIndex515,law])result.set(u,[...(result.get(u)||[]),'Teşkilat / mevzuat'])
 return result
}
export type WatchEntry515={checked:string;state:'ok'|'unknown'|'changed';tag?:string;changeAt?:string;detail:string}
export type Watch515=Record<string,WatchEntry515>
export function profileChecks515(r:typeof profiles515[number],watch:Watch515){
 return [...watchUrls515()].filter(([,names])=>names.includes(r.name)).map(([url])=>({url,...watch[url]}))
}
