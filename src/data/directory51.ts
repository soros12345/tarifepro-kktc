import {within42} from '../utils/permit42'
const names=[["Güvenlik Kuvvetleri Komutanlığı","Sivil Savunma Teşkilatı Başkanlığı","Bakanlar Kurulu Genel Sekreterliği","Başbakanlık Denetleme Kurulu Başkanlığı","İstatistik Kurumu","Devlet Planlama Örgütü","Digital Dönüşüm ve Elektronik Devlet Kurumu","Personel Dairesi","Devlet Basımevi","Merkezi Mevzuat Dairesi","Spor Dairesi"],["Turizm, Tanıtma ve Pazarlama Dairesi","Turizm Planlama Dairesi","Çevre Koruma Dairesi","Eski Eserler ve Müzeler Dairesi","Kültür Dairesi","K.T. Devlet Tiyatroları","Devlet Senfoni Orkestra ve Korosu","Kooperatif Şirketler Mukayyitliği","Jeoloji ve Maden Dairesi","Gençlik Dairesi","Şehir Planlama Dairesi"],["Karayolları Dairesi","Posta Dairesi","Telekomünikasyon Dairesi","Limanlar Dairesi","Sivil Havacılık Dairesi","Planlama ve İnşaat Dairesi","Trafik Dairesi","Meteoroloji Dairesi"],["Tanıtma Dairesi","Enformasyon Dairesi","Dışişleri Dairesi"],["Bütçe Dairesi","Maliye, Teftiş ve İnceleme Kurulu","Gelir ve Vergi Dairesi","Devlet Emlak ve Malzeme Dairesi","Gümrük ve Rüsumat Dairesi","Hazine ve Muhasebe Dairesi","Para ve Kambiyo İnkişaf Sandığı İşleri Dairesi"],["Merkezi Cezaevi","Nüfus Kayıt Dairesi","Muhaceret Dairesi","İskan ve Rehabilitasyon Dairesi","Tapu ve Kadastro Dairesi","Harita Dairesi","Mülki Yönetim ve Bölümleri"],["Talim ve Terbiye Dairesi","Yüksek Öğrenim ve Dış İlişkiler Dairesi","Milli Eğitim Denetleme, Değerlendirme ve Yönlendirme Kurulu","İlköğretim Dairesi","Genel Ortaöğretim Dairesi","Mesleki Teknik Öğretim Dairesi","Eğitim Ortak Hizmetler Dairesi"],["Sanayi Dairesi","Ticaret Dairesi","Resmi Kabz Memurluğu ve Mukayyitlik Dairesi"],["Tarım Dairesi","Hayvancılık Dairesi","Veteriner Dairesi","Devlet Üretme Çiftlikleri Dairesi","Tarımsal Araştırma Enstitüsü","Su İşleri Dairesi","Orman Dairesi"],["Yataklı Tedavi Kurumları Dairesi","Devlet Laboratuvarı Dairesi","İlaç ve Eczacılık Dairesi","Temel Sağlık Hizmetleri Dairesi","Hemşirelik Meslek Yüksek Okulu"],["Çalışma Dairesi","Sosyal Hizmetler Dairesi","Toplumsal Cinsiyet Eşitliği Dairesi","Sosyal Sigortalar Dairesi"],["Bayrak Radyo Televizyon Kurumu","Avrupa Birliği Koordinasyon Merkezi","Kıbrıs Vakıflar Kredi Şirketi","Yayın Yüksek Kurulu","Kıbrıs Türk Yatırım ve Geliştirme Ajansı (YAGA)","Piyangolar Birimi","Vakıflar Örgütü ve Din İşleri Dairesi","Kıbrıs Türk Elektrik Kurumu (KIB-TEK)"],["Kalkınma Bankası","Şeker Sigorta Kıbrıs Ltd.","Eski Eserler ve Anıtlar Yüksek Kurulu","Kıbrıs Vakıflar Bankası Ltd.","K.T Kooperatif Merkez Bankası Ltd."],["Kıbrıs Türk Denizcilik Şirketi","Kıbrıs Türk Kıyı Emniyeti ve Gemi Kurtarma Ltd. Şti.","Bilgi Teknolojileri ve Haberleşme Kurumu (BTHK)","Trafik ve Ulaştırma Hizmetleri Komisyonu","Kıbrıs Sigorta Şti. Ltd."],["Türk Ajansı Kıbrıs (TAK)"],["KKTC Merkez Bankası"],["İskan Komitesi"],["DAÜ Vakıf Yönetim Kurulu","Atatürk Öğretmen Akademisi","Lefke Avrupa Üniversitesi"],["Rekabet Kurulu","Kıbrıs Türk Petrolleri Ltd.","Yenilenebilir Enerji Kurulu","Kıbrıs Türk Tütün Endüstrisi Ltd.","Türk Alkolü İçki ve Şarap Endüstrisi Ltd. (TAŞEL)","Serbest Liman ve Bölge İdaresi"],["Toprak Ürünleri Kurumu","Kıbrıs Türk Süt Endüstrisi Kurumu","Genel Tarım Sigortası Fonu","Cypfruvex Ltd."],["İhtiyat Sandığı","Asgari Ücret Saptama Komisyonu"]]
const departments=['Başbakanlık','Turizm, Kültür, Gençlik ve Çevre','Bayındırlık ve Ulaştırma','Dışişleri','Maliye','İçişleri','Milli Eğitim','Ekonomi ve Enerji','Tarım, Doğal Kaynaklar ve Gıda','Sağlık','Çalışma ve Sosyal Güvenlik','Başbakanlık','Turizm, Kültür, Gençlik ve Çevre','Bayındırlık ve Ulaştırma','Dışişleri','Maliye','İçişleri ve Çalışma','Milli Eğitim','Ekonomi, Sanayi ve Ticaret','Tarım, Doğal Kaynaklar ve Gıda','Çalışma ve Sosyal Güvenlik']
export const directory=names.flatMap((group,j)=>group.map(name=>({name,parent:departments[j],type:j<11?'Bağlı birim':'İdari koordinasyon',page:j<2?1:j<8?2:j<11?3:j<18?4:5})))
export const org='https://mevzuat.gov.ct.tr/Portals/48/2024%20Bakanlklara%20Bagl%20Daireler%20Tuzugu.pdf'
export const law='https://mevzuat.gov.ct.tr/Portals/48/Ithalat%20ve%20Ihracat%20%28Duzenleme%20ve%20Denetim%29%20Tuzugu%2025_11_26_1.pdf'
export const sites:Record<string,string>={
 "Araç taahhütnamesi PDF":"https://ticaret.gov.ct.tr/Portals/11/Gerekli%20Belgeler/TDM-TAAHUT.pdf?ver=2023-04-18-121918-767",
 "YEK teknik standartları PDF":"https://yek.gov.ct.tr/Portals/17/Aranan%20Standartlar.pdf",
 'Kıbrıs Türk Belediyeler Birliği':'https://ktbb.org/iletisim/',
 'Merkezi İhale Komisyonu':'https://edevlet.gov.ct.tr/merkezi-ihale-komisyonu-baskanligi',
 'Gelir ve Vergi Dairesi':'https://vergi.gov.ct.tr/iletisim/',
 'İnşaat Mühendisleri Odası':'https://www.ktimo.com.tr/Iletisim',
 'Ticaret Dairesi · İletişim':'https://ticaret.gov.ct.tr/%C4%B0LET%C4%B0%C5%9E%C4%B0M',
 'Gümrük ve Rüsumat Dairesi':'https://www.edevlet.gov.ct.tr/gumruk-ve-rusumat-dairesi',
 'Ticaret Dairesi':'https://ticaret.gov.ct.tr/GEREKL%C4%B0-BELGELER',
 'Ticaret Dairesi · Şubeler':'https://ticaret.gov.ct.tr/DA%C4%B0RE-B%C4%B0LG%C4%B0LER%C4%B0/DA%C4%B0RE-%C5%9EUBELER%C4%B0',
 'Ticaret Dairesi · Online işlemler':'https://ticaret.gov.ct.tr/ONL%C4%B0NE-%C4%B0%C5%9ELEMLER',
 'Araç ithali · Formlar':'https://ticaret.gov.ct.tr/GEREKL%C4%B0-BELGELER/Ara%C3%A7-%C4%B0thali',
 'İlaç ve Eczacılık Dairesi':'https://edevlet.gov.ct.tr/ilac-ve-eczacilik-dairesi',
 'Yenilenebilir Enerji Kurulu':'https://yek.gov.ct.tr/ONLINE-BA%C5%9EVURULAR',
 'YEK · Formlar':'https://yek.gov.ct.tr/Formlar',
 'KOBİGEM · İletişim':'https://kobigem.gov.ct.tr/%C4%B0LET%C4%B0%C5%9E%C4%B0M',
 'Devlet Basımevi':'https://basimevi.gov.ct.tr/',
 'Merkezi Mevzuat Dairesi':'https://mevzuat.gov.ct.tr/'}
export const controls=[
 ['A',25,'Tarım ve hayvancılık','01 · 02 · 04 · 06 · 07 · 08 · 0901 · 12 · 1801 · 2309','Canlı hayvan, arı ürünleri, bitkiler, çekirdek kahve ve kakao'],
 ['B',26,'Sağlık','16 · 17 · 18 · 19 · 20 · 21 · 22 · 30 · 33 · 9018','İçecek, gıda, ilaç ve sağlık ürünlerinin alt grupları','İlaç ve Eczacılık Dairesi'],
 ['C',29,'İçişleri','9504 · 9304','Oyun makineleri ve paintball ekipmanı'],
 ['Ç',29,'Savunma','9020 · 9301 · 9305','Gaz maskesi ve savunma malzemeleri'],
 ['D',30,'Patlayıcı Maddeler Müfettişliği','3602 · 3604','Patlayıcılar ve şenlik fişekleri'],
 ['E',30,'Bayındırlık ve Ulaştırma','8471 · 847050 · 8517 · 8525 · 8526 · 8806 · 89','Telsiz, modem, mobil cihaz, POS, drone ve deniz araçları'],
 ['F',31,'Turizm ve Çevre','4402','Mangal kömürü ve briketleri'],
 ['G',31,'Eğitim, Kültür ve Eski Eserler','97','Eski eser niteliği'],
 ['H',31,'Çalışma','7311 · 8402 · 8425 – 8428','Basınçlı kap ve kaldırma ekipmanı'],
 ['I',31,'Polis Genel Müdürlüğü · İtfaiye Bölüm Müdürlüğü','842410 · 842490','Yangın söndürme ekipmanı'],
 ['İ',32,'Enerji · Yenilenebilir Enerji Kurulu','8541 · 8544 · 8536 · 8504','Fotovoltaik sistem bileşenleri','Yenilenebilir Enerji Kurulu'],
 ['J',32,'Maliye','9504','Kumar makineleri ve aksamı'],
 ['K',32,'Ticaret Dairesi ve Elektrik Mühendisleri Odası','84 · 85 · 8711','Elektrikli ürünlerde uygunluk, proforma ve ön izin incelemesi','Ticaret Dairesi'],
 ['L',35,'İnşaat Mühendisleri Odası','7213 – 7216 · 6810 · 6904 · 4418 · 7308','Yapısal ürünler için katalog, malzeme sertifikası ve uygunluk incelemesi','İnşaat Mühendisleri Odası']
] as const
export const match51=(code:string)=>controls.filter(r=>within42(r[3],code))
