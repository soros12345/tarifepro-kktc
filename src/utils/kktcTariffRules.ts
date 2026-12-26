import { TGTC_CHAPTERS } from '../data/tgtcSections';
import { RegulatoryControl, TariffItem, TariffTaxes } from '../types/tariff';

const CHAPTER_SECTION_MAP = new Map<string, string>(
  TGTC_CHAPTERS.map((c) => [c.code, c.sectionId])
);

export function formatGtipCode(raw12: string): string {
  return `${raw12.slice(0, 4)}.${raw12.slice(4, 6)}.${raw12.slice(6, 8)}.${raw12.slice(8, 10)}.${raw12.slice(10, 12)}`;
}

function getFifRate(rawCode: string, chapter: string, heading: string, descLower: string): number {
  if (
    chapter === '30' ||
    chapter === '31' ||
    chapter === '99' ||
    heading === '2309' ||
    heading === '1209' ||
    heading === '8713' ||
    (heading >= '1001' && heading <= '1005') ||
    descLower.includes('damızlık') ||
    descLower.includes('damizlik')
  ) {
    return 0;
  }

  if (chapter === '02') return heading === '0207' ? 25 : 18;
  if (chapter === '04') {
    if (heading === '0407') return 25;
    if (heading === '0409') return 15;
    return 20;
  }
  if (chapter === '07' || chapter === '08') {
    if (heading === '0701' || heading === '0805') return 25;
    if (heading === '0702') return 20;
    return 12;
  }
  if (chapter === '11') return 15; // Un, irmik, nişasta (yerli değirmencilik koruması)
  if (heading === '1509') return 20;
  if (heading === '1512' || heading === '1515' || heading === '1517') return 12;
  if (chapter === '16') return 18;
  if (heading === '1902' || heading === '2105') return 15;
  if (chapter === '17' || chapter === '18' || chapter === '19' || chapter === '20') return 10;
  if (heading === '2201') return 15;
  if (heading === '2202') return 22;
  if (heading === '2203') return 35;
  if (heading === '2204' || heading === '2205' || heading === '2206') return 45;
  if (heading === '2207' || heading === '2208') return 60;
  if (chapter === '24') return 45;
  if (heading === '2515' || heading === '2516' || heading === '2520') return 12;
  if (heading === '2523') return 15;
  if (heading === '2710' || heading === '2711') return 18;
  if (heading === '3303' || heading === '3304' || heading === '3305' || heading === '3307') return 12;
  if (heading === '3401' || heading === '3402') return 10;
  if (
    heading === '3916' ||
    heading === '3917' ||
    heading === '3920' ||
    heading === '3921' ||
    heading === '3923' ||
    heading === '3925'
  ) {
    return 12;
  }
  if (heading === '4011') return 8;
  if (heading === '4202' || chapter === '64') return 8;
  if (heading === '4418') return 12;
  if (heading === '4818' || heading === '4819') return 10;
  if (chapter === '57' || heading === '6302' || heading === '6303') return 10;
  if (heading === '6802' || heading === '6810' || heading === '7008') return 10;
  if (
    heading === '7213' ||
    heading === '7214' ||
    heading === '7308' ||
    heading === '7314' ||
    heading === '7604' ||
    heading === '7610'
  ) {
    return 12;
  }
  if (rawCode.startsWith('841912') || rawCode.startsWith('841919')) return 10;
  if (rawCode.startsWith('854340')) return 25;
  if (heading === '8544') return 8;
  if (heading === '8701') return 0;
  if (heading === '8703') {
    if (rawCode.startsWith('870380')) return 5; // Tam elektrikli (BEV) teşvikli
    if (
      rawCode.startsWith('870340') ||
      rawCode.startsWith('870350') ||
      rawCode.startsWith('870360') ||
      rawCode.startsWith('870370')
    ) {
      return 10; // Hibrit (HEV/PHEV)
    }
    if (rawCode.startsWith('870321')) return 12;
    if (rawCode.startsWith('870322') || rawCode.startsWith('870331')) return 15;
    if (rawCode.startsWith('870323') || rawCode.startsWith('870332')) return 20;
    if (rawCode.startsWith('870324') || rawCode.startsWith('870333')) return 35;
    return 20;
  }
  if (heading === '8702') return 15;
  if (heading === '8704') return 12;
  if (heading === '8711') return 10;
  if (heading === '9401' || heading === '9403' || heading === '9404') return 18;
  return 0;
}

function getGtsfRate(rawCode: string, chapter: string, heading: string): number {
  if (rawCode.startsWith('854340')) return 15;
  if (heading === '2402') return 25;
  if (chapter === '24') return 15;
  if (heading === '2203') return 12;
  if (heading >= '2204' && heading <= '2206') return 15;
  if (heading === '2207' || heading === '2208') return 20;
  if (heading === '8703') {
    if (rawCode.startsWith('870380')) return 5;
    if (
      rawCode.startsWith('870340') ||
      rawCode.startsWith('870350') ||
      rawCode.startsWith('870360') ||
      rawCode.startsWith('870370')
    ) {
      return 12;
    }
    if (rawCode.startsWith('870321')) return 15;
    if (rawCode.startsWith('870322') || rawCode.startsWith('870331')) return 18;
    if (rawCode.startsWith('870323') || rawCode.startsWith('870332')) return 22;
    if (rawCode.startsWith('870324') || rawCode.startsWith('870333')) return 30;
    return 18;
  }
  if (heading === '8704' || heading === '8711') return 10;
  if (heading === '8903') return 15;
  if (heading === '2710' || heading === '2711') return 8;
  if (heading === '3303') return 6;
  if (chapter === '43' || (heading >= '7113' && heading <= '7117') || heading === '9101') return 10;
  return 0;
}

function getBandrolRate(rawCode: string, chapter: string, heading: string): number {
  // 51/2026 Sayılı BRTK Bandrol Yasası + Tütün/Alkol Bandrolü
  if (rawCode.startsWith('854340') || heading === '2404') return 3;
  if (heading === '2402' || heading === '2403' || (heading >= '2203' && heading <= '2208')) return 1;
  if (
    heading === '8471' ||
    heading === '8517' ||
    heading === '8518' ||
    heading === '8519' ||
    heading === '8521' ||
    heading === '8523' ||
    heading === '8525' ||
    heading === '8527' ||
    heading === '8528' ||
    rawCode.startsWith('950450')
  ) {
    return 1;
  }
  if (
    (heading >= '8701' && heading <= '8705') ||
    heading === '8711' ||
    heading === '8903'
  ) {
    return 0.3;
  }
  if (chapter === '24') return 1;
  return 0;
}

function getKdvRate(rawCode: string, chapter: string, heading: string): number {
  if (
    chapter === '30' ||
    chapter === '31' ||
    chapter === '99' ||
    heading === '4901' ||
    heading === '4902' ||
    heading === '4903' ||
    heading === '1905' ||
    heading === '2309' ||
    heading === '8713' ||
    rawCode.startsWith('0401') ||
    rawCode.startsWith('1101') ||
    (heading >= '1001' && heading <= '1005')
  ) {
    return 0;
  }
  const chNum = Number(chapter);
  if (
    (chNum >= 1 && chNum <= 15) ||
    rawCode.startsWith('190110') ||
    heading === '1902' ||
    heading === '2201' ||
    heading === '2711' ||
    chapter === '49' ||
    (heading >= '9018' && heading <= '9022') ||
    heading === '8701' ||
    rawCode.startsWith('854143')
  ) {
    return 5;
  }
  if (
    (chNum >= 16 && chNum <= 21) ||
    (chNum >= 50 && chNum <= 64) ||
    heading === '8471' ||
    rawCode.startsWith('870380')
  ) {
    return 10;
  }
  if (
    (heading >= '2203' && heading <= '2208') ||
    chapter === '24' ||
    rawCode.startsWith('854340') ||
    heading === '3303' ||
    (heading >= '7113' && heading <= '7117') ||
    heading === '9101' ||
    heading === '8903' ||
    chapter === '43'
  ) {
    return 20;
  }
  if (heading === '8703') {
    if (
      rawCode.startsWith('870340') ||
      rawCode.startsWith('870350') ||
      rawCode.startsWith('870360') ||
      rawCode.startsWith('870370')
    ) {
      return 16; // Hibrit binek
    }
    return 20; // İçten yanmalı binek
  }
  return 16;
}

function getRihtimRate(_chapter: string, heading: string): number {
  // Genel eşyalarda rıhtım resmi uygulanmaz (%0); motorlu taşıtlar ve yat/teknelerde %4,5
  if (
    heading === '8702' ||
    heading === '8703' ||
    heading === '8704' ||
    heading === '8711' ||
    heading === '8903'
  ) {
    return 4.5;
  }
  return 0;
}

function getStopajRate(chapter: string, heading: string, descLower: string): number {
  if (chapter === '99' || heading === '8713') return 0;
  if (heading >= '1001' && heading <= '1005') return 0; // TÜK temel hububat
  if (descLower.includes('damızlık') || descLower.includes('damizlik')) return 0;
  return 4;
}

export interface AuthorityFilterOption {
  id: string;
  label: string;
}

export const AUTHORITY_FILTER_OPTIONS: AuthorityFilterOption[] = [
  { id: 'all', label: 'Tüm İzin Mercileri (Bakanlık / Daire)' },
  { id: 'ticaret', label: 'Ekonomi ve Enerji Bak. · Ticaret Dairesi' },
  { id: 'sanayi_enerji', label: 'Ekonomi ve Enerji Bak. · Sanayi / Akaryakıt / Serbest Liman' },
  { id: 'veteriner', label: 'Tarım ve Doğal Kaynaklar Bak. · Veteriner / Hayvancılık' },
  { id: 'tarim', label: 'Tarım ve Doğal Kaynaklar Bak. · Tarım Dairesi' },
  { id: 'tuk', label: 'Tarım ve Doğal Kaynaklar Bak. · TÜK (Toprak Ürünleri)' },
  { id: 'orman_maden', label: 'Tarım ve Doğal Kaynaklar Bak. · Orman / Jeoloji' },
  { id: 'ilac', label: 'Sağlık Bak. · İlaç ve Eczacılık Dairesi' },
  { id: 'temel_saglik', label: 'Sağlık Bak. · Temel Sağlık & Devlet Laboratuvarı' },
  { id: 'bthk', label: 'Bayındırlık ve Ulaştırma Bak. · BTHK (MCKS)' },
  { id: 'trafik_liman_sivil', label: 'Bayındırlık ve Ulaştırma Bak. · Trafik / Liman / Sivil Havacılık' },
  { id: 'cevre_eski_eser', label: 'Turizm, Kültür ve Çevre Bak. · Çevre / Eski Eserler' },
  { id: 'pgm', label: 'İçişleri Bak. · PGM / Nüfus ve Muhaceret' },
  { id: 'calisma_olcu', label: 'Çalışma Dairesi (İş Güvenliği) & Ölçü-Tartı Birimi' },
  { id: 'egitim_posta', label: 'Milli Eğitim / Dışişleri Protokol / DPÖ Teşvik / Posta' },
  { id: 'brtk', label: 'BRTK (51/2026 Bandrol) & Maliye Gümrük' },
  { id: 'genel', label: 'Genel İthalat (Özel Ön İzin Gerektirmez)' },
];

export interface ItemAuthoritySummary {
  id: string;
  ministry: string;
  department: string;
  shortLabel: string;
  permitStage: string;
  severity: 'kritik' | 'uyari' | 'bilgi';
}

export function getItemAuthorities(
  item: Pick<TariffItem, 'rawCode' | 'chapterCode' | 'headingCode' | 'taxes'>
): ItemAuthoritySummary[] {
  const list: ItemAuthoritySummary[] = [];
  const rawCode = item.rawCode;
  const chapter = item.chapterCode;
  const heading = item.headingCode;
  const chNum = Number(chapter);

  const pushUnique = (entry: ItemAuthoritySummary) => {
    if (!list.some((x) => x.id === entry.id && x.department === entry.department)) {
      list.push(entry);
    }
  };

  // Veteriner Dairesi
  if (chNum >= 1 && chNum <= 5 || chapter === '16' || chapter === '23' || chapter === '41') {
    pushUnique({
      id: 'veteriner',
      ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
      department: 'Veteriner Dairesi',
      shortLabel: 'Tarım Bak. · Veteriner Dairesi',
      permitStage: 'Ön İzin & Liman Muayenesi',
      severity: chNum <= 4 ? 'kritik' : 'uyari',
    });
  }

  // TÜK (Toprak Ürünleri Kurumu)
  if (chapter === '10' || chapter === '11' || heading === '2302' || heading === '2304' || heading === '2309') {
    pushUnique({
      id: 'tuk',
      ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
      department: 'Toprak Ürünleri Kurumu (TÜK)',
      shortLabel: 'Tarım Bak. · TÜK',
      permitStage: 'Kota & İthalat İzni',
      severity: 'kritik',
    });
  }

  // Tarım Dairesi (Zirai Karantina)
  if ((chNum >= 6 && chNum <= 14) || chapter === '31' || heading === '3808') {
    pushUnique({
      id: 'tarim',
      ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
      department: 'Tarım Dairesi (Zirai Karantina)',
      shortLabel: 'Tarım Bak. · Tarım Dairesi',
      permitStage: chapter === '31' || heading === '3808' ? 'Ruhsat & Ön İzin' : 'Zirai Karantina',
      severity: chapter === '07' || chapter === '08' || chapter === '31' || heading === '3808' ? 'kritik' : 'uyari',
    });
  }

  // Orman & Jeoloji/Maden Dairesi
  if (chapter === '44') {
    pushUnique({
      id: 'orman_maden',
      ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
      department: 'Orman Dairesi',
      shortLabel: 'Tarım Bak. · Orman Dairesi',
      permitStage: 'ISPM-15 & Karantina',
      severity: 'uyari',
    });
  } else if (chapter === '25') {
    pushUnique({
      id: 'orman_maden',
      ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
      department: 'Jeoloji ve Maden Dairesi',
      shortLabel: 'Tarım Bak. · Jeoloji ve Maden',
      permitStage: 'Standart & Maden İzni',
      severity: 'bilgi',
    });
  }

  // Sağlık Bakanlığı - İlaç ve Eczacılık Dairesi
  if (
    chapter === '30' ||
    (heading >= '2936' && heading <= '2941') ||
    heading === '3822' ||
    (heading >= '9018' && heading <= '9022') ||
    heading === '2404' ||
    rawCode.startsWith('854340')
  ) {
    pushUnique({
      id: 'ilac',
      ministry: 'Sağlık Bakanlığı',
      department: 'İlaç ve Eczacılık Dairesi',
      shortLabel: 'Sağlık Bak. · İlaç ve Eczacılık',
      permitStage: 'Ön İzin & Kayıt',
      severity: 'kritik',
    });
  }

  // Sağlık Bakanlığı - Temel Sağlık Hizmetleri & Devlet Laboratuvarı
  if (
    chapter === '09' ||
    chapter === '15' ||
    (chNum >= 17 && chNum <= 22) ||
    chapter === '24' ||
    chapter === '33' ||
    chapter === '34'
  ) {
    pushUnique({
      id: 'temel_saglik',
      ministry: 'Sağlık Bakanlığı',
      department: 'Temel Sağlık Hizmetleri & Devlet Laboratuvarı Dairesi',
      shortLabel: 'Sağlık Bak. · Temel Sağlık & Lab',
      permitStage: 'Numune Analizi & Etiket',
      severity: chapter === '22' || chapter === '24' || chapter === '33' ? 'kritik' : 'uyari',
    });
  }

  // Çalışma Dairesi (İş Güvenliği / Basınçlı Kap) & Ölçü-Tartı Birimi
  if (
    heading === '7311' ||
    (heading >= '8402' && heading <= '8404') ||
    heading === '8423' ||
    (heading >= '8425' && heading <= '8428') ||
    heading === '9028'
  ) {
    pushUnique({
      id: 'calisma_olcu',
      ministry:
        heading === '8423' || heading === '9028'
          ? 'Ekonomi ve Enerji Bakanlığı'
          : 'Çalışma ve Sosyal Güvenlik Bakanlığı',
      department:
        heading === '8423' || heading === '9028'
          ? 'Ölçü ve Tartı Aletleri Birimi'
          : 'Çalışma Dairesi (İş Güvenliği & CE)',
      shortLabel:
        heading === '8423' || heading === '9028'
          ? 'Ekonomi Bak. · Ölçü & Tartı'
          : 'Çalışma Bak. · İş Güvenliği',
      permitStage:
        heading === '8423' || heading === '9028'
          ? 'Tip Onayı & Kalibrasyon'
          : 'CE & Basınç/Kaldırma Onayı',
      severity: 'uyari',
    });
  }

  // Milli Eğitim / Dışişleri Protokol / DPÖ Teşvik / Engelli & Özel Muafiyetler
  if (chapter === '49' || chapter === '99' || heading === '8713') {
    pushUnique({
      id: 'egitim_posta',
      ministry:
        chapter === '49'
          ? 'Milli Eğitim Bakanlığı'
          : 'Dışişleri / İçişleri / Maliye Koordinasyonu',
      department:
        chapter === '49'
          ? 'Eğitim Araçları & Yayın Birimi'
          : heading === '8713'
            ? 'Sağlık Kurulu & Gümrük Muafiyet Birimi'
            : 'Protokol / Muhaceret / Hazine Muafiyet',
      shortLabel:
        chapter === '49'
          ? 'Milli Eğitim · Yayın (%0–5 KDV)'
          : 'Protokol / Muhaceret / Muafiyet',
      permitStage: chapter === '49' ? 'Eğitim Muafiyeti (%0 KDV)' : 'Takrir / İkamet / Engelli Onayı',
      severity: 'bilgi',
    });
  }

  // İçişleri Bakanlığı - PGM
  if (chapter === '36' || chapter === '93') {
    pushUnique({
      id: 'pgm',
      ministry: 'İçişleri Bakanlığı',
      department: 'Polis Genel Müdürlüğü (PGM)',
      shortLabel: 'İçişleri Bak. · PGM',
      permitStage: 'Bakanlar Kurulu / PGM Özel İzni',
      severity: 'kritik',
    });
  }

  // Bayındırlık ve Ulaştırma - BTHK
  if (
    heading === '8471' ||
    heading === '8517' ||
    heading === '8525' ||
    heading === '8526' ||
    heading === '8527' ||
    heading === '8806'
  ) {
    pushUnique({
      id: 'bthk',
      ministry: 'Bayındırlık ve Ulaştırma Bakanlığı',
      department: 'BTHK (MCKS & Tip Onayı)',
      shortLabel: 'Ulaştırma Bak. · BTHK',
      permitStage: 'Tip Onayı & IMEI',
      severity: heading === '8517' || heading === '8525' ? 'kritik' : 'uyari',
    });
  }

  // Bayındırlık ve Ulaştırma - Trafik / Liman / Sivil Havacılık
  if (chapter === '87' && heading !== '8708' && heading !== '8712') {
    pushUnique({
      id: 'trafik_liman_sivil',
      ministry: 'Bayındırlık ve Ulaştırma Bakanlığı',
      department: 'Trafik Dairesi',
      shortLabel: 'Ulaştırma Bak. · Trafik Dairesi',
      permitStage: 'Tescil & Muayene',
      severity: 'uyari',
    });
  } else if (chapter === '88') {
    pushUnique({
      id: 'trafik_liman_sivil',
      ministry: 'Bayındırlık ve Ulaştırma Bakanlığı',
      department: 'Sivil Havacılık Dairesi',
      shortLabel: 'Ulaştırma Bak. · Sivil Havacılık',
      permitStage: 'İHA / Hava Taşıtı İzni',
      severity: 'kritik',
    });
  } else if (chapter === '89') {
    pushUnique({
      id: 'trafik_liman_sivil',
      ministry: 'Bayındırlık ve Ulaştırma Bakanlığı',
      department: 'Limanlar Dairesi',
      shortLabel: 'Ulaştırma Bak. · Limanlar Dairesi',
      permitStage: 'Denize Elverişlilik & Kayıt',
      severity: 'uyari',
    });
  }

  // Turizm, Kültür ve Çevre Bakanlığı
  if (
    heading === '8415' ||
    heading === '8507' ||
    heading === '4012' ||
    heading === '3923' ||
    chapter === '28' ||
    chapter === '29' ||
    (chapter === '38' && heading !== '3808' && heading !== '3822')
  ) {
    pushUnique({
      id: 'cevre_eski_eser',
      ministry: 'Turizm, Kültür ve Çevre Bakanlığı',
      department: 'Çevre Koruma Dairesi',
      shortLabel: 'Çevre Bak. · Çevre Koruma',
      permitStage: heading === '4012' ? 'İthalatı Yasaklı' : 'F-Gaz / Atık Onayı',
      severity: heading === '4012' || heading === '8415' ? 'kritik' : 'uyari',
    });
  } else if (chapter === '97') {
    pushUnique({
      id: 'cevre_eski_eser',
      ministry: 'Turizm, Kültür ve Çevre Bakanlığı',
      department: 'Eski Eserler ve Müzeler Dairesi',
      shortLabel: 'Çevre Bak. · Eski Eserler',
      permitStage: 'Ekspertiz & İzin',
      severity: 'kritik',
    });
  }

  // Ekonomi ve Enerji Bakanlığı - Akaryakıt / Sanayi
  if (chapter === '27') {
    pushUnique({
      id: 'sanayi_enerji',
      ministry: 'Ekonomi ve Enerji Bakanlığı',
      department: 'Enerji / Akaryakıt Birimi',
      shortLabel: 'Ekonomi Bak. · Akaryakıt Birimi',
      permitStage: 'Dağıtım Lisansı',
      severity: 'kritik',
    });
  } else if (rawCode.startsWith('854143') || (chapter === '84' && heading !== '8471')) {
    pushUnique({
      id: 'sanayi_enerji',
      ministry: 'Ekonomi ve Enerji Bakanlığı',
      department: 'Sanayi Dairesi / Teşvik & YEK',
      shortLabel: 'Ekonomi Bak. · Sanayi Dairesi',
      permitStage: 'Teşvik / YEK Uygunluğu',
      severity: 'bilgi',
    });
  }

  // Ekonomi ve Enerji Bakanlığı - Ticaret Dairesi (Özel Ön İzin / Yerli Koruma / Kota)
  if (
    chapter === '02' ||
    chapter === '04' ||
    chapter === '07' ||
    chapter === '08' ||
    chapter === '11' ||
    heading === '1509' ||
    heading === '1902' ||
    (heading >= '2203' && heading <= '2208') ||
    heading === '2523' ||
    chapter === '39' ||
    chapter === '40' ||
    heading === '4418' ||
    chapter === '64' ||
    heading === '7213' ||
    heading === '7214' ||
    heading === '7604' ||
    heading === '7610' ||
    (chapter === '87' && heading !== '8708' && heading !== '8712') ||
    chapter === '94'
  ) {
    pushUnique({
      id: 'ticaret',
      ministry: 'Ekonomi ve Enerji Bakanlığı',
      department: 'Ticaret Dairesi',
      shortLabel: 'Ekonomi Bak. · Ticaret Dairesi',
      permitStage: chapter === '87' ? 'Araç Ön İzni (5 Yaş/RHD)' : 'İthal İzni / Kota',
      severity: chapter === '87' || chapter === '02' || chapter === '04' ? 'kritik' : 'uyari',
    });
  }

  // BRTK 51/2026 Bandrol / Maliye
  if (item.taxes.bandrol > 0) {
    pushUnique({
      id: 'brtk',
      ministry: 'BRTK & Maliye Bakanlığı',
      department: '51/2026 Bandrol / Gümrük Dairesi',
      shortLabel: `BRTK · %${item.taxes.bandrol} Bandrol`,
      permitStage: 'Bandrol Tahakkuku',
      severity: item.taxes.bandrol >= 1 ? 'kritik' : 'uyari',
    });
  }

  if (list.length === 0) {
    pushUnique({
      id: 'genel',
      ministry: 'Ekonomi ve Enerji Bakanlığı',
      department: 'Ticaret Dairesi (Genel İthalatçı Kaydı)',
      shortLabel: 'Serbest (Genel Ticaret Kaydı)',
      permitStage: 'Özel Ön İzin Gerektirmez',
      severity: 'bilgi',
    });
  }

  return list;
}

function getControls(
  rawCode: string,
  chapter: string,
  heading: string,
  taxes: TariffTaxes
): RegulatoryControl[] {
  const controls: RegulatoryControl[] = [];
  const chNum = Number(chapter);

  if (taxes.bandrol > 0) {
    controls.push({
      type: 'Bandrol (BRTK)',
      ministry: 'Özerk Kurum / Maliye Koordinasyonu',
      department: 'BRTK & Gümrük Dairesi',
      reference:
        taxes.bandrol === 3 ||
        heading === '8471' ||
        heading === '8517' ||
        heading === '8518' ||
        heading === '8528' ||
        rawCode.startsWith('950450') ||
        chapter === '87' ||
        chapter === '89'
          ? '51/2026 Sayılı BRTK Bandrol Yasası'
          : 'KKTC Tütün/Alkol & BRTK Bandrol Mevzuatı',
      summary: `CIF gümrük kıymeti üzerinden %${taxes.bandrol} oranında bandrol ücreti tahakkuk ettirilir.`,
      severity: taxes.bandrol >= 1 ? 'kritik' : 'uyari',
    });
  }

  if (taxes.fif >= 15) {
    controls.push({
      type: 'FİF Özel Tarife',
      ministry: 'Maliye / Ekonomi ve Enerji Bakanlığı',
      department: 'Gümrük ve Rüsumat Dairesi',
      reference: 'KKTC Fiyat İstikrar Fonu (FİF) Tüzüğü',
      summary: `Yerli üretim/piyasa dengesi gereği CIF üzerinden %${taxes.fif} oranında Fiyat İstikrar Fonu uygulanır.`,
      severity: taxes.fif >= 25 ? 'kritik' : 'uyari',
    });
  }

  if ((chNum >= 1 && chNum <= 5) || chapter === '16' || chapter === '23' || chapter === '41') {
    controls.push({
      type: 'Tarım & Veteriner',
      ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
      department: 'Veteriner Dairesi',
      reference: 'Tarım ve Doğal Kaynaklar Bakanlığı · Veteriner Dairesi',
      summary: 'Canlı hayvan, et, süt, yumurta, su ürünleri ve yemlerde Veteriner İthal Ön İzni ve liman muayenesi zorunludur.',
      severity: chNum <= 4 ? 'kritik' : 'uyari',
    });
  }

  if (chapter === '10' || chapter === '11' || heading === '2302' || heading === '2304' || heading === '2309') {
    controls.push({
      type: 'Kota / Yasak',
      ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
      department: 'Toprak Ürünleri Kurumu (TÜK)',
      reference: 'Tarım ve Doğal Kaynaklar Bakanlığı · Toprak Ürünleri Kurumu (TÜK)',
      summary: 'Tahıl, buğday, arpa, mısır, un ve yem hammaddelerinde TÜK ithalat izni / kota onayı ve Tarım Dairesi karantinası aranır.',
      severity: 'kritik',
    });
  }

  if ((chNum >= 6 && chNum <= 14) || chapter === '31' || heading === '3808') {
    controls.push({
      type: 'Tarım & Veteriner',
      ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
      department: 'Tarım Dairesi',
      reference: 'Tarım ve Doğal Kaynaklar Bakanlığı · Tarım Dairesi (Zirai Karantina)',
      summary:
        chapter === '31' || heading === '3808'
          ? 'Kimyevi gübre ve zirai mücadele ilaçları Tarım Dairesi ruhsat ve ithal ön iznine tabidir.'
          : 'Bitkisel ürün, taze sebze-meyve, fidan ve tohumlarda Zirai Karantina Kontrolü ve Bitki Sağlığı Sertifikası aranır.',
      severity: chNum === 7 || chNum === 8 || chapter === '31' || heading === '3808' ? 'kritik' : 'uyari',
    });
  }

  if (
    chapter === '30' ||
    (heading >= '2936' && heading <= '2941') ||
    heading === '3822' ||
    (heading >= '9018' && heading <= '9022') ||
    heading === '2404' ||
    rawCode.startsWith('854340')
  ) {
    controls.push({
      type: 'Sağlık / İlaç',
      ministry: 'Sağlık Bakanlığı',
      department: 'İlaç ve Eczacılık Dairesi',
      reference: 'Sağlık Bakanlığı · İlaç ve Eczacılık Dairesi',
      summary: 'Beşeri/veteriner ilaç, tıbbi cihaz, diagnostik kit ve nikotin içeriklerinde İlaç ve Eczacılık Dairesi kaydı ve ön izin onayı gerekir.',
      severity: 'kritik',
    });
  }

  if (
    chapter === '09' ||
    chapter === '15' ||
    (chNum >= 17 && chNum <= 22) ||
    chapter === '24' ||
    chapter === '33' ||
    chapter === '34'
  ) {
    controls.push({
      type: 'Sağlık / İlaç',
      ministry: 'Sağlık Bakanlığı',
      department: 'Temel Sağlık Hizmetleri Dairesi',
      reference: 'Sağlık Bakanlığı · Temel Sağlık Hizmetleri Dairesi',
      summary: 'Gıda, içecek, gıda takviyesi, kozmetik, deterjan ve tütün ürünlerinde etiket uyumu ve Devlet Laboratuvarı analiz kontrolü yapılır.',
      severity: chapter === '22' || chapter === '24' || chapter === '33' ? 'kritik' : 'uyari',
    });
  }

  if (
    heading === '8471' ||
    heading === '8517' ||
    heading === '8525' ||
    heading === '8526' ||
    heading === '8527' ||
    heading === '8806'
  ) {
    controls.push({
      type: 'BTHK Tip Onayı',
      ministry: 'Bayındırlık ve Ulaştırma Bakanlığı',
      department: 'BTHK (MCKS)',
      reference: 'Bayındırlık ve Ulaştırma Bakanlığı · BTHK (MCKS)',
      summary: 'Telsiz, modem, Bluetooth/Wi-Fi ve GSM cihazları için BTHK tip onayı; telefonlarda MCKS IMEI kaydı zorunludur.',
      severity: heading === '8517' || heading === '8525' ? 'kritik' : 'uyari',
    });
  }

  if (
    heading === '8415' ||
    heading === '8507' ||
    heading === '4012' ||
    heading === '3923' ||
    chapter === '28' ||
    chapter === '29' ||
    (chapter === '38' && heading !== '3808' && heading !== '3822')
  ) {
    controls.push({
      type: 'Çevre / Standart',
      ministry: 'Turizm, Kültür ve Çevre Bakanlığı',
      department: 'Çevre Koruma Dairesi',
      reference: 'Turizm, Kültür ve Çevre Bakanlığı · Çevre Koruma Dairesi',
      summary:
        heading === '4012'
          ? 'Kullanılmış/çıkma otomobil lastiği ithalatı KKTC Çevre Mevzuatı uyarınca yasaktır.'
          : 'Soğutucu F-gazlar, aküler, plastik ambalajlar ve endüstriyel kimyasallar Çevre Koruma Dairesi iznine tabidir.',
      severity: heading === '4012' || heading === '8415' ? 'kritik' : 'uyari',
    });
  }

  if (chapter === '27') {
    controls.push({
      type: 'Özel Lisans',
      ministry: 'Ekonomi ve Enerji Bakanlığı',
      department: 'Enerji / Akaryakıt Birimi',
      reference: 'Ekonomi ve Enerji Bakanlığı · Akaryakıt Birimi',
      summary: 'Akaryakıt ve LPG ithalatı yalnızca lisanslı dağıtım şirketlerince Bakanlık izni ve güncel FİF tarifesiyle yapılır.',
      severity: 'kritik',
    });
  } else if (rawCode.startsWith('854143') || (chapter === '84' && heading !== '8471')) {
    controls.push({
      type: 'Çevre / Standart',
      ministry: 'Ekonomi ve Enerji Bakanlığı',
      department: 'Sanayi Dairesi / Teşvik & YEK',
      reference: 'Ekonomi ve Enerji Bakanlığı · Sanayi Dairesi & YEK',
      summary:
        rawCode.startsWith('854143')
          ? 'Güneş panellerinde %5 KDV ve KIB-TEK / YEK şebeke uygunluk kontrolü; yatırım teşvik belgesinde GV/KDV muafiyeti uygulanabilir.'
          : 'Sanayi üretim makinelerinde Sanayi Sicil / 47/2000 Yatırım Teşvik muafiyeti; kullanılmış makinelerde Ticaret Dairesi izni aranır.',
      severity: 'bilgi',
    });
  }

  if (chapter === '36' || chapter === '93') {
    controls.push({
      type: 'Kota / Yasak',
      ministry: 'İçişleri Bakanlığı',
      department: 'Polis Genel Müdürlüğü (PGM)',
      reference: 'İçişleri Bakanlığı · Polis Genel Müdürlüğü (PGM)',
      summary: 'Patlayıcı, av tüfeği, silah ve mühimmat ithalatı Bakanlar Kurulu ve PGM özel izni olmadan kesinlikle yasaktır.',
      severity: 'kritik',
    });
  }

  if (chapter === '87' && heading !== '8708' && heading !== '8712') {
    controls.push({
      type: 'Ticaret Dairesi İzni',
      ministry: 'Ekonomi ve Enerji Bakanlığı',
      department: 'Ticaret Dairesi & Trafik Dairesi',
      reference: 'Ekonomi ve Enerji Bakanlığı · Ticaret Dairesi & Ulaştırma Bak. Trafik Dairesi',
      summary: 'Motorlu araçlarda 5 yaş sınırı, sağ direksiyon uyumu, yükleme öncesi Ticaret Dairesi İthal İzni ve çekim sonrası Trafik Dairesi tescili zorunludur.',
      severity: 'kritik',
    });
  }

  if (chapter === '88' || chapter === '89' || chapter === '97') {
    controls.push({
      type: 'Özel Lisans',
      ministry:
        chapter === '97'
          ? 'Turizm, Kültür ve Çevre Bakanlığı'
          : 'Bayındırlık ve Ulaştırma Bakanlığı',
      department:
        chapter === '88'
          ? 'Sivil Havacılık Dairesi'
          : chapter === '89'
            ? 'Limanlar Dairesi'
            : 'Eski Eserler ve Müzeler Dairesi',
      reference:
        chapter === '88'
          ? 'Bayındırlık ve Ulaştırma Bakanlığı · Sivil Havacılık Dairesi'
          : chapter === '89'
            ? 'Bayındırlık ve Ulaştırma Bakanlığı · Limanlar Dairesi'
            : 'Turizm, Kültür ve Çevre Bakanlığı · Eski Eserler ve Müzeler Dairesi',
      summary: 'Gümrük çekimi veya çıkışı öncesi ilgili teknik/kültür dairesinin ekspertiz ve uygunluk izni aranır.',
      severity: chapter === '88' || chapter === '97' ? 'kritik' : 'uyari',
    });
  }

  if (chapter === '25' || chapter === '44') {
    controls.push({
      type: 'Çevre / Standart',
      ministry: 'Tarım ve Doğal Kaynaklar Bakanlığı',
      department: chapter === '44' ? 'Orman Dairesi' : 'Jeoloji ve Maden Dairesi',
      reference:
        chapter === '44'
          ? 'Tarım ve Doğal Kaynaklar Bakanlığı · Orman Dairesi'
          : 'Tarım ve Doğal Kaynaklar Bakanlığı · Jeoloji ve Maden Dairesi',
      summary:
        chapter === '44'
          ? 'Kereste, tomruk ve ahşap ambalajlarda ISPM-15 ısıl işlem ve orman karantina kontrolü uygulanır.'
          : 'Doğal taş, maden ve mineral ürünlerinde maden mevzuatı ve inşaat standart kontrolü yapılır.',
      severity: 'bilgi',
    });
  }

  if (
    chapter === '02' ||
    chapter === '04' ||
    chapter === '07' ||
    chapter === '08' ||
    chapter === '11' ||
    heading === '1509' ||
    heading === '1902' ||
    (heading >= '2203' && heading <= '2208') ||
    heading === '2523' ||
    chapter === '39' ||
    chapter === '64' ||
    heading === '7213' ||
    heading === '7214' ||
    heading === '7604' ||
    heading === '7610' ||
    chapter === '94'
  ) {
    controls.push({
      type: 'Ticaret Dairesi İzni',
      ministry: 'Ekonomi ve Enerji Bakanlığı',
      department: 'Ticaret Dairesi',
      reference: 'Ekonomi ve Enerji Bakanlığı · Ticaret Dairesi',
      summary: 'Dış Ticareti Düzenleme ve Denetim Tüzüğü kapsamında İthalatçı Kayıt Belgesi, kota/mevsimsel yasak ve ön izin kontrolüne tabidir.',
      severity: chapter === '02' || chapter === '04' || chapter === '07' || chapter === '08' ? 'kritik' : 'uyari',
    });
  }

  return controls;
}

export function hydrateOfficialTariffRow(
  rawCode: string,
  detailDesc: string,
  unit: string,
  gvThirdCountry: number,
  headingTitle: string
): TariffItem {
  const chapterCode = rawCode.slice(0, 2);
  const headingCode = rawCode.slice(0, 4);
  const sectionId = CHAPTER_SECTION_MAP.get(chapterCode) ?? 'XXI';
  const chNum = Number(chapterCode);
  const descLower = `${headingTitle} ${detailDesc}`.toLowerCase();

  const gv = Number.isFinite(gvThirdCountry) ? gvThirdCountry : 0;
  const gvTR = 0;
  const gvEU =
    chNum >= 25 && chNum !== 87
      ? 0
      : chNum === 87
        ? Math.round(gv * 0.4 * 10) / 10
        : Math.round(gv * 0.5 * 10) / 10;
  const gvSTA =
    chNum >= 25
      ? Math.round(gv * 0.25 * 10) / 10
      : Math.round(gv * 0.6 * 10) / 10;

  const fif = getFifRate(rawCode, chapterCode, headingCode, descLower);
  const gtsf = getGtsfRate(rawCode, chapterCode, headingCode);
  const bandrol = getBandrolRate(rawCode, chapterCode, headingCode);
  const rihtim = getRihtimRate(chapterCode, headingCode);
  const stopaj = getStopajRate(chapterCode, headingCode, descLower);
  const kdv = getKdvRate(rawCode, chapterCode, headingCode);

  const taxes: TariffTaxes = {
    gvThirdCountry: gv,
    gvTR,
    gvEU,
    gvSTA,
    fif,
    gtsf,
    bandrol,
    rihtim,
    stopaj,
    kdv,
  };

  const controls = getControls(rawCode, chapterCode, headingCode, taxes);
  const cleanHeadingTitle = headingTitle || `Pozisyon ${headingCode}`;
  const description = detailDesc
    ? detailDesc.replace(/\s*>\s*/g, ' › ')
    : cleanHeadingTitle;

  return {
    gtip: formatGtipCode(rawCode),
    rawCode,
    sectionId,
    chapterCode,
    headingCode,
    headingTitle: cleanHeadingTitle,
    description,
    unit: unit || 'Adet',
    keywords: [],
    taxes,
    controls,
    originNotes:
      'Resmi 2026 12 haneli GTİP pozisyonudur. D.Ü. Gümrük Vergisi uygulamalı Ortak Tarife (%0, %1,7, %2,3, %3,7, %4,5, %6,5 vb.) oranlarını yansıtır; KKTC FİF, GTSF, Bandrol (51/2026), Rıhtım, Stopaj ve KDV oranları fasıl/pozisyon kural tablosundan türetilmiştir. TC menşe şahadetnamesi ile %0 GV uygulanır (A.TR tek başına geçersizdir).',
    source: 'builtin',
  };
}
