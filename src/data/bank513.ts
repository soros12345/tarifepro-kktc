import {within42} from '../utils/permit42'
import {clean38} from '../utils/memory38'
export const contacts:Record<string,string[]>={"Gümrük ve Rüsumat Dairesi":["+90 392 228 31 16","bilgi@kktcgumruk.net","https://edevlet.gov.ct.tr/gumruk-ve-rusumat-dairesi"],"Çevre Koruma Dairesi":["+90 392 611 20 00","info@cevrekorumadairesi.org","https://edevlet.gov.ct.tr/cevre-koruma-dairesi"],"İlaç ve Eczacılık Dairesi":["+90 392 228 41 56","kktciem@gmail.com","https://edevlet.gov.ct.tr/ilac-ve-eczacilik-dairesi"],"Orman Dairesi":["+90 392 444 01 77","ormandairesi@gmail.com","https://www.edevlet.gov.ct.tr/orman-dairesi"],"Limanlar Dairesi":["+90 392 366 16 27","info@limanlar.gov.ct.tr","https://edevlet.gov.ct.tr/limanlar-dairesi"],"Sivil Havacılık Dairesi":["+90 392 600 51 00","info.havacilik@gov.ct.tr","https://edevlet.gov.ct.tr/sivil-havacilik-dairesi"],"Eski Eserler ve Müzeler Dairesi":["+90 392 227 29 16","info.eemd@gov.ct.tr","https://edevlet.gov.ct.tr/eski-eserler-ve-muzeler-dairesi"],"Sanayi Dairesi":["+90 392 228 33 41","info.sanayi@gov.ct.tr","https://edevlet.gov.ct.tr/sanayi-dairesi"],"Trafik Dairesi":["+90 392 601 15 50","info.trafik@gov.ct.tr","https://edevlet.gov.ct.tr/trafik-dairesi"],"Posta Dairesi":["+90 392 228 59 82","info.posta@kamu.ct.tr","https://www.edevlet.gov.ct.tr/posta-dairesi"],"Veteriner Dairesi":["+90 392 225 35 51","info.veteriner@gov.ct.tr","https://edevlet.gov.ct.tr/veteriner-dairesi"],"Tarım Dairesi":["+90 392 227 35 35","tarimdairesikktc@gmail.com","https://edevlet.gov.ct.tr/tarim-dairesi"],"Ticaret Dairesi":["+90 392 228 33 41","info.ticaret@gov.ct.tr","https://ticaret.gov.ct.tr/%C4%B0LET%C4%B0%C5%9E%C4%B0M"],"Yenilenebilir Enerji Kurulu":["+90 392 228 33 41","info.yek@gov.ct.tr","https://yek.gov.ct.tr/%C4%B0LET%C4%B0%C5%9E%C4%B0M"]}
export const bans=[
 ['2524 · 6811 · 6812','Asbest içeriğini kontrol edin','asbest|asbestos'],
 ['4012','Kaplama lastik · Traktör lastiği istisnasını ve II–III cetvel onayını inceleyin','kaplama lastik|retread'],
 ['7204 · 7404 · 7602','Hurda niteliğindeki eşya','hurda|scrap'],
 ['3915 · 4707 · 8549','Atıklar · Serbest bölge işlemlerini de inceleyin','atık|waste'],
 ['87','Sol direksiyonlu araç · Trafik yasasındaki uygunluk istisnasını araştırın','sol direksiyon'],
 ['2404 · 854340','Elektronik nargile, dolumlu likit sigara, kartuş, cihaz ve sıvılar · Nikotinsiz ürünleri de kontrol edin','likit sigara|vape|elektronik nargile'],
 ['12','Genetik değişikliğe uğramış tohum','gdo|gmo'],
 ['04 · 10 · 11 · 12 · 15 · 16 · 17 · 18 · 19 · 20 · 21','GDO kaynaklı veya GDO içeren gıda ve katkılar · Bileşimi doğrulayın','gdo|gmo'],
 ['4415','Ahşap ambalajın ISPM-15 işareti eksikse inceleyin. Diğer eşyanın ambalajı da kontrol edilmeli.','palet|pallet|ahşap ambalaj'],
 ['06 · 07 · 08 · 12','Bitki ve ürünlerinde karantina zararlısı bulaşıklığı','karantina'],
 ['2508','Tarımda kullanılacak kil','tarımsal kil'],
 ['8402','Katı yakıt kullanan buhar kazanları','buhar kazan'],
 ['31 · 3808','Biyosidal ürün, gübre, bitki koruma ve tarım kimyasalları · Limana geldiğinde kalan raf ömrü altı aydan az mı?','biyosidal|gübre|pestisit'],
 ['06 · 12 · 25 · 31 · 44 · 52','Toprak, doğal gübre, kütlü pamuk ve listelenen türler · Menşe ve bulaşık üretim alanlarını s. 44–48 tablosunda kontrol edin','toprak|kütlü pamuk|xylella'],
 ['06','Listelenen palmiye ve diğer bitki türleri · Meyve ve tohum istisnası için s. 48–49','palmiye|palmae'],
 ['9506 · 9304','Arbalet, tatar yayı, kundaklı veya kurmalı yay','arbalet|tatar yayı|crossbow']
]
export const exports51=[
 ['A','Tarım ve hayvancılık','1001 · 1003 · 1004 · 11','Buğday, arpa, yulaf ve unlar'],
 ['A','Tarım ve hayvancılık','1212 · 0713 · 23','Harup, burçak ve hayvan yemleri'],
 ['A','Tarım ve hayvancılık','0102 · 0104 · 0201 · 0202 · 0204 · 41 · 51','Büyükbaş ve küçükbaş hayvanlar ve etleri, küçükbaş derileri, yapağı'],
 ['B','Doğal kaynaklar','2502 · 2520 · 2603 · 2620 · 7401','Demir piriti, bakır cevheri, konsantresi ve cürufu, ham alçı taşı'],
 ['C','Sağlık','30 · 33 · 9018 – 9022','Tıbbi ürün ve malzemeler ile kozmetik'],
 ['Ç','Kültür','97','Eski eser statüsündeki eşya']
]
export const checkBan=(code:string,desc='')=>bans.map(([range,text,keywords],j)=>({range,text,num:j+1,page:j<14?44:j===14?48:49,hit:within42(range,code)||keywords.split('|').some(s=>clean38(desc).includes(clean38(s)))})).filter(x=>!code&&!desc||x.hit)
