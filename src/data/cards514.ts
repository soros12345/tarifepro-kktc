import {within42} from '../utils/permit42'
import {public514,related514} from './contact514'
import {directory,sites,law,org,controls} from './directory51'
import {KKTC_INSTITUTIONS} from './kktcInstitutions'
export const org2026='https://mevzuat.gov.ct.tr/Portals/48/2026%20Bakanlklara%20Bagl%20Daireler%20Tuzugu.pdf'
export const gazette2026='https://basimevi.gov.ct.tr/Portals/6/2026/179.pdf?ver=2026-09-18-224443-760'
export const orgReview514='2024 teşkilat kaydı arşiv niteliğindedir. 17.09.2026 R.G. 179, Ek III, A.E. 856 için resmî PDF bağlantısı bulundu ancak metne doğrudan erişilemedi. 2026 teşkilat teyidi bekliyor.'
export const labels514=['Kurum adı','Bağlı olduğu yapı','Görev alanı','Gümrük ilişkisi','Telefon','E-posta','Adres','İnternet sitesi','İlgili mevzuat','GTİP / fasıl adayları','İzin ve belgeler','Başvuru formu veya portalı','Harç / ücret','Geçerlilik süresi','Son kaynak kontrolü']
const additional=['Elektrik Mühendisleri Odası','İnşaat Mühendisleri Odası','Polis Genel Müdürlüğü','İtfaiye Bölüm Müdürlüğü'].map((name,i)=>({name,parent:['KTMMOB','KTMMOB','','Polis Genel Müdürlüğü'][i],type:'Diğer izin mercileri',page:0}))
const sections:Record<string,string>={
 'Tarım Dairesi':'A','Veteriner Dairesi':'A','Hayvancılık Dairesi':'A','İlaç ve Eczacılık Dairesi':'B','Temel Sağlık Hizmetleri Dairesi':'B','Bilgi Teknolojileri ve Haberleşme Kurumu (BTHK)':'E','Çevre Koruma Dairesi':'F','Eski Eserler ve Müzeler Dairesi':'G','Çalışma Dairesi':'H','İtfaiye Bölüm Müdürlüğü':'I','Yenilenebilir Enerji Kurulu':'İ','Elektrik Mühendisleri Odası':'K','Ticaret Dairesi':'K','İnşaat Mühendisleri Odası':'L'}
const applications:Record<string,string>={
 'Ticaret Dairesi':sites['Ticaret Dairesi · Online işlemler'],
 'Yenilenebilir Enerji Kurulu':sites['Yenilenebilir Enerji Kurulu'],
 'Elektrik Mühendisleri Odası':'https://www.ktemo.org/ehizmetler.php',
 'Bilgi Teknolojileri ve Haberleşme Kurumu (BTHK)':'https://www.bthk.org/Documents/formlar/FRM.021%20%C4%B0thal%20%C3%96n%20%C4%B0zni%20Ba%C5%9Fvuru%20Formu%20-%20Rev%2001.pdf'}
export const profiles514=[...directory,...additional].map(r=>{
 const n=r.name
 const [source,phone,email,address,web]=public514[n]||[]
 const ref=KKTC_INSTITUTIONS.find(x=>x.id===related514[n])
 const rule=controls.find(x=>x[0]===sections[n])
 const trade=n==='Ticaret Dairesi',emo=n==='Elektrik Mühendisleri Odası'
 const values=[n,r.parent,ref?.regulatedProducts||rule?.[4],ref?.relationToCustoms||rule?.[2],phone,email,address,web||sites[n],
 [ref?.legalBasis,rule&&'İthalat ve İhracat Tüzüğü · IV/'+rule[0]].filter(Boolean).join(' · '),
 [ref?.chapters.length?'Fasıl '+ref.chapters.join(', '):'',rule?.[3]].filter(Boolean).join(' · '),
 ref?.permitTypes.join(' · ')||(rule?rule[0]==='L'?'Yapı malzemesi uygunluğu':emo?'Elektrik uygunluğu':'Ön izin kapsamını inceleyin':''),
 applications[n],emo?'IV/K · Alçak gerilim %0,4, elektrikli aygıt %0,15, elektrikli el aleti %0,2. Birim tavanı ve asgari ücret koşulları için s. 34–35.':'',
 trade?'Madde 6 · Genel ithalat süresi 6 ay, ihracat 60 gün. Süre değişikliklerini kontrol edin. Kurum ön izinlerine genellenmez.':'',
 '25.12.2026 · '+[r.page?'2024 arşiv kaydı; güncel teşkilat teyidi gerekli':'',source?'Kurum kaynağı bulundu':'Bağımsız kurum kaynağı eksik',rule?'Cetvel':''].filter(Boolean).join(', ')].map(v=>v||'')
 const links=[['2024 arşiv kaydı',r.page?org+'#page='+r.page:''],['2026 tüzüğü · teyit bekliyor',r.page?org2026:''],['Kurum kaynağı',source],['Cetvel IV/'+rule?.[0],rule?law+'#page='+rule[1]:''],['Süreler',trade?law+'#page=5':''],['Ücret koşulları',emo?law+'#page=34':''],['Araç formları',trade?sites['Araç ithali · Formlar']:''],['YEK formları',n==='Yenilenebilir Enerji Kurulu'?sites['YEK · Formlar']:'']].filter(x=>x[1])
 return {...r,values,links,source:source||'',range:rule?.[3]||'',chapters:ref?.chapters||[],missing:values.filter(v=>!v).length}
})

// Match exact prefixes and ranges; broad headings are research candidates only.
export function matchProfiles514(code:string){
 const normalized=code.replace(/[.\s]/g,'')
 if(!/^\d{2,12}$/.test(normalized))return []
 return profiles514.filter(r=>within42(r.range,normalized)||r.chapters.some(c=>within42(c,normalized))||r.name==='Gümrük ve Rüsumat Dairesi')
}
