import type { CustomsDossier } from '../types/dossier';
import { CustomsLawPanel } from './CustomsLawPanel';
import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Landmark,
  Scale,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  ExemptionTaxCategory,
  FIF_EXEMPTION_RULES,
  KDV_EXEMPTION_RULES,
  STOPAJ_EXEMPTION_RULES,
} from '../data/kktcExemptions';
import {
  KKTC_INSTITUTIONS,
  KKTC_PRODUCT_PERMIT_RULES,
  KktcInstitutionRelation,
  KktcProductPermitRule,
} from '../data/kktcInstitutions';
import { TGTC_CHAPTERS } from '../data/tgtcSections';
import { RegulatoryControl, TariffItem } from '../types/tariff';
import { formatPct } from '../utils/taxCalculator';

export type LegislationSubTab = 'exemptions' | 'institutions' | 'permits' | 'gtip' | 'tuzukler';

interface LegislationModuleProps {
  dossiers: CustomsDossier[];
  items: TariffItem[];
  selectedItem: TariffItem | null;
  onSelectItem: (item: TariffItem) => void;
  onSendToCalculator: (item: TariffItem) => void;
  onSearchInExplorer: (query: string) => void;
  requestedSubTab?: LegislationSubTab;
  requestedSubTabNonce?: number;
}

const CONTROL_TYPES: Array<'Tümü' | RegulatoryControl['type']> = [
  'Tümü',
  'Bandrol (BRTK)',
  'FİF Özel Tarife',
  'Ticaret Dairesi İzni',
  'Tarım & Veteriner',
  'Sağlık / İlaç',
  'BTHK Tip Onayı',
  'Çevre / Standart',
  'Kota / Yasak',
  'Özel Lisans',
];

const MINISTRY_GROUPS: Array<'Tümü' | KktcInstitutionRelation['ministryGroup']> = [
  'Tümü',
  'Maliye',
  'Ekonomi ve Enerji',
  'Tarım ve Doğal Kaynaklar',
  'Sağlık',
  'Bayındırlık ve Ulaştırma',
  'Turizm, Kültür ve Çevre',
  'İçişleri',
  'Diğer Bakanlık & Özerk Kurumlar',
];

const PERMIT_STATUSES: Array<'Tümü' | KktcProductPermitRule['regimeStatus']> = [
  'Tümü',
  'Ön İzin Zorunlu',
  'Kota / Mevsimsel Yasak',
  'Lisans & Ruhsat Tabi',
  'Tip Onayı & Bandrol',
  'Yasaklı / Özel İzin',
  'Standart & Belge Kontrolü',
];

const ORIGIN_DOC_GUIDE = [
  {
    doc: 'TC Ticaret/Sanayi Odası Menşe Şahadetnamesi',
    scope: 'Türkiye Cumhuriyeti menşeli KKTC ithalatları',
    advantage:
      'KKTC ayrı bir gümrük bölgesi olduğundan TC menşeli eşyalarda Gümrük Resmi muafiyeti (%0 GV) yalnızca onaylı Menşe Şahadetnamesi ile sağlanır.',
    exception:
      'A.TR belgesi KKTC gümrüklerinde tek başına geçerli değildir; ayrıca FİF ve %4 Stopaj menşeden bağımsız uygulanabilir.',
  },
  {
    doc: 'Ticaret Dairesi İthalatçı Belgesi ve İthal İzni',
    scope: 'KKTC de ticari ithalat yapan tüm gerçek ve tüzel kişiler',
    advantage:
      'Ticaret Odası veya Sanayi Odası kaydı sonrası Ticaret Dairesi Online İşlem Otomasyonu üzerinden alınır.',
    exception:
      'İthalatı Düzenleme ve Denetim Tüzüğü kapsamındaki mallar için yükleme öncesi ön izin şarttır.',
  },
  {
    doc: 'EUR.1 Dolaşım Sertifikası / Fatura Beyanı',
    scope: 'Avrupa Birliği (AB) ve Tercihli Anlaşmalı Ülkeler',
    advantage:
      'AB menşeli sanayi ürünleri ve araçlarda Ortak Gümrük Tarifesi indirimlerinden yararlanmayı sağlar.',
    exception: 'FİF, GTSF, Rıhtım Resmi ve KDV kesintileri EUR.1 ile ortadan kalkmaz.',
  },
  {
    doc: 'BTHK / Tarım / Sağlık Dairesi Ön İzinleri',
    scope: 'Telekomünikasyon, gıda, ilaç, canlı hayvan ve tarımsal girdiler',
    advantage:
      'Liman gümrüklerinde malın mahcuziyete düşmeden hızlı çekimini ve indirimli KDV (%0-%5) uygulamasını sağlar.',
    exception:
      'Cep telefonlarında BTHK MCKS IMEI kaydı yapılmadan cihazlar yerel şebekede kullanılamaz.',
  },
  {
    doc: '51/2026 Sayılı BRTK Bandrol Yasası ve Tütün-Alkol Bandrolü',
    scope:
      'Elektronik sigara (%3), tütün/alkol/elektronik cihazlar (%1), araç ve tekneler (%0,3)',
    advantage:
      'Gümrük kıymeti (CIF) üzerinden tahakkuk eden bandrol ücreti KDV matrahına dahil edilerek yasal dolaşım izni sağlar.',
    exception:
      'Bandrolsüz elektronik cihaz, sigara veya alkollü içkinin KKTC iç piyasasına arzı gümrük mevzuatına aykırıdır.',
  },
];

export interface KktcCustomsRegulation {
  id: string;
  number: number;
  title: string;
  legalBasis: string;
  category: 'Harç & Ücret' | 'Antrepo & Rejim' | 'Muafiyet & Yolcu' | 'Kıymet & Kur' | 'Fon & Vergi' | 'Denetim & İzin';
  summary: string;
  practicalImpact: string;
}

export const KKTC_CUSTOMS_REGULATIONS: KktcCustomsRegulation[] = [
  {
    id: 'tuzuk_1',
    number: 1,
    title: 'Bira Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası & İspirto ve İçki Yasası',
    category: 'Fon & Vergi',
    summary: 'Bira ve malt bazlı içeceklerin ithalatında alkol derecesi, Fiyat İstikrar Fonu (FİF) ve Sağlık/Tekel denetim esaslarını düzenler.',
    practicalImpact: 'Bira ithalatında alkol derecesine göre maktu/nispi fon ve vergi tahakkukunu zorunlu kılar.',
  },
  {
    id: 'tuzuk_2',
    number: 2,
    title: 'Deniz Yolu ile İthalat - İhracat (Gemi Yük Bildirgeleri) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Manifestolar',
    category: 'Antrepo & Rejim',
    summary: 'Denizyoluyla gelen yüklerin gemi acenteleri tarafından elektronik manifesto ve yük bildirimi sunulma süreçlerini kapsar.',
    practicalImpact: 'Gemi tahliyesi öncesi yük bildirgelerinin gümrüğe elektronik olarak sunulmasını zorunlu kılar.',
  },
  {
    id: 'tuzuk_3',
    number: 3,
    title: 'Devlete Giriş Yapan Yolcular için Çift Kanal (Yeşil-Kırmızı) Uygulaması Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Yolcu Denetimi',
    category: 'Muafiyet & Yolcu',
    summary: 'Yolcu terminallerinde beyana tabi eşyası olmayanlar (yeşil hat) ve beyana tabi eşyası olanlar (kırmızı hat) geçiş esaslarını belirler.',
    practicalImpact: 'Liman ve havalimanlarında yolcu gümrük denetim akışını ve hat ayrımını düzenler.',
  },
  {
    id: 'tuzuk_4',
    number: 4,
    title: 'Geçici İthaller (Ambalaj Malzemesi) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Geçici Kabul',
    category: 'Antrepo & Rejim',
    summary: 'İhracat amacıyla kullanılacak ambalaj malzemelerinin teminatla geçici ithalini ve geri çıkış esaslarını düzenler.',
    practicalImpact: 'İhracatçıların ambalaj girdilerini vergi ve fon ödemeden geçici olarak ülkeye getirmesini sağlar.',
  },
  {
    id: 'tuzuk_5',
    number: 5,
    title: 'Geçici İthaller (Geçici Görevliler) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Geçici Görev',
    category: 'Muafiyet & Yolcu',
    summary: 'Ülkede geçici görevle bulunan resmi veya özel uzmanların şahsi eşya ve araçlarının geçici kabulünü kapsar.',
    practicalImpact: 'Geçici görevli personelin şahsi kullanım eşyalarını teminat karşılığı vergisiz getirmesine olanak tanır.',
  },
  {
    id: 'tuzuk_6',
    number: 6,
    title: 'Geçici İthaller (İcar veya Kira Yoluyle İthal Olunan Mallar) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Kiralık Eşya',
    category: 'Antrepo & Rejim',
    summary: 'Kira veya icar sözleşmesi ile geçici olarak getirilen makine, cihaz ve ekipmanların gümrük rejimini düzenler.',
    practicalImpact: 'Kiralık sanayi ve inşaat makinelerinin geçici ithalinde teminat ve süre takibini yürütür.',
  },
  {
    id: 'tuzuk_7',
    number: 7,
    title: 'Geçici İthaller (İşçiliğe Tabi Mallar) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Fason İşçilik',
    category: 'Antrepo & Rejim',
    summary: 'Ülkede işçilik, tamir veya montaj görüp tekrar ihraç edilecek hammaddelerin geçici kabulünü kapsar.',
    practicalImpact: 'Fason üretim ve onarım amaçlı gelen malların vergisiz ithalini ve geri çıkış denetimini yapar.',
  },
  {
    id: 'tuzuk_8',
    number: 8,
    title: 'Geçici İthaller (Levazım) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Levazım Rejimi',
    category: 'Antrepo & Rejim',
    summary: 'Yabancı bayraklı gemi, uçak veya resmi kurumların ihtiyaç duyduğu levazım malzemelerinin geçici ithalini düzenler.',
    practicalImpact: 'Ulaşım ve lojistik araçlarının operasyonel levazım ihtiyaçlarının gümrük gözetiminde tedarikini sağlar.',
  },
  {
    id: 'tuzuk_9',
    number: 9,
    title: 'Geçici İthaller (Mesleki Malzeme) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Mesleki Donanım',
    category: 'Antrepo & Rejim',
    summary: 'Basın, yayın, sinema, konser veya mesleki faaliyetler için getirilen profesyonel ekipmanların geçici kabulünü kapsar.',
    practicalImpact: 'Sanatçı ve profesyonellerin ekipmanlarını vergi ödemeden geçici olarak ülkeye sokmasını sağlar.',
  },
  {
    id: 'tuzuk_10',
    number: 10,
    title: 'Geçici İthaller (Özel Taşıt Araçları) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Yolcu Araçları',
    category: 'Muafiyet & Yolcu',
    summary: 'Turistlerin veya çalışma izinlilerin beraberlerinde getirdikleri yabancı plakalı özel binek araçların geçici ithalini düzenler.',
    practicalImpact: 'Yabancı plakalı araçların KKTC’de kalış sürelerini ve yolcu beraberindeki kullanım şartlarını belirler.',
  },
  {
    id: 'tuzuk_11',
    number: 11,
    title: 'Geçici İthaller (Spor ve Tenezzüh Tekneleri) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Deniz Araçları',
    category: 'Muafiyet & Yolcu',
    summary: 'Sportif ve turistik amaçlı getirilen özel yat, tekne ve deniz araçlarının geçici kabul esaslarını kapsar.',
    practicalImpact: 'Marina ve limanlara gelen yatların gümrüksüz geçici kalış işlemlerini koordine eder.',
  },
  {
    id: 'tuzuk_12',
    number: 12,
    title: 'Geçici İthaller (Teşhir Malları) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Fuar ve Sergi',
    category: 'Antrepo & Rejim',
    summary: 'Sergi, panayır ve ticaret fuarlarında teşhir edilecek ürünlerin geçici olarak ülkeye sokulmasını düzenler.',
    practicalImpact: 'Fuar katılımcılarının ürünlerini vergisiz sergilemesine ve fuar sonu çıkışına olanak tanır.',
  },
  {
    id: 'tuzuk_13',
    number: 13,
    title: 'Geçici İthaller (Ticari Nümuneler) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Nümune Eşya',
    category: 'Antrepo & Rejim',
    summary: 'Ticari değeri olmayan veya pazar araştırması için getirilen numune ve reklam malzemelerinin geçici kabulünü sağlar.',
    practicalImpact: 'İthalatçıların sipariş öncesi numune ürünleri vergisiz veya düşük teminatla getirmesini kolaylaştırır.',
  },
  {
    id: 'tuzuk_14',
    number: 14,
    title: 'Geçici İthaller (Ticari Taşıt Araçları ve Ticari Uçaklar) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Ticari Filo',
    category: 'Antrepo & Rejim',
    summary: 'Uluslararası taşımacılık yapan ticari kamyon, TIR, otobüs ve kargo uçaklarının geçici ithal rejimini düzenler.',
    practicalImpact: 'Lojistik firmalarının ticari taşıtlarının gümrük sahalarından transit geçiş ve kalışlarını yürütür.',
  },
  {
    id: 'tuzuk_15',
    number: 15,
    title: 'Geçici İthaller (Yüksek Öğrenim Öğrencileri Kişisel Eşya) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Öğrenci Muafiyeti',
    category: 'Muafiyet & Yolcu',
    summary: 'KKTC üniversitelerinde öğrenim gören öğrencilerin kişisel eşya ve eğitim cihazlarının geçici kabul şartlarını belirler.',
    practicalImpact: 'Öğrencilerin şahsi eşya ve bilgisayarlarını eğitim süresince ülkede bulundurmasını sağlar.',
  },
  {
    id: 'tuzuk_16',
    number: 16,
    title: 'Gemi, Havagemisi ve Özel Yatlar (Akaryakıt) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Bunkering',
    category: 'Antrepo & Rejim',
    summary: 'Limanlarda ve denizde gemi ile yatlara vergisiz/fonssuz akaryakıt (bunker) ikmal rejimini düzenler.',
    practicalImpact: 'Uluslararası sefer yapan deniz araçlarına gümrüksüz yakıt ikmali yapılmasına olanak tanır.',
  },
  {
    id: 'tuzuk_17',
    number: 17,
    title: 'Gemi ve Uçaklar (Erzak ve Vergisiz Satış) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası İaşe',
    category: 'Antrepo & Rejim',
    summary: 'Uluslararası sefer yapan gemi ve uçakların iaşe (erzak) ve gümrüksüz mağaza tedarik esaslarını belirler.',
    practicalImpact: 'Hava ve deniz taşıtlarının sefer esnasındaki gıda ve ikram malzemesi ihtiyaçlarını vergisiz karşılar.',
  },
  {
    id: 'tuzuk_18',
    number: 18,
    title: 'Gümrük Komisyoncuları ve Komisyoncu Yardımcıları(Ruhsatlandırma) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Müşavirlik',
    category: 'Harç & Ücret',
    summary: 'Gümrük müşavirliği ve komisyonculuk ruhsat sınavları, yetki belgeleri ve mesleki disiplin kurallarını düzenler.',
    practicalImpact: 'Gümrük beyannamelerinin yalnızca yetkili müşavirlerce tescil edilmesini yasal güvenceye alır.',
  },
  {
    id: 'tuzuk_19',
    number: 19,
    title: 'Gümrük ve İstihsal (Harçlar ve Ücretler) (Oran ve Miktarları) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Md. 194',
    category: 'Harç & Ücret',
    summary: 'Antrepo, mesai dışı çalışma, tescil, mühürleme ve ambar ücretlerinin güncel tarife oranlarını belirler.',
    practicalImpact: 'Gümrük idaresi tarafından tahsil edilen resmi hizmet ve fazla mesai harçlarını düzenler.',
  },
  {
    id: 'tuzuk_20',
    number: 20,
    title: 'Gümrük Vergileri (Kişisel Muafiyetler) Tüzüğü',
    legalBasis: 'Fasıl 313 Muafiyet Hükümleri',
    category: 'Muafiyet & Yolcu',
    summary: 'Yolcuların şahsi eşyaları, hediyelikler ve muhaceret muafiyet sınırlarına ilişkin detaylı oranları kapsar.',
    practicalImpact: 'Yolcu beraberi muafiyetlerin aşılması durumunda uygulanacak maktu vergi tarifesini belirler.',
  },
  {
    id: 'tuzuk_21',
    number: 21,
    title: 'Gümrük (Vergisiz Satış) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Free-Shop',
    category: 'Antrepo & Rejim',
    summary: 'Liman ve havalimanlarındaki gümrüksüz satış mağazalarının (free-shop) işleyiş ve denetim esaslarını belirler.',
    practicalImpact: 'Yolculara gümrük vergisi ve fon ödemeksizin satış yapılan mağazaların stok denetimini yürütür.',
  },
  {
    id: 'tuzuk_22',
    number: 22,
    title: 'Hava Gemileri (Gümrük İşlemleri) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Sivil Havacılık',
    category: 'Denetim & İzin',
    summary: 'Ercan Havalimanı’na iniş yapan sivil hava gemilerinin gümrükleme, yolcu ve yük beyan prosedürlerini düzenler.',
    practicalImpact: 'Ulusçulararası uçuşların gümrük sahasındaki resmi işlemlerini ve denetimini koordine eder.',
  },
  {
    id: 'tuzuk_23',
    number: 23,
    title: 'İç Deniz Taşımacılığı Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Kabotaj',
    category: 'Antrepo & Rejim',
    summary: 'KKTC limanları arasında yapılan dahili deniz taşımacılığı ve kabotaj yüklerinin gümrük gözetimini kapsar.',
    practicalImpact: 'Yerel limanlar arası taşınan yüklerin gümrük denetimini ve seyrüsefer uygunluğunu sağlar.',
  },
  {
    id: 'tuzuk_24',
    number: 24,
    title: 'İthal Olunan Mallar (Kıymet Kavramı) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Kıymet Esasları',
    category: 'Kıymet & Kur',
    summary: 'İthal eşyalarının gümrük kıymetinin (CIF - Mal bedeli, navlun ve sigorta) tespit yöntemlerini tanımlar.',
    practicalImpact: 'Düşük fatura beyanlarının önlenmesi için gümrük idaresinin emsal kıymet incelemesini düzenler.',
  },
  {
    id: 'tuzuk_25',
    number: 25,
    title: 'İthal Vergileri (Malların Kıymetlendirilmesi) Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Kıymetlendirme',
    category: 'Kıymet & Kur',
    summary: 'İthal eşyalarına uygulanacak gümrük vergisi matrahının hesaplanmasında kıymetlendirme kriterlerini belirler.',
    practicalImpact: 'Vergi ve fon matrahına eklenecek navlun, sigorta ve masraf kalemlerinin hesaplanmasını sağlar.',
  },
  {
    id: 'tuzuk_26',
    number: 26,
    title: 'İthalatta Kur Uygulanması Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Md. 158',
    category: 'Kıymet & Kur',
    summary: 'İthalat ve antrepo beyannamelerinde dövizli faturaların TL karşılığının hesaplanacağı tescil kurlarını belirler.',
    practicalImpact: 'Merkez Bankası döviz kurlarını gümrük beyannamelerine uygulama esaslarını düzenler.',
  },
  {
    id: 'tuzuk_27',
    number: 27,
    title: 'Limanlar ve Gümrük Kapıları Tüzüğü',
    legalBasis: 'Gümrük ve İstihsal Yasası Liman Yetkileri',
    category: 'Denetim & İzin',
    summary: 'Gazimağusa, Girne, Kalecik limanları ve Ercan Havalimanı gümrük sahalarının çalışma usul ve yetkilerini belirler.',
    practicalImpact: 'Eşyanın tahliye ve liman sahasından gümrüklü çekim operasyonlarını koordine eder.',
  },
  {
    id: 'tuzuk_28',
    number: 28,
    title: 'Tütün İmalatı, Satışı ve Yetiştirme Tüzüğü',
    legalBasis: 'Tütün, Sigara ve Alkollü İçki Yasası',
    category: 'Fon & Vergi',
    summary: 'Yerli tütün yetiştiriciliği, tütün imalathane ruhsatları, sigara üretimi ve satış denetim esaslarını düzenler.',
    practicalImpact: 'Tütün ürünlerinin hammadde ekiminden mamul satışına kadar olan gümrük ve tekel denetimini sağlar.',
  },
];

export function LegislationModule({
  dossiers,
  items,
  selectedItem,
  onSelectItem,
  onSendToCalculator,
  onSearchInExplorer,
  requestedSubTab,
  requestedSubTabNonce,
}: LegislationModuleProps) {
  const [subTab, setSubTab] = useState<LegislationSubTab>(requestedSubTab ?? 'exemptions');
  const [exemptionCatFilter, setExemptionCatFilter] = useState<'all' | ExemptionTaxCategory>('all');
  const [ministryFilter, setMinistryFilter] = useState<
    'Tümü' | KktcInstitutionRelation['ministryGroup']
  >('Tümü');
  const [institutionQuery, setInstitutionQuery] = useState('');

  const [permitStatusFilter, setPermitStatusFilter] = useState<
    'Tümü' | KktcProductPermitRule['regimeStatus']
  >('Tümü');
  const [permitQuery, setPermitQuery] = useState('');

  const [controlFilter, setControlFilter] = useState<'Tümü' | RegulatoryControl['type']>('Tümü');
  const [textFilter, setTextFilter] = useState('');
  const [page, setPage] = useState(1);

  const allExemptionRules = useMemo(
    () => [...STOPAJ_EXEMPTION_RULES, ...KDV_EXEMPTION_RULES, ...FIF_EXEMPTION_RULES],
    []
  );

  const [tuzukQuery, setTuzukQuery] = useState('');
  const [tuzukCatFilter, setTuzukCatFilter] = useState<string>('Tümü');

  const filteredTuzukler = useMemo(() => {
    const q = tuzukQuery.trim().toLowerCase();
    return KKTC_CUSTOMS_REGULATIONS.filter((t) => {
      if (tuzukCatFilter !== 'Tümü' && t.category !== tuzukCatFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.legalBasis.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.practicalImpact.toLowerCase().includes(q)
      );
    });
  }, [tuzukQuery, tuzukCatFilter]);

  const filteredExemptionRules = useMemo(() => {
    if (exemptionCatFilter === 'all') return allExemptionRules;
    return allExemptionRules.filter((r) => r.taxCategory === exemptionCatFilter);
  }, [allExemptionRules, exemptionCatFilter]);

  useEffect(() => {
    if (requestedSubTab) {
      setSubTab(requestedSubTab);
    }
  }, [requestedSubTab, requestedSubTabNonce]);

  const filteredInstitutions = useMemo(() => {
    const q = institutionQuery.trim().toLowerCase();
    return KKTC_INSTITUTIONS.filter((inst) => {
      if (ministryFilter !== 'Tümü' && inst.ministryGroup !== ministryFilter) return false;
      if (!q) return true;
      return (
        inst.ministry.toLowerCase().includes(q) ||
        inst.department.toLowerCase().includes(q) ||
        inst.relationToCustoms.toLowerCase().includes(q) ||
        inst.regulatedProducts.toLowerCase().includes(q) ||
        inst.legalBasis.toLowerCase().includes(q) ||
        inst.permitTypes.some((p) => p.toLowerCase().includes(q)) ||
        inst.chapters.some((ch) => ch.includes(q))
      );
    });
  }, [ministryFilter, institutionQuery]);

  const filteredPermits = useMemo(() => {
    const q = permitQuery.trim().toLowerCase();
    return KKTC_PRODUCT_PERMIT_RULES.filter((rule) => {
      if (permitStatusFilter !== 'Tümü' && rule.regimeStatus !== permitStatusFilter) return false;
      if (!q) return true;
      return (
        rule.productGroup.toLowerCase().includes(q) ||
        rule.gtipRange.toLowerCase().includes(q) ||
        rule.primaryAuthority.toLowerCase().includes(q) ||
        rule.secondaryAuthorities.some((s) => s.toLowerCase().includes(q)) ||
        rule.requiredDocuments.some((d) => d.toLowerCase().includes(q)) ||
        rule.tradeRegimeNote.toLowerCase().includes(q)
      );
    });
  }, [permitStatusFilter, permitQuery]);

  const filteredItems = useMemo(() => {
    const q = textFilter.trim().toLowerCase();
    return items.filter((it) => {
      const matchesType =
        controlFilter === 'Tümü'
          ? it.controls.length > 0
          : it.controls.some((c) => c.type === controlFilter);
      if (!matchesType) return false;
      if (!q) return true;
      return (
        it.gtip.toLowerCase().includes(q) ||
        it.description.toLowerCase().includes(q) ||
        it.controls.some(
          (c) =>
            c.reference.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q)
        )
      );
    });
  }, [items, controlFilter, textFilter]);

  const PAGE_SIZE = 30;
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, currentPage]);

  const activeChapter = useMemo(() => {
    if (!selectedItem) return null;
    return TGTC_CHAPTERS.find((c) => c.code === selectedItem.chapterCode) ?? null;
  }, [selectedItem]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 space-y-5">
      <CustomsLawPanel dossiers={dossiers} selectedGtip={selectedItem?.gtip} />
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            KKTC Dış Ticaret Mevzuatı, Bakanlık/Daire İlişkileri ve İzin Kuralları
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            KKTC Gümrük ve Rüsumat Dairesinin diğer bakanlık ve dairelerle koordinasyonu, Dış
            Ticaret Düzenleme ve Denetim Tüzüğü kapsamında ürünlerin izin mercileri ve GTİP bazlı
            menşe analizi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setSubTab('exemptions')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'exemptions'
                ? 'bg-blue-700 text-white dark:bg-blue-600'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
            <span>Stopaj · KDV · FİF Muafiyetleri ({allExemptionRules.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('gtip')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'gtip'
                ? 'bg-blue-700 text-white dark:bg-blue-600'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>GTİP Denetim & Menşe</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('institutions')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'institutions'
                ? 'bg-blue-700 text-white dark:bg-blue-600'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Landmark className="h-3.5 w-3.5" />
            <span>Bakanlıklar & Daireler ({KKTC_INSTITUTIONS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('tuzukler')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'tuzukler'
                ? 'bg-blue-700 text-white dark:bg-blue-600'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Gümrük Dairesi Tüzükleri ({KKTC_CUSTOMS_REGULATIONS.length})</span>
          </button>
        </div>
      </div>

      {/* SUBTAB: Gümrük Dairesi 28 Tüzüğü Repertuarı */}
      {subTab === 'tuzukler' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={tuzukQuery}
                onChange={(e) => setTuzukQuery(e.target.value)}
                placeholder="28 Tüzük arasında ara (örn. antrepo, rıhtım, valiyet, kur, bandrol)..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {['Tümü', 'Harç & Ücret', 'Antrepo & Rejim', 'Muafiyet & Yolcu', 'Kıymet & Kur', 'Fon & Vergi', 'Denetim & İzin'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTuzukCatFilter(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    tuzukCatFilter === cat
                      ? 'bg-blue-700 text-white dark:bg-blue-600'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredTuzukler.map((tuzuk) => (
              <div
                key={tuzuk.id}
                className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 font-mono text-xs font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                      {tuzuk.number}
                    </span>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 font-mono">
                        {tuzuk.legalBasis}
                      </span>
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                        {tuzuk.title}
                      </h3>
                    </div>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {tuzuk.category}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {tuzuk.summary}
                </p>

                <div className="rounded border border-slate-200 bg-slate-50 p-2.5 text-[11px] space-y-1 dark:border-slate-800 dark:bg-slate-950">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Pratik Etki & Uygulama: </span>
                    <span className="text-slate-600 dark:text-slate-400">{tuzuk.practicalImpact}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 0: Stopaj, KDV (47/1992) & FİF (23/1983) Exemptions & Articles */}
      {subTab === 'exemptions' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `Tüm Maddeler (${allExemptionRules.length})` },
                  {
                    id: 'stopaj',
                    label: `Stopaj Muafiyetleri · 24/1982 (${STOPAJ_EXEMPTION_RULES.length})`,
                  },
                  {
                    id: 'kdv',
                    label: `KDV İstisna & İndirim · 47/1992 (${KDV_EXEMPTION_RULES.length})`,
                  },
                  {
                    id: 'fif',
                    label: `FİF Muafiyetleri · 23/1983 (${FIF_EXEMPTION_RULES.length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setExemptionCatFilter(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    exemptionCatFilter === tab.id
                      ? 'bg-blue-700 text-white dark:bg-blue-600'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {selectedItem && (
              <button
                type="button"
                onClick={() => onSendToCalculator(selectedItem)}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                <Calculator className="h-3.5 w-3.5" />
                <span>Hesaplayıcıda Uygula</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredExemptionRules.map((rule) => (
              <article
                key={rule.id}
                className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span
                        className={`rounded px-1.5 py-0.5 uppercase ${
                          rule.taxCategory === 'stopaj'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : rule.taxCategory === 'kdv'
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                              : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                        }`}
                      >
                        {rule.taxCategory === 'stopaj'
                          ? 'Stopaj'
                          : rule.taxCategory === 'kdv'
                            ? 'KDV'
                            : 'FİF'}
                      </span>
                      <span className="font-mono text-slate-600 dark:text-slate-400">
                        {rule.articleCode}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      {rule.title}
                    </h3>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {rule.effectType === 'exempt_zero'
                      ? '%0 Muafiyet'
                      : rule.effectType === 'cap_rate'
                        ? `%${rule.fixedRate} İndirimli`
                        : 'Yasal Tarife'}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {rule.description}
                </p>

                <div className="rounded border border-slate-200 bg-slate-50 p-2.5 text-[11px] space-y-1 dark:border-slate-800 dark:bg-slate-950">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Dayanak Mevzuat:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">{rule.lawName}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Aranan Belge / Onay:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {rule.requiredDocument}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Kapsam:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {rule.applicableScope}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 1: KKTC Ministries & Departments <-> Customs Relations */}
      {subTab === 'institutions' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {MINISTRY_GROUPS.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setMinistryFilter(grp)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      ministryFilter === grp
                        ? 'bg-blue-700 text-white dark:bg-blue-600'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={institutionQuery}
                  onChange={(e) => setInstitutionQuery(e.target.value)}
                  placeholder="Bakanlık, daire, belge veya fasıl ara..."
                  className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredInstitutions.map((inst) => (
              <article
                key={inst.id}
                className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                      <Building2 className="h-3.5 w-3.5" />
                      <span>{inst.ministry}</span>
                    </div>
                    <h2 className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      {inst.department}
                    </h2>
                  </div>
                  <span
                    className={`rounded px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                      inst.stage === 'Beyanname Öncesi Ön İzin'
                        ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                        : inst.stage === 'Özel Lisans & Güvenlik'
                          ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                          : inst.stage === 'Muafiyet & Teşvik'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                    }`}
                  >
                    {inst.stage}
                  </span>
                </div>

                <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Gümrük Dairesi ile İlişkisi:{' '}
                  </span>
                  {inst.relationToCustoms}
                </div>

                <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-950">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Düzenlediği / Aranan İzin ve Belgeler
                    </div>
                    <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-300">
                      {inst.permitTypes.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="border-t border-slate-200 pt-2 dark:border-slate-800">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Yetki Alanındaki Ürünler:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {inst.regulatedProducts}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">
                    Dayanak: {inst.legalBasis}
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {inst.chapters.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => onSearchInExplorer(ch)}
                        title={`Fasıl ${ch} ürünlerini Tarife Cetvelinde ara`}
                        className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono font-semibold text-blue-700 hover:border-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-950 dark:text-blue-400 cursor-pointer"
                      >
                        F.{ch}
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 2: Foreign Trade & Regulation Product Permit Matrix */}
      {subTab === 'permits' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {PERMIT_STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setPermitStatusFilter(status)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      permitStatusFilter === status
                        ? 'bg-blue-700 text-white dark:bg-blue-600'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={permitQuery}
                  onChange={(e) => setPermitQuery(e.target.value)}
                  placeholder="Ürün (ör. araç, et, ilaç, drone), GTİP veya kurum ara..."
                  className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <th className="py-3 pl-4 pr-2 min-w-[210px]">Ürün Grubu & GTİP Aralığı</th>
                    <th className="py-3 px-2 whitespace-nowrap">İzin Rejimi</th>
                    <th className="py-3 px-2 min-w-[210px]">Ana İzin Merci (Bakanlık · Daire)</th>
                    <th className="py-3 px-2 min-w-[200px]">Gümrük & Diğer İlgili Birimler</th>
                    <th className="py-3 px-2 min-w-[220px]">Gerekli İzin & Belgeler</th>
                    <th className="py-3 pl-2 pr-4 min-w-[220px]">Dış Ticaret & Düzenleme Notu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredPermits.map((rule) => (
                    <tr
                      key={rule.id}
                      className="align-top hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 pl-4 pr-2">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {rule.productGroup}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                            {rule.gtipRange}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSearchInExplorer(rule.searchQuery)}
                            className="text-[11px] font-medium text-slate-500 underline hover:text-blue-700 dark:text-slate-400 dark:hover:text-blue-400 cursor-pointer"
                          >
                            Cetvelde Aç
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                            rule.regimeStatus === 'Yasaklı / Özel İzin' ||
                            rule.regimeStatus === 'Kota / Mevsimsel Yasak'
                              ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                              : rule.regimeStatus === 'Ön İzin Zorunlu' ||
                                  rule.regimeStatus === 'Lisans & Ruhsat Tabi'
                                ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                : 'bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                          }`}
                        >
                          {rule.regimeStatus}
                        </span>
                      </td>
                      <td className="py-3 px-2 font-medium text-slate-900 dark:text-slate-100">
                        {rule.primaryAuthority}
                      </td>
                      <td className="py-3 px-2 text-slate-600 dark:text-slate-400">
                        <ul className="list-disc pl-4 space-y-0.5">
                          {rule.secondaryAuthorities.map((sec) => (
                            <li key={sec}>{sec}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="py-3 px-2 text-slate-700 dark:text-slate-300">
                        <ul className="list-disc pl-4 space-y-0.5">
                          {rule.requiredDocuments.map((doc) => (
                            <li key={doc}>{doc}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="py-3 pl-2 pr-4 leading-relaxed text-slate-600 dark:text-slate-400">
                        {rule.tradeRegimeNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: GTİP Regulatory Controls & Origin Matrix */}
      {subTab === 'gtip' && (
        <>
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {CONTROL_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setControlFilter(type);
                      setPage(1);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      controlFilter === type
                        ? 'bg-blue-700 text-white dark:bg-blue-600'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={textFilter}
                  onChange={(e) => {
                    setTextFilter(e.target.value);
                    setPage(1);
                  }}
                  placeholder="GTİP veya daire/tüzük ara..."
                  className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  KKTC Denetim ve Ön İzin Tabi GTİP Listesi (
                  {filteredItems.length.toLocaleString('tr-TR')})
                </h2>
              </div>

              {filteredItems.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Seçili mevzuat filtresine uygun kayıt bulunamadı.
                </div>
              ) : (
                <>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[640px] overflow-y-auto">
                    {pagedItems.map((it) => {
                      const isActive = selectedItem?.gtip === it.gtip;
                      return (
                        <div
                          key={it.gtip}
                          onClick={() => onSelectItem(it)}
                          className={`cursor-pointer p-4 transition-colors ${
                            isActive
                              ? 'bg-blue-50/70 dark:bg-blue-950/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold tabular-nums text-blue-700 dark:text-blue-400">
                              {it.gtip}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {it.controls.map((c) => c.type).join(' · ')}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-medium text-slate-900 dark:text-slate-100">
                            {it.description}
                          </p>
                          <div className="mt-2 space-y-1">
                            {it.controls.map((ctrl, idx) => (
                              <div
                                key={idx}
                                className="text-[11px] text-slate-600 dark:text-slate-400"
                              >
                                <span
                                  className={`font-semibold ${
                                    ctrl.severity === 'kritik'
                                      ? 'text-red-700 dark:text-red-400'
                                      : ctrl.severity === 'uyari'
                                        ? 'text-amber-700 dark:text-amber-400'
                                        : 'text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  [{ctrl.type}]
                                </span>{' '}
                                <span className="font-medium text-slate-700 dark:text-slate-300">
                                  {ctrl.reference}:
                                </span>{' '}
                                {ctrl.summary}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
                      <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        Sayfa {currentPage} / {totalPages} ·{' '}
                        {filteredItems.length.toLocaleString('tr-TR')} kayıt
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={currentPage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="h-7 rounded border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Önceki
                        </button>
                        <button
                          type="button"
                          disabled={currentPage >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          className="h-7 rounded border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Sonraki
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            <section className="lg:col-span-5 space-y-4">
              {selectedItem && (
                <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
                    <div>
                      <div className="font-mono text-sm font-bold tabular-nums text-blue-700 dark:text-blue-400">
                        {selectedItem.gtip}
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-900 dark:text-slate-100">
                        {selectedItem.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSendToCalculator(selectedItem)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800 shrink-0 cursor-pointer"
                    >
                      <Calculator className="h-3.5 w-3.5" />
                      <span>Hesapla</span>
                    </button>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      KKTC Menşe Rejimine Göre Vergi Karşılaştırması
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                            <th className="py-2 px-2 text-left whitespace-nowrap">Rejim / Belge</th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">GV</th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">FİF</th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">GTSF</th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">Bandrol</th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">Rıhtım</th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">Stopaj</th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">KDV</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                          <tr>
                            <td className="py-2 px-2 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              Üçüncü Ülke (D.Ü.)
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.gvThirdCountry)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                              {formatPct(selectedItem.taxes.fif)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.gtsf)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400 whitespace-nowrap">
                              {formatPct(selectedItem.taxes.bandrol)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.rihtim)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.stopaj)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.kdv)}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 px-2 font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                              Türkiye (TC Menşe)
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                              {formatPct(selectedItem.taxes.gvTR)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                              {formatPct(selectedItem.taxes.fif)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.gtsf)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400 whitespace-nowrap">
                              {formatPct(selectedItem.taxes.bandrol)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.rihtim)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.stopaj)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.kdv)}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 px-2 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              Avrupa Birliği (EUR.1)
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.gvEU)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                              {formatPct(selectedItem.taxes.fif)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.gtsf)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400 whitespace-nowrap">
                              {formatPct(selectedItem.taxes.bandrol)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.rihtim)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.stopaj)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.kdv)}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 px-2 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              STA (Tercihli Anlaşmalı)
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.gvSTA)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                              {formatPct(selectedItem.taxes.fif)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.gtsf)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400 whitespace-nowrap">
                              {formatPct(selectedItem.taxes.bandrol)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.rihtim)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.stopaj)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatPct(selectedItem.taxes.kdv)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-3 text-xs space-y-2 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                      <span>KKTC Menşe ve Uygulama Notu</span>
                    </div>
                    <p className="leading-relaxed text-slate-600 dark:text-slate-400">
                      {selectedItem.originNotes}
                    </p>
                    {activeChapter && (
                      <p className="leading-relaxed text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Fasıl {activeChapter.code} Notu:
                        </span>{' '}
                        {activeChapter.notes}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                  <FileText className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    KKTC Dış Ticaret İzin ve Menşe Belgeleri Rehberi
                  </h2>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ORIGIN_DOC_GUIDE.map((item) => (
                    <div key={item.doc} className="py-3 first:pt-0 last:pb-0 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                        <span>{item.doc}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Kapsam: {item.scope}
                      </div>
                      <p className="mt-1 text-slate-700 dark:text-slate-300">{item.advantage}</p>
                      <p className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-400">
                        Önemli Not: {item.exception}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
