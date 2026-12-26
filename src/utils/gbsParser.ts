import {
  CustomsDossier,
  CustomsRegime,
  DossierExpenseItem,
  InspectionHat,
} from '../types/dossier';

export interface GbsParsedPayload {
  documentKind: 'beyanname' | 'vezne_makbuzu' | 'on_izin' | 'tarife_listesi' | 'diger';
  declarationNo: string;
  registeredDate: string;
  customsOffice: string;
  clientName: string;
  clientTaxNo: string;
  regime: CustomsRegime;
  inspectionHat: InspectionHat;
  vesselName: string;
  billOfLadingNo: string;
  containerNos: string[];
  primaryGtip: string;
  goodsDescription: string;
  cifCurrency: 'EUR' | 'USD' | 'GBP' | 'JPY' | 'TRY';
  cifAmount: number;
  exchangeRate: number;
  cifTry: number;
  gvTry: number;
  fifTry: number;
  gtsfTry: number;
  bandrolTry: number;
  stopajTry: number;
  kdvTry: number;
  totalTaxesPaidTry: number;
  vezneReceiptNo: string;
  assessmentNo?: string;
  summaryDeclNo?: string;
  notes: string;
  sourceMethod: 'xml' | 'text' | 'ai_ocr' | 'bookmarklet' | 'json' | 'agent';
}

function parseTurkishNumber(raw: string | undefined): number {
  if (!raw) return 0;
  let cleaned = raw.trim().replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;

  // Handle TR format 1.234.567,89 vs US format 1,234,567.89
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma > lastDot) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma) {
    cleaned = cleaned.replace(/,/g, '');
  } else {
    cleaned = cleaned.replace(/,/g, '');
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function extractXmlTag(xml: string, tagName: string): string {
  const match = xml.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, 'i'));
  return match ? match[1].trim() : '';
}

function formatGtipClean(rawGtip: string): string {
  const digits = rawGtip.replace(/\D/g, '');
  if (digits.length === 12) {
    return `${digits.slice(0, 4)}.${digits.slice(4, 6)}.${digits.slice(6, 8)}.${digits.slice(8, 10)}.${digits.slice(10, 12)}`;
  }
  return rawGtip.trim() || '8507.60.00.00.00';
}

export function parseGbsXml(xmlText: string): GbsParsedPayload | null {
  if (!xmlText.includes('<') || (!xmlText.includes('ASYCUDA') && !xmlText.includes('GTIP') && !xmlText.includes('CustomsOffice'))) {
    return null;
  }

  const customsOffice =
    extractXmlTag(xmlText, 'CustomsOffice') ||
    extractXmlTag(xmlText, 'Customs_office_name') ||
    '020000 - Gazimağusa Liman Gümrük Şube Amirliği';
  const clientName =
    extractXmlTag(xmlText, 'ImporterName') ||
    extractXmlTag(xmlText, 'Consignee_name') ||
    'GBS İthalatçı Firma';
  const clientTaxNo =
    extractXmlTag(xmlText, 'ImporterTaxNo') ||
    extractXmlTag(xmlText, 'Consignee_code') ||
    '05-000000-M';
  const declarationNo =
    extractXmlTag(xmlText, 'DeclarationNo') ||
    extractXmlTag(xmlText, 'Registration_number') ||
    extractXmlTag(xmlText, 'InvoiceNo') ||
    `26DB020000IM${Math.floor(100000 + Math.random() * 899999)}`;
  const registeredDate =
    extractXmlTag(xmlText, 'RegistrationDate') ||
    extractXmlTag(xmlText, 'InvoiceDate') ||
    new Date().toISOString().split('T')[0];

  const primaryGtip = formatGtipClean(
    extractXmlTag(xmlText, 'GTIP12') ||
      extractXmlTag(xmlText, 'GTIP') ||
      extractXmlTag(xmlText, 'Commodity_code') ||
      '8507.60.00.00.00'
  );
  const goodsDescription =
    extractXmlTag(xmlText, 'Description') ||
    extractXmlTag(xmlText, 'Goods_description') ||
    'GBS XML Beyanname Kalemi';

  const curRaw = extractXmlTag(xmlText, 'Currency').toUpperCase();
  const cifCurrency: 'EUR' | 'USD' | 'GBP' | 'JPY' | 'TRY' =
    curRaw === 'USD' || curRaw === 'GBP' || curRaw === 'JPY' || curRaw === 'TRY' ? curRaw : 'EUR';
  const exchangeRate = parseTurkishNumber(extractXmlTag(xmlText, 'ExchangeRate')) || (cifCurrency === 'TRY' ? 1 : 0);
  const cifTry = parseTurkishNumber(extractXmlTag(xmlText, 'TotalCifTry')) || parseTurkishNumber(extractXmlTag(xmlText, 'CifTry'));
  const cifAmount = cifTry > 0 && exchangeRate > 0 ? Math.round((cifTry / exchangeRate) * 100) / 100 : 0;

  const gvTry = parseTurkishNumber(extractXmlTag(xmlText, 'GvTry'));
  const fifTry = parseTurkishNumber(extractXmlTag(xmlText, 'FifTry'));
  const gtsfTry = parseTurkishNumber(extractXmlTag(xmlText, 'GtsfTry'));
  const bandrolTry = parseTurkishNumber(extractXmlTag(xmlText, 'BandrolTry'));
  const stopajTry = parseTurkishNumber(extractXmlTag(xmlText, 'StopajTry'));
  const kdvTry = parseTurkishNumber(extractXmlTag(xmlText, 'KdvTry'));
  const totalTaxesFromXml = parseTurkishNumber(extractXmlTag(xmlText, 'TotalTaxesTry'));
  const sumTaxes = gvTry + fifTry + gtsfTry + bandrolTry + stopajTry + kdvTry;

  return {
    documentKind: 'beyanname',
    declarationNo,
    registeredDate,
    customsOffice,
    clientName,
    clientTaxNo,
    regime: 'ithalat',
    inspectionHat: 'sari',
    vesselName: extractXmlTag(xmlText, 'VesselName') || '',
    billOfLadingNo: extractXmlTag(xmlText, 'TransportDocNo') || '',
    containerNos: [],
    primaryGtip,
    goodsDescription,
    cifCurrency,
    cifAmount,
    exchangeRate,
    cifTry,
    gvTry,
    fifTry,
    gtsfTry,
    bandrolTry,
    stopajTry,
    kdvTry,
    totalTaxesPaidTry: totalTaxesFromXml || sumTaxes,
    vezneReceiptNo: extractXmlTag(xmlText, 'VezneNo') || extractXmlTag(xmlText, 'AssessmentNo') || '',
    notes: 'GBS / ASYCUDA XML dosyasından doğrudan çözümlendi.',
    sourceMethod: 'xml',
  };
}

export function parseGbsPastedText(rawText: string): GbsParsedPayload | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // 0. Check if it's an official Section 5 GBS DBY JSON payload
  if (trimmed.startsWith('{') && trimmed.includes('"declaration"')) {
    try {
      const json = JSON.parse(trimmed) as {
        submitMode?: string;
        declaration?: {
          regimeCode?: string;
          customsOffice?: string;
          transportType?: string;
          parties?: {
            exporterName?: string;
            exporterCountry?: string;
            importerTaxNo?: string;
            importerName?: string;
            agentName?: string;
          };
          transport?: {
            borderVehicleName?: string;
            exitVehiclePlate?: string;
            loadingPlace?: string;
            locationOfGoods?: string;
          };
          items?: Array<{
            gtip?: string;
            commercialDescription?: string;
            salesQuantity?: number;
            grossWeightKg?: number;
            netWeightKg?: number;
            deliveryTerms?: string;
            invoiceAmount?: string | number;
            freightAmount?: string | number;
            currency?: string;
          }>;
        };
        documents?: Array<{
          code?: string;
          refNo?: string;
          date?: string;
        }>;
      };
      const decl = json.declaration;
      if (decl) {
        const firstItem = decl.items?.[0];
        const curRaw = (firstItem?.currency || 'TRY').toUpperCase();
        const cifCurrency: 'EUR' | 'USD' | 'GBP' | 'JPY' | 'TRY' =
          curRaw === 'EUR' || curRaw === 'USD' || curRaw === 'GBP' || curRaw === 'JPY' ? curRaw : 'TRY';
        const exchangeRate = cifCurrency === 'TRY' ? 1 : 0;
        const totalForeign = (decl.items || []).reduce((acc, it) => {
          const inv = Number(it.invoiceAmount) || 0;
          const fr = Number(it.freightAmount) || 0;
          return acc + inv + fr;
        }, 0);
        const cifTry = Math.round(totalForeign * exchangeRate * 100) / 100;
        const regimeCode = String(decl.regimeCode || '4000');
        const regime: CustomsRegime =
          regimeCode === '1000'
            ? 'ihracat'
            : regimeCode === '7100'
              ? 'antrepo'
              : regimeCode === '8000'
                ? 'transit'
                : regimeCode === '5300'
                  ? 'gecici_kabul'
                  : 'ithalat';
        const blDoc = json.documents?.find((d) => d.code?.includes('BLGRK02'));
        const invDoc = json.documents?.find((d) => d.code?.includes('BLG0022'));

        return {
          documentKind: 'beyanname',
          declarationNo: invDoc?.refNo ? `26DB-${invDoc.refNo}` : `26DB010300IM${Math.floor(100000 + Math.random() * 899999)}`,
          registeredDate: new Date().toISOString().split('T')[0],
          customsOffice: decl.customsOffice || '010300 - Lefkoşa Kargo Gümrük Şube Amirliği',
          clientName: decl.parties?.importerName || 'GBS İthalatçı Firma',
          clientTaxNo: decl.parties?.importerTaxNo || '047001244',
          regime,
          inspectionHat: 'sari',
          vesselName: decl.transport?.borderVehicleName || '',
          billOfLadingNo: blDoc?.refNo || '',
          containerNos: decl.transport?.exitVehiclePlate ? [decl.transport.exitVehiclePlate] : [],
          primaryGtip: formatGtipClean(firstItem?.gtip || '847130000000'),
          goodsDescription: firstItem?.commercialDescription || 'GBS DBY JSON Kalemi',
          cifCurrency,
          cifAmount: Math.round(totalForeign * 100) / 100,
          exchangeRate,
          cifTry,
          gvTry: 0,
          fifTry: 0,
          gtsfTry: 0,
          bandrolTry: 0,
          stopajTry: 0,
          kdvTry: 0,
          totalTaxesPaidTry: 0,
          vezneReceiptNo: '',
          notes: `GBS DBY JSON Şemasından (${(decl.items || []).length} kalem, ${(json.documents || []).length} belge) çözümlendi.`,
          sourceMethod: 'json',
        };
      }
    } catch {
      // Fall through to bookmarklet/text parser
    }
  }

  // 1. Check if it's JSON from our Bookmarklet
  if (trimmed.startsWith('{') && trimmed.includes('gbsSource')) {
    try {
      const json = JSON.parse(trimmed) as {
        gbsSource?: boolean;
        url?: string;
        text?: string;
        tables?: string[][][];
      };
      const combinedText = [
        json.text || '',
        ...(json.tables || []).flat().map((row) => row.join(' | ')),
      ].join('\n');
      const parsedFromBookmarklet = parseGbsPastedText(combinedText);
      if (parsedFromBookmarklet) {
        return {
          ...parsedFromBookmarklet,
          sourceMethod: 'bookmarklet',
          notes: `GBS Tarayıcı Yardımcısından (${json.url || 'gbs.gov.ct.tr'}) otomatik aktarıldı.`,
        };
      }
    } catch {
      // Fall through to normal text parsing
    }
  }

  // 2. Check if pasted content is XML
  if (trimmed.startsWith('<?xml') || trimmed.includes('<ASYCUDA')) {
    const xmlRes = parseGbsXml(trimmed);
    if (xmlRes) return xmlRes;
  }

  // 3. Heuristic extraction from copied GBS Turkish/English screen text & PrimeFaces outputs
  const declMatch =
    trimmed.match(/\b(2\dDB[A-Z0-9]{6,20})\b/i) ||
    trimmed.match(/(?:Tescil\s*No|Beyanname\s*No|Declaration\s*No)\s*[:\-]?\s*([A-Z0-9\/-]{5,26})/i) ||
    trimmed.match(/\b(20\d{2}\/[A-Z]-\d{3,8})\b/i);

  const thkMatch =
    trimmed.match(/\b(2\dTHK[A-Z0-9]{6,20})\b/i) ||
    trimmed.match(/(?:Tahakkuk\s*No|Vezne|Makbuz)\s*(?:No)?\s*[:\-]?\s*([A-Z0-9\/-]{4,24})/i);
  const obyMatch = trimmed.match(/\b(2\dOB[A-Z0-9]{6,20})\b/i);
  const gtipMatch = trimmed.match(/\b(\d{4}[.\s]?\d{2}[.\s]?\d{2}[.\s]?\d{2}[.\s]?\d{2})\b/);
  const taxNoMatch = trimmed.match(/(?:Vergi\s*No|VKN|MS\s*No|Alıcı\s*Vergi\s*No)\s*[:\-]?\s*([A-Z0-9-]{6,18})/i);
  const clientMatch = trimmed.match(/(?:İthalatçı|Mükellef|Firma|Alıcı)\s*[:\-]?\s*([^\n\r|]{4,70})/i);
  const goodsMatch = trimmed.match(/(?:Eşya\s*Tanımı|Malın\s*(?:Ticari\s*)?(?:Cinsi|Tanımı)|Açıklama|Tanım)\s*[:\-]?\s*([^\n\r|]{4,100})/i);
  const dateMatch = trimmed.match(/(\d{4}-\d{2}-\d{2}|\d{2}[./]\d{2}[./]\d{4})/);

  let customsOffice = '020000 - Gazimağusa Liman Gümrük Şube Amirliği';
  const lower = trimmed.toLowerCase();
  if (lower.includes('010300') || lower.includes('lefkoşa kargo') || lower.includes('lefkosa kargo')) {
    customsOffice = '010300 - Lefkoşa Kargo Gümrük Şube Amirliği';
  } else if (lower.includes('030000') || lower.includes('girne')) {
    customsOffice = '030000 - Girne Liman Gümrük Şube Amirliği';
  } else if (lower.includes('010100') || lower.includes('ercan')) {
    customsOffice = '010100 - Ercan Havalimanı Gümrük Şube Amirliği';
  } else if (lower.includes('010200') || lower.includes('lefkoşa') || lower.includes('lefkosa')) {
    customsOffice = '010200 - Lefkoşa Sanayi Bölgesi Gümrük Şubesi';
  }

  let inspectionHat: InspectionHat = 'sari';
  if (lower.includes('kırmızı hat') || lower.includes('kirmizi hat')) inspectionHat = 'kirmizi';
  else if (lower.includes('yeşil hat') || lower.includes('yesil hat')) inspectionHat = 'yesil';
  else if (lower.includes('mavi hat')) inspectionHat = 'mavi';

  const extractLabeledAmount = (pattern: RegExp): number => {
    const m = trimmed.match(pattern);
    return m ? parseTurkishNumber(m[1]) : 0;
  };

  // Recognize both official Turkish labels and live GBS Tax Codes (9000, 9040, 9726, 9186, 9015)
  const gvTry =
    extractLabeledAmount(/(?:Gümrük\s*(?:Vergisi|Resmi)|9000\s*[-–]?\s*GV|GV\s*\(?9000\)?)\s*[:\-|]?\s*(?:₺|TL|TRY)?\s*([\d.,]+)/i) ||
    extractLabeledAmount(/\b9000\b[^0-9\n\r]{1,25}([\d.,]+)/i);
  const fifTry =
    extractLabeledAmount(/(?:Fiyat\s*İstikrar\s*Fonu|FİF|FIF|9040\s*[-–]?\s*FİF)\s*[:\-|]?\s*(?:₺|TL|TRY)?\s*([\d.,]+)/i) ||
    extractLabeledAmount(/\b9040\b[^0-9\n\r]{1,25}([\d.,]+)/i);
  const gtsfTry = extractLabeledAmount(/(?:GTSF)\s*[:\-|]?\s*(?:₺|TL|TRY)?\s*([\d.,]+)/i);
  const bandrolTry =
    extractLabeledAmount(/(?:Bandrol|BRT\s*Bandrol|BRTK|9726)\s*[:\-|]?\s*(?:₺|TL|TRY)?\s*([\d.,]+)/i) ||
    extractLabeledAmount(/\b9726\b[^0-9\n\r]{1,25}([\d.,]+)/i);
  const stopajTry =
    extractLabeledAmount(/(?:Stopaj|9186)\s*[:\-|]?\s*(?:₺|TL|TRY)?\s*([\d.,]+)/i) ||
    extractLabeledAmount(/\b9186\b[^0-9\n\r]{1,25}([\d.,]+)/i);
  const kdvTry =
    extractLabeledAmount(/(?:İthalat\s*KDV|Katma\s*Değer\s*Vergisi|KDV|9015)\s*[:\-|]?\s*(?:₺|TL|TRY)?\s*([\d.,]+)/i) ||
    extractLabeledAmount(/\b9015\b[^0-9\n\r]{1,25}([\d.,]+)/i);
  const explicitTotal = extractLabeledAmount(/(?:Toplam\s*Vergi|Tahakkuk\s*Toplamı|Genel\s*Toplam)\s*[:\-|]?\s*(?:₺|TL|TRY)?\s*([\d.,]+)/i);
  const cifTry = extractLabeledAmount(/(?:CIF\s*(?:Kıymet|Tutar|TRY|Bedeli)?|Matrah)\s*[:\-|]?\s*(?:₺|TL|TRY)?\s*([\d.,]+)/i);

  const computedTotal = gvTry + fifTry + gtsfTry + bandrolTry + stopajTry + kdvTry;
  const totalTaxesPaidTry = explicitTotal > 0 ? explicitTotal : computedTotal;

  let cifCurrency: 'EUR' | 'USD' | 'GBP' | 'JPY' | 'TRY' = 'EUR';
  if (trimmed.includes('USD') || trimmed.includes('$')) cifCurrency = 'USD';
  else if (trimmed.includes('GBP') || trimmed.includes('£')) cifCurrency = 'GBP';
  else if (/\bJPY\b|¥/i.test(trimmed)) cifCurrency = 'JPY';
  else if (!trimmed.includes('EUR') && !trimmed.includes('€')) cifCurrency = 'TRY';

  const rawGtip = gtipMatch ? gtipMatch[1].replace(/\s+/g, '') : '';
  const formattedGtip =
    rawGtip && !rawGtip.includes('.') && rawGtip.length === 12
      ? formatGtipClean(rawGtip)
      : rawGtip || '8507.60.00.00.00';

  let normalizedDate = new Date().toISOString().split('T')[0];
  if (dateMatch) {
    const rawD = dateMatch[1];
    if (rawD.includes('.') || rawD.includes('/')) {
      const parts = rawD.split(/[./]/);
      if (parts.length === 3 && parts[2].length === 4) {
        normalizedDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    } else {
      normalizedDate = rawD;
    }
  }

  return {
    documentKind: thkMatch ? 'vezne_makbuzu' : 'beyanname',
    declarationNo: declMatch ? declMatch[1].trim() : `26DB010300IM${Math.floor(100000 + Math.random() * 899999)}`,
    registeredDate: normalizedDate,
    customsOffice,
    clientName: clientMatch ? clientMatch[1].trim() : 'GBS İthalatçı Firma (Düzenlenebilir)',
    clientTaxNo: taxNoMatch ? taxNoMatch[1].trim() : '047001244',
    regime: lower.includes('ihracat') || lower.includes('1000') ? 'ihracat' : lower.includes('antrepo') || lower.includes('7100') ? 'antrepo' : 'ithalat',
    inspectionHat,
    vesselName: '',
    billOfLadingNo: obyMatch ? obyMatch[1].trim() : '',
    containerNos: [],
    primaryGtip: formattedGtip,
    goodsDescription: goodsMatch ? goodsMatch[1].trim() : 'GBS Ekranından Alınan Eşya Kalemi',
    cifCurrency,
    ...(() => {
      const rate = cifCurrency === 'TRY' ? 1 : extractLabeledAmount(/(?:Döviz\s*Kuru|Exchange\s*Rate|Kur)\s*[:\-|]?\s*([\d.,]+)/i);
      return {
        cifAmount:
          cifTry > 0 && rate > 0 ? Math.round((cifTry / rate) * 100) / 100 : 0,
        exchangeRate: rate,
      };
    })(),
    cifTry,
    gvTry,
    fifTry,
    gtsfTry,
    bandrolTry,
    stopajTry,
    kdvTry,
    totalTaxesPaidTry,
    vezneReceiptNo: thkMatch ? thkMatch[1].trim() : '',
    assessmentNo: thkMatch && thkMatch[1].toUpperCase().includes('THK') ? thkMatch[1].trim() : undefined,
    summaryDeclNo: obyMatch ? obyMatch[1].trim() : undefined,
    notes: 'KKTC GBS canlı ekranından kopyalanan metinden otomatik çözümlendi.',
    sourceMethod: 'text',
  };
}

export function buildDossierFromGbsPayload(payload: GbsParsedPayload): CustomsDossier {
  const expenses: DossierExpenseItem[] = [];
  const receiptNo = payload.vezneReceiptNo || payload.declarationNo || 'GBS-VEZ';
  const today = payload.registeredDate || new Date().toISOString().split('T')[0];

  if (payload.gvTry > 0) {
    expenses.push({
      id: `gbs-gv-${Date.now()}`,
      category: 'vergi',
      title: 'Gümrük Resmi (GBS Tahakkuk)',
      receiptNo,
      receiptDate: today,
      amountTry: payload.gvTry,
      paidByBroker: true,
    });
  }
  if (payload.fifTry > 0) {
    expenses.push({
      id: `gbs-fif-${Date.now() + 1}`,
      category: 'vergi',
      title: 'Fiyat İstikrar Fonu - FİF (GBS)',
      receiptNo,
      receiptDate: today,
      amountTry: payload.fifTry,
      paidByBroker: true,
    });
  }
  if (payload.kdvTry > 0) {
    expenses.push({
      id: `gbs-kdv-${Date.now() + 2}`,
      category: 'vergi',
      title: 'İthalat KDV (GBS Tahakkuk)',
      receiptNo,
      receiptDate: today,
      amountTry: payload.kdvTry,
      paidByBroker: true,
    });
  }
  const otherTaxes = payload.gtsfTry + payload.bandrolTry + payload.stopajTry;
  if (otherTaxes > 0) {
    expenses.push({
      id: `gbs-oth-${Date.now() + 3}`,
      category: 'vergi',
      title: 'Stopaj / GTSF / Bandrol (GBS)',
      receiptNo,
      receiptDate: today,
      amountTry: otherTaxes,
      paidByBroker: true,
    });
  }
  if (expenses.length === 0 && payload.totalTaxesPaidTry > 0) {
    expenses.push({
      id: `gbs-tot-${Date.now() + 4}`,
      category: 'vergi',
      title: 'GBS Toplam Vergi & Fon Tahakkuku',
      receiptNo,
      receiptDate: today,
      amountTry: payload.totalTaxesPaidTry,
      paidByBroker: true,
    });
  }

  return {
    id: `DOS-GBS-${Date.now()}`,
    dossierNo: `DOS-GBS/${Math.floor(1000 + Math.random() * 9000)}`,
    clientName: payload.clientName || 'GBS İthalatçı Firma',
    clientTaxNo: payload.clientTaxNo || '05-000000-M',
    regime: payload.regime || 'ithalat',
    customsOffice: payload.customsOffice || 'Gazimağusa Liman Gümrük Şube Amirliği',
    transportMode: payload.customsOffice.toLowerCase().includes('ercan') ? 'hava' : 'deniz',
    vesselName: payload.vesselName || undefined,
    billOfLadingNo: payload.billOfLadingNo || undefined,
    containerNos: payload.containerNos || [],
    primaryGtip: payload.primaryGtip || '8507.60.00.00.00',
    goodsDescription: payload.goodsDescription || 'GBS Aktarılan Eşya',
    cifCurrency: payload.cifCurrency || 'EUR',
    cifAmount: payload.cifAmount || 0,
    exchangeRate: payload.exchangeRate || 0,
    cifTry: payload.cifTry || 0,
    status: payload.vezneReceiptNo || payload.totalTaxesPaidTry > 0 ? 'port_release' : 'inspection',
    inspectionHat: payload.inspectionHat || 'sari',
    declarationNo: payload.declarationNo,
    registeredDate: payload.registeredDate,
    advanceReceivedTry: 0,
    totalTaxesPaidTry: payload.totalTaxesPaidTry,
    totalPortFeesPaidTry: 0,
    otherExpensesPaidTry: 0,
    commissionFeeTry: 8500,
    commissionVatRate: 16,
    documents: [
      {
        id: 'gbs-doc-1',
        name: 'GBS Tescil / Beyanname Çıktısı',
        type: 'diger',
        uploaded: true,
        referenceNo: payload.declarationNo,
      },
      {
        id: 'gbs-doc-2',
        name: 'Ticari Fatura',
        type: 'fatura',
        uploaded: true,
      },
    ],
    expenses,
    notes: payload.notes || 'KKTC GBS üzerinden aktarılan dosya.',
    assignedBroker: 'Aktif Müşavir (GBS İçe Aktarım)',
    createdAt: today,
    updatedAt: today,
  };
}

export function getGbsBookmarkletCode(): string {
  const fn = `javascript:(function(){try{var tables=[];document.querySelectorAll('table').forEach(function(t){var rows=[];t.querySelectorAll('tr').forEach(function(tr){var cols=[];tr.querySelectorAll('th,td').forEach(function(td){cols.push((td.innerText||'').replace(/\\s+/g,' ').trim());});if(cols.length)rows.push(cols);});if(rows.length)tables.push(rows);});var payload={gbsSource:true,url:location.href,title:document.title,text:(document.body.innerText||'').slice(0,15000),tables:tables};var showMsg=function(txt,bg){var d=document.createElement('div');d.textContent=txt;d.style.cssText='position:fixed;top:16px;right:16px;z-index:999999;padding:12px 16px;border-radius:8px;color:#fff;font:600 13px sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);background:'+bg;document.body.appendChild(d);setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d);},4000);};navigator.clipboard.writeText(JSON.stringify(payload)).then(function(){showMsg('TarifePro GBS Köprüsü: '+tables.length+' tablo ve metin kopyalandı! TarifePro ekranına yapıştırabilirsiniz.','#059669');}).catch(function(err){showMsg('Kopyalama hatası: '+(err&&err.message?err.message:'Pano izni reddedildi'),'#dc2626');});}catch(e){}})();`;
  return fn;
}
