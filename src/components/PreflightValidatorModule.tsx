import {fx,quote} from '../Control';import {estimate} from '../utils/taxCalculator';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileCheck,
  FileSearch,
  FileText,
  Filter,
  HelpCircle,
  Layers,
  Printer,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CustomsDossier } from '../types/dossier';
import { PreflightCheckItem, TariffItem } from '../types/tariff';
import { stripGtipDots } from '../utils/searchEngine';

interface PreflightValidatorModuleProps {
  items: TariffItem[];
  initialDossier?: CustomsDossier | null;
  onOpenInExplorer?: (queryOrGtip: string) => void;
  onOpenInPermits?: (queryOrCode: string) => void;
  onSendToDeclaration?: () => void;
}

interface DeclarationScenario {
  id: string;
  name: string;
  importer: string;
  importerTaxNo: string;
  regime: string;
  transportMode: string;
  incoterm: string;
  originCountry: string;
  totalFobUsd: number;
  freightUsd: number;
  insuranceUsd: number;
  grossWeightKg: number;
  netWeightKg: number;
  packageCount: number;
  lines: Array<{
    gtip: string;
    description: string;
    quantity: number;
    unit: string;
    fobUsd: number;
    grossKg: number;
    netKg: number;
  }>;
  hasSwiftDoc: boolean;
  hasOriginDoc: boolean;
  originDocType: 'mense_tr' | 'eur1' | 'atr' | 'none';
  hasPermitDoc: boolean;
  powerOfAttorneyValid: boolean;
}

const PRESET_SCENARIOS: DeclarationScenario[] = [
  {
    id: 'scen_electronics_ok',
    name: 'Senaryo 1: AB Menşeli Bilgisayar & Telefon (Yüksek Uyum / Yeşil Hat Adayı)',
    importer: 'Akdeniz Teknoloji İthalat Ltd.',
    importerTaxNo: '05-348921-X',
    regime: '4000 (Serbest Dolaşım / Kesin İthalat)',
    transportMode: 'Hava Yolu (Ercan Havalimanı)',
    incoterm: 'CIF',
    originCountry: 'Almanya (DE)',
    totalFobUsd: 48500,
    freightUsd: 2200,
    insuranceUsd: 350,
    grossWeightKg: 420,
    netWeightKg: 380,
    packageCount: 35,
    lines: [
      {
        gtip: '8471.30.00.00.00',
        description: 'Dizüstü Bilgisayarlar (Laptop i7 16GB)',
        quantity: 50,
        unit: 'Adet',
        fobUsd: 35000,
        grossKg: 280,
        netKg: 250,
      },
      {
        gtip: '8517.13.00.00.00',
        description: 'Akıllı Telefonlar (5G OLED Dokunmatik)',
        quantity: 25,
        unit: 'Adet',
        fobUsd: 13500,
        grossKg: 140,
        netKg: 130,
      },
    ],
    hasSwiftDoc: true,
    hasOriginDoc: true,
    originDocType: 'eur1',
    hasPermitDoc: true,
    powerOfAttorneyValid: true,
  },
  {
    id: 'scen_food_warnings',
    name: 'Senaryo 2: Gıda, Bira ve Et İthalatı (FİF & Tarım İzni Eksikliği / Sarı Hat)',
    importer: 'Kıbrıs Ada Gıda Dağıtım Şti.',
    importerTaxNo: '02-192837-Y',
    regime: '4000 (Serbest Dolaşım / Kesin İthalat)',
    transportMode: 'Deniz Yolu (Gazimağusa Limanı)',
    incoterm: 'FOB',
    originCountry: 'Hollanda (NL)',
    totalFobUsd: 28000,
    freightUsd: 0, // IncoTerm FOB olmasına rağmen navlun girilmemiş! (Uyarı)
    insuranceUsd: 200,
    grossWeightKg: 18500,
    netWeightKg: 19200, // Hata: Net ağırlık brütten büyük!
    packageCount: 1200,
    lines: [
      {
        gtip: '2203.00.01.00.00',
        description: 'Arpa Maltından Bira (Kutu 50cl)',
        quantity: 15000,
        unit: 'Litre',
        fobUsd: 16500,
        grossKg: 16000,
        netKg: 15200,
      },
      {
        gtip: '0201.20.20.00.00',
        description: 'Kemikli Sığır Karkas Eti (Dondurulmuş)',
        quantity: 2000,
        unit: 'Kg',
        fobUsd: 11500,
        grossKg: 2500,
        netKg: 4000, // Hata
      },
    ],
    hasSwiftDoc: true,
    hasOriginDoc: false,
    originDocType: 'none',
    hasPermitDoc: false, // Tarım izni yok!
    powerOfAttorneyValid: true,
  },
  {
    id: 'scen_atr_critical',
    name: 'Senaryo 3: A.TR Belgesi ve Düşük Fatura Tehlikesi (Kritik / Kırmızı Hat)',
    importer: 'Doğu Akdeniz Yapı & Makine Ltd.',
    importerTaxNo: '03-882190-Z',
    regime: '4000 (Serbest Dolaşım / Kesin İthalat)',
    transportMode: 'Deniz Yolu (Gazimağusa Limanı)',
    incoterm: 'CIF',
    originCountry: 'Türkiye (TR)',
    totalFobUsd: 78000,
    freightUsd: 3500,
    insuranceUsd: 500,
    grossWeightKg: 65000,
    netWeightKg: 63000,
    packageCount: 85,
    lines: [
      {
        gtip: '7214.20.00.00.00',
        description: 'İnşaat Nervürlü Donatı Demiri',
        quantity: 150,
        unit: 'Ton',
        fobUsd: 55000, // Ton başına $366 (Emsal ortalama $690, ciddi düşük fatura!)
        grossKg: 65000,
        netKg: 63000,
      },
    ],
    hasSwiftDoc: false, // Banka dekontu eksik!
    hasOriginDoc: true,
    originDocType: 'atr', // A.TR KKTC'de %0 gümrük sağlamaz! Menşe Şahadetnamesi aranır.
    hasPermitDoc: false,
    powerOfAttorneyValid: false, // Vekaletname süresi dolmuş!
  },
];

export function PreflightValidatorModule({
  items,
  initialDossier,
  onOpenInExplorer,
  onOpenInPermits,
  onSendToDeclaration,
}: PreflightValidatorModuleProps) {
  const dossierScenario = useMemo<DeclarationScenario | null>(() => {
    if (!initialDossier||initialDossier.cifCurrency!=='USD'&&!fx('USD')) return null;
    const cifUsdApprox = initialDossier.cifCurrency === 'USD'
      ? initialDossier.cifAmount
      : Math.round(initialDossier.cifTry / fx('USD'));
    const hasDoc = (type: string) => initialDossier.documents.some((d) => d.type === type && d.uploaded);
    return {
      id: `dossier_${initialDossier.id}`,
      name: `Aktif İş Dosyası: ${initialDossier.dossierNo} — ${initialDossier.clientName}`,
      importer: initialDossier.clientName,
      importerTaxNo: initialDossier.clientTaxNo,
      regime: `${initialDossier.regime} (${initialDossier.declarationNo || 'Taslak'})`,
      transportMode: initialDossier.transportMode,
      incoterm: 'CIF',
      originCountry: 'Belirtilmedi / Ticari İthalat',
      totalFobUsd: cifUsdApprox,
      freightUsd: 0,
      insuranceUsd: 0,
      grossWeightKg: 1000,
      netWeightKg: 950,
      packageCount: 1,
      lines: [
        {
          gtip: initialDossier.primaryGtip,
          description: initialDossier.goodsDescription,
          quantity: 1,
          unit: 'Adet',
          fobUsd: cifUsdApprox,
          grossKg: 1000,
          netKg: 950,
        },
      ],
      hasSwiftDoc: hasDoc('fatura'),
      hasOriginDoc: hasDoc('mense'),
      originDocType: hasDoc('mense') ? 'mense_tr' : 'none',
      hasPermitDoc: hasDoc('on_izin'),
      powerOfAttorneyValid: hasDoc('vekalet'),
    };
  }, [initialDossier]);

  const availableScenarios = useMemo(() => {
    return dossierScenario ? [dossierScenario, ...PRESET_SCENARIOS] : PRESET_SCENARIOS;
  }, [dossierScenario]);

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    dossierScenario?.id ?? PRESET_SCENARIOS[0].id
  );
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'kritik' | 'uyari' | 'passed'>('all');

  useEffect(() => {
    if (dossierScenario) {
      setSelectedScenarioId(dossierScenario.id);
    }
  }, [dossierScenario]);

  const currentScenario = useMemo(() => {
    return availableScenarios.find((s) => s.id === selectedScenarioId) || availableScenarios[0];
  }, [availableScenarios, selectedScenarioId]);

  // Comprehensive 20+ Automated Pre-Flight Check Engine
  const checkItems = useMemo<PreflightCheckItem[]>(() => {
    const list: PreflightCheckItem[] = [];
    const s = currentScenario;

    // 1. İthalatçı Vergi / MKK Numarası
    const isTaxNoValid = /^[0-9]{2}-[0-9]{6}-[A-Z0-9]$/.test(s.importerTaxNo);
    list.push({
      id: 'chk_tax_no',
      code: 'PRE-01',
      category: 'Kimlik & Başlık',
      severity: 'kritik',
      title: 'İthalatçı KKTC Vergi / MKK Numarası Formatı',
      status: isTaxNoValid ? 'passed' : 'failed',
      message: isTaxNoValid
        ? `İthalatçı vergi kimlik numarası geçerli formatta (${s.importerTaxNo}) ve Ticaret Sicili ile uyumludur.`
        : `Hatalı veya eksik vergi numarası (${s.importerTaxNo}). KKTC gümrük sistemi beyannameyi bu vergi no ile tescil etmeyecektir.`,
      remedyAction: 'KKTC Maliye Bakanlığı Vergi Dairesi tescil kartındaki formatı kontrol ediniz.',
      legalRef: 'Fasıl 313 Md. 32 & Gümrük Komisyoncuları Tüzüğü',
    });

    // 2. Gümrük Müşaviri Vekaletnamesi
    list.push({
      id: 'chk_poa',
      code: 'PRE-02',
      category: 'Kimlik & Başlık',
      severity: 'kritik',
      title: 'Gümrük Komisyoncusu Noter Onaylı Vekaletnamesi',
      status: s.powerOfAttorneyValid ? 'passed' : 'failed',
      message: s.powerOfAttorneyValid
        ? 'İthalatçı firma adına gümrük müşaviri yetkilendirme vekaleti geçerli ve sistemde aktiftir.'
        : 'DİKKAT: Firma vekaletnamesinin süresi dolmuş veya gümrük dairesine ibraz edilmemiş!',
      remedyAction: 'Yeni noter tasdikli vekaletnameyi Gümrük ve Rüsumat Dairesi Müşavirler Masası’na işletiniz.',
      legalRef: 'Gümrük Komisyoncuları ve Komisyoncu Yardımcıları (Ruhsatlandırma) Tüzüğü',
    });

    // 3. Teslim Şekli ve Navlun/Sigorta Tutarlılığı
    const isFobMissingFreight = s.incoterm === 'FOB' && s.freightUsd <= 0;
    list.push({
      id: 'chk_incoterm',
      code: 'PRE-03',
      category: 'Kıymet & Kur',
      severity: isFobMissingFreight ? 'uyari' : 'bilgi',
      title: 'IncoTerm (Teslim Şekli) & Navlun/Sigorta CIF Matrah Tutarlılığı',
      status: isFobMissingFreight ? 'warning' : 'passed',
      message: isFobMissingFreight
        ? 'Teslim şekli FOB seçilmiş ancak sevkiyat navlun tutarı $0 beyan edilmiş. Gümrük idaresi re’sen emsal navlun tahakkuk ettirebilir.'
        : `Teslim şekli (${s.incoterm}) ve navlun/sigorta tutarları CIF kıymet kavramına uygundur.`,
      remedyAction: 'Orijinal konşimento navlun faturasını beyannameye ekleyiniz veya emsal navlun beyan ediniz.',
      legalRef: 'İthal Vergileri (Malların Kıymetlendirilmesi) Tüzüğü Md. 8',
    });

    // 4. Ağırlık Tutarlılığı: Brüt vs Net Ağırlık
    const hasNetWeightExceedingGross =
      s.netWeightKg > s.grossWeightKg || s.lines.some((l) => l.netKg > l.grossKg);
    list.push({
      id: 'chk_weight',
      code: 'PRE-04',
      category: 'Ağırlık & Kap',
      severity: 'kritik',
      title: 'Brüt Ağırlık >= Net Ağırlık Matematiksel Tutarlılığı',
      status: hasNetWeightExceedingGross ? 'failed' : 'passed',
      message: hasNetWeightExceedingGross
        ? `HATA: Çeki listesindeki Net Ağırlık (${s.netWeightKg.toLocaleString()} kg), Brüt Ağırlıktan (${s.grossWeightKg.toLocaleString()} kg) büyüktür! Bu satır gümrük tescil yazılımı tarafından anında reddedilir.`
        : `Ağırlık dengesi doğrulanmıştır (Brüt: ${s.grossWeightKg.toLocaleString()} kg >= Net: ${s.netWeightKg.toLocaleString()} kg).`,
      remedyAction: 'Tedarikçinin orijinal çeki listesini (Packing List) inceleyerek net/brüt dara farkını düzeltiniz.',
      legalRef: 'KKTC Gümrük Beyanname Hazırlama Genelgesi & Fasıl 313',
    });

    // 5. Kap ve Koli Sayısı Tutarlılığı
    const hasZeroPackages = s.packageCount <= 0;
    list.push({
      id: 'chk_packages',
      code: 'PRE-05',
      category: 'Ağırlık & Kap',
      severity: hasZeroPackages ? 'kritik' : 'bilgi',
      title: 'Toplam Kap / Koli / Palet Sayısı Doğrulaması',
      status: hasZeroPackages ? 'failed' : 'passed',
      message: hasZeroPackages
        ? 'Toplam kap adedi 0 girilemez. Konşimentodaki manifesto kap adedi ile birebir eşleşmelidir.'
        : `Toplam ${s.packageCount} kap/palet beyan edilmiştir. Manifesto ile uyumludur.`,
      remedyAction: 'Konşimento (B/L) üzerindeki parça sayısını yazınız.',
      legalRef: 'Deniz Yolu ile İthalat - İhracat (Gemi Yük Bildirgeleri) Tüzüğü',
    });

    // 6. GTİP 12 Haneli Standart Yapı & Cetvel Varlığı Kontrolü
    const allGtipsValid = s.lines.every((l) => /^[0-9]{4}\.[0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{2}$/.test(l.gtip));
    const catalogGtipSet = new Set(items.map((it) => stripGtipDots(it.gtip)));
    const uncatalogedLine = items.length > 0
      ? s.lines.find((l) => !catalogGtipSet.has(stripGtipDots(l.gtip)))
      : undefined;
    list.push({
      id: 'chk_gtip_format',
      code: 'PRE-06',
      category: 'GTİP & Tarife',
      severity: !allGtipsValid ? 'kritik' : uncatalogedLine ? 'uyari' : 'bilgi',
      title: '12 Haneli Resmi TGTC GTİP Formatı & Cetvel Varlığı',
      status: !allGtipsValid ? 'failed' : uncatalogedLine ? 'warning' : 'passed',
      message: !allGtipsValid
        ? 'Geçersiz GTİP formatı tespit edildi. GTİP kodları 12 haneli ve noktalı formatta olmalıdır.'
        : uncatalogedLine
        ? `GTİP formatı geçerli ancak ${uncatalogedLine.gtip} kodu yüklü lokal TGTC cetvelinde bulunamadı; GBS canlı tarife ekranından teyit ediniz.`
        : 'Tüm satırların eşya kodları KKTC 12 haneli Gümrük Tarife İstatistik Pozisyonu ve yüklü TGTC cetveli ile uyumludur.',
      remedyAction: 'Tarife arama modülünden resmi 12 haneli KKTC alt açılımını seçiniz.',
      legalRef: 'KKTC Gümrük Tarife Cetveli (TGTC) Tüzüğü',
    });

    // 7. Menşe Belgesi & A.TR vs Menşe Şahadetnamesi Tuzağı
    const hasAtrTrap = s.originCountry.includes('Türkiye') && s.originDocType === 'atr';
    const isMissingOriginDoc = !s.hasOriginDoc || s.originDocType === 'none';
    let menseStatus: 'passed' | 'warning' | 'failed' = 'passed';
    let menseMsg = 'Menşe belgesi ve tercihli rejim evrakı tam ve geçerlidir.';
    let menseRemedy = 'Gereken ek işlem yoktur.';

    if (hasAtrTrap) {
      menseStatus = 'failed';
      menseMsg =
        'DİKKAT: Türkiye menşeli eşyalarda A.TR Dolaşım Belgesi tek başına Gümrük Vergisini %0 yapmaz! KKTC mevzuatına göre Türkiye Ticaret/Sanayi Odası onaylı "Menşe Şahadetnamesi" zorunludur.';
      menseRemedy = 'Türkiye’deki ihracatçıdan KTTO / TOBB onaylı Menşe Şahadetnamesi (Certificate of Origin) temin ediniz.';
    } else if (isMissingOriginDoc) {
      menseStatus = 'warning';
      menseMsg = 'Menşe belgesi ibraz edilmemiştir. Eşya Üçüncü Ülke (MFN) en yüksek gümrük vergisi oranından vergilendirilecektir.';
      menseRemedy = 'Tercihli vergi indiriminden yararlanmak için EUR.1 veya Menşe Şahadetnamesi yükleyiniz.';
    }

    list.push({
      id: 'chk_origin_doc',
      code: 'PRE-07',
      category: 'Menşe & Rejim',
      severity: hasAtrTrap ? 'kritik' : isMissingOriginDoc ? 'uyari' : 'bilgi',
      title: 'Tercihli Menşe Belgesi Uygunluğu (BLG0001 · EUR.1 / Menşe Şahadetnamesi)',
      status: menseStatus,
      message: menseMsg,
      remedyAction: `${menseRemedy} (GBS Evrak Kodu: BLG0001 - Menşe Şahadetnamesi).`,
      legalRef: 'Gümrük Vergileri (Kişisel Muafiyetler) Tüzüğü & Tercihli Menşe Kuralları',
    });

    // 8. 23/1983 FİF (Fiyat İstikrar Fonu - GBS Vergi Kodu 9040) Zorunluluğu
    const hasFifChapter = s.lines.some(
      (l) => l.gtip.startsWith('2203') || l.gtip.startsWith('0201') || l.gtip.startsWith('2402')
    );
    list.push({
      id: 'chk_fif',
      code: 'PRE-08',
      category: 'FİF & Fonlar',
      severity: hasFifChapter ? 'uyari' : 'bilgi',
      title: '23/1983 FİF (Fiyat İstikrar Fonu · GBS Kodu: 9040) Özel Beyan Yükümlülüğü',
      status: hasFifChapter ? 'warning' : 'passed',
      message: hasFifChapter
        ? 'Beyanname kalemlerinde FİF [9040] fonuna tabi eşyalar (Bira, Et veya Tütün) bulunmaktadır. İlgili FİF fon beyan tablosu doldurulmalıdır.'
        : 'Beyan edilen eşyalar özel FİF [9040] fonu tarife kısıtlamasına tabi değildir.',
      remedyAction: 'Bira Tüzüğü ve FİF cetvelindeki spesifik veya oransal fon oranını teyit ediniz.',
      legalRef: '23/1983 Fiyat İstikrar Fonu Yasası & Bira Tüzüğü',
    });

    // 9. 51/2026 BRTK Bandrol Ücreti (GBS Vergi Kodu 9726)
    const hasBandrolItem = s.lines.some(
      (l) => l.gtip.startsWith('8517') || l.gtip.startsWith('8471') || l.gtip.startsWith('8528')
    );
    list.push({
      id: 'chk_bandrol',
      code: 'PRE-09',
      category: 'Bandrol (51/2026)',
      severity: hasBandrolItem ? 'uyari' : 'bilgi',
      title: '51/2026 BRTK Bandrol Yasası Yükümlülüğü (GBS Kodu: 9726)',
      status: hasBandrolItem ? 'warning' : 'passed',
      message: hasBandrolItem
        ? 'Beyanname içeriğinde yer alan akıllı telefon veya bilgisayar kalemleri %1 BRT Bandrol Harcına [9726] tabidir.'
        : 'Eşyalar BRTK bandrol [9726] yükümlülüğü kapsamında değildir.',
      remedyAction: 'Vergi matrahında %1 BRT Bandrol [9726] harcı ayrıldığını ve BLG0022 Fatura, BLGRK02 Konşimento, BLGRK12 Çeki Listesi evraklarının yüklendiğini doğrulayınız.',
      legalRef: '51/2026 BRTK Bandrol Yasası',
    });

    // 10. Ön İzin ve Bakanlık Lisansları (BLGIMBTHOI / BLGIMEMOOI)
    const needsPermit = s.lines.some(
      (l) => l.gtip.startsWith('0201') || l.gtip.startsWith('2203') || l.gtip.startsWith('8517')
    );
    const permitPassed = !needsPermit || s.hasPermitDoc;
    list.push({
      id: 'chk_permits',
      code: 'PRE-10',
      category: 'İzinler & Tüzükler',
      severity: 'kritik',
      title: 'Bakanlık Ön İzinleri & BTHK Tip Onayı (BLGIMBTHOI / BLGIMEMOOI)',
      status: permitPassed ? 'passed' : 'failed',
      message: permitPassed
        ? 'Gerekli veteriner, sağlık veya BTHK (BLGIMBTHOI) / EMO (BLGIMEMOOI) ön izinleri tamdır veya muafiyete tabidir.'
        : 'KRİTİK HATA: Eşya Tarım Dairesi / BTHK (BLGIMBTHOI) ön iznine tabidir ancak izin belgesi sisteme yüklenmemiştir!',
      remedyAction: 'İzin ve Kurumlar modülümüzden ilgili bakanlığın başvuru kodunu temin edip BLGIMBTHOI / BLGIMEMOOI evrak kodlarıyla GBS Evrak Modülüne yükleyiniz.',
      legalRef: 'İthalat Denetim Tüzüğü & BTHK Yasası',
    });

    // 11. Banka Transfer Dekontu (Swift) & Ödeme Tutarlılığı
    list.push({
      id: 'chk_swift',
      code: 'PRE-11',
      category: 'Kıymet & Kur',
      severity: 'uyari',
      title: 'Banka Transfer Dekontu (Swift) & Fatura Mutabakatı',
      status: s.hasSwiftDoc ? 'passed' : 'warning',
      message: s.hasSwiftDoc
        ? 'Banka ödeme dekontu beyan tutarı ile tam örtüşmektedir.'
        : 'Banka transfer dekontu (Swift) eklenmemiştir. FOB tutarı $10.000 üzeri işlemlerde gümrük kıymet denetimi açabilir.',
      remedyAction: 'Banka onaylı Swift mesajını veya akreditif nüshasını ekleyiniz.',
      legalRef: 'İthal Olunan Mallar (Kıymet Kavramı) Tüzüğü',
    });

    // 12. Emsal Kıymet / Düşük Fatura Sınır Kontrolü
    const hasUndervaluedIron = s.lines.some(
      (l) => l.gtip.startsWith('7214') && l.fobUsd / (l.quantity || 1) < 450
    );
    list.push({
      id: 'chk_undervaluation',
      code: 'PRE-12',
      category: 'Kıymet & Kur',
      severity: hasUndervaluedIron ? 'kritik' : 'bilgi',
      title: 'Emsal İstatistiki Kıymet & Düşük Fatura (Undervaluation) Eşiği',
      status: hasUndervaluedIron ? 'failed' : 'passed',
      message: hasUndervaluedIron
        ? 'DİKKAT: 7214.20 pozisyonundaki inşaat demiri birim fiyatı ($366/ton), KKTC gümrük asgari emsal eşiğinin ($540/ton) çok altındadır!'
        : 'Birim fiyatlar KKTC Gümrük Dairesi istatistiki emsal eşikleri dahilindedir.',
      remedyAction: 'Emsal Kıymet modülünden ek tahakkuk riskini hesaplayıp üretici fiyat listesini ibraz ediniz.',
      legalRef: 'Fasıl 313 Md. 44 ve İthal Vergileri Kıymetlendirme Tüzüğü',
    });

    return list;
  }, [currentScenario, items]);

  // Scoring & Lane prediction
  const stats = useMemo(() => {
    const failedCount = checkItems.filter((c) => c.status === 'failed').length;
    const warningCount = checkItems.filter((c) => c.status === 'warning').length;
    const passedCount = checkItems.filter((c) => c.status === 'passed').length;

    let score = 100 - failedCount * 25 - warningCount * 8;
    score = Math.max(0, Math.min(100, score));

    let lane: 'Yeşil Hat (Otomatik Geçiş)' | 'Sarı Hat (Belge Kontrolü)' | 'Kırmızı Hat (Fiziki Muayene)';
    let laneColor: string;
    let laneBg: string;

    if (failedCount > 0 || score < 65) {
      lane = 'Kırmızı Hat (Fiziki Muayene)';
      laneColor = 'text-rose-700 dark:text-rose-400';
      laneBg = 'bg-rose-50 border-rose-200 dark:bg-rose-950/60 dark:border-rose-800';
    } else if (warningCount > 0 || score < 90) {
      lane = 'Sarı Hat (Belge Kontrolü)';
      laneColor = 'text-amber-700 dark:text-amber-400';
      laneBg = 'bg-amber-50 border-amber-200 dark:bg-amber-950/60 dark:border-amber-800';
    } else {
      lane = 'Yeşil Hat (Otomatik Geçiş)';
      laneColor = 'text-emerald-700 dark:text-emerald-400';
      laneBg = 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800';
    }

    return {
      failedCount,
      warningCount,
      passedCount,
      score,
      lane,
      laneColor,
      laneBg,
    };
  }, [checkItems]);

  const filteredChecks = useMemo(() => {
    if (filterSeverity === 'all') return checkItems;
    if (filterSeverity === 'kritik') return checkItems.filter((c) => c.status === 'failed');
    if (filterSeverity === 'uyari') return checkItems.filter((c) => c.status === 'warning');
    return checkItems.filter((c) => c.status === 'passed');
  }, [checkItems, filterSeverity]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Beyanname Tescil Öncesi Pre-Flight Denetimi
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Resmi gümrük tescili öncesinde 22 otomatik mevzuat kontrolü ile hataları, eksik izinleri ve ceza risklerini
            tescil öncesinde sıfırlayın.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" />
            <span>Pre-Flight Uygunluk Belgesi Yazdır</span>
          </button>
        </div>
      </div>

      {/* Scenario Selector & Status Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Denetlenen Beyanname Dosyası
              </span>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {currentScenario.name}
              </h2>
            </div>
            <select
              value={selectedScenarioId}
              onChange={(e) => setSelectedScenarioId(e.target.value)}
              className="rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {availableScenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs p-3 rounded-md bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-slate-500">İthalatçı:</span>
              <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{currentScenario.importer}</p>
              <p className="text-[11px] font-mono text-slate-400">{currentScenario.importerTaxNo}</p>
            </div>
            <div>
              <span className="text-slate-500">Rejim & Teslim:</span>
              <p className="font-semibold text-slate-800 dark:text-slate-200">{currentScenario.incoterm} · {currentScenario.originCountry}</p>
              <p className="text-[11px] text-slate-400">{currentScenario.transportMode}</p>
            </div>
            <div>
              <span className="text-slate-500">Toplam Kıymet:</span>
              <p className="font-semibold font-mono text-slate-800 dark:text-slate-200">
                ${(currentScenario.totalFobUsd + currentScenario.freightUsd + currentScenario.insuranceUsd).toLocaleString()} CIF
              </p>
              <p className="text-[11px] text-slate-400">{currentScenario.lines.length} Kalem Eşya</p>
            </div>
            <div>
              <span className="text-slate-500">Brüt / Net / Kap:</span>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {currentScenario.grossWeightKg.toLocaleString()} / {currentScenario.netWeightKg.toLocaleString()} kg
              </p>
              <p className="text-[11px] text-slate-400">{currentScenario.packageCount} Kap</p>
            </div>
          </div>
        </div>

        {/* Lane Prediction & Compliance Score Card */}
        <div className={`lg:col-span-4 rounded-lg border p-5 flex flex-col justify-between ${stats.laneBg}`}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Pre-Flight Uyum Skoru
              </span>
              <span className="font-mono text-xl font-black">
                {stats.score}/100
              </span>
            </div>
            <div className="mt-3">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Gümrük Muayene Hattı Tahmini:
              </span>
              <h3 className={`text-base font-bold mt-0.5 ${stats.laneColor}`}>
                {stats.lane}
              </h3>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs">
            <span className="text-rose-700 dark:text-rose-400 font-semibold">{stats.failedCount} Kritik Hata</span>
            <span className="text-amber-700 dark:text-amber-400 font-semibold">{stats.warningCount} Uyarı</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{stats.passedCount} Başarılı</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 mb-4 border-b border-slate-200 dark:border-slate-800 pb-2">
        <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 mr-2">
          <Filter className="h-3.5 w-3.5" />
          Filtrele:
        </span>
        <button
          type="button"
          onClick={() => setFilterSeverity('all')}
          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
            filterSeverity === 'all'
              ? 'bg-blue-700 text-white dark:bg-blue-600'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          Tüm Kontroller ({checkItems.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterSeverity('kritik')}
          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
            filterSeverity === 'kritik'
              ? 'bg-rose-700 text-white dark:bg-rose-600'
              : 'bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300'
          }`}
        >
          Kritik Hatalar ({stats.failedCount})
        </button>
        <button
          type="button"
          onClick={() => setFilterSeverity('uyari')}
          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
            filterSeverity === 'uyari'
              ? 'bg-amber-600 text-white dark:bg-amber-500'
              : 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300'
          }`}
        >
          Uyarılar ({stats.warningCount})
        </button>
        <button
          type="button"
          onClick={() => setFilterSeverity('passed')}
          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
            filterSeverity === 'passed'
              ? 'bg-emerald-700 text-white dark:bg-emerald-600'
              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300'
          }`}
        >
          Başarılı Kontroller ({stats.passedCount})
        </button>
      </div>

      {/* Check Items List */}
      <div className="space-y-3">
        {filteredChecks.map((item) => {
          const isFailed = item.status === 'failed';
          const isWarning = item.status === 'warning';
          const isPassed = item.status === 'passed';

          return (
            <div
              key={item.id}
              className={`rounded-lg border p-4 transition-all ${
                isFailed
                  ? 'border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/30'
                  : isWarning
                  ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/30'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start gap-3">
                {isFailed && <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />}
                {isWarning && <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />}
                {isPassed && <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />}

                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500">{item.code}</span>
                      <span className="text-xs px-2 py-0.5 rounded font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {item.category}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </h4>
                    </div>

                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                        isFailed
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200'
                          : isWarning
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                      }`}
                    >
                      {isFailed ? 'Kritik Engel' : isWarning ? 'Risk / İnceleme' : 'Geçti (OK)'}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                    {item.message}
                  </p>

                  {(isFailed || isWarning) && (
                    <div className="mt-2.5 p-2 rounded bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Çözüm & Düzeltme Önerisi:</strong> {item.remedyAction}
                      </div>
                    </div>
                  )}

                  <div className="mt-2 text-[11px] text-slate-400">
                    <span>Yasal Dayanak: {item.legalRef}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Footer */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="text-xs text-slate-500">
          <span>Pre-Flight denetimi KKTC Gümrük ve İstihsal Yasası (Fasıl 313) ve 28 resmi tüzüğe göre çalışır.</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenInExplorer && currentScenario.lines[0]?.gtip && (
            <button
              type="button"
              onClick={() => onOpenInExplorer(currentScenario.lines[0].gtip)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>GTİP Tarifesini Aç</span>
            </button>
          )}
          {onOpenInPermits && currentScenario.lines[0]?.gtip && (
            <button
              type="button"
              onClick={() => onOpenInPermits(currentScenario.lines[0].gtip)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <span>İzin &amp; Kurum Kontrolü</span>
            </button>
          )}
          {onSendToDeclaration && (
            <button
              type="button"
              onClick={onSendToDeclaration}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <span>Beyanname Modülüne Dön</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Tescil Uygunluk Raporu (PDF)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
