export interface KktcInstitutionRelation {
  id: string;
  ministry: string;
  department: string;
  ministryGroup:
    | 'Maliye'
    | 'Ekonomi ve Enerji'
    | 'Tarım ve Doğal Kaynaklar'
    | 'Sağlık'
    | 'İçişleri'
    | 'Bayındırlık ve Ulaştırma'
    | 'Turizm, Kültür ve Çevre'
    | 'Diğer Bakanlık & Özerk Kurumlar';
  stage:
    | 'Gümrük Merkez & Tahakkuk'
    | 'Beyanname Öncesi Ön İzin'
    | 'Gümrük / Liman Muayenesi'
    | 'Muafiyet & Teşvik'
    | 'Özel Lisans & Güvenlik';
  relationToCustoms: string;
  permitTypes: string[];
  regulatedProducts: string;
  chapters: string[];
  legalBasis: string;
}

export interface KktcProductPermitRule {
  id: string;
  productGroup: string;
  gtipRange: string;
  searchQuery: string;
  regimeStatus:
    | 'Ön İzin Zorunlu'
    | 'Kota / Mevsimsel Yasak'
    | 'Lisans & Ruhsat Tabi'
    | 'Tip Onayı & Bandrol'
    | 'Yasaklı / Özel İzin'
    | 'Standart & Belge Kontrolü';
  primaryAuthority: string;
  secondaryAuthorities: string[];
  requiredDocuments: string[];
  tradeRegimeNote: string;
}

export const KKTC_INSTITUTIONS: KktcInstitutionRelation[] = [
  {
    id: 'maliye-gumruk',
    ministry: 'Maliye Bakanlığı',
    department: 'Gümrük ve Rüsumat Dairesi (Merkez İdare)',
    ministryGroup: 'Maliye',
    stage: 'Gümrük Merkez & Tahakkuk',
    relationToCustoms:
      'KKTC gümrük kapılarındaki (Gazimağusa, Girne, Ercan, kara kapıları) tüm ithalat, ihracat ve transit işlemlerinin ana yürütücüsüdür. GTİP tarife tespitini yapar; Gümrük Resmi, FİF, GTSF, 51/2026 BRTK Bandrol, Rıhtım Resmi, Stopaj ve KDV tahakkukunu gerçekleştirir ve diğer dairelerin ön izin/analiz onayı gelmeden fiili çekime izin vermez.',
    permitTypes: [
      'Gümrük Beyannamesi Tescili',
      'Menşe Şahadetnamesi / EUR.1 Doğrulaması',
      'Antrepo & Geçici İthalat İzni',
    ],
    regulatedProducts: 'Tüm ithal, ihraç ve transit eşyalar (Fasıl 01–99)',
    chapters: ['01', '27', '30', '84', '85', '87', '94', '99'],
    legalBasis: 'Fasıl 313 Gümrük ve İstihsal Yasası, KDV Yasası, FİF Tüzükleri',
  },
  {
    id: 'maliye-vergi',
    ministry: 'Maliye Bakanlığı',
    department: 'Gelir ve Vergi Dairesi',
    ministryGroup: 'Maliye',
    stage: 'Gümrük Merkez & Tahakkuk',
    relationToCustoms:
      'Gümrük Dairesinin ticari ithalatlarda CIF bedel üzerinden peşin tahsil ettiği %4 İthalde Stopaj ile ithalat KDVsinin mükellef bazlı mahsup ve kontrolünü yürütür. Aktif vergi/KDV kaydı bulunmayanların ticari ithalat beyannamesi işlemleri kısıtlanır.',
    permitTypes: ['KDV Mükellefiyet & Vergi Sicil Eşleşmesi', 'Stopaj Mahsup Kaydı'],
    regulatedProducts: 'Tüm ticari ithalatlar (Fatura kıymeti ve ithalatçı statü kontrolü)',
    chapters: ['84', '85', '87', '94'],
    legalBasis: 'Gelir Vergisi Yasası, Katma Değer Vergisi Yasası (47/1992)',
  },
  {
    id: 'ekonomi-ticaret',
    ministry: 'Ekonomi ve Enerji Bakanlığı',
    department: 'Ticaret Dairesi',
    ministryGroup: 'Ekonomi ve Enerji',
    stage: 'Beyanname Öncesi Ön İzin',
    relationToCustoms:
      'KKTC Dış Ticaret ve İthalatı Düzenleme ve Denetim Tüzüğünün baş yürütücüsüdür. İthalatçı Kayıt Belgesi olmayan firmalara Gümrük Dairesi ticari çekim yaptırmaz. Ön izne, kotaya veya mevsimsel yasağa tabi kalemlerde yükleme öncesi Ticaret Dairesi İthal İzni gümrük sistemine iletilmeden mal limandan çıkarılamaz.',
    permitTypes: [
      'İthalatçı Kayıt Belgesi',
      'İthalatı Düzenleme Ön İzni',
      'Motorlu Araç İthal İzni',
      'Kota / Mevsimsel Yasak Muafiyet İzni',
    ],
    regulatedProducts:
      'Motorlu taşıtlar (5 yaş / sağ direksiyon), kullanılmış makine, et, süt, yumurta, narenciye, patates, mobilya, ambalaj, inşaat demiri, tekstil ve ticari mallar',
    chapters: ['02', '04', '07', '08', '11', '15', '17', '19', '20', '39', '40', '64', '72', '76', '84', '87', '94'],
    legalBasis: 'Dış Ticareti Düzenleme ve Denetim Yasası & İthalatı Düzenleme ve Denetim Tüzüğü',
  },
  {
    id: 'ekonomi-sanayi',
    ministry: 'Ekonomi ve Enerji Bakanlığı',
    department: 'Sanayi Dairesi & Yatırım Teşvik Birimi',
    ministryGroup: 'Ekonomi ve Enerji',
    stage: 'Muafiyet & Teşvik',
    relationToCustoms:
      'Yerli üretim yapan sanayi tesislerinin hammadde, ara malı ve yatırım makinesi ithalatlarında Gümrük Resmi, FİF ve KDV muafiyeti/indirimi uygulanabilmesi için Gümrük Dairesine resmi Sanayi Sicil ve Teşvik Muafiyet yazısı düzenler.',
    permitTypes: ['Sanayi Sicil Belgesi', 'Makine / Hammadde Gümrük Muafiyet Yazısı'],
    regulatedProducts: 'CNC makineleri, üretim hatları, sanayi hammaddeleri, plastik granül, rulo sac, ambalaj girdileri',
    chapters: ['39', '48', '72', '76', '84', '85'],
    legalBasis: 'Teşvik Yasası (47/2000) & Sanayi Sicil Mevzuatı',
  },
  {
    id: 'ekonomi-enerji',
    ministry: 'Ekonomi ve Enerji Bakanlığı',
    department: 'Enerji / Akaryakıt Birimi & KIB-TEK / YEK Koordinasyonu',
    ministryGroup: 'Ekonomi ve Enerji',
    stage: 'Özel Lisans & Güvenlik',
    relationToCustoms:
      'Akaryakıt ve petrol türevleri yalnızca lisanslı şirketlerce ithal edilebilir; Gümrük Dairesi her gemi boşaltımında Bakanlık izni ve FİF tarifesini kontrol eder. Güneş enerjisi (GES) panelleri ve inverterlerde şebeke bağlantı uygunluğu aranır.',
    permitTypes: ['Akaryakıt / LPG İthalat Lisansı', 'GES / İnverter Teknik Uygunluk Onayı'],
    regulatedProducts: 'Benzin, motorin, fuel-oil, LPG, madeni yağlar (Fasıl 27), fotovoltaik güneş panelleri (8541), akü ve inverterler',
    chapters: ['27', '85'],
    legalBasis: 'Petrol ve Akaryakıt Yasası & Yenilenebilir Enerji Yasası',
  },
  {
    id: 'ekonomi-resmi-kabz',
    ministry: 'Ekonomi ve Enerji Bakanlığı',
    department: 'Resmi Kabz Memurluğu ve Mukayyitlik Dairesi',
    ministryGroup: 'Ekonomi ve Enerji',
    stage: 'Gümrük / Liman Muayenesi',
    relationToCustoms:
      'İthalatçı şirketlerin hukuki statüsünü ve yetkili imzalarını teyit eder; ayrıca tescilli marka ve fikri mülkiyet haklarını ihlal eden taklit eşyaların sınırda durdurulması için Gümrük Dairesi ile marka tescil bildirimini paylaşır.',
    permitTypes: ['Şirket Onay & İmza Yetkisi', 'Marka / Fikri Mülkiyet Sınır Tedbiri'],
    regulatedProducts: 'Markalı giyim, spor ayakkabı, kozmetik, elektronik aksesuar ve ticari markalı ürünler',
    chapters: ['33', '42', '61', '62', '64', '85', '91'],
    legalBasis: 'Ticari Markalar Yasası & Fasıl 113 Şirketler Yasası',
  },
  {
    id: 'tarim-veteriner',
    ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
    department: 'Veteriner Dairesi',
    ministryGroup: 'Tarım ve Doğal Kaynaklar',
    stage: 'Beyanname Öncesi Ön İzin',
    relationToCustoms:
      'Canlı hayvan ve hayvansal ürün ithalatlarında beyanname öncesi İthal Ön İzni verir ve gümrük limanında veteriner hekim muayenesi yapar. Sağlık sertifikası ve soğuk zincir uygunluğu onaylanmadan Gümrük Dairesi malı teslim etmez.',
    permitTypes: ['Veteriner İthal Ön İzni', 'Veteriner Sağlık Sertifikası Kontrolü', 'Hayvan Yemi Uygunluk Onayı'],
    regulatedProducts: 'Canlı hayvanlar, sığır/koyun/tavuk eti, balık ve su ürünleri, süt, peynir, tereyağı, yumurta, bal, hayvan bağırsağı, kedi/köpek maması',
    chapters: ['01', '02', '03', '04', '05', '16', '23', '41'],
    legalBasis: 'Hayvan Sağlığı ve Veteriner Hizmetleri Yasası',
  },
  {
    id: 'tarim-zirai',
    ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
    department: 'Tarım Dairesi (Zirai Karantina & Bitki Sağlığı Şubesi)',
    ministryGroup: 'Tarım ve Doğal Kaynaklar',
    stage: 'Gümrük / Liman Muayenesi',
    relationToCustoms:
      'Gümrük limanlarında (Mağusa, Girne, Ercan) konuşlu Zirai Karantina müfettişleri bitkisel ürünleri fiziksel olarak inceler; Bitki Sağlığı Sertifikası (Phytosanitary), GDO analizi ve zirai ilaç/gübre ruhsat onayı vermeden gümrük çıkışı yapılamaz.',
    permitTypes: ['Zirai Karantina Kontrol Belgesi', 'Tohumluk / Fidan İthal Ön İzni', 'Gübre ve Pestisit Ruhsatı'],
    regulatedProducts: 'Fidanlar, kesme çiçek, taze sebze-meyve, baklagiller, ekim tohumları, kahve/çay, kimyevi gübreler (Fasıl 31), zirai mücadele ilaçları (3808)',
    chapters: ['06', '07', '08', '09', '12', '13', '14', '31', '38'],
    legalBasis: 'Bitki Koruma Yasası, Tohumculuk Yasası & Tarımsal İlaçlar Mevzuatı',
  },
  {
    id: 'tarim-tuk',
    ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
    department: 'Toprak Ürünleri Kurumu (TÜK)',
    ministryGroup: 'Tarım ve Doğal Kaynaklar',
    stage: 'Beyanname Öncesi Ön İzin',
    relationToCustoms:
      'Stratejik tahıl ve yem hammaddelerinin ithalatında tek yetkili düzenleyici kurumdur. Gümrük Dairesi, TÜK yazılı ithal izni veya kota tahsisi bulunmayan dökme/çuvallı tahıl ve yem hammaddesi beyannamelerini işleme almaz.',
    permitTypes: ['TÜK Hububat / Yem İthalat İzni', 'Kota Tahsis Belgesi'],
    regulatedProducts: 'Ekmeklik/makarnalık buğday, arpa, mısır, kepek, soya küspesi ve karma yem hammaddeleri',
    chapters: ['10', '11', '23'],
    legalBasis: 'Toprak Ürünleri Kurumu Yasası (Fasıl 134 tadili)',
  },
  {
    id: 'tarim-orman-jeoloji',
    ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
    department: 'Orman Dairesi & Jeoloji ve Maden Dairesi',
    ministryGroup: 'Tarım ve Doğal Kaynaklar',
    stage: 'Gümrük / Liman Muayenesi',
    relationToCustoms:
      'İşlenmemiş ağaç, tomruk, ahşap palet (ISPM-15 ısıl işlem) ve maden/mineral ürünlerinin sınır karantinası ve maden ruhsatı kontrollerini gümrük muayenesi sırasında gerçekleştirir.',
    permitTypes: ['ISPM-15 / Orman Karantina Uygunluğu', 'Maden & Sondaj Ekipmanı İzin Yazısı'],
    regulatedProducts: 'Tomruk, kereste, ahşap palet ve sandıklar (Fasıl 44), doğal taş, alçı, klinker, madencilik kimyasalları (Fasıl 25)',
    chapters: ['25', '44'],
    legalBasis: 'Orman Yasası & Madenler ve Taşocakları Yasası',
  },
  {
    id: 'saglik-ilac',
    ministry: 'Sağlık Bakanlığı',
    department: 'İlaç ve Eczacılık Dairesi',
    ministryGroup: 'Sağlık',
    stage: 'Beyanname Öncesi Ön İzin',
    relationToCustoms:
      'Tüm beşeri/veteriner ilaçlar, tıbbi serumlar ve psikoaktif/nikotin içerikli ürünlerin ithalatı gümrüğe gelmeden önce Dairenin elektronik kayıt ve ön izin onayına tabidir. Gümrük Dairesi indirimli %0–%5 KDV ve ilaç muafiyetini bu Dairenin onayı ile uygular.',
    permitTypes: ['İlaç İthalat Ön İzni', 'Ruhsatlı Müstahzar Onayı', 'Tıbbi Cihaz Uygunluk Yazısı'],
    regulatedProducts: 'İlaçlar, aşılar, serumlar, tıbbi sarf malzemeleri (Fasıl 30), laboratuvar reaktifleri (3822), tıbbi görüntüleme cihazları (9018–9022), e-likit nikotin içerikleri',
    chapters: ['29', '30', '38', '90'],
    legalBasis: 'Eczacılık ve Zehirler Yasası (Fasıl 254) & İlaç Tüzüğü',
  },
  {
    id: 'saglik-temel',
    ministry: 'Sağlık Bakanlığı',
    department: 'Temel Sağlık Hizmetleri Dairesi (Gıda & Çevre Sağlığı)',
    ministryGroup: 'Sağlık',
    stage: 'Gümrük / Liman Muayenesi',
    relationToCustoms:
      'Liman ve havalimanı gümrüklerinde gıda, içecek, gıda takviyesi, kozmetik ve tütün/alkol ürünlerinden numune alır, Devlet Laboratuvarına analiz gönderir ve Türkçe/İngilizce etiket/son kullanma tarihi onayı verir. Uygunsuz ürünler gümrükte alıkonulur.',
    permitTypes: ['Gıda Sağlık & Analiz Raporu', 'Kozmetik Bildirim Onayı', 'Gıda Takviyesi Ön İzni'],
    regulatedProducts: 'İşlenmiş gıdalar, çikolata, makarna, konserve, içecekler, alkollü içkiler, gıda takviyeleri, parfüm/kozmetik, deterjanlar, sigara/tütün mamulleri',
    chapters: ['09', '15', '17', '18', '19', '20', '21', '22', '24', '33', '34'],
    legalBasis: 'Gıda Yasası, Kozmetik Mevzuatı & Tütün Zararlarından Korunma Yasası',
  },
  {
    id: 'icisleri-pgm',
    ministry: 'İçişleri Bakanlığı',
    department: 'Polis Genel Müdürlüğü (Silah, Patlayıcı & Güvenlik Birimleri)',
    ministryGroup: 'İçişleri',
    stage: 'Özel Lisans & Güvenlik',
    relationToCustoms:
      'Silah, av tüfeği, fişek, patlayıcı madde, havai fişek ve özel güvenlik ekipmanlarında Bakanlar Kurulu / PGM özel ithal izni olmadan Gümrük Dairesi beyanname tesciline izin vermez; yakalanan izinsiz mallar derhal PGM Muhafaza Birimine teslim edilir.',
    permitTypes: ['Bakanlar Kurulu / PGM Silah İthal İzni', 'Patlayıcı Madde Nakil & Kullanım İzni'],
    regulatedProducts: 'Av tüfekleri, havalı/ateşli silahlar, mühimmat (Fasıl 93), barut, dinamit, fişek ve piroteknik maddeler (Fasıl 36), gece görüş ve dinleme cihazları',
    chapters: ['36', '93'],
    legalBasis: 'Ateşli Silahlar Yasası (Fasıl 57) & Patlayıcı Maddeler Yasası (Fasıl 54)',
  },
  {
    id: 'ulastirma-bthk',
    ministry: 'Bayındırlık ve Ulaştırma Bakanlığı',
    department: 'Bilgi Teknolojileri ve Haberleşme Kurumu (BTHK)',
    ministryGroup: 'Bayındırlık ve Ulaştırma',
    stage: 'Gümrük / Liman Muayenesi',
    relationToCustoms:
      'Hücresel GSM, Wi-Fi, Bluetooth ve radyo frekansı kullanan tüm cihazların ithalatında Gümrük Dairesi ile MCKS (Mobil Cihaz Kayıt Sistemi) veri paylaşımı yapar. Ticari ithalatlarda BTHK tip onayı ve IMEI kaydı olmayan cihazlar teslim edilmez ve KKTC operatörlerinde çalışmaz.',
    permitTypes: ['BTHK Tip Onayı & Frekans Uygunluğu', 'MCKS İthalatçı & IMEI Kayıt Onayı'],
    regulatedProducts: 'Akıllı cep telefonları, tabletler, 4G/5G modemler, Wi-Fi routerlar, telsiz cihazları, Bluetooth ses sistemleri, akıllı saatler',
    chapters: ['84', '85'],
    legalBasis: 'Elektronik Haberleşme Yasası (6/2012) & MCKS Tüzüğü',
  },
  {
    id: 'ulastirma-liman-sivil',
    ministry: 'Bayındırlık ve Ulaştırma Bakanlığı',
    department: 'Limanlar Dairesi & Sivil Havacılık Dairesi',
    ministryGroup: 'Bayındırlık ve Ulaştırma',
    stage: 'Özel Lisans & Güvenlik',
    relationToCustoms:
      'Limanlar Dairesi, ticari liman sahalarındaki yükleme-boşaltma ve Rıhtım Resmi süreçlerini koordine eder; ayrıca yat ve teknelerin (Fasıl 89) tescil öncesi gümrük belgelerini inceler. Sivil Havacılık Dairesi ise drone/İHA ve hava taşıtları (Fasıl 88) için ithal uygunluk izni verir.',
    permitTypes: ['Denize Elverişlilik & Liman Tescil Ön İzni', 'Sivil Havacılık İHA / Drone İthal İzni'],
    regulatedProducts: 'Yatlar, sürat tekneleri, jet-skiler (Fasıl 89), kameralı dronelar / İHA ve hava taşıtı aksamı (Fasıl 88)',
    chapters: ['88', '89'],
    legalBasis: 'Limanlar Yasası & Sivil Havacılık / İHA Tüzüğü',
  },
  {
    id: 'ulastirma-trafik',
    ministry: 'Bayındırlık ve Ulaştırma Bakanlığı',
    department: 'Trafik Dairesi & Motorlu Araçlar Mukayyitliği',
    ministryGroup: 'Bayındırlık ve Ulaştırma',
    stage: 'Muafiyet & Teşvik',
    relationToCustoms:
      'Gümrük Dairesinin düzenlediği Araç Gümrük Şahadetnamesi ve FİF/GTSF/KDV tahsilat makbuzlarını doğrular; Ticaret Dairesi iznine paralel olarak sağ direksiyon, yaş sınırı (5 yaş), şasi/motor numarası ve emisyon muayenesi yapılmadan araca plaka/kayıt vermez.',
    permitTypes: ['Araç Teknik Muayene & Tip Uygunluk', 'Gümrük Şahadetnamesi Tescil Eşleşmesi'],
    regulatedProducts: 'Binek otomobiller, elektrikli/hibrit araçlar, otobüs, kamyonet, çekici ve motosikletler (Fasıl 87)',
    chapters: ['87'],
    legalBasis: 'Motorlu Araçlar ve Yol Trafiği Yasası (21/1974)',
  },
  {
    id: 'cevre-koruma',
    ministry: 'Turizm, Kültür, Gençlik ve Çevre Bakanlığı',
    department: 'Çevre Koruma Dairesi',
    ministryGroup: 'Turizm, Kültür ve Çevre',
    stage: 'Beyanname Öncesi Ön İzin',
    relationToCustoms:
      'Ozon tabakasını incelten soğutucu gazlar (R410A/R32 vb.), tehlikeli atıklar, atık piller ve tek kullanımlık plastik yasaklarında Gümrük Dairesine izin/yasak listesi bildirir. Hurda ve kullanılmış lastik gibi çevre riskli ürünlerin girişini engeller.',
    permitTypes: ['Ozon / F-Gaz İthalat İzni', 'Tehlikeli Kimyasal & Atık Muafiyet Onayı'],
    regulatedProducts: 'Klima ve soğutucular (8415), soğutucu gazlar, akü ve lityum piller (8507), plastik poşet/ambalaj (3923), çıkma/kullanılmış lastikler (4012 - Yasaklı)',
    chapters: ['28', '29', '38', '39', '40', '84', '85'],
    legalBasis: 'Çevre Yasası (18/2012) & Tek Kullanımlık Plastik Tüzüğü',
  },
  {
    id: 'cevre-eski-eserler',
    ministry: 'Turizm, Kültür, Gençlik ve Çevre Bakanlığı',
    department: 'Eski Eserler ve Müzeler Dairesi',
    ministryGroup: 'Turizm, Kültür ve Çevre',
    stage: 'Gümrük / Liman Muayenesi',
    relationToCustoms:
      'İthal veya özellikle ihraç edilmek istenen antika, tablo, sikke ve kültür varlıklarını gümrük muayenesinde inceler; tarihi eser niteliği taşıyanların yurt dışına çıkarılmasını yasaklar veya izin belgesi düzenler.',
    permitTypes: ['Eski Eser Ekspertiz & İthal/İhraç İzin Belgesi'],
    regulatedProducts: 'Antikalar, koleksiyon eserleri, tablolar, tarihi sikkeler ve arkeolojik objeler (Fasıl 97)',
    chapters: ['97'],
    legalBasis: 'Eski Eserler Yasası (60/1994)',
  },
  {
    id: 'brtk-bandrol',
    ministry: 'Özerk Kamu Kurumu / Maliye Koordinasyonu',
    department: 'Bayrak Radyo Televizyon Kurumu (BRTK) — 51/2026 Bandrol',
    ministryGroup: 'Diğer Bakanlık & Özerk Kurumlar',
    stage: 'Gümrük Merkez & Tahakkuk',
    relationToCustoms:
      '51/2026 Sayılı Yasa kapsamında Gümrük Dairesi, yayın alıcısı veya medya özelliği taşıyan elektronik cihazlar, cep telefonları, bilgisayarlar, e-sigaralar ile motorlu araç ve teknelerden CIF kıymet üzerinden %0,3 – %3 arası BRTK Bandrolü tahakkuk ettirip tahsil eder; bandrolsüz ürün çekimi yapılmaz.',
    permitTypes: ['51/2026 BRTK Bandrol Tahakkuk & Tahsilat Onayı'],
    regulatedProducts: 'E-sigara (%3), bilgisayar/telefon/modem/TV/radyo (%1), motorlu kara ve deniz taşıtları (%0,3), alkol & tütün bandrolleri',
    chapters: ['22', '24', '84', '85', '87', '89'],
    legalBasis: '51/2026 Sayılı BRTK Bandrol Yasası & Tütün/Alkol Bandrol Mevzuatı',
  },
  {
    id: 'basbakanlik-dpo',
    ministry: 'Başbakanlık',
    department: 'Devlet Planlama Örgütü (DPÖ) — Yatırım Teşvik Birimi',
    ministryGroup: 'Diğer Bakanlık & Özerk Kurumlar',
    stage: 'Muafiyet & Teşvik',
    relationToCustoms:
      '47/2000 Sayılı Teşvik Yasası uyarınca turizm, sanayi, eğitim, sağlık ve enerji yatırımları için Yatırım Teşvik Belgesi ve onaylı Global Makine-Teçhizat Listesi düzenler. Gümrük Dairesi Md. 14(1)(b) KDV (%0), GV (%0), FİF (%0) ve Stopaj (%0) muafiyetlerini bu belgeye istinaden uygular.',
    permitTypes: ['Yatırım Teşvik Belgesi', 'Onaylı Global Makine & Teçhizat İthalat Listesi'],
    regulatedProducts: 'Otel, fabrika, hastane, üniversite ve GES enerji santrali yatırım makine ve donanımları',
    chapters: ['73', '84', '85', '90', '94'],
    legalBasis: 'Teşvik Yasası (47/2000) & 47/1992 KDV Yasası Md. 14(1)(b)',
  },
  {
    id: 'ekonomi-serbest-liman',
    ministry: 'Ekonomi ve Enerji Bakanlığı',
    department: 'Gazimağusa Serbest Liman ve Bölge Müdürlüğü',
    ministryGroup: 'Ekonomi ve Enerji',
    stage: 'Muafiyet & Teşvik',
    relationToCustoms:
      'Gazimağusa Serbest Liman ve Bölge sahasına giren veya buradan transit/re-eksport edilen eşyalarda Gümrük Dairesi ile saha içi antrepo, stok takibi ve Md. 14(1)(d) KDV/FİF/Stopaj istisnası işlemlerini yürütür. Serbest bölgeden KKTC iç piyasasına çıkarılan mallar Gümrük Dairesince ithalat vergisine tabi tutulur.',
    permitTypes: ['Serbest Liman Faaliyet Ruhsatı', 'Serbest Bölge Giriş / Transit İşlem Formu'],
    regulatedProducts: 'Serbest bölge antrepo stokları, transit yükler, dahilde işleme ve re-eksport eşyaları',
    chapters: ['39', '72', '84', '85', '87', '99'],
    legalBasis: 'Serbest Liman ve Bölge Yasası (26/1983) & 47/1992 KDV Md. 14(1)(d)',
  },
  {
    id: 'ekonomi-olcu-tarti',
    ministry: 'Ekonomi ve Enerji Bakanlığı',
    department: 'Ölçü ve Tartı Aletleri / Tüketici & Piyasa Denetimi Birimi',
    ministryGroup: 'Ekonomi ve Enerji',
    stage: 'Gümrük / Liman Muayenesi',
    relationToCustoms:
      'Ticari alım-satımda kullanılacak baskül, terazi, kantar, akaryakıt pompa sayacı ve ölçüm cihazlarının metroloji/kalibrasyon tip onaylarını ve CE/garanti şartlarını Gümrük Dairesi ve iç piyasa gözetimi aşamasında denetler.',
    permitTypes: ['Ölçü ve Tartı Aletleri Tip Onayı & İlk Damga İzni', 'CE / Piyasa Gözetimi Uygunluğu'],
    regulatedProducts: 'Elektronik teraziler, kamyon kantarları (8423), akaryakıt/su/elektrik sayaçları (9028), ölçüm cihazları',
    chapters: ['84', '85', '90'],
    legalBasis: 'Ölçüler ve Tartılar Yasası & Tüketicinin Korunması Yasası',
  },
  {
    id: 'saglik-devlet-lab',
    ministry: 'Sağlık Bakanlığı',
    department: 'Devlet Laboratuvarı Dairesi',
    ministryGroup: 'Sağlık',
    stage: 'Gümrük / Liman Muayenesi',
    relationToCustoms:
      'Temel Sağlık, Tarım ve Veteriner Dairelerinin gümrük kapılarından aldığı gıda, taze sebze-meyve (pestisit kalıntısı), içme suyu, alkollü içki, kozmetik, deterjan ve oyuncak numunelerini kimyasal ve mikrobiyolojik analize tabi tutar. Analiz raporu olumsuz çıkarsa Gümrük Dairesi malın girişini reddeder.',
    permitTypes: ['Resmi Gıda / Pestisit / Mikrobiyoloji Analiz Raporu', 'Alkol & Kozmetik İçerik Testi'],
    regulatedProducts: 'Taze meyve-sebze, süt/et ürünleri, içecekler, alkollü içkiler, gıda takviyeleri, kozmetik, oyuncaklar',
    chapters: ['02', '04', '07', '08', '16', '19', '20', '21', '22', '33', '34', '95'],
    legalBasis: 'Devlet Laboratuvarı Mevzuatı, Gıda Yasası & Bitki Koruma Yasası',
  },
  {
    id: 'tarim-hayvancilik',
    ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
    department: 'Hayvancılık Dairesi & Süt Endüstrisi Kurumu (SÜTEK)',
    ministryGroup: 'Tarım ve Doğal Kaynaklar',
    stage: 'Beyanname Öncesi Ön İzin',
    relationToCustoms:
      'Damızlık hayvan ithalatı teknik uygunluğu, süt tozu ve endüstriyel süt ürünleri kotaları ile yerli süt üreticisinin (hellim/peynir) korunmasına yönelik FİF/kota görüşlerini Veteriner Dairesi, Ticaret Dairesi ve Gümrük Dairesine bildirir.',
    permitTypes: ['Damızlık Hayvan Teknik Uygunluk Belgesi', 'Süt / Süt Tozu Kota & FİF Görüşü'],
    regulatedProducts: 'Damızlık sığır/koyun/keçi, süt tozu, krema, tereyağı, peynir ve karma yemler',
    chapters: ['01', '04', '23'],
    legalBasis: 'Hayvancılık Islahı & Süt Endüstrisi Kurumu (SÜTEK) Yasası',
  },
  {
    id: 'calisma-is-guvenligi',
    ministry: 'Çalışma ve Sosyal Güvenlik Bakanlığı',
    department: 'Çalışma Dairesi (İş Sağlığı, Güvenliği & Kaldırma/Basınçlı Ekipman)',
    ministryGroup: 'Diğer Bakanlık & Özerk Kurumlar',
    stage: 'Gümrük / Liman Muayenesi',
    relationToCustoms:
      'Vinç, forklift, asansör, buhar kazanı, kompresör, basınçlı gaz tüpü ve kişisel koruyucu donanımların (KKD) AB CE iş güvenliği standartlarına uygunluğunu denetler; ayrıca yabancı çalışanların zati eşya muafiyetinde çalışma izni statüsünü doğrular.',
    permitTypes: ['İş Ekipmanı CE & Basınçlı Kap Uygunluk Beyanı', 'Çalışma İzni / Zati Eşya Teyidi'],
    regulatedProducts: 'Buhar kazanları (8402), forkliftler ve vinçler (8425–8428), basınçlı kaplar (7311), asansörler, iş güvenliği KKD',
    chapters: ['39', '64', '73', '84', '90'],
    legalBasis: 'İş Sağlığı ve Güvenliği Yasası (35/2008) & Yabancıların Çalışma İzinleri Yasası',
  },
  {
    id: 'egitim-bakanligi',
    ministry: 'Milli Eğitim Bakanlığı',
    department: 'Yükseköğrenim, Dış İlişkiler & Basılı Eğitim Materyalleri Birimi',
    ministryGroup: 'Diğer Bakanlık & Özerk Kurumlar',
    stage: 'Muafiyet & Teşvik',
    relationToCustoms:
      'Üniversiteler, okullar ve kütüphaneler adına ithal edilen basılı kitap/ders materyalleri (`4901`) ile eğitim/araştırma laboratuvar cihazlarının %0 KDV ve Gümrük Resmi muafiyet uygunluk yazılarını Maliye/Gümrük Dairesine iletir.',
    permitTypes: ['Eğitim Kurumu Bağış / Laboratuvar Muafiyet Yazısı', 'Kitap & Ders Yayını Onayı'],
    regulatedProducts: 'Basılı kitaplar, ders kitapları, bilimsel dergiler (Fasıl 49), üniversite laboratuvar cihazları',
    chapters: ['49', '90', '99'],
    legalBasis: 'Milli Eğitim Yasası & 47/1992 KDV Yasası Ek Muafiyetler',
  },
  {
    id: 'disisleri-protokol',
    ministry: 'Dışişleri Bakanlığı',
    department: 'Protokol Dairesi (Diplomatik & Konsolosluk Muafiyetleri)',
    ministryGroup: 'Diğer Bakanlık & Özerk Kurumlar',
    stage: 'Muafiyet & Teşvik',
    relationToCustoms:
      'KKTC nezdindeki büyükelçilik, konsolosluk, BM/AB misyonları ve yabancı temsilcilik personelinin resmi veya zati araç ve eşya ithalatlarında Diplomatik Takrir düzenler. Gümrük Dairesi bu takrire dayanarak GV, FİF, GTSF, Stopaj ve Md. 14(1)(c) KDV muafiyeti uygular.',
    permitTypes: ['Diplomatik Muafiyet Takriri', 'Konsolosluk Araç / Eşya Gümrük Muafiyet Belgesi'],
    regulatedProducts: 'Diplomatik misyon araçları, resmi temsilcilik donanımları ve diplomatik zati eşyalar',
    chapters: ['87', '94', '99'],
    legalBasis: 'Viyana Diplomatik İlişkiler Sözleşmesi & Fasıl 313 / 47/1992 KDV Md. 14(1)(c)',
  },
  {
    id: 'icisleri-muhaceret',
    ministry: 'İçişleri Bakanlığı',
    department: 'Nüfus ve Muhaceret Dairesi & Kaymakamlıklar',
    ministryGroup: 'İçişleri',
    stage: 'Muafiyet & Teşvik',
    relationToCustoms:
      'Yurt dışından KKTC’ye kesin dönüş veya daimi ikametgah nakli yapan kişilerin kullanılmış ev eşyası ve şahsi araçlarında Fasıl 313 Zati Eşya Muafiyeti verilebilmesi için yurt dışı ikamet süresi ve giriş-çıkış / muhaceret kayıtlarını Gümrük Dairesine teyit eder.',
    permitTypes: ['Muhaceret Giriş-Çıkış Dökümü', 'İkametgah Nakli / Kesin Dönüş Onayı'],
    regulatedProducts: 'İkametgah nakli kullanılmış ev eşyası, şahsi araçlar ve yerleşimci zati eşyası (Fasıl 99)',
    chapters: ['87', '94', '99'],
    legalBasis: 'Fasıl 313 Gümrük Muafiyet Tüzüğü & Muhaceret Yasası',
  },
  {
    id: 'ulastirma-posta',
    ministry: 'Bayındırlık ve Ulaştırma Bakanlığı',
    department: 'Posta Dairesi (Posta Gümrüğü & Kargo Koordinasyonu)',
    ministryGroup: 'Bayındırlık ve Ulaştırma',
    stage: 'Gümrük / Liman Muayenesi',
    relationToCustoms:
      'Yurt dışından posta, EMS ve uluslararası hızlı kargo yoluyla gelen e-ticaret ve bireysel paketlerin Gümrük Dairesi Posta Gümrük Şubesi nezdinde açılımını, kıymet tespitini ve vergi/KDV/BTHK/Sağlık yönlendirmesini yürütür.',
    permitTypes: ['Posta Gümrük Beyanı / Kıymet Faturası', 'Kargo Muafiyet & E-Ticaret Tahakkuk Fişi'],
    regulatedProducts: 'Posta ve kargo paketleri, e-ticaret siparişleri, bireysel kitap/elektronik gönderileri',
    chapters: ['49', '61', '62', '64', '85', '95', '99'],
    legalBasis: 'Posta Dairesi Yasası & Fasıl 313 Posta Gümrük Tüzüğü',
  },
  {
    id: 'maliye-hazine',
    ministry: 'Maliye Bakanlığı',
    department: 'Hazine ve Muhasebe Dairesi & Vergi Teminat Birimi',
    ministryGroup: 'Maliye',
    stage: 'Muafiyet & Teşvik',
    relationToCustoms:
      'Antrepo, geçici ithalat, dahilde işleme ve kamu ihalelerine bağlı ithalatlarda Gümrük Dairesine sunulan banka teminat mektuplarını, nakit emanetleri ve kamu/engelli/sağlık kurulu Bakanlar Kurulu gümrük muafiyet kararnamelerini koordine eder.',
    permitTypes: ['Gümrük Banka Teminat Mektubu Onayı', 'Bakanlar Kurulu Muafiyet Tebliği'],
    regulatedProducts: 'Geçici ithalat teminatlı makineler, kamu ihale malları, engelli ve sağlık bağış ithalatları',
    chapters: ['84', '85', '87', '90', '99'],
    legalBasis: 'Fasıl 313 Gümrük Yasası & Kamu İhale / Maliye Mevzuatı',
  },
  {
    id: 'odalar-ktto-ktso',
    ministry: 'Özerk Meslek Kuruluşları',
    department: 'Kıbrıs Türk Ticaret Odası (KTTO) & Kıbrıs Türk Sanayi Odası (KTSO)',
    ministryGroup: 'Diğer Bakanlık & Özerk Kurumlar',
    stage: 'Beyanname Öncesi Ön İzin',
    relationToCustoms:
      'Ticaret Dairesi İthalatçı Kayıt Belgesi için zorunlu olan Oda Sicil/Faaliyet Belgesini düzenler; ihracat ve re-eksport işlemlerinde Menşe Şahadetnamesi ve dolaşım belgelerini onaylar; ayrıca yerli üretim kapasitesi ve tarife koruma konularında Gümrük/Ekonomi Bakanlığına teknik görüş sunar.',
    permitTypes: ['KTTO / KTSO Üyelik & Faaliyet Belgesi', 'İhracat Menşe Şahadetnamesi & Tasdik'],
    regulatedProducts: 'Tüm ticari ithalatçı firmalar, yerli sanayi tesisleri ve KKTC çıkışlı ihraç malları',
    chapters: ['02', '04', '20', '22', '39', '61', '73', '84', '94'],
    legalBasis: 'KTTO Kuruluş Yasası & KTSO Yasası',
  },
];

export const KKTC_PRODUCT_PERMIT_RULES: KktcProductPermitRule[] = [
  {
    id: 'perm-vehicles',
    productGroup: 'Motorlu Kara Taşıtları (Binek Otomobil, SUV, Kamyonet, Motosiklet)',
    gtipRange: '8702 – 8705 · 8711',
    searchQuery: '8703',
    regimeStatus: 'Ön İzin Zorunlu',
    primaryAuthority: 'Ekonomi ve Enerji Bakanlığı · Ticaret Dairesi',
    secondaryAuthorities: [
      'Bayındırlık ve Ulaştırma Bakanlığı · Trafik Dairesi',
      'Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi (FİF/GTSF/Rıhtım %4,5)',
      'BRTK (%0,3 Bandrol)',
    ],
    requiredDocuments: [
      'Ticaret Dairesi Araç İthal İzni (yükleme öncesi)',
      'Sağ Direksiyon ve 5 Yaş Sınırı Uygunluğu (üretim yılından itibaren)',
      'EUR.1 / TC Menşe Şahadetnamesi (varsa GV muafiyeti için)',
      'Araç Faturası / Kayıt (Logbook) Belgesi',
    ],
    tradeRegimeNote:
      'KKTCde sol direksiyonlu araç ithalatı özel Bakanlar Kurulu istisnası dışında yasaktır; 5 yaşından büyük binek araç ithal edilemez.',
  },
  {
    id: 'perm-meat-dairy',
    productGroup: 'Kırmızı Et, Kanatlı Eti, Süt, Peynir, Tereyağı, Yumurta ve Bal',
    gtipRange: '0201 – 0207 · 0401 – 0409',
    searchQuery: '0406',
    regimeStatus: 'Kota / Mevsimsel Yasak',
    primaryAuthority: 'Tarım ve Doğal Kaynaklar Bakanlığı · Veteriner Dairesi',
    secondaryAuthorities: [
      'Ekonomi ve Enerji Bakanlığı · Ticaret Dairesi (Yerli Üretim Koruması)',
      'Sağlık Bakanlığı · Temel Sağlık Hizmetleri Dairesi',
    ],
    requiredDocuments: [
      'Veteriner Dairesi İthal Ön İzni',
      'Menşe Ülke Resmi Veteriner Sağlık Sertifikası',
      'Ticaret Dairesi Kota / İthal İzni (yerli hayvancılık koruması)',
      'Soğuk Zincir Isı Kayıtları',
    ],
    tradeRegimeNote:
      'Yerli üreticinin (hellim, süt, et, piliç, yumurta) korunması amacıyla yüksek FİF (%15–%35) ve dönemsel ithalat kısıtlamaları uygulanır.',
  },
  {
    id: 'perm-fresh-produce',
    productGroup: 'Taze Meyve ve Sebzeler (Narenciye, Patates, Domates, Muz vb.)',
    gtipRange: '0701 – 0814',
    searchQuery: '0805',
    regimeStatus: 'Kota / Mevsimsel Yasak',
    primaryAuthority: 'Tarım ve Doğal Kaynaklar Bakanlığı · Tarım Dairesi (Zirai Karantina)',
    secondaryAuthorities: [
      'Ekonomi ve Enerji Bakanlığı · Ticaret Dairesi',
      'Sağlık Bakanlığı · Devlet Laboratuvarı (Pestisit Kalıntı Analizi)',
    ],
    requiredDocuments: [
      'Tarım Dairesi Zirai Karantina İthal Ön İzni',
      'Bitki Sağlığı Sertifikası (Phytosanitary Certificate)',
      'Ticaret Dairesi Mevsimsel İthal İzni',
    ],
    tradeRegimeNote:
      'Yerli patates ve narenciye (Güzelyurt/Lefke) hasat dönemlerinde ilgili ürünlerin ithalatı tamamen durdurulabilir veya sıkı kotaya alınır.',
  },
  {
    id: 'perm-grains',
    productGroup: 'Buğday, Arpa, Mısır, Un ve Hayvan Yemleri',
    gtipRange: '1001 – 1109 · 2309',
    searchQuery: '1001',
    regimeStatus: 'Kota / Mevsimsel Yasak',
    primaryAuthority: 'Tarım ve Doğal Kaynaklar Bakanlığı · Toprak Ürünleri Kurumu (TÜK)',
    secondaryAuthorities: [
      'Tarım Dairesi (GDO & Karantina)',
      'Veteriner Dairesi (Hayvansal protein içeren yemlerde)',
    ],
    requiredDocuments: [
      'TÜK Hububat İthalat İzin Belgesi',
      'Bitki Sağlığı ve GDO-Free Analiz Sertifikası',
      'Ticaret Dairesi Un / Yem İthal İzni',
    ],
    tradeRegimeNote:
      'Dökme tahıl alım-satımı TÜK koordinasyonundadır; un ve makarnada yerli değirmenleri korumak için %12–%15 FİF alınır.',
  },
  {
    id: 'perm-plants-agri',
    productGroup: 'Canlı Fidan, Tohum, Kesme Çiçek, Gübre ve Zirai İlaçlar',
    gtipRange: '0601 – 0604 · 1209 · 3101 – 3105 · 3808',
    searchQuery: '3808',
    regimeStatus: 'Ön İzin Zorunlu',
    primaryAuthority: 'Tarım ve Doğal Kaynaklar Bakanlığı · Tarım Dairesi',
    secondaryAuthorities: ['Çevre Koruma Dairesi (Kimyasal & pestisit ambalajı)'],
    requiredDocuments: [
      'Tarım Dairesi Zirai Mücadele İlacı / Gübre Ruhsatı',
      'Sertifikalı Tohumluk & GDOsuzdur Belgesi',
      'Liman Zirai Karantina Muayene Tutanağı',
    ],
    tradeRegimeNote:
      'Ruhsatsız zirai ilaç (pestisit) ve topraksız/topraklı canlı bitki girişine kesinlikle izin verilmez; limanda karantina muayenesi şarttır.',
  },
  {
    id: 'perm-pharma',
    productGroup: 'Beşeri İlaçlar, Aşılar, Tıbbi Cihazlar ve Teşhis Kitleri',
    gtipRange: '3001 – 3006 · 3822 · 9018 – 9022',
    searchQuery: '3004',
    regimeStatus: 'Lisans & Ruhsat Tabi',
    primaryAuthority: 'Sağlık Bakanlığı · İlaç ve Eczacılık Dairesi',
    secondaryAuthorities: ['Sağlık Bakanlığı · Yataklı Tedavi / Tıbbi Cihaz Birimi'],
    requiredDocuments: [
      'Sağlık Bakanlığı İlaç Kayıt & İthalat Ön İzni',
      'GMP / Analiz Sertifikası ve Türkçe Prospektüs',
      'İndirimli %0–%5 KDV Muafiyet/Uygunluk Onayı',
    ],
    tradeRegimeNote:
      'İlaç ve ruhsatlı tıbbi müstahzarlarda Gümrük Resmi, FİF ve Rıhtım Resmi %0 uygulanır; ancak Sağlık Bakanlığı ön izni olmadan çekilemez.',
  },
  {
    id: 'perm-food-cosmetics',
    productGroup: 'İşlenmiş Gıdalar, Gıda Takviyeleri, İçecekler ve Kozmetik Ürünler',
    gtipRange: '1601 – 2202 · 3303 – 3307',
    searchQuery: '2106',
    regimeStatus: 'Standart & Belge Kontrolü',
    primaryAuthority: 'Sağlık Bakanlığı · Temel Sağlık Hizmetleri Dairesi',
    secondaryAuthorities: [
      'Ekonomi ve Enerji Bakanlığı · Ticaret Dairesi (İthalatçı Kaydı)',
      'Devlet Laboratuvarı (Numune Analizi)',
    ],
    requiredDocuments: [
      'Sağlık Bakanlığı Gıda / Kozmetik İthalat İzni',
      'Üretici Analiz Sertifikası ve Türkçe/İngilizce Etiket',
      'Gıda Takviyelerinde İçerik / Etken Madde Beyanı',
    ],
    tradeRegimeNote:
      'İlk kez ithal edilen veya risk grubundaki gıda/takviye/kozmetik partilerinden gümrükte numune alınarak analiz sonucu beklenir.',
  },
  {
    id: 'perm-alcohol-tobacco',
    productGroup: 'Alkollü İçkiler, Tütün Mamulleri ve Elektronik Sigara / E-Likit',
    gtipRange: '2203 – 2208 · 2401 – 2404 · 8543.40',
    searchQuery: '2402',
    regimeStatus: 'Lisans & Ruhsat Tabi',
    primaryAuthority: 'Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi & Sağlık Bakanlığı',
    secondaryAuthorities: [
      'BRTK (51/2026 E-Sigara %3 / Tütün-Alkol %1 Bandrol)',
      'Ekonomi ve Enerji Bakanlığı · Ticaret Dairesi',
    ],
    requiredDocuments: [
      'Alkollü İçki / Tütün İthalatçı Yetki Belgesi',
      'KKTC Bandrol Talebi ve Tahakkuku',
      'Sağlık Bakanlığı Etiket / Nikotin / Alkol Analiz Onayı',
    ],
    tradeRegimeNote:
      'En yüksek FİF (%30–%60) ve GTSF (%12–%35) + %20 KDV oranlarına tabidir; bandrolsüz ürünlerin piyasaya arzı yasaktır.',
  },
  {
    id: 'perm-telecom',
    productGroup: 'Cep Telefonu, Tablet, Modem, Router ve Kablosuz Cihazlar',
    gtipRange: '8471 · 8517 · 8525 – 8528',
    searchQuery: '8517',
    regimeStatus: 'Tip Onayı & Bandrol',
    primaryAuthority: 'Bayındırlık ve Ulaştırma Bakanlığı · BTHK (MCKS & Tip Onayı)',
    secondaryAuthorities: [
      'BRTK (51/2026 %1 Bandrol Tahakkuku)',
      'Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi',
    ],
    requiredDocuments: [
      'BTHK Tip Onayı / CE-ETSI Frekans Uygunluk Beyanı',
      'MCKS IMEI Toplu Bildirim Kaydı (cep telefonları için)',
      '%1 BRTK Bandrol Makbuzu',
    ],
    tradeRegimeNote:
      'MCKS kaydı yapılmayan cep telefonları KKTC GSM operatörlerinden sinyal alamaz; bilgisayar ve ağ cihazlarında KDV %10 uygulanır.',
  },
  {
    id: 'perm-fuel',
    productGroup: 'Akaryakıt, Motorin, Benzin, LPG ve Madeni Yağlar',
    gtipRange: '2710 · 2711',
    searchQuery: '2710',
    regimeStatus: 'Lisans & Ruhsat Tabi',
    primaryAuthority: 'Ekonomi ve Enerji Bakanlığı · Enerji & Akaryakıt Birimi',
    secondaryAuthorities: ['Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi (FİF & GTSF)'],
    requiredDocuments: [
      'Akaryakıt İthalat ve Depolama Lisansı',
      'Kalite / Oktan / Kükürt Spesifikasyon Raporu',
      'Bakanlar Kurulu Güncel FİF Tarife Beyanı',
    ],
    tradeRegimeNote:
      'Akaryakıt ithalatı sadece lisanslı dağıtım şirketlerince yapılabilir; FİF oranları Bakanlar Kurulu kararlarıyla güncellenir.',
  },
  {
    id: 'perm-hvac-env',
    productGroup: 'Klimalar, Soğutucu Gazlar, Lityum/Kurşun Aküler ve Plastik Ambalajlar',
    gtipRange: '3923 · 8415 · 8507 · 4012',
    searchQuery: '8415',
    regimeStatus: 'Ön İzin Zorunlu',
    primaryAuthority: 'Turizm, Kültür ve Çevre Bakanlığı · Çevre Koruma Dairesi',
    secondaryAuthorities: ['Ekonomi ve Enerji Bakanlığı · Ticaret Dairesi'],
    requiredDocuments: [
      'Çevre Koruma Dairesi F-Gaz / Soğutucu Uygunluk İzni',
      'Akülerde UN 38.3 / MSDS Güvenlik Veri Formu',
      'Tek Kullanımlık Plastik Kısıtlama Uygunluğu',
    ],
    tradeRegimeNote:
      'Çıkma/kullanılmış otomobil lastiği (4012) ile ozon tüketen yasaklı gazların ve atıkların ithalatı KKTCde yasaktır.',
  },
  {
    id: 'perm-arms',
    productGroup: 'Av Tüfekleri, Silahlar, Mühimmat, Barut ve Havai Fişekler',
    gtipRange: '3601 – 3604 · 9301 – 9307',
    searchQuery: '9303',
    regimeStatus: 'Yasaklı / Özel İzin',
    primaryAuthority: 'İçişleri Bakanlığı · Polis Genel Müdürlüğü (PGM) & Bakanlar Kurulu',
    secondaryAuthorities: ['Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi'],
    requiredDocuments: [
      'Bakanlar Kurulu / PGM İthalat Ön İzni',
      'Polis Silah & Patlayıcı Şubesi Kayıt ve Depo Onayı',
    ],
    tradeRegimeNote:
      'Özel izin olmadan silah, mermi ve piroteknik madde ithalatı kesinlikle yasaktır; tespit halinde gümrük ve polis tarafından el konulur.',
  },
  {
    id: 'perm-drones-marine',
    productGroup: 'Dronelar (İHA), Hava Taşıtları, Yatlar ve Gezinti Tekneleri',
    gtipRange: '8806 – 8807 · 8903',
    searchQuery: '8903',
    regimeStatus: 'Ön İzin Zorunlu',
    primaryAuthority: 'Bayındırlık ve Ulaştırma Bakanlığı · Sivil Havacılık / Limanlar Dairesi',
    secondaryAuthorities: [
      'BTHK (Drone kumanda frekans onayı)',
      'BRTK (%0,3 Tekne Bandrolü)',
    ],
    requiredDocuments: [
      'Sivil Havacılık İHA / Drone İthalat Ön İzni',
      'Limanlar Dairesi Tekne Tescil & CE Uygunluk Belgesi',
      'Rıhtım %4,5 ve GTSF %15 Tahakkuk Makbuzu',
    ],
    tradeRegimeNote:
      'Kameralı/yüksek menzilli dronelar için Sivil Havacılık izni ve BTHK frekans kontrolü gümrük çekiminde aranır.',
  },
  {
    id: 'perm-furniture-const',
    productGroup: 'Mobilya, Alüminyum Doğrama Profil, İnşaat Demiri, Çimento ve Mermer',
    gtipRange: '2515 · 2523 · 7213 – 7214 · 7604 · 9401 – 9404',
    searchQuery: '9403',
    regimeStatus: 'Ön İzin Zorunlu',
    primaryAuthority: 'Ekonomi ve Enerji Bakanlığı · Ticaret Dairesi (Yerli Sanayi Koruması)',
    secondaryAuthorities: [
      'Ticaret & Sanayi Odası Standart Kontrolü',
      'Maliye Bakanlığı · Gümrük Dairesi (Yerli Koruma FİF %10–%20)',
    ],
    requiredDocuments: [
      'Ticaret Dairesi İthalatçı Belgesi',
      'Yapı Malzemesi Kalite Sertifikası (TS / EN 10204)',
      'Menşe Şahadetnamesi / EUR.1',
    ],
    tradeRegimeNote:
      'KKTC yerli marangozluk, alüminyum ekstrüzyon ve yapı sanayisini korumak için bu ürünlerde tüm menşelerden %10–%20 FİF alınır.',
  },
  {
    id: 'perm-industrial-incentive',
    productGroup: 'Üretim Makineleri, CNC Tezgahları, Güneş Panelleri ve Otel Teçhizatı',
    gtipRange: '8413 – 8486 · 8501 – 8504 · 8541',
    searchQuery: '8458',
    regimeStatus: 'Standart & Belge Kontrolü',
    primaryAuthority: 'Ekonomi ve Enerji Bakanlığı · Sanayi Dairesi / Yatırım Teşvik Birimi',
    secondaryAuthorities: [
      'Çalışma Dairesi (CE / İş Güvenliği)',
      'YEK / KIB-TEK (GES sistemleri)',
    ],
    requiredDocuments: [
      'Yatırım Teşvik Belgesi veya Sanayi Sicil Belgesi',
      'Gümrük Muafiyet / İndirimli %5 KDV Yazısı',
      'CE Uygunluk Beyanı (Kullanılmış makinelerde Ticaret Dairesi izni)',
    ],
    tradeRegimeNote:
      'Sıfır sanayi ve GES makineleri teşvik kapsamında GV ve KDV muafiyeti alabilir; ikinci el/kullanılmış makineler ön izne tabidir.',
  },
  {
    id: 'perm-antiques',
    productGroup: 'Antikalar, Sanat Eserleri ve Koleksiyon Eşyaları',
    gtipRange: '9701 – 9706',
    searchQuery: '9706',
    regimeStatus: 'Ön İzin Zorunlu',
    primaryAuthority: 'Turizm, Kültür ve Çevre Bakanlığı · Eski Eserler ve Müzeler Dairesi',
    secondaryAuthorities: ['Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi'],
    requiredDocuments: [
      'Eski Eserler Dairesi Ekspertiz Raporu',
      'Kültür Varlığı İthalat / İhracat Uygunluk İzni',
    ],
    tradeRegimeNote:
      'Özellikle KKTC çıkışlı (ihracat) tarihi ve arkeolojik değeri haiz eserlerin yurt dışına çıkarılması kesinlikle yasaktır.',
  },
  {
    id: 'perm-posta-kargo',
    productGroup: 'E-Ticaret, Hızlı Kargo ve Posta Yoluyla Gelen Bireysel Paketler',
    gtipRange: 'Fasıl 49 · 61–64 · 85 · 95 · 99',
    searchQuery: '8517',
    regimeStatus: 'Standart & Belge Kontrolü',
    primaryAuthority: 'Bayındırlık ve Ulaştırma Bakanlığı · Posta Dairesi (Posta Gümrüğü)',
    secondaryAuthorities: [
      'Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi (Posta Şubesi)',
      'BTHK (Cep telefonu/telsiz çıkarsa)',
      'Sağlık Bakanlığı (Takviye/kozmetik çıkarsa)',
    ],
    requiredDocuments: [
      'Sipariş Faturası / Ödeme Dekontu (CIF tespiti için)',
      'Kimlik / Pasaport (Zati muafiyet kontrolü)',
    ],
    tradeRegimeNote:
      'Ticari miktar veya nitelik arz eden posta/kargo paketlerinde ithalatçı belgesi ve normal gümrük beyannamesi istenir; cep telefonları şahsi kullanımda da BTHK MCKS kaydına tabidir.',
  },
  {
    id: 'perm-lifting-pressure',
    productGroup: 'Vinçler, Forkliftler, Asansörler, Buhar Kazanları ve Basınçlı Kaplar',
    gtipRange: '7311 · 8402 – 8404 · 8425 – 8428',
    searchQuery: '8427',
    regimeStatus: 'Standart & Belge Kontrolü',
    primaryAuthority: 'Çalışma ve Sosyal Güvenlik Bakanlığı · Çalışma Dairesi (İş Güvenliği)',
    secondaryAuthorities: [
      'Ekonomi ve Enerji Bakanlığı · Sanayi Dairesi (47/2000 Teşvik)',
      'Ticaret Dairesi (Kullanılmış iş makinesi ise ön izin)',
    ],
    requiredDocuments: [
      'AB CE Uygunluk Beyanı ve Periyodik Test Sertifikası',
      'Basınçlı Kaplarda Hidrostatik Test / Üretici Sertifikası',
      'Kullanılmış İthalatta Ticaret Dairesi Ön İzni',
    ],
    tradeRegimeNote:
      'Kaldırma araçları ve basınçlı ekipmanların KKTC iş yerlerinde kullanılabilmesi için Çalışma Dairesi iş güvenliği ve CE kriterlerini karşılaması zorunludur.',
  },
  {
    id: 'perm-metrology',
    productGroup: 'Teraziler, Basküller, Kantarlar ve Akaryakıt/Su/Elektrik Sayaçları',
    gtipRange: '8423 · 9028 · 9031',
    searchQuery: '8423',
    regimeStatus: 'Tip Onayı & Bandrol',
    primaryAuthority: 'Ekonomi ve Enerji Bakanlığı · Ölçü ve Tartı Aletleri Birimi',
    secondaryAuthorities: ['Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi'],
    requiredDocuments: [
      'MID / OIML Tip Onay Sertifikası',
      'Kalibrasyon ve İlk Damga Uygunluk Başvurusu',
    ],
    tradeRegimeNote:
      'Ticari alım-satımda kullanılan ölçü ve tartı aletleri piyasaya sunulmadan önce ölçü-tartı müfettişlerince damgalanmak zorundadır.',
  },
  {
    id: 'perm-books-edu',
    productGroup: 'Basılı Kitaplar, Ders Materyalleri, Gazete ve Eğitim Bağışları',
    gtipRange: '4901 – 4903 · 9023',
    searchQuery: '4901',
    regimeStatus: 'Standart & Belge Kontrolü',
    primaryAuthority: 'Milli Eğitim Bakanlığı · Yükseköğrenim / Eğitim Araçları Birimi',
    secondaryAuthorities: ['Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi (%0 KDV / %0 Rıhtım)'],
    requiredDocuments: [
      'Kitap / Yayın Faturası (4901 kapsamında %0 KDV)',
      'Üniversite / Okul Bağış veya Muafiyet Yazısı (laboratuvar eşyası için)',
    ],
    tradeRegimeNote:
      'Basılı kitaplar (`4901–4903`) 47/1992 KDV Md. 14(1)(a) uyarınca %0 KDV ve %0 Rıhtım Resmi ile ithal edilir.',
  },
  {
    id: 'perm-diplomatic-disabled',
    productGroup: 'Diplomatik Misyon Eşyası, İkamet Nakli Zati Eşya ve Engelli Özel Araçları',
    gtipRange: '8713 · 8703 (Özel Muaf) · Fasıl 99',
    searchQuery: '8713',
    regimeStatus: 'Ön İzin Zorunlu',
    primaryAuthority: 'Dışişleri Protokol / İçişleri Muhaceret / Sağlık Kurulu & Maliye Bakanlığı',
    secondaryAuthorities: [
      'Maliye Bakanlığı · Hazine & Gümrük Dairesi',
      'Başbakanlık · DPÖ (Kurum/Proje muafiyetlerinde)',
    ],
    requiredDocuments: [
      'Dışişleri Bakanlığı Diplomatik Muafiyet Takriri (Elçilik/Konsolosluk)',
      'Sağlık Kurulu Raporu & Bakanlar Kurulu Kararı (Engelli Aracı)',
      'Muhaceret Giriş-Çıkış & Kesin Dönüş Belgesi (İkametgah Nakli)',
    ],
    tradeRegimeNote:
      '47/1992 KDV Md. 14(1)(c) ve Fasıl 313 Gümrük Muafiyet Tüzüğü uyarınca GV, FİF, GTSF, Stopaj ve KDV %0 uygulanır.',
  },
  {
    id: 'perm-freeport-bonded',
    productGroup: 'Gazimağusa Serbest Liman, Antrepo, Transit ve Dahilde İşleme Eşyaları',
    gtipRange: 'Tüm Fasıllar (Özel Rejim / Antrepo)',
    searchQuery: '3920',
    regimeStatus: 'Lisans & Ruhsat Tabi',
    primaryAuthority: 'Ekonomi ve Enerji Bakanlığı · Serbest Liman ve Bölge Müdürlüğü',
    secondaryAuthorities: [
      'Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi (Teminat & Md. 14(1)(d))',
      'Kıbrıs Türk Ticaret / Sanayi Odası (Menşe/Re-eksport)',
    ],
    requiredDocuments: [
      'Serbest Liman Faaliyet Ruhsatı / Antrepo Beyannamesi',
      'Gümrük Banka Teminat Mektubu veya Transit Manifesto',
    ],
    tradeRegimeNote:
      'Serbest bölge ve antrepo girişlerinde 47/1992 KDV Md. 14(1)(d), FİF ve Stopaj vergileri askıya alınır (%0); iç piyasaya çekimde tahakkuk eder.',
  },
];
