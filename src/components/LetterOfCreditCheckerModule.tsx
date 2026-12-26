import {demo} from '../utils/cloud'
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Building,
  CheckCircle2,
  Clock,
  Coins,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Landmark,
  Percent,
  Printer,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';

interface LcCheckItem {
  id: string;
  code: string;
  ruleTitle: string;
  ucpArticle: string;
  severity: 'kritik' | 'uyari' | 'bilgi';
  status: 'passed' | 'failed' | 'warning';
  findingMessage: string;
  remedyAction: string;
}

export function LetterOfCreditCheckerModule() {
  // L/C Input state
  const [lcNumber, setLcNumber] = useState<string>(demo?('LC-2026-ISB-08912'):'');
  const [issuingBank, setIssuingBank] = useState<string>(demo?('Türkiye İş Bankası A.Ş. (Lefkoşa)'):'');
  const [applicant, setApplicant] = useState<string>(demo?('Ada Teknoloji İthalat Ltd. (KKTC)'):'');
  const [beneficiary, setBeneficiary] = useState<string>(demo?('Siemens AG (Almanya)'):'');
  const [lcAmountUsd, setLcAmountUsd] = useState<number>(demo?(120000):0);
  const [tolerancePct, setTolerancePct] = useState<number>(demo?(5):0);

  const [latestShipmentDate, setLatestShipmentDate] = useState<string>(demo?('2026-03-15'):'');
  const [expiryDate, setExpiryDate] = useState<string>(demo?('2026-04-05'):'');
  const [partialShipmentAllowed, setPartialShipmentAllowed] = useState<boolean>(true);
  const [transshipmentAllowed, setTransshipmentAllowed] = useState<boolean>(false);

  const [lcGoodsDescription, setLcGoodsDescription] = useState<string>(
    demo?'100 Units of Industrial Server Units Model X-500, CIF Famagusta Port as per Proforma Inv 492':''
  );

  // Presented shipping documents state
  const [invoiceAmountUsd, setInvoiceAmountUsd] = useState<number>(demo?(118500):0);
  const [invoiceGoodsDescription, setInvoiceGoodsDescription] = useState<string>(
    demo?'100 Units of Industrial Server Units Model X-500, CIF Famagusta Port as per Proforma Inv 492':''
  );
  const [blDate, setBlDate] = useState<string>(demo?('2026-03-10'):'');
  const [presentationDate, setPresentationDate] = useState<string>(demo?('2026-03-24'):'');
  const [isCleanOnBoard, setIsCleanOnBoard] = useState<boolean>(true);
  const [freightClauseOnBl, setFreightClauseOnBl] = useState<'Freight Prepaid' | 'Freight Collect'>('Freight Prepaid');
  const [insuranceAmountUsd, setInsuranceAmountUsd] = useState<number>(demo?(132000):0); // 110% of CIF

  // Automated 10-Point UCP 600 Discrepancy Engine
  const checks = useMemo<LcCheckItem[]>(() => {
    const list: LcCheckItem[] = [];

    // 1. Description of Goods (UCP 600 Art. 14e)
    const isDescExact = lcGoodsDescription.trim() === invoiceGoodsDescription.trim();
    list.push({
      id: 'chk_desc',
      code: 'UCP-14E',
      ruleTitle: 'Ticari Fatura Eşya Tanımı Birebir Eşleşmesi (Verbatim Match)',
      ucpArticle: 'UCP 600 Madde 14(e)',
      severity: isDescExact ? 'bilgi' : 'kritik',
      status: isDescExact ? 'passed' : 'failed',
      findingMessage: isDescExact
        ? 'Ticari faturadaki eşya açıklaması akreditifin 45A maddesi ile harfi harfine birebir örtüşmektedir.'
        : 'REZERV (DISCREPANCY): Ticari faturadaki eşya tanımı akreditif şartı ile birebir uyuşmamaktadır! Banka ödemeyi anında durdurur.',
      remedyAction: 'İhracatçıdan faturayı akreditif metnindeki kelimelerle birebir aynı olacak şekilde revize etmesini isteyiniz.',
    });

    // 2. Latest Shipment Date (UCP 600 Art. 31/32)
    const blTime = new Date(blDate).getTime();
    const latestTime = new Date(latestShipmentDate).getTime();
    const hasValidShipDates = Number.isFinite(blTime) && Number.isFinite(latestTime);
    const isShippedOnTime = hasValidShipDates && blTime <= latestTime;
    list.push({
      id: 'chk_ship_date',
      code: 'UCP-LSD',
      ruleTitle: 'Son Yükleme Tarihi vs Konşimento Tarihi Kontrolü',
      ucpArticle: 'UCP 600 Madde 14(c) & Madde 31',
      severity: isShippedOnTime ? 'bilgi' : 'kritik',
      status: isShippedOnTime ? 'passed' : 'failed',
      findingMessage: !hasValidShipDates
        ? 'REZERV RİSKİ: Konşimento veya son yükleme tarihi girilmemiş / geçersiz.'
        : isShippedOnTime
        ? `Gemi yükleme tarihi (${blDate}), akreditif son yükleme tarihinden (${latestShipmentDate}) öncedir.`
        : `KRİTİK REZERV: Geç Yükleme (Late Shipment)! Konşimento tarihi (${blDate}), akreditifteki son yükleme tarihinden (${latestShipmentDate}) sonradır.`,
      remedyAction: 'Amir bankadan derhal akreditif vadesi ve son yükleme tarihi için resmi zeyilname (Amendment) talep ediniz.',
    });

    // 3. Presentation Date vs Expiry Date (UCP 600 Art. 6d)
    const presTime = new Date(presentationDate).getTime();
    const expTime = new Date(expiryDate).getTime();
    const hasValidExpDates = Number.isFinite(presTime) && Number.isFinite(expTime);
    const isWithinExpiry = hasValidExpDates && presTime <= expTime;
    list.push({
      id: 'chk_expiry',
      code: 'UCP-EXP',
      ruleTitle: 'Akreditif İntaç (Expiry) Tarihi & İbraz Süresi',
      ucpArticle: 'UCP 600 Madde 6(d)',
      severity: isWithinExpiry ? 'bilgi' : 'kritik',
      status: isWithinExpiry ? 'passed' : 'failed',
      findingMessage: !hasValidExpDates
        ? 'REZERV RİSKİ: İbraz veya akreditif intaç (expiry) tarihi girilmemiş / geçersiz.'
        : isWithinExpiry
        ? `Vesaik bankaya intaç tarihinden (${expiryDate}) önce ibraz edilmiştir.`
        : `REZERV: Süresi Dolmuş Akreditif (Expired L/C)! Belgeler akreditif vadesinden sonra bankaya sunulmuştur.`,
      remedyAction: 'Akreditif vadesinin uzatılması için lehtar ve amir banka mutabakatı gereklidir.',
    });

    // 4. Maximum 21-Day Presentation Period (UCP 600 Art. 14c)
    const hasValid21Dates = Number.isFinite(presTime) && Number.isFinite(blTime);
    const daysSinceBl = hasValid21Dates ? Math.ceil((presTime - blTime) / (1000 * 60 * 60 * 24)) : null;
    const isWithin21Days = daysSinceBl !== null && daysSinceBl >= 0 && daysSinceBl <= 21;
    list.push({
      id: 'chk_21days',
      code: 'UCP-14C',
      ruleTitle: 'Konşimento Tarihinden İtibaren 21 Gün Kuralı',
      ucpArticle: 'UCP 600 Madde 14(c)',
      severity: isWithin21Days ? 'bilgi' : 'kritik',
      status: isWithin21Days ? 'passed' : 'failed',
      findingMessage:
        daysSinceBl === null
          ? 'Konşimento veya ibraz tarihi eksik olduğu için 21 günlük ibraz süresi hesaplanamadı.'
          : daysSinceBl < 0
          ? `HATA: İbraz tarihi (${presentationDate}), konşimento tarihinden (${blDate}) önce olamaz (${daysSinceBl} gün).`
          : isWithin21Days
          ? `Vesaik yükleme tarihinden itibaren ${daysSinceBl} gün içinde bankaya ibraz edilmiştir (Yasal limit: 21 gün).`
          : `REZERV: Bayat Konşimento (Stale B/L)! Konşimento tarihinden itibaren 21 günü aşmıştır (${daysSinceBl} gün).`,
      remedyAction: 'Akreditifte ibraz süresi özel olarak 21 günden fazla belirtilmemişse amir onayı aranır.',
    });

    // 5. Amount Tolerance (+/- 5%)
    const minAllowedAmount = lcAmountUsd * (1 - tolerancePct / 100);
    const maxAllowedAmount = lcAmountUsd * (1 + tolerancePct / 100);
    const isAmountWithinTolerance = invoiceAmountUsd >= minAllowedAmount && invoiceAmountUsd <= maxAllowedAmount;
    list.push({
      id: 'chk_amount',
      code: 'UCP-30',
      ruleTitle: 'Fatura Tutarı ve Tolerans Sınırları (+/- %5)',
      ucpArticle: 'UCP 600 Madde 30',
      severity: isAmountWithinTolerance ? 'bilgi' : 'uyari',
      status: isAmountWithinTolerance ? 'passed' : 'warning',
      findingMessage: isAmountWithinTolerance
        ? `Fatura tutarı ($${invoiceAmountUsd.toLocaleString()}), akreditif tolerans limitleri dahilindedir ($${minAllowedAmount.toLocaleString()} - $${maxAllowedAmount.toLocaleString()}).`
        : `DİKKAT: Fatura tutarı ($${invoiceAmountUsd.toLocaleString()}) tolerans aralığının dışındadır!`,
      remedyAction: 'Fatura tutarını akreditif limiti ve toleransı ile örtüştürünüz.',
    });

    // 6. Clean On Board Bill of Lading (UCP 600 Art. 27)
    list.push({
      id: 'chk_clean_bl',
      code: 'UCP-27',
      ruleTitle: 'Temiz Konşimento (Clean On Board) Şartı',
      ucpArticle: 'UCP 600 Madde 27',
      severity: isCleanOnBoard ? 'bilgi' : 'kritik',
      status: isCleanOnBoard ? 'passed' : 'failed',
      findingMessage: isCleanOnBoard
        ? 'Konşimento üzerinde ambalaj veya eşyada hasar/eksiklik belirten hiçbir olumsuz şerh bulunmamaktadır (Clean).'
        : 'KRİTİK REZERV: Kirli Konşimento (Foul / Claused B/L)! Konşimento üzerindeki hasar şerhleri banka tarafından kabul edilmez.',
      remedyAction: 'Acenteden temiz (Clean On Board) ibareli yeni konşimento nüshası temin ediniz.',
    });

    // 7. Freight Payable / Prepaid Clause (UCP 600 Art. 26c)
    const isFreightPrepaidOk = freightClauseOnBl === 'Freight Prepaid';
    list.push({
      id: 'chk_freight',
      code: 'UCP-26C',
      ruleTitle: 'Navlun İbaresi Tutarlılığı (CIF Teslimde Freight Prepaid)',
      ucpArticle: 'UCP 600 Madde 26(c)',
      severity: isFreightPrepaidOk ? 'bilgi' : 'kritik',
      status: isFreightPrepaidOk ? 'passed' : 'failed',
      findingMessage: isFreightPrepaidOk
        ? 'Teslim şekli CIF olduğundan konşimento üzerinde "Freight Prepaid" ibaresi tam ve doğrudur.'
        : 'REZERV: CIF teslim şeklinde konşimentoda "Freight Collect" yer alamaz!',
      remedyAction: 'Armatör acentesine navlunun peşin ödendiğini onaylatarak "Freight Prepaid" kaşesi vurdurunuz.',
    });

    // 8. Insurance Coverage 110% CIF (UCP 600 Art. 28)
    const minRequiredInsurance = invoiceAmountUsd * 1.1;
    const isInsuranceSufficient = insuranceAmountUsd >= minRequiredInsurance;
    list.push({
      id: 'chk_insurance',
      code: 'UCP-28',
      ruleTitle: 'Sigorta Poliçesi Asgari Teminatı (%110 CIF Kuralı)',
      ucpArticle: 'UCP 600 Madde 28(f)(ii)',
      severity: isInsuranceSufficient ? 'bilgi' : 'uyari',
      status: isInsuranceSufficient ? 'passed' : 'warning',
      findingMessage: isInsuranceSufficient
        ? `Sigorta teminatı ($${insuranceAmountUsd.toLocaleString()}), CIF fatura tutarının en az %110’unu ($${minRequiredInsurance.toLocaleString()}) karşılamaktadır.`
        : `UYARI: Sigorta poliçesi tutarı asgari %110 CIF eşiğinin ($${minRequiredInsurance.toLocaleString()}) altındadır.`,
      remedyAction: 'Sigorta şirketinden ek prim zeyilnamesi ile poliçe tutarını %110 CIF seviyesine yükseltiniz.',
    });

    // 9. Partial Shipments & Credit Balance (UCP 600 Art. 31)
    const isPartialConsistent = partialShipmentAllowed || invoiceAmountUsd >= lcAmountUsd * (1 - tolerancePct / 100);
    list.push({
      id: 'chk_partial',
      code: 'UCP-31',
      ruleTitle: 'Kısmi Yükleme (Partial Shipment) Yetkisi Kontrolü',
      ucpArticle: 'UCP 600 Madde 31',
      severity: isPartialConsistent ? 'bilgi' : 'uyari',
      status: isPartialConsistent ? 'passed' : 'warning',
      findingMessage: partialShipmentAllowed
        ? 'Akreditif kısmi yüklemeye izin vermektedir; tek parti veya parçalı sevkiyat bankaca kabul edilir.'
        : isPartialConsistent
        ? 'Kısmi yükleme yasak (Not Allowed) ve ibraz edilen fatura akreditif tamamını kapsamaktadır.'
        : 'DİKKAT: Kısmi yükleme yasak olmasına rağmen fatura tutarı akreditif tutarının altındadır; eksik sevkiyat rezervi doğabilir.',
      remedyAction: 'Tam sevkiyat faturası ibraz ediniz veya kısmi yükleme izni için SWIFT MT707 zeyli alınız.',
    });

    // 10. Transshipment & Party Identification (UCP 600 Art. 20c)
    const hasPartiesComplete = Boolean(issuingBank.trim() && applicant.trim() && beneficiary.trim());
    list.push({
      id: 'chk_transshipment',
      code: 'UCP-20C',
      ruleTitle: 'Aktarma (Transshipment) Şartı & Taraf Bilgisi Tutarlılığı',
      ucpArticle: 'UCP 600 Madde 20(c) & 14(a)',
      severity: hasPartiesComplete && !transshipmentAllowed ? 'bilgi' : 'uyari',
      status: !hasPartiesComplete ? 'warning' : 'passed',
      findingMessage: !hasPartiesComplete
        ? 'Amir banka, amir (ithalatçı) veya lehtar (ihracatçı) bilgisi eksik; belge üzerindeki taraf unvanlarını teyit ediniz.'
        : transshipmentAllowed
        ? `Aktarma (Transshipment) serbesttir. Amir: ${applicant} / Lehtar: ${beneficiary}.`
        : `Aktarma yasaktır (Transshipment Prohibited); konşimentonun doğrudan aktarmasız seferle düzenlendiğini ve alıcı (${applicant}) bilgisini kontrol ediniz.`,
      remedyAction: 'Konşimento üzerinde "Direct Vessel / No Transshipment" ve tam taraf unvanlarını teyit ediniz.',
    });

    return list;
  }, [
    lcGoodsDescription,
    invoiceGoodsDescription,
    blDate,
    latestShipmentDate,
    presentationDate,
    expiryDate,
    lcAmountUsd,
    tolerancePct,
    invoiceAmountUsd,
    isCleanOnBoard,
    freightClauseOnBl,
    insuranceAmountUsd,
    partialShipmentAllowed,
    transshipmentAllowed,
    issuingBank,
    applicant,
    beneficiary,
  ]);

  const failedCount = checks.filter((c) => c.status === 'failed').length;
  const warningCount = checks.filter((c) => c.status === 'warning').length;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Landmark className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Akreditif (L/C) & UCP 600 Vesaik Tutarlılık Denetçisi
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Milletlerarası Ticaret Odası (ICC) UCP 600 kurallarına göre ticari fatura, konşimento ve sigorta
            poliçesindeki 10 kritik noktayı denetleyerek banka rezervi (discrepancy) ve ödeme reddi riskini önleyin.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Rezerv Risk Raporu Yazdır (PDF)</span>
          </button>
        </div>
      </div>

      {/* Discrepancy Status Banner */}
      <div
        className={`p-4 rounded-lg border mb-6 ${
          failedCount > 0
            ? 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-900 dark:text-rose-200'
            : warningCount > 0
            ? 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200'
            : 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {failedCount > 0 ? (
              <XCircle className="h-6 w-6 text-rose-600 shrink-0" />
            ) : warningCount > 0 ? (
              <AlertTriangle className="h-6 w-6 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
            )}
            <div>
              <h3 className="font-bold text-sm">
                {failedCount > 0
                  ? `KRİTİK BANKA REZERVİ RİSKİ (${failedCount} HATA TESPİT EDİLDİ)`
                  : warningCount > 0
                  ? 'UYARILAR MEVCUT (İNCELEME ÖNERİLİR)'
                  : 'VESAİK UCP 600 KURALLARINA TAM UYUMLU (REZORVSÜZ / CLEAN)'}
              </h3>
              <p className="text-xs mt-0.5 opacity-90">
                {failedCount > 0
                  ? 'Belgeler amir bankaya bu haliyle sunulursa banka UCP 600 Md. 16 gereğince ödemeyi reddedecektir.'
                  : 'Tüm belgeler akreditif şartları ve ICC standart bankacılık teamülleri ile mutabıktır.'}
              </p>
            </div>
          </div>

          <div className="text-right font-mono text-xs">
            <span className="font-bold block text-sm">{checks.length - failedCount}/{checks.length} Başarılı</span>
            <span className="opacity-80">{failedCount} Rezerv Noktası</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: L/C & Document Parameters Form */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3 text-xs">
            <h2 className="font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Landmark className="h-4 w-4 text-blue-600" />
              <span>Akreditif (L/C) Şartları (Madde 45A & Tarihler)</span>
            </h2>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Amir Banka</label>
                <input
                  type="text"
                  value={issuingBank}
                  onChange={(e) => setIssuingBank(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Amir (İthalatçı)</label>
                  <input
                    type="text"
                    value={applicant}
                    onChange={(e) => setApplicant(e.target.value)}
                    className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Lehtar (İhracatçı)</label>
                  <input
                    type="text"
                    value={beneficiary}
                    onChange={(e) => setBeneficiary(e.target.value)}
                    className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Akreditif Numarası</label>
                  <input
                    type="text"
                    value={lcNumber}
                    onChange={(e) => setLcNumber(e.target.value)}
                    className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Kredi Tutarı ($)</label>
                  <input
                    type="number"
                    min={0}
                    value={lcAmountUsd}
                    onChange={(e) => setLcAmountUsd(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Tolerans (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={tolerancePct}
                    onChange={(e) => setTolerancePct(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Son Yükleme Tarihi</label>
                <input
                  type="date"
                  value={latestShipmentDate}
                  onChange={(e) => setLatestShipmentDate(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Akreditif Vadesi (Expiry)</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold text-rose-600"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={partialShipmentAllowed}
                  onChange={(e) => setPartialShipmentAllowed(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Kısmi Yükleme Serbest</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={transshipmentAllowed}
                  onChange={(e) => setTransshipmentAllowed(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Aktarma Serbest</span>
              </label>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                Akreditif 45A Maddesi Eşya Tanımı (Zorunlu Metin)
              </label>
              <textarea
                rows={2}
                value={lcGoodsDescription}
                onChange={(e) => setLcGoodsDescription(e.target.value)}
                className="w-full rounded border border-slate-300 p-2 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Presented Document Parameters */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3 text-xs">
            <h3 className="font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <FileCheck className="h-4 w-4 text-emerald-600" />
              <span>İbraz Edilen Sevkiyat Belgeleri</span>
            </h3>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                Ticari Faturadaki Eşya Açıklaması
              </label>
              <textarea
                rows={2}
                value={invoiceGoodsDescription}
                onChange={(e) => setInvoiceGoodsDescription(e.target.value)}
                className="w-full rounded border border-slate-300 p-2 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Fatura Tutarı ($)</label>
                <input
                  type="number"
                  min={0}
                  value={invoiceAmountUsd}
                  onChange={(e) => setInvoiceAmountUsd(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Konşimento (B/L) Tarihi</label>
                <input
                  type="date"
                  value={blDate}
                  onChange={(e) => setBlDate(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Bankaya İbraz Tarihi</label>
                <input
                  type="date"
                  value={presentationDate}
                  onChange={(e) => setPresentationDate(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Sigorta Poliçe Tutarı ($)</label>
                <input
                  type="number"
                  min={0}
                  value={insuranceAmountUsd}
                  onChange={(e) => setInsuranceAmountUsd(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 items-center">
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isCleanOnBoard}
                  onChange={(e) => setIsCleanOnBoard(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Clean On Board B/L</span>
              </label>
              <select
                value={freightClauseOnBl}
                onChange={(e) =>
                  setFreightClauseOnBl(e.target.value === 'Freight Collect' ? 'Freight Collect' : 'Freight Prepaid')
                }
                className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="Freight Prepaid">Freight Prepaid</option>
                <option value="Freight Collect">Freight Collect</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right Column: UCP 600 Checklist Findings */}
        <div className="lg:col-span-7 space-y-3">
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-3 flex items-center justify-between">
              <span>UCP 600 Otomatik Vesaik İnceleme Sonuçları</span>
              <span className="font-mono text-slate-500 text-[11px] font-normal">ICC Standardı</span>
            </h3>

            <div className="space-y-3">
              {checks.map((c) => (
                <div
                  key={c.id}
                  className={`p-3.5 rounded-lg border text-xs transition-all ${
                    c.status === 'failed'
                      ? 'border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/30'
                      : c.status === 'warning'
                      ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/30'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {c.status === 'failed' && <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />}
                    {c.status === 'warning' && <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />}
                    {c.status === 'passed' && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />}

                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-slate-100">{c.ruleTitle}</span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {c.ucpArticle}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{c.findingMessage}</p>
                      {c.status === 'failed' && (
                        <p className="text-[11px] text-rose-700 dark:text-rose-400 font-semibold pt-1">
                          Çözüm: {c.remedyAction}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
