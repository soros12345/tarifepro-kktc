export const currencyLaw = 'https://mevzuat.gov.ct.tr/Portals/48/Ithalatta%20Kur%20Uygulanmas%20Tuzugu.pdf';
export const vehicleLaw = 'https://mevzuat.gov.ct.tr/Portals/48/MOTORLU%20TASIT%20ARACLARI%20YAS%20SINIRLANDIRILMASI%20TUZUGU_1.pdf';
export const vehicleDocuments = 'https://ticaret.gov.ct.tr/GEREKL%C4%B0-BELGELER';
export const gazette = 'https://basimevi.gov.ct.tr/';
export const rateArchive = 'https://www.mb.gov.ct.tr/veriler/doviz_kurlari/kur_sorgulama';
const amendment2025 = 'https://basimevi.gov.ct.tr/Portals/6/2025/261.pdf?ver=2025-12-25-083348-093';

export type LawCard = {
  title: string;
  type: string;
  authority: string;
  reference: string;
  dates: string;
  regimes: string[];
  prefixes: string[];
  summary: string;
  url: string;
};

export const lawReviewedOn = '2026-11-22';
export const lawCards: LawCard[] = [
  { title: 'İthalatta Kur Uygulanması Tüzüğü', type: 'Tüzük', authority: 'Merkezi Mevzuat Dairesi',
    reference: 'Gümrük ve İstihsal Yasası md. 158(1) · Tüzük md. 3–4 ve geçici madde',
    dates: 'A.E.1069/2025 dahil birleştirilmiş metin', regimes: ['İthalat', 'Antrepo'], prefixes: [],
    summary: 'Uygulanacak kur türü ve tarihini tescil, fatura dövizi, üretim ülkesi ve rejime göre kontrol edin. Bankanın tarihsel efektif satış tablosu karşılaştırma amacıyla açılır.',
    url: currencyLaw },
  { title: 'Motorlu Taşıt Araçları Yaş Sınırlandırılması Tüzüğü', type: 'Tüzük', authority: 'Merkezi Mevzuat Dairesi',
    reference: 'Md. 5–7 · Yaş, iş araçları ve yerleşmeye gelen kişilere ilişkin hükümler',
    dates: 'A.E.1068/2025 dahil birleştirilmiş metin', regimes: ['İthalat', 'Araç'], prefixes: ['8702', '8703', '8704', '8705', '8711'],
    summary: 'Araç sınıfı, belgeye dayalı tarih, limana varış, direksiyon yönü ve özel izin koşullarını birlikte kontrol edin.',
    url: vehicleLaw },
  { title: 'İthalatı ve İhracatı (Düzenleme ve Denetim) Tüzüğü', type: 'Tüzük', authority: 'Merkezi Mevzuat Dairesi',
    reference: 'Ön izne tabi mallar ve ilgili kurum listeleri',
    dates: 'Son değişikliği Resmî Gazete arşivinden karşılaştırın', regimes: ['İthalat', 'İhracat'], prefixes: [],
    summary: 'Ön izin, kısıtlama ve ilgili idareyi ürün tanımı ve tüzük listesinden kontrol edin.',
    url: 'https://mevzuat.gov.ct.tr/Portals/48/ITHALATI%20ve%20IHRACATI%28Duzenleme%20ve%20Denetim%29%20TUZUGU_1.pdf' },
  { title: 'Gümrük Tarife Cetveli · Resmî Gazete 97/2026', type: 'Cetvel', authority: 'Devlet Basımevi',
    reference: 'Ek cetvel · Örnek pozisyon 15.09',
    dates: 'Belgeye ait yürürlük maddesi ve sonraki değişiklikler kontrol edilmeli', regimes: ['İthalat'], prefixes: ['1509'],
    summary: 'Pozisyonun eşya tanımını ve farklı vergi sütunlarını karşılaştırın. Buradaki 15.09 etiketi örnek arama bağlantısıdır.',
    url: 'https://basimevi.gov.ct.tr/Portals/6/2026/97.pdf' },
  { title: '47/1992 Katma Değer Vergisi Yasası ile ilgili tebliğler', type: 'Yasa ve tebliğ', authority: 'Vergi Dairesi',
    reference: '47/1992 · İlgili tebliğ dizini', dates: 'Her tebliğin yürürlük tarihi kendi metninden kontrol edilir',
    regimes: ['İthalat'], prefixes: [], summary: 'İthalde KDV incelemesi için ilgili tebliğleri ve varsa istisnaları bulun.',
    url: 'https://vergi.gov.ct.tr/?q=node%2F110' },
  { title: 'Araç ithalatı için gerekli belgeler', type: 'Başvuru rehberi', authority: 'Ticaret Dairesi',
    reference: 'Gerçek ve tüzel kişi araç izin başvuruları', dates: 'Başvuruda güncel formu kullanın',
    regimes: ['İthalat', 'Araç'], prefixes: ['8702', '8703', '8704', '8705', '8711'],
    summary: 'Başvuru türüne göre formu ve ilgili kanıtları kontrol edin.',
    url: vehicleDocuments },
];

export const lawChanges = [
  { id: 'AE-1026-2026', title: 'Akaryakıt FİF cetveli · 27.10/2710', published: '2026-11-04',
    from: '2026-11-05', until: '', prefixes: ['2710'], regimes: ['ithalat', 'antrepo'],
    url: 'https://basimevi.gov.ct.tr/Portals/6/2026/215.pdf',
    previousUrl: 'https://basimevi.gov.ct.tr/Portals/6/2026/211.pdf',
    before: 'Değişiklikten önce geçerli FİF cetvelindeki miktar ve koşullar kontrol edilir.',
    after: 'A.E.1026/2026, ek cetvelde belirtilen 2710 pozisyonu altındaki miktar, oran ve koşulları değiştirir. Bu kayıt, daha sonraki emirnamelerin kontrolünü gerektirir.' },
  { id: 'AE-1068-2025', title: 'Motorlu taşıt yaş sınırı · geçici düzenleme', published: '2025-12-30',
    from: '2026-01-01', until: '2026-01-05', prefixes: ['8702', '8703', '8704', '8705', '8711'],
    regimes: ['ithalat', 'antrepo'], url: amendment2025, previousUrl: vehicleLaw,
    before: 'Yaş ve izin kontrolleri aracın sınıfına ve uygulanabilir tüzük hükümlerine göre değerlendirilir.',
    after: 'A.E.1068/2025, belirli araçlar için 5 Ocak 2026 dahil geçici bir düzenleme içeriyordu. Kapsamı geçici madde ve dosya belgeleriyle karşılaştırın.' },
  { id: 'AE-1069-2025', title: 'Antrepodaki araçlarda geçici kur uygulaması', published: '2025-12-30',
    from: '2026-01-01', until: '2026-01-05', prefixes: ['8702', '8703', '8704', '8705', '8711'],
    regimes: ['antrepo'], url: amendment2025, previousUrl: currencyLaw,
    before: 'Antrepoya giriş ve gümrükleme tarihi ayrımı, dosyaya uygulanacak kur için incelenir.',
    after: 'A.E.1069/2025 kapsamındaki geçici hesapta 2020 öncesi antrepo girişleri ve sonraki girişler için farklı tarih dayanakları vardı. Geçici pencere 5 Ocak 2026 dahil sona erdi.' },
] as const;

export function matchLawChange(change: typeof lawChanges[number], gtip: string, regime: string, date?: string) {
  const digits = gtip.replace(/\D/g, '');
  if (!change.prefixes.some((prefix) => digits.startsWith(prefix)) ||
      !(change.regimes as readonly string[]).includes(regime)) return false;
  return !date || (date >= change.from && (!change.until || date <= change.until));
}
