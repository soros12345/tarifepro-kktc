import { CustomsDossier, CustomsRegime, TransportMode } from '../types/dossier';
import {
  DeclarationDocCategory,
  DeclarationDocumentFile,
  DeclarationHeaderData,
  DeclarationLineItem,
  DeclarationTransportMode,
} from '../types/tariff';
import { stripGtipDots } from '../utils/searchEngine';

export interface GbsPortalModuleInfo {
  id: 'DBY' | 'OBY' | 'TAH' | 'TAR';
  name: string;
  url: string;
  description: string;
  keySelectors: string[];
}

export const GBS_PORTAL_MODULES: GbsPortalModuleInfo[] = [
  {
    id: 'DBY',
    name: 'Detaylı Beyanname Yönetimi (DBY)',
    url: 'https://gbs.gov.ct.tr/dby/detaylibeyanname',
    description: 'İthalat/İhracat/Antrepo beyannamesi hazırlama, evrak yükleme ve tescil',
    keySelectors: [
      '#agacForm:detaylibeyannameAgac',
      '#form:rejim_input',
      '#form:gumrukIdaresi_input',
      '#form:tasimaSekli_input',
      '#form:yeniBelgeDataTable',
    ],
  },
  {
    id: 'OBY',
    name: 'Özet Beyan Yönetimi (OBY)',
    url: 'https://gbs.gov.ct.tr/oby/ozetbeyanislemleri/ozet-beyanlar',
    description: 'Konşimento, manifesto ve ambar özet beyan (26OB...) sorgulama',
    keySelectors: ['#form:ozetBeyanNo', '#form:konsimentoNo'],
  },
  {
    id: 'TAH',
    name: 'Tahsilat & Tahakkuk (TAH)',
    url: 'https://gbs.gov.ct.tr/tah/tahakkuk-islemi',
    description: 'Kesinleşen vergi tahakkuku (26THK...) ve vezne tahsilat fişi indirme',
    keySelectors: ['#form:tahakkukNo', '#form:makbuzYazdirBtn'],
  },
  {
    id: 'TAR',
    name: 'Tarife & Mevzuat İzleme (TAR)',
    url: 'https://gbs.gov.ct.tr/tar/izleme',
    description: '12 haneli GTİP, ön izin ve tercihli tarife oran sorgulama',
    keySelectors: ['#form:gtipInput'],
  },
];

export interface GbsDocumentCodeMeta {
  code: string;
  label: string;
  gbsSelectValue: string;
  category: DeclarationDocCategory;
  required: boolean;
  description: string;
}

export const GBS_DOCUMENT_CODES: GbsDocumentCodeMeta[] = [
  {
    code: 'BLG0022',
    label: 'Ticari Fatura',
    gbsSelectValue: 'BLG0022 - Fatura',
    category: 'invoice',
    required: true,
    description: 'Satıcı firmanın kestiği orijinal fatura (Zorunlu)',
  },
  {
    code: 'BLGRK02',
    label: 'Konşimento',
    gbsSelectValue: 'BLGRK02 - Konşimento',
    category: 'transport',
    required: true,
    description: 'Denizyolu / Havayolu / Karayolu taşıma senedi',
  },
  {
    code: 'BLGRK12',
    label: 'Çeki Listesi (Packing List)',
    gbsSelectValue: 'BLGRK12 - Çeki Listesi',
    category: 'packing_list',
    required: true,
    description: 'Kap, koli ve ağırlık döküm listesi',
  },
  {
    code: 'BLG0067',
    label: 'Ordino',
    gbsSelectValue: 'BLG0067 - Ordino',
    category: 'delivery_order',
    required: true,
    description: 'Taşıyıcı firmanın mal teslim talimatı',
  },
  {
    code: 'BLG0001',
    label: 'Menşe Şahadetnamesi',
    gbsSelectValue: 'BLG0001 - Menşe Şahadetnamesi',
    category: 'origin',
    required: true,
    description: 'Tercihli tarife / menşe ispat belgesi',
  },
  {
    code: 'BLGIMBTHOI',
    label: 'BTHK İthalat Ön İzin Belgesi',
    gbsSelectValue: 'BLGIMBTHOI - BTHK İthalat Ön İzin Belgesi',
    category: 'permit',
    required: false,
    description: 'Elektronik, telsiz, haberleşme eşyaları için ön izin',
  },
  {
    code: 'BLGIMEMOOI',
    label: 'EMO İthalat Ön İzin Belgesi',
    gbsSelectValue: 'BLGIMEMOOI - EMO İthalat Ön İzin Belgesi',
    category: 'permit',
    required: false,
    description: 'Elektrik Mühendisleri Odası uygunluk belgesi',
  },
];

export interface GbsTaxCodeMeta {
  code: string;
  shortName: string;
  fullName: string;
  formulaNote: string;
}

export const GBS_TAX_CODES: Record<
  'gv' | 'fif' | 'stopaj' | 'bandrol' | 'kdv',
  GbsTaxCodeMeta
> = {
  gv: {
    code: '9000',
    shortName: 'GV',
    fullName: 'Gümrük Vergisi',
    formulaNote: 'CIF × GV Oranı (GTİP & Menşeye göre)',
  },
  fif: {
    code: '9040',
    shortName: 'FİF',
    fullName: 'Fiyat İstikrar Fonu',
    formulaNote: 'CIF × FİF Oranı / Maktu (23/1983)',
  },
  stopaj: {
    code: '9186',
    shortName: 'Stopaj',
    fullName: 'İthalde Alınan Stopaj (%4)',
    formulaNote: 'CIF × %4 (24/1982 Gelir Vergisi Yasası)',
  },
  bandrol: {
    code: '9726',
    shortName: 'BRT Bandrol',
    fullName: 'BRT Bandrol Ücreti (%1)',
    formulaNote: 'CIF × %1 (51/2026 Elektronik / Görsel-İşitsel)',
  },
  kdv: {
    code: '9015',
    shortName: 'İthalat KDV',
    fullName: 'Katma Değer Vergisi',
    formulaNote: '(CIF + GV + FİF + Bandrol + Masraflar) × %16 / %10 / %5',
  },
};

export interface GbsCustomsOfficeOption {
  code: string;
  name: string;
  gbsLabel: string;
  defaultLocationOfGoods: string;
}

export const GBS_CUSTOMS_OFFICES: GbsCustomsOfficeOption[] = [
  {
    code: '010300',
    name: 'Lefkoşa Kargo Gümrük Şube Amirliği',
    gbsLabel: '010300 - Lefkoşa Kargo Gümrük Şube Amirliği',
    defaultLocationOfGoods: 'LEFKOŞA KARGO',
  },
  {
    code: '020000',
    name: 'Gazimağusa Liman Gümrük Şube Amirliği',
    gbsLabel: '020000 - Gazimağusa Liman Gümrük Şube Amirliği',
    defaultLocationOfGoods: 'GAZİMAĞUSA LİMAN',
  },
  {
    code: '030000',
    name: 'Girne Liman Gümrük Şube Amirliği',
    gbsLabel: '030000 - Girne Liman Gümrük Şube Amirliği',
    defaultLocationOfGoods: 'GİRNE LİMAN',
  },
  {
    code: '010100',
    name: 'Ercan Havalimanı Gümrük Şube Amirliği',
    gbsLabel: '010100 - Ercan Havalimanı Gümrük Şube Amirliği',
    defaultLocationOfGoods: 'ERCAN KARGO',
  },
  {
    code: '010200',
    name: 'Lefkoşa Sanayi Bölgesi Gümrük Şubesi',
    gbsLabel: '010200 - Lefkoşa Sanayi Bölgesi Gümrük Şubesi',
    defaultLocationOfGoods: 'LEFKOŞA SANAYİ',
  },
];

export const GBS_REGIME_CODES: Array<{
  code: string;
  regime: CustomsRegime;
  label: string;
}> = [
  { code: '4000', regime: 'ithalat', label: '4000 - Serbest Dolaşıma Giriş (İthalat)' },
  { code: '1000', regime: 'ihracat', label: '1000 - Kesin İhracat' },
  { code: '7100', regime: 'antrepo', label: '7100 - Gümrük Antrepo Rejimi' },
  { code: '5300', regime: 'gecici_kabul', label: '5300 - Geçici İthalat / Kabul' },
  { code: '8000', regime: 'transit', label: '8000 - Transit Rejimi' },
];

export const GBS_TRANSPORT_CODES: Array<{
  code: string;
  label: string;
  declarationMode: DeclarationTransportMode;
  dossierMode: TransportMode;
}> = [
  { code: '10', label: '10 - Denizyolu Taşımacılığı', declarationMode: 'sea', dossierMode: 'deniz' },
  { code: '30', label: '30 - Karayolu Taşımacılığı', declarationMode: 'land', dossierMode: 'kara' },
  { code: '40', label: '40 - Havayolu Taşımacılığı', declarationMode: 'air', dossierMode: 'hava' },
];

export const GBS_UNIT_CODES: Array<{
  code: string;
  label: string;
  aliases: string[];
}> = [
  { code: 'C62', label: 'C62 - Adet', aliases: ['adet', 'pcs', 'pc', 'piece','pieces','tane','ad', 'c62', 'unit', 'units'] },
  { code: 'KGM', label: 'KGM - Kilogram', aliases: ['kg', 'kgm', 'kilogram', 'kgs'] },
  { code: 'LTR', label: 'LTR - Litre', aliases: ['lt', 'ltr', 'litre', 'liter', 'l'] },
  { code: 'MTK', label: 'MTK - Metrekare (m²)', aliases: ['m2', 'm²', 'mtk', 'metrekare'] },
  { code: 'MTQ', label: 'MTQ - Metreküp (m³)', aliases: ['m3', 'm³', 'mtq', 'metrekup', 'metreküp'] },
  { code: 'PR', label: 'PR - Çift', aliases: ['çift', 'cift', 'pr', 'pair', 'pairs'] },
  { code: 'TNE', label: 'TNE - Metrik Ton', aliases: ['ton', 'tne', 'mt'] },
];

export const GBS_PRIMEFACES_FIELDS = [
  { section: 'Genel Bilgiler', label: 'Rejim Kodu', selector: '#form:rejim_input / #form:rejim', required: true, example: '4000, 1000, 7100' },
  { section: 'Genel Bilgiler', label: 'Giriş/Çıkış İdaresi', selector: '#form:gumrukIdaresi_input', required: true, example: '010300 - Lefkoşa Kargo, 020000 - Gazimağusa' },
  { section: 'Genel Bilgiler', label: 'Basitleştirilmiş Usul', selector: '#form:basitlestirilmisUsul_input', required: false, example: '101, 104 - Varış Öncesi Beyan' },
  { section: 'Firma Bilgileri', label: 'Gönderici Firma', selector: 'input[id*="gondericiUnvan"]', required: true, example: 'NEPTRA TEKN. A.Ş. - TC' },
  { section: 'Firma Bilgileri', label: 'Alıcı Vergi No', selector: 'input[id*="aliciVergiNo"]', required: true, example: '047001244' },
  { section: 'Firma Bilgileri', label: 'Temsilci / Müşavir', selector: 'input[id*="temsilciKimlikNo"]', required: true, example: 'Müşavir KKTC Kimlik No' },
  { section: 'Taşıma Bilgileri', label: 'Sınırdaki Taşıma Şekli', selector: '#form:tasimaSekli_input', required: true, example: '10 (Deniz), 30 (Kara), 40 (Hava)' },
  { section: 'Taşıma Bilgileri', label: 'Sınırdaki Aracın Kimliği', selector: 'input[id*="sinirdakiAracKimligi"]', required: true, example: 'Gemi Adı / Uçuş No / Plaka' },
  { section: 'Taşıma Bilgileri', label: 'Yükleme Boşaltma Yeri', selector: 'input[id*="yuklemeBosaltmaYeri"]', required: true, example: 'TAŞUCU, MERSİN, İSTANBUL' },
  { section: 'Taşıma Bilgileri', label: 'Eşyanın Bulunduğu Yer', selector: 'input[id*="esyaninBulunduguYer"]', required: true, example: 'LEFKOŞA KARGO, GAZİMAĞUSA LİMAN' },
  { section: 'Kalem - Eşya', label: '[33] GTİP Kodu', selector: 'input[id*="gtip"]', required: true, example: '847130000000 (12 Hane)' },
  { section: 'Kalem - Eşya', label: 'Tamamlayıcı Ölçü', selector: 'select[id*="tamamlayiciOlcu"]', required: true, example: 'C62 - Adet, KGM - Kilogram' },
  { section: 'Evrak Modülü', label: 'Belge Tipi & Dosya', selector: '#form:belgeTipi_input · .ui-fileupload input[type="file"]', required: true, example: 'BLG0022, BLGRK02, BLGRK12' },
];

export function getGbsDocCodeForCategory(cat: DeclarationDocCategory): GbsDocumentCodeMeta | undefined {
  return GBS_DOCUMENT_CODES.find((d) => d.category === cat);
}

export function resolveGbsCustomsOfficeLabel(rawOffice: string): {
  code: string;
  gbsLabel: string;
  locationOfGoods: string;
} {
  const clean = (rawOffice || '').trim();
  const codePrefixMatch = clean.match(/^(\d{6})\s*-/);
  if (codePrefixMatch) {
    const foundByCode = GBS_CUSTOMS_OFFICES.find((o) => o.code === codePrefixMatch[1]);
    return {
      code: codePrefixMatch[1],
      gbsLabel: clean,
      locationOfGoods: foundByCode?.defaultLocationOfGoods || 'LEFKOŞA KARGO',
    };
  }

  const lower = clean.toLowerCase();
  if (lower.includes('lefkoşa kargo') || lower.includes('lefkosa kargo') || lower.includes('kargo')) {
    return {
      code: GBS_CUSTOMS_OFFICES[0].code,
      gbsLabel: GBS_CUSTOMS_OFFICES[0].gbsLabel,
      locationOfGoods: GBS_CUSTOMS_OFFICES[0].defaultLocationOfGoods,
    };
  }
  if (lower.includes('lefkoşa') || lower.includes('lefkosa') || lower.includes('sanayi')) {
    return {
      code: GBS_CUSTOMS_OFFICES[4].code,
      gbsLabel: GBS_CUSTOMS_OFFICES[4].gbsLabel,
      locationOfGoods: GBS_CUSTOMS_OFFICES[4].defaultLocationOfGoods,
    };
  }
  if (lower.includes('girne')) {
    return {
      code: GBS_CUSTOMS_OFFICES[2].code,
      gbsLabel: GBS_CUSTOMS_OFFICES[2].gbsLabel,
      locationOfGoods: GBS_CUSTOMS_OFFICES[2].defaultLocationOfGoods,
    };
  }
  if (lower.includes('ercan')) {
    return {
      code: GBS_CUSTOMS_OFFICES[3].code,
      gbsLabel: GBS_CUSTOMS_OFFICES[3].gbsLabel,
      locationOfGoods: GBS_CUSTOMS_OFFICES[3].defaultLocationOfGoods,
    };
  }
  return {
    code: GBS_CUSTOMS_OFFICES[1].code,
    gbsLabel: GBS_CUSTOMS_OFFICES[1].gbsLabel,
    locationOfGoods: GBS_CUSTOMS_OFFICES[1].defaultLocationOfGoods,
  };
}

export function mapUnitToGbsCode(unit: string): string {
  const lower = (unit || '').trim().toLowerCase();
  const found = GBS_UNIT_CODES.find((u) => u.aliases.includes(lower));
  return found ? found.code : '';
}

export function mapDeclarationTransportToGbsCode(mode: DeclarationTransportMode): string {
  if (mode === 'air') return '40';
  if (mode === 'land') return '30';
  return '10';
}

export function mapDossierTransportToGbsCode(mode: TransportMode): string {
  if (mode === 'hava') return '40';
  if (mode === 'kara') return '30';
  return '10';
}

export function mapDossierRegimeToGbsCode(regime: CustomsRegime): string {
  return GBS_REGIME_CODES.find((r) => r.regime === regime)?.code || '4000';
}

function formatDateDdMmYyyy(isoOrRaw: string | undefined): string {
  const today = new Date();
  const fallback = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
  if (!isoOrRaw) return fallback;
  const trimmed = isoOrRaw.trim();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return trimmed;
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  const dotMatch = trimmed.match(/^(\d{2})\.(\d{2})\.(\d{4})/);
  if (dotMatch) return `${dotMatch[1]}/${dotMatch[2]}/${dotMatch[3]}`;
  return fallback;
}

export interface GbsDbyPayload {
  submitMode: 'draft' | 'register';
  declaration: {
    regimeCode: string;
    customsOffice: string;
    transportType: string;
    parties: {
      exporterName: string;
      exporterCountry: string;
      importerTaxNo: string;
      importerName: string;
      agentName: string;
    };
    transport: {
      borderVehicleName: string;
      exitVehiclePlate: string;
      loadingPlace: string;
      locationOfGoods: string;
    };
    items: Array<{
      gtip: string;
      commercialDescription: string;
      salesQuantity: number;
      supplementaryUnitCode: string;
      grossWeightKg: number;
      netWeightKg: number;
      deliveryTerms: string;
      invoiceAmount: string;
      freightAmount: string;
      insuranceAmount?: string;
      currency: string;
    }>;
  };
  documents: Array<{
    code: string;
    status: 'Var' | 'Yok' | 'Sonradan Verilecek';
    refNo: string;
    date: string;
    description: string;
    filePath: string;
  }>;
}

export function buildGbsDbyPayloadFromDeclaration(params: {
  header: DeclarationHeaderData;
  lines: DeclarationLineItem[];
  documents?: DeclarationDocumentFile[];
  agentName?: string;
  submitMode?: 'draft' | 'register';
}): GbsDbyPayload {
  const { header, lines, documents = [], agentName = 'YETKİLİ GÜMRÜK MÜŞAVİRİ', submitMode = 'draft' } = params;
  const officeInfo = resolveGbsCustomsOfficeLabel(header.portOfEntry);
  const countryCode =
    (header.exporterCountry || header.originCountry || 'TC').trim().toUpperCase().slice(0, 2) || 'TC';
  const docDate = formatDateDdMmYyyy(header.invoiceDate);

  const gbsItems = lines.map((l) => ({
    gtip: stripGtipDots(l.gtip).padEnd(12, '0').slice(0, 12),
    commercialDescription: l.rawDescription || l.matchedDescription || 'Ticari Eşya',
    salesQuantity: Number(l.quantity) || 1,
    supplementaryUnitCode: mapUnitToGbsCode(l.unit),
    grossWeightKg: Number(l.grossWeightKg) || 0,
    netWeightKg: Number(l.netWeightKg) || 0,
    deliveryTerms: (header.incoterm || 'CIF').toUpperCase(),
    invoiceAmount: (Number(l.totalFob) || 0).toFixed(2),
    freightAmount: (Number(l.allocatedFreight) || 0).toFixed(2),
    insuranceAmount: (Number(l.allocatedInsurance) || 0).toFixed(2),
    currency: header.currency,
  }));

  const docsOut: GbsDbyPayload['documents'] = [];
  if (documents.length > 0) {
    for (const doc of documents) {
      const meta = getGbsDocCodeForCategory(doc.category);
      docsOut.push({
        code: meta ? meta.gbsSelectValue : 'BLG0022 - Fatura',
        status: 'Var',
        refNo:
          doc.category === 'invoice'
            ? header.invoiceNumber || '0001'
            : doc.category === 'transport'
              ? header.transportDocNo || 'BL-2026'
              : doc.category === 'delivery_order'
                ? header.deliveryOrderNo || 'ORD-2026'
                : doc.name.replace(/\.[^.]+$/, '').slice(0, 24),
        date: docDate,
        description: doc.confidenceNote || meta?.label || doc.name,
        filePath: doc.relativePath || doc.name,
      });
    }
  } else {
    docsOut.push(
      {
        code: 'BLG0022 - Fatura',
        status: header.invoiceNumber ? 'Var' : 'Sonradan Verilecek',
        refNo: header.invoiceNumber || 'TASLAK',
        date: docDate,
        description: 'Ticari Satış Faturası',
        filePath: 'fatura.pdf',
      },
      {
        code: 'BLGRK02 - Konşimento',
        status: header.transportDocNo ? 'Var' : 'Sonradan Verilecek',
        refNo: header.transportDocNo || 'TASLAK',
        date: docDate,
        description: 'Taşıma Senedi (Konşimento / AWB / CMR)',
        filePath: 'konsimento.pdf',
      },
      {
        code: 'BLGRK12 - Çeki Listesi',
        status: 'Var',
        refNo: header.invoiceNumber ? `PL-${header.invoiceNumber}` : 'PL-2026',
        date: docDate,
        description: 'Kap, Koli ve Ağırlık Detay Listesi',
        filePath: 'ceki_listesi.pdf',
      }
    );
  }

  return {
    submitMode,
    declaration: {
      regimeCode: '4000',
      customsOffice: officeInfo.gbsLabel,
      transportType: mapDeclarationTransportToGbsCode(header.transportMode),
      parties: {
        exporterName: header.exporterName || 'YURTDIŞI GÖNDERİCİ FİRMA',
        exporterCountry: countryCode === 'TÜ' ? 'TC' : countryCode,
        importerTaxNo: header.importerTaxNo || '000000000',
        importerName: header.importerName || 'KKTC İTHALATÇI FİRMA',
        agentName,
      },
      transport: {
        borderVehicleName: header.containerOrPlateNo || header.transportDocNo || 'TAŞIT',
        exitVehiclePlate: header.containerOrPlateNo || '',
        loadingPlace: (header.exporterCountry || 'MERSİN').toUpperCase(),
        locationOfGoods: officeInfo.locationOfGoods,
      },
      items: gbsItems,
    },
    documents: docsOut,
  };
}

export function buildGbsDbyPayloadFromDossier(
  dossier: CustomsDossier,
  submitMode: 'draft' | 'register' = 'draft'
): GbsDbyPayload {
  const officeInfo = resolveGbsCustomsOfficeLabel(dossier.customsOffice);
  const docDate = formatDateDdMmYyyy(dossier.registeredDate || dossier.createdAt);

  const gbsDocs: GbsDbyPayload['documents'] = dossier.documents.map((d) => {
    const code =
      d.type === 'fatura'
        ? 'BLG0022 - Fatura'
        : d.type === 'konsey'
          ? 'BLGRK02 - Konşimento'
          : d.type === 'ceki'
            ? 'BLGRK12 - Çeki Listesi'
            : d.type === 'atr_eur1'
              ? 'BLG0001 - Menşe Şahadetnamesi'
              : d.name.toUpperCase().includes('BTHK')
                ? 'BLGIMBTHOI - BTHK İthalat Ön İzin Belgesi'
                : d.name.toUpperCase().includes('EMO')
                  ? 'BLGIMEMOOI - EMO İthalat Ön İzin Belgesi'
                  : 'BLG0067 - Ordino';
    return {
      code,
      status: d.uploaded ? 'Var' : 'Sonradan Verilecek',
      refNo: d.referenceNo || dossier.declarationNo || dossier.dossierNo,
      date: docDate,
      description: d.name,
      filePath: `${d.id}.pdf`,
    };
  });

  return {
    submitMode,
    declaration: {
      regimeCode: mapDossierRegimeToGbsCode(dossier.regime),
      customsOffice: officeInfo.gbsLabel,
      transportType: mapDossierTransportToGbsCode(dossier.transportMode),
      parties: {
        exporterName: 'YURTDIŞI İHRACATÇI FİRMA',
        exporterCountry: 'TC',
        importerTaxNo: dossier.clientTaxNo,
        importerName: dossier.clientName,
        agentName: dossier.assignedBroker.split('(')[0].trim(),
      },
      transport: {
        borderVehicleName: dossier.vesselName || dossier.transportMode.toUpperCase(),
        exitVehiclePlate: dossier.containerNos[0] || '',
        loadingPlace: 'MERSİN',
        locationOfGoods: officeInfo.locationOfGoods,
      },
      items: [
        {
          gtip: stripGtipDots(dossier.primaryGtip).padEnd(12, '0').slice(0, 12),
          commercialDescription: dossier.goodsDescription,
          salesQuantity: 1,
          supplementaryUnitCode: 'C62',
          grossWeightKg: 0,
          netWeightKg: 0,
          deliveryTerms: 'CIF',
          invoiceAmount: dossier.cifAmount.toFixed(2),
          freightAmount: '0.00',
          currency: dossier.cifCurrency,
        },
      ],
    },
    documents: gbsDocs,
  };
}

export interface GbsWarehouseStorageFeeResult {
  totalDays: number;
  freeDays: number;
  netBillableDays: number;
  grossWeightKg: number;
  tonnage: number;
  dailyRatePerTonTry: number;
  storageBaseTry: number;
  vatRatePct: number;
  vatTry: number;
  totalWithVatTry: number;
}

export function calculateGbsWarehouseStorageFee(params: {
  grossWeightKg: number;
  dischargeDate: string;
  exitDate: string;
  dailyRatePerTonTry: number;
  freeDays?: number;
  vatRatePct?: number;
}): GbsWarehouseStorageFeeResult {
  const freeDays = Math.max(0, Math.round(params.freeDays ?? 3));
  const vatRatePct = Math.max(0, params.vatRatePct ?? 16);
  const grossWeightKg = Math.max(0, Number(params.grossWeightKg) || 0);
  const dailyRatePerTonTry = Math.max(0, Number(params.dailyRatePerTonTry) || 0);

  const start = new Date(params.dischargeDate).getTime();
  const end = new Date(params.exitDate).getTime();
  const totalDays =
    Number.isFinite(start) && Number.isFinite(end) && end >= start
      ? Math.max(0, Math.round((end - start) / 86400000))
      : 0;

  const netBillableDays = Math.max(0, totalDays - freeDays);
  const tonnage = grossWeightKg / 1000;
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

  const storageBaseTry = round2(tonnage * netBillableDays * dailyRatePerTonTry);
  const vatTry = round2(storageBaseTry * (vatRatePct / 100));
  const totalWithVatTry = round2(storageBaseTry + vatTry);

  return {
    totalDays,
    freeDays,
    netBillableDays,
    grossWeightKg,
    tonnage,
    dailyRatePerTonTry,
    storageBaseTry,
    vatRatePct,
    vatTry,
    totalWithVatTry,
  };
}
