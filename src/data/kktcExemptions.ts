import { ImporterStatus, TariffTaxes } from '../types/tariff';

export type ExemptionTaxCategory = 'stopaj' | 'kdv' | 'fif';

export interface KktcExemptionRule {
  id: string;
  taxCategory: ExemptionTaxCategory;
  articleCode: string;
  lawName: string;
  title: string;
  shortLabel: string;
  effectType: 'standard' | 'exempt_zero' | 'cap_rate';
  fixedRate?: number;
  description: string;
  requiredDocument: string;
  applicableScope: string;
}

export interface ImporterStatusPreset {
  id: ImporterStatus;
  label: string;
  shortDesc: string;
  legalNote: string;
  stopajExemptionId: string;
  kdvExemptionId: string;
  fifExemptionId: string;
  zeroGv: boolean;
  zeroGtsf: boolean;
  zeroBandrol: boolean;
  zeroRihtim: boolean;
}

export const STOPAJ_EXEMPTION_RULES: KktcExemptionRule[] = [
  {
    id: 'stopaj_standard',
    taxCategory: 'stopaj',
    articleCode: '24/1982 Md. 27',
    lawName: 'Gelir Vergisi Yasası & İthalde Stopaj Tüzüğü',
    title: 'Standart Ticari İthalat (%4 Peşin Stopaj)',
    shortLabel: 'Standart Ticari (%4)',
    effectType: 'standard',
    description:
      'Ticari amaçlı tüm ithalatlarda CIF gümrük kıymeti üzerinden %4 peşin gelir vergisi kesintisi yapılır ve yıl sonu gelir/kurumlar vergisinden mahsup edilir.',
    requiredDocument: 'Ticari Fatura & Aktif Vergi Sicil Kaydı',
    applicableScope: 'Genel ticari ithalatlar',
  },
  {
    id: 'stopaj_sanayi',
    taxCategory: 'stopaj',
    articleCode: 'Stopaj Tüzüğü Md. 4(1)',
    lawName: 'İthalde Alınan Stopaj Tüzüğü',
    title: 'Sanayi Sicil Belgeli İmalatçı Hammadde & Makine Muafiyeti (%0)',
    shortLabel: 'Sanayi İmalatçı Muaf (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Sanayi Dairesine kayıtlı yerli üretim tesislerinin kendi imalatlarında kullanacakları hammadde, yardımcı madde, ambalaj ve üretim makineleri stopajdan muaftır.',
    requiredDocument: 'Geçerli Sanayi Sicil Belgesi & Sanayi Dairesi Hammadde Yazısı',
    applicableScope: 'Yerli sanayici hammadde, ara malı ve üretim makineleri',
  },
  {
    id: 'stopaj_tesvik',
    taxCategory: 'stopaj',
    articleCode: '47/2000 Md. 5–7',
    lawName: 'Teşvik Yasası (47/2000)',
    title: 'Yatırım Teşvik Belgeli Sabit Sermaye Yatırımı Muafiyeti (%0)',
    shortLabel: '47/2000 Teşvik Muaf (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Devlet Planlama Örgütü (DPÖ) onaylı Yatırım Teşvik Belgesi kapsamında ithal edilen sabit yatırım makine ve donanımlarından %0 stopaj alınır.',
    requiredDocument: 'Onaylı Yatırım Teşvik Belgesi & Global Makine Listesi',
    applicableScope: 'Turizm, sanayi, eğitim, sağlık ve enerji yatırım malları',
  },
  {
    id: 'stopaj_kamu',
    taxCategory: 'stopaj',
    articleCode: '24/1982 Md. 8 & 27',
    lawName: 'Gelir Vergisi Yasası',
    title: 'Devlet, Belediye, TÜK, KIB-TEK ve Üniversite Muafiyeti (%0)',
    shortLabel: 'Kamu / TÜK Muaf (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Bakanlıklar, belediyeler, Toprak Ürünleri Kurumu (TÜK - buğday, arpa, mısır), KIB-TEK ve muaf üniversite/vakıfların kendi kullanımları için yaptığı ithalatlar stopaj dışıdır.',
    requiredDocument: 'Kurum Resmi İthalat Yetki ve Muafiyet Yazısı',
    applicableScope: 'Kamu idareleri, belediyeler ve TÜK temel hububatı (1001–1005)',
  },
  {
    id: 'stopaj_dahilde',
    taxCategory: 'stopaj',
    articleCode: 'Fasıl 313 Md. 66',
    lawName: 'Gümrük ve İstihsal Yasası & Serbest Liman Yasası',
    title: 'Dahilde İşleme, Geçici İthalat, Antrepo & Serbest Liman (%0)',
    shortLabel: 'Dahilde İşleme / Antrepo (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'İşlenip geri ihraç edilmek üzere geçici kabul edilen girdiler, antrepo stokları ve Gazimağusa Serbest Liman Bölgesi girişleri stopaja tabi değildir.',
    requiredDocument: 'Geçici İthalat / Dahilde İşleme İzin Taahhütnamesi',
    applicableScope: 'İhracat amaçlı girdi, sergi ve geçici kabul eşyaları',
  },
  {
    id: 'stopaj_tarim_ilac',
    taxCategory: 'stopaj',
    articleCode: 'Stopaj Tüzüğü Ek Muafiyet',
    lawName: 'Tarım / Hayvancılık & Sağlık Muafiyetleri',
    title: 'Damızlık Canlı Hayvan, Özel Muafiyet (Fasıl 99) & Engelli Aracı (%0)',
    shortLabel: 'Damızlık / Engelli / F.99 (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Damızlık büyükbaş/küçükbaş hayvanlar, tekerlekli sandalye/engelli araçları (8713) ve Fasıl 99 gümrük muafiyetli kalemlerde stopaj tahakkuk ettirilmez.',
    requiredDocument: 'Veteriner Damızlık Belgesi veya Sağlık Kurulu / F.99 Muafiyeti',
    applicableScope: 'Damızlık hayvanlar, engelli araçları ve özel muafiyetler',
  },
  {
    id: 'stopaj_zati',
    taxCategory: 'stopaj',
    articleCode: 'Fasıl 313 Zati & Diplomatik',
    lawName: 'Gümrük Muafiyet Tüzüğü',
    title: 'Şahsi / Zati Eşya, İkametgah Nakli & Diplomatik Muafiyet (%0)',
    shortLabel: 'Şahsi / Diplomatik (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Ticari mahiyet arz etmeyen şahsi kullanım eşyaları, daimi ikamet nakli ve diplomatik temsilcilik ithalatları stopajdan tamamen muaftır.',
    requiredDocument: 'Dışişleri Muafiyet Belgesi veya Zati Eşya / İkamet Nakli Beyanı',
    applicableScope: 'Bireysel zati eşya ve diplomatik misyonlar',
  },
];

export const KDV_EXEMPTION_RULES: KktcExemptionRule[] = [
  {
    id: 'kdv_tariff',
    taxCategory: 'kdv',
    articleCode: '47/1992 Md. 23 & Ekler',
    lawName: 'Katma Değer Vergisi Yasası',
    title: 'Tarife Cetveli Yasal KDV Oranı (%0 / %5 / %10 / %16 / %20)',
    shortLabel: 'Tarife Oranı (Md. 23)',
    effectType: 'standard',
    description:
      'Ürünün GTİP pozisyonuna göre 47/1992 sayılı Yasa ve Ek Cetvellerde belirlenen %0, %5, %10, %16 (standart) veya %20 (lüks/alkol/tütün/binek) KDV oranını uygular.',
    requiredDocument: 'Standart Gümrük Beyannamesi',
    applicableScope: 'Tüm GTİP pozisyonları',
  },
  {
    id: 'kdv_m14_1a_goods',
    taxCategory: 'kdv',
    articleCode: '47/1992 Md. 11 & 14(1)(a)',
    lawName: 'Katma Değer Vergisi Yasası',
    title: 'Md. 14(1)(a) · İlaç, Gübre, Yem, Kitap, TÜK Tahılı & Engelli Gereci (%0)',
    shortLabel: 'Md. 14(1)(a) Temel İstisna (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Yurt içi teslimi %0 KDV istisnasına tabi olan ruhsatlı beşeri/veteriner ilaçlar (Fasıl 30), kimyevi gübreler (Fasıl 31), karma hayvan yemleri (2309), kitap/eğitim yayınları (4901), TÜK tahılları (1001–1005) ve engelli arabaları (8713) ithalatında %0 KDV uygulanır.',
    requiredDocument: 'Sağlık / Tarım / Eğitim Dairesi Muafiyet veya Ruhsat Onayı',
    applicableScope: 'Fasıl 30, Fasıl 31, 2309, 4901, 1001–1005, 8713',
  },
  {
    id: 'kdv_m14_1b_tesvik',
    taxCategory: 'kdv',
    articleCode: '47/1992 Md. 14(1)(b)',
    lawName: 'Katma Değer Vergisi Yasası & 47/2000',
    title: 'Md. 14(1)(b) · Yatırım Teşvik Belgeli Makine ve Teçhizat (%0)',
    shortLabel: 'Md. 14(1)(b) Teşvik (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      '47/2000 Sayılı Teşvik Yasası kapsamında Yatırım Teşvik Belgesi sahibi mükelleflerce ithal edilen üretim makineleri, tesis teçhizatı ve GES yatırım ekipmanları KDV’den müstesnadır.',
    requiredDocument: 'DPÖ Onaylı Yatırım Teşvik Belgesi & Gelir/Vergi Dairesi KDV İstisna Yazısı',
    applicableScope: 'Teşvik belgesi ekindeki makine ve yatırım ekipmanları',
  },
  {
    id: 'kdv_m14_1c_public',
    taxCategory: 'kdv',
    articleCode: '47/1992 Md. 14(1)(c) & F.313',
    lawName: 'Katma Değer Vergisi Yasası',
    title: 'Md. 14(1)(c) · Engelli/Malul Aracı, Kamu Kurumu & Hastane Bağışı (%0)',
    shortLabel: 'Md. 14(1)(c) Engelli/Kamu (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Malul ve engelli vatandaşlar adına getirilen özel tertibatlı binek araçlar, devlet hastanelerine/okullara yapılan onaylı bağışlar ve kanunen KDV istisnası tanınan kamu alımları %0 KDV ile çekilir.',
    requiredDocument: 'Bakanlar Kurulu / Maliye Bakanlığı & Sağlık Kurulu Muafiyet Kararı',
    applicableScope: 'Engelli özel araçları, kamu/üniversite bağış ve özel muafiyet alımları',
  },
  {
    id: 'kdv_m14_1c_diplomatic',
    taxCategory: 'kdv',
    articleCode: '47/1992 Md. 14(1)(c)',
    lawName: 'Katma Değer Vergisi Yasası & Fasıl 313',
    title: 'Md. 14(1)(c) · Diplomatik Misyon, Konsolosluk & İkamet Nakli Zati Eşya (%0)',
    shortLabel: 'Md. 14(1)(c) Diplomatik/Zati (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Karşılıklılık esasına göre büyükelçilik, konsolosluk ve uluslararası misyon ithalatları ile daimi ikametgah naklinde getirilen kullanılmış ev/zati eşyalar KDV’den istisnadır.',
    requiredDocument: 'Dışişleri Bakanlığı Diplomatik Takrir veya İkametgah Nakli Gümrük Belgesi',
    applicableScope: 'Diplomatik temsilcilikler ve ikamet nakli şahsi eşyaları',
  },
  {
    id: 'kdv_m14_1d_bonded',
    taxCategory: 'kdv',
    articleCode: '47/1992 Md. 14(1)(d)',
    lawName: 'Katma Değer Vergisi Yasası & Serbest Liman',
    title: 'Md. 14(1)(d) · Antrepo, Serbest Liman, Transit & Geçici İthalat (%0)',
    shortLabel: 'Md. 14(1)(d) Antrepo/Transit (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Gümrük antreposuna alınan, Gazimağusa Serbest Liman Bölgesine giren, transit geçen veya teminatla geçici ithal edilip geri ihraç edilecek mallar KDV’den istisnadır.',
    requiredDocument: 'Antrepo Beyannamesi / Serbest Bölge İşlem Formu / ATA Karnesi',
    applicableScope: 'Transit, antrepo, fuar/sergi ve serbest bölge işlemleri',
  },
  {
    id: 'kdv_ek1_5',
    taxCategory: 'kdv',
    articleCode: '47/1992 Ek Cetvel I',
    lawName: 'Katma Değer Vergisi Yasası',
    title: 'Ek Cetvel I · İndirimli %5 KDV (Temel Gıda, YEK Panel, Traktör, Medikal)',
    shortLabel: 'Ek Cetvel I İndirimli (%5)',
    effectType: 'cap_rate',
    fixedRate: 5,
    description:
      'Temel gıda (et, süt, peynir, yağ, sebze-meyve), bebek maması, içme suyu, mutfak tüpgazı, tarım traktörleri (8701), tıbbi cihazlar (9018–9022) ve güneş panelleri (8541.43) için tavan %5 KDV uygular.',
    requiredDocument: 'GTİP Ek Cetvel I Uygunluğu (Medikal/YEK teknik belgesi)',
    applicableScope: 'Temel gıda, güneş enerjisi paneli, traktör, tıbbi cihazlar',
  },
  {
    id: 'kdv_ek2_10',
    taxCategory: 'kdv',
    articleCode: '47/1992 Ek Cetvel II',
    lawName: 'Katma Değer Vergisi Yasası',
    title: 'Ek Cetvel II · İndirimli %10 KDV (Hazır Gıda, Tekstil, Bilişim, BEV Araç)',
    shortLabel: 'Ek Cetvel II İndirimli (%10)',
    effectType: 'cap_rate',
    fixedRate: 10,
    description:
      'İşlenmiş gıdalar, tekstil/giyim/ayakkabı, bilgisayar donanımları (8471) ve %100 tam elektrikli binek otomobiller (8703.80) için %10 KDV oranını uygular.',
    requiredDocument: 'GTİP Ek Cetvel II Uygunluğu',
    applicableScope: 'Tekstil, hazır gıda, bilgisayarlar ve tam elektrikli araçlar',
  },
];

export const FIF_EXEMPTION_RULES: KktcExemptionRule[] = [
  {
    id: 'fif_tariff',
    taxCategory: 'fif',
    articleCode: '23/1983 FİF Yasası',
    lawName: 'Fiyat İstikrar Fonu Yasası & Güncel FİF Tüzüğü',
    title: 'Standart FİF Tüzüğü Oranı (Nispi % + Birim Maktu)',
    shortLabel: 'Standart FİF Tarifesi',
    effectType: 'standard',
    description:
      'Yerli üretim/piyasa dengesi amacıyla ilgili GTİP için belirlenen FİF yüzdesi (%5–%60) ve varsa birim başına maktu tutarı uygular.',
    requiredDocument: 'Standart Gümrük Beyannamesi',
    applicableScope: 'FİF listesinde yer alan tüm ticari eşyalar',
  },
  {
    id: 'fif_sanayi_hammadde',
    taxCategory: 'fif',
    articleCode: 'FİF Tüzüğü Md. 4 (Sanayi)',
    lawName: 'İthalatta Alınacak FİF Tüzüğü',
    title: 'Sanayi Sicil Belgeli Yerli Üretim Hammadde & Ara Malı Muafiyeti (%0)',
    shortLabel: 'Sanayi Hammadde Muaf (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Sanayi Dairesinden alınan İmalatçı İhtiyaç/Muafiyet Yazısı ile doğrudan üretim bandında işlenecek hammadde ve yarı mamuller FİF kesintisinden muaftır (nihai mamuller hariç).',
    requiredDocument: 'Sanayi Sicil Belgesi & Sanayi Dairesi FİF Muafiyet Onayı',
    applicableScope: 'İmalatta kullanılan hammadde, granül, sac, profil, ambalaj girdileri',
  },
  {
    id: 'fif_tesvik_makine',
    taxCategory: 'fif',
    articleCode: '47/2000 & FİF BKK',
    lawName: 'Teşvik Yasası & Bakanlar Kurulu FİF İstisnası',
    title: 'Yatırım Teşvik Belgeli Makine, Teçhizat & Otel/Tesis Donanımı (%0)',
    shortLabel: '47/2000 Teşvik Muaf (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Onaylı Yatırım Teşvik Belgesi kapsamında ithal edilen sanayi/turizm/enerji yatırım makinelerinde FİF sıfırlanır (korumalı mobilya/yapı istisnaları belge şartına tabidir).',
    requiredDocument: 'DPÖ Yatırım Teşvik Belgesi & Ekonomi Bakanlığı FİF Muafiyet Yazısı',
    applicableScope: 'Sabit sermaye yatırımı makine ve sistemleri',
  },
  {
    id: 'fif_tarim_ilac',
    taxCategory: 'fif',
    articleCode: 'FİF Tüzüğü Tarım & Sağlık',
    lawName: 'İthalatta Alınacak FİF Tüzüğü Ek Muafiyetler',
    title: 'Damızlık Hayvan, Tohum, Gübre, Yem, İlaç & Tıbbi Malzeme (%0)',
    shortLabel: 'Damızlık / Tarım / İlaç (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Damızlık canlı hayvanlar, sertifikalı tohum/fide, gübre (Fasıl 31), karma hayvan yemi (2309), ruhsatlı ilaç/aşı (Fasıl 30) ve tıbbi cihazlar FİF’ten tamamen muaftır.',
    requiredDocument: 'Veteriner Damızlık Belgesi / Tarım veya İlaç Dairesi Onayı',
    applicableScope: 'Tarımsal üretim girdileri, damızlık ve sağlık müstahzarları',
  },
  {
    id: 'fif_dahilde_serbest',
    taxCategory: 'fif',
    articleCode: 'Fasıl 313 & FİF Geçici İstisna',
    lawName: 'FİF Tüzüğü & Serbest Liman Mevzuatı',
    title: 'Dahilde İşleme / İhraç Taahhütlü Girdi, Antrepo & Serbest Liman (%0)',
    shortLabel: 'Dahilde İşleme / Serbest (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Geri ihraç edilmek şartıyla işlenen girdiler, antrepo stokları ve Gazimağusa Serbest Liman Bölgesi işlemleri FİF’e tabi tutulmaz.',
    requiredDocument: 'Dahilde İşleme İzni veya Serbest Liman Giriş Beyanı',
    applicableScope: 'İhracat taahhütlü üretim girdileri ve serbest bölge transitleri',
  },
  {
    id: 'fif_kamu_engelli',
    taxCategory: 'fif',
    articleCode: 'FİF Tüzüğü Kamu & Engelli',
    lawName: 'Fasıl 313 & Bakanlar Kurulu FİF Muafiyetleri',
    title: 'Kamu Kurumu, Engelli/Malul Aracı, Diplomatik & İkamet Nakli (%0)',
    shortLabel: 'Kamu / Engelli / Diplomatik (%0)',
    effectType: 'exempt_zero',
    fixedRate: 0,
    description:
      'Malul/engelli adına özel tertibatlı binek araçlar, devlet/belediye hizmet ekipmanları, diplomatik misyon eşyaları ve zati nakil araçları Bakanlar Kurulu / FİF Tüzüğü gereği %0 FİF ile çekilir.',
    requiredDocument: 'Bakanlar Kurulu Muafiyet Kararı / Sağlık Kurulu Raporu / Takrir',
    applicableScope: 'Engelli araçları, kamu/belediye ve diplomatik eşyalar',
  },
];

export const IMPORTER_STATUS_PRESETS: ImporterStatusPreset[] = [
  {
    id: 'commercial',
    label: 'Standart Ticari İthalat (%4 Stopaj · Tarife KDV & FİF)',
    shortDesc: 'Genel KKTC ithalatçı kaydı ile standart vergi rejimi',
    legalNote:
      '24/1982 Gelir Vergisi Md. 27 (%4 Stopaj), 47/1992 KDV Md. 23 ve 23/1983 FİF Tüzüğü uygulanır.',
    stopajExemptionId: 'stopaj_standard',
    kdvExemptionId: 'kdv_tariff',
    fifExemptionId: 'fif_tariff',
    zeroGv: false,
    zeroGtsf: false,
    zeroBandrol: false,
    zeroRihtim: false,
  },
  {
    id: 'industrial_producer',
    label: 'Sanayi Sicil Belgeli İmalatçı (%0 Stopaj · %0 Hammadde FİF)',
    shortDesc: 'Yerli üretim tesisi hammadde ve üretim makinesi ithalatı',
    legalNote:
      'Stopaj Tüzüğü Md. 4(1) ile %0 Stopaj ve Sanayi Dairesi onayı ile hammadde FİF muafiyeti (%0) uygulanır; KDV tarife oranı korunur.',
    stopajExemptionId: 'stopaj_sanayi',
    kdvExemptionId: 'kdv_tariff',
    fifExemptionId: 'fif_sanayi_hammadde',
    zeroGv: false,
    zeroGtsf: false,
    zeroBandrol: false,
    zeroRihtim: false,
  },
  {
    id: 'investment_incentive',
    label: '47/2000 Yatırım Teşvik Belgeli Yatırımcı (%0 GV · FİF · GTSF · Stopaj · KDV)',
    shortDesc: 'DPÖ Yatırım Teşvik Belgesi kapsamında sabit yatırım ithalatı',
    legalNote:
      '47/2000 Teşvik Yasası Md. 5–7 ve 47/1992 KDV Md. 14(1)(b) uyarınca GV, FİF, GTSF, Stopaj ve KDV %0 uygulanır (Rıhtım & Bandrol hariç).',
    stopajExemptionId: 'stopaj_tesvik',
    kdvExemptionId: 'kdv_m14_1b_tesvik',
    fifExemptionId: 'fif_tesvik_makine',
    zeroGv: true,
    zeroGtsf: true,
    zeroBandrol: false,
    zeroRihtim: false,
  },
  {
    id: 'public_institution',
    label: 'Kamu Kurumu / Belediye / TÜK / Üniversite (%0 Stopaj · %0 FİF)',
    shortDesc: 'Devlet dairesi, belediye, KIB-TEK, TÜK ve üniversite alımları',
    legalNote:
      '24/1982 Md. 8 ile %0 Stopaj ve FİF Tüzüğü kamu istisnası (%0 FİF) uygulanır; KDV bağış/özel karar olmadıkça tarife üzerinden hesaplanır.',
    stopajExemptionId: 'stopaj_kamu',
    kdvExemptionId: 'kdv_tariff',
    fifExemptionId: 'fif_kamu_engelli',
    zeroGv: false,
    zeroGtsf: false,
    zeroBandrol: false,
    zeroRihtim: false,
  },
  {
    id: 'bonded_export',
    label: 'Dahilde İşleme / Antrepo / Serbest Liman (%0 Stopaj · FİF · KDV · Bandrol)',
    shortDesc: 'Geri ihraç amaçlı üretim girdisi veya antrepo/serbest bölge girişi',
    legalNote:
      'Fasıl 313 Md. 66 ve 47/1992 KDV Md. 14(1)(d) kapsamında GV, FİF, GTSF, Bandrol, Stopaj ve KDV askıya alınır (%0); liman rıhtım resmi ödenir.',
    stopajExemptionId: 'stopaj_dahilde',
    kdvExemptionId: 'kdv_m14_1d_bonded',
    fifExemptionId: 'fif_dahilde_serbest',
    zeroGv: true,
    zeroGtsf: true,
    zeroBandrol: true,
    zeroRihtim: false,
  },
  {
    id: 'disabled_exemption',
    label: 'Engelli / Malul / Şehit-Gazi Özel Araç & Gereç (%0 Tüm Vergiler)',
    shortDesc: 'Sağlık Kurulu ve Bakanlar Kurulu onaylı engelli muafiyeti',
    legalNote:
      'Fasıl 313 Ek Muafiyet Tüzüğü ve 47/1992 KDV Md. 14(1)(c) kapsamında GV, FİF, GTSF, Bandrol, Rıhtım, Stopaj ve KDV %0 uygulanır.',
    stopajExemptionId: 'stopaj_tarim_ilac',
    kdvExemptionId: 'kdv_m14_1c_public',
    fifExemptionId: 'fif_kamu_engelli',
    zeroGv: true,
    zeroGtsf: true,
    zeroBandrol: true,
    zeroRihtim: true,
  },
  {
    id: 'diplomatic',
    label: 'Diplomatik Temsilcilik / Konsolosluk (%0 Muafiyet)',
    shortDesc: 'Elçilik, konsolosluk ve uluslararası misyon resmi ithalatı',
    legalNote:
      'Fasıl 313 ve 47/1992 KDV Md. 14(1)(c) uyarınca karşılıklılık temelinde GV, FİF, GTSF, Bandrol, Rıhtım, Stopaj ve KDV %0 uygulanır.',
    stopajExemptionId: 'stopaj_zati',
    kdvExemptionId: 'kdv_m14_1c_diplomatic',
    fifExemptionId: 'fif_kamu_engelli',
    zeroGv: true,
    zeroGtsf: true,
    zeroBandrol: true,
    zeroRihtim: true,
  },
  {
    id: 'personal',
    label: 'Şahsi / Zati Eşya (Ticari Olmayan · %0 Stopaj)',
    shortDesc: 'Bireysel yolcu/kargo ithalatı (ikamet nakli yoksa KDV & FİF ödenir)',
    legalNote:
      '24/1982 Stopaj Tüzüğü gereği ticari olmayan şahsi ithalatlarda %4 Stopaj alınmaz; KDV ve FİF tarife üzerinden ödenir.',
    stopajExemptionId: 'stopaj_zati',
    kdvExemptionId: 'kdv_tariff',
    fifExemptionId: 'fif_tariff',
    zeroGv: false,
    zeroGtsf: false,
    zeroBandrol: false,
    zeroRihtim: false,
  },
];

export interface ItemStatutoryExemptionInfo {
  tax: 'Stopaj' | 'KDV' | 'FİF';
  articleCode: string;
  title: string;
  note: string;
  suggestedRuleId?: string;
}

export function detectStatutoryItemExemptions(
  rawCode: string,
  chapter: string,
  heading: string,
  descLower: string,
  taxes: Pick<TariffTaxes, 'fif' | 'stopaj' | 'kdv'>
): ItemStatutoryExemptionInfo[] {
  const list: ItemStatutoryExemptionInfo[] = [];

  // Stopaj articles
  if (chapter === '99') {
    list.push({
      tax: 'Stopaj',
      articleCode: 'Fasıl 99 Özel Muafiyet',
      title: 'İthalde Stopajdan Muaf (%0)',
      note: 'Özel gümrük muafiyeti kapsamında stopaj alınmaz.',
      suggestedRuleId: 'stopaj_tarim_ilac',
    });
  } else if (heading >= '1001' && heading <= '1005') {
    list.push({
      tax: 'Stopaj',
      articleCode: '24/1982 Md. 8 (TÜK)',
      title: 'TÜK Hububat İthalatı Stopaj Muafiyeti (%0)',
      note: 'Toprak Ürünleri Kurumu (TÜK) kapsamındaki temel tahıllar stopaj dışıdır.',
      suggestedRuleId: 'stopaj_kamu',
    });
  } else if (descLower.includes('damızlık') || descLower.includes('damizlik')) {
    list.push({
      tax: 'Stopaj',
      articleCode: 'Stopaj Tüzüğü Ek Muafiyet',
      title: 'Damızlık Canlı Hayvan Stopaj Muafiyeti (%0)',
      note: 'Veteriner onaylı damızlık canlı hayvanlarda stopaj tahsil edilmez.',
      suggestedRuleId: 'stopaj_tarim_ilac',
    });
  } else if (heading === '8713') {
    list.push({
      tax: 'Stopaj',
      articleCode: 'Fasıl 313 Engelli Muafiyeti',
      title: 'Tekerlekli Sandalye / Engelli Aracı Stopaj Muafiyeti (%0)',
      note: 'Engelli ve malul hareket gereçlerinde stopaj %0 uygulanır.',
      suggestedRuleId: 'stopaj_tarim_ilac',
    });
  } else {
    list.push({
      tax: 'Stopaj',
      articleCode: '24/1982 Md. 27 / Tüzük Md. 4',
      title: `Ticari İthalatta %${taxes.stopaj} Stopaj (Sanayi/Teşvik/Kamu ile %0)`,
      note: 'Sanayi Sicil (hammadde), 47/2000 Yatırım Teşvik, Kamu, Dahilde İşleme veya Şahsi ithalatta %0 uygulanır.',
    });
  }

  // KDV articles
  if (
    chapter === '30' ||
    chapter === '31' ||
    chapter === '99' ||
    heading === '2309' ||
    heading === '4901' ||
    heading === '4902' ||
    heading === '4903' ||
    (heading >= '1001' && heading <= '1005') ||
    heading === '8713'
  ) {
    list.push({
      tax: 'KDV',
      articleCode: '47/1992 Md. 11 & 14(1)(a)',
      title: 'Kanuni %0 KDV İstisnası',
      note: 'İlaç, gübre, karma yem, kitap/gazete, TÜK tahılları ve engelli araçları 47/1992 Md. 14(1)(a) uyarınca %0 KDV istisnasındadır.',
      suggestedRuleId: 'kdv_m14_1a_goods',
    });
  } else if (taxes.kdv === 5) {
    list.push({
      tax: 'KDV',
      articleCode: '47/1992 Ek Cetvel I',
      title: 'İndirimli %5 KDV Oranı',
      note: 'Temel gıda, güneş paneli (8541.43), traktör (8701), tıbbi cihaz (9018–9022), içme suyu veya evsel LPG kapsamında %5 KDV uygulanır.',
      suggestedRuleId: 'kdv_ek1_5',
    });
  } else if (taxes.kdv === 10) {
    list.push({
      tax: 'KDV',
      articleCode: '47/1992 Ek Cetvel II',
      title: 'İndirimli %10 KDV Oranı',
      note: 'İşlenmiş gıda, tekstil/giyim, bilgisayar (8471) veya %100 elektrikli araç (8703.80) kapsamında %10 KDV uygulanır.',
      suggestedRuleId: 'kdv_ek2_10',
    });
  } else {
    list.push({
      tax: 'KDV',
      articleCode: `47/1992 Md. 23 (%${taxes.kdv}) & Md. 14`,
      title: `Tarife KDV %${taxes.kdv} (Teşvik / Antrepo / Engelli ile %0)`,
      note: '47/2000 Yatırım Teşvik belgesi (Md. 14(1)(b)), Antrepo/Serbest Liman (Md. 14(1)(d)) veya Engelli/Diplomatik muafiyette %0 KDV uygulanır.',
    });
  }

  // FİF articles
  if (
    chapter === '30' ||
    chapter === '31' ||
    chapter === '99' ||
    heading === '2309' ||
    heading === '1209' ||
    heading === '8713' ||
    descLower.includes('damızlık') ||
    descLower.includes('damizlik')
  ) {
    list.push({
      tax: 'FİF',
      articleCode: 'FİF Tüzüğü Ek Muafiyet',
      title: 'Yasal %0 FİF İstisnası',
      note: 'İlaç, gübre, tohum, damızlık hayvan, karma yem ve engelli gereçleri Fiyat İstikrar Fonundan muaftır.',
      suggestedRuleId: 'fif_tarim_ilac',
    });
  } else if (taxes.fif > 0) {
    list.push({
      tax: 'FİF',
      articleCode: '23/1983 FİF Tüzüğü',
      title: `Yerli Koruma / Piyasa Fonu (%${taxes.fif})`,
      note: 'Sanayi Sicil ile imalat hammaddesi ise FİF Md. 4 (%0), Dahilde İşleme/Teşvik kapsamında ise %0 muafiyet uygulanabilir.',
    });
  } else {
    list.push({
      tax: 'FİF',
      articleCode: '23/1983 FİF Tüzüğü',
      title: 'FİF Muaf / Tarife Dışı (%0)',
      note: rawCode.startsWith('854143')
        ? 'Yenilenebilir enerji güneş panellerinde %0 FİF teşviki uygulanır.'
        : 'Bu GTİP pozisyonu güncel FİF listesinde yer almamaktadır (%0).',
    });
  }

  return list;
}
