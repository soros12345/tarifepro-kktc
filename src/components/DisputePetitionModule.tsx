import {demo} from '../utils/cloud'
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCheck,
  FileText,
  Gavel,
  HelpCircle,
  PenTool,
  Printer,
  Scale,
  Send,
  Sparkles,
} from 'lucide-react';
import { DisputePetitionTemplate } from '../types/tariff';
import { copyTextToClipboard, downloadTextFile } from '../utils/csvHelper';

interface DisputePetitionModuleProps {
  initialGtip?: string;
  initialDifferenceTry?: number;
  onOpenInExplorer?: (query: string) => void;
}

const PETITION_TEMPLATES: DisputePetitionTemplate[] = [
  {
    id: 'emsal_kiymet',
    type: 'emsal_kiymet',
    title: 'Emsal Kıymet Artışı ve Ek Tahakkuka İtiraz Dilekçesi',
    legalBasis: 'Fasıl 313 Gümrük ve İstihsal Yasası Md. 44-50 & İthal Vergileri (Malların Kıymetlendirilmesi) Tüzüğü Md. 4',
    description: 'Gümrük muayene memurunun fatura işlem kıymetini reddederek re’sen uyguladığı emsal kıymet ve ek vergi tahakkukuna karşı itiraz.',
    requiredAttachments: [
      'Orijinal Satıcı Faturası ve Çeki Listesi',
      'Banka Onaylı Swift / Döviz Transfer Dekontu',
      'Üretici Firma Orijinal Satış Fiyat Kataloğu',
      'Uluslararası Navlun Taşıma Sözleşmesi ve B/L',
    ],
  },
  {
    id: 'tarife_uyusmazligi',
    type: 'tarife_uyusmazligi',
    title: 'GTİP (Tarife Pozisyonu) Değişikliği ve Ek Vergiye İtiraz',
    legalBasis: 'Fasıl 313 Md. 89 (Rüsumat Müdürü Nezdinde İtirazlar) & KKTC Gümrük Tarife Cetveli Tüzüğü Genel Yorum Kuralları (GİR 1 ve GİR 3)',
    description: 'İdarenin eşyanın beyan edilen GTİP kodunu daha yüksek vergi veya FİF oranına sahip bir pozisyona re’sen revize etmesine teknik itiraz.',
    requiredAttachments: [
      'Ürün Teknik Bilgi Formu (TDS / MSDS)',
      'Akredite Laboratuvar veya Devlet Kimyagerliği Analiz Raporu',
      'Üretici Teknik Şartnamesi ve Kullanım Kılavuzu',
      'Emsal Bağlayıcı Tarife Bilgisi (BTB) veya Tescilli Beyannameler',
    ],
  },
  {
    id: 'vergi_iadesi',
    type: 'vergi_iadesi',
    title: 'Fazla ve Yersiz Alınan Gümrük Vergilerinin İadesi (Redress / Refund)',
    legalBasis: 'Fasıl 313 Md. 90 & 47/1992 Katma Değer Vergisi Yasası Md. 34',
    description: 'Hatalı kur uygulaması, sehven mükerrer ödeme veya sonradan ibraz edilen geçerli Menşe Şahadetnamesi ile tahsil edilen verginin iadesi.',
    requiredAttachments: [
      'Gümrük Vezne Tahsilat Makbuzu (Orijinal)',
      'KTTO / TOBB Onaylı Orijinal Menşe Şahadetnamesi veya EUR.1 Belgesi',
      'İthalatçı Şirket Banka IBAN Yazısı',
      'İlgili Tescilli Gümrük Beyannamesi Örneği',
    ],
  },
  {
    id: 'ceza_uzlasma',
    type: 'ceza_uzlasma',
    title: 'Gümrük İdari Para Cezasına İtiraz & Uzlaşma / İndirim Talebi',
    legalBasis: 'Fasıl 313 Md. 62, 76 & Gümrük Kabahatleri Uzlaşma Yönetmeliği',
    description: 'Kasıt unsuru bulunmayan usulsüzlük, gecikme zammı veya sehven eksik beyan sebebiyle kesilen para cezalarının iptali/indirimi başvurusu.',
    requiredAttachments: [
      'Gümrük Ceza Kararı Tebliğ Belgesi',
      'Mücbir Sebep Kanıtı (Gecikmeyi haklı kılan resmi yazışma / liman grev teyidi)',
      'Beyanname ve Fatura Suretleri',
    ],
  },
  {
    id: 'antrepo_uzatim',
    type: 'antrepo_uzatim',
    title: 'Antrepo / Geçici İthalat 1 Yıllık Yasal Süre Uzatımı Başvurusu',
    legalBasis: 'Fasıl 313 Md. 70 & Geçici İthaller Genel Tüzüğü',
    description: '1 yıllık yasal bekleme süresi dolmak üzere olan antrepo eşyası için piyasa durgunluğu veya mücbir sebeple 6 aylık ek süre talebi.',
    requiredAttachments: [
      'Antrepo Giriş Beyannamesi (7100 Rejim) ve Sayım Tutanağı',
      'Antrepo İşletici Onay Yazısı ve Teminat Mektubu Fotokopisi',
      'Süre Uzatımı Gerekçe Raporu',
    ],
  },
];

const CUSTOMS_OFFICES = [
  'KKTC Maliye Bakanlığı Gümrük ve Rüsumat Dairesi Müdürlüğü (Lefkoşa)',
  'Gazimağusa Gümrük Şube Amirliği (Gazimağusa Limanı)',
  'Girne Liman Gümrük Şube Amirliği (Girne Limanı)',
  'Ercan Havalimanı Gümrük Şube Amirliği (Lefkoşa)',
  'Serbest Liman ve Bölge Gümrük Kısım Amirliği (Gazimağusa)',
];

export function DisputePetitionModule({
  initialGtip,
  initialDifferenceTry,
  onOpenInExplorer,
}: DisputePetitionModuleProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('emsal_kiymet');
  const [customsOffice, setCustomsOffice] = useState<string>(CUSTOMS_OFFICES[1]); // Default Gazimağusa

  // Importer & Broker details
  const [companyName, setCompanyName] = useState<string>(demo?('Akdeniz Ticaret & Dağıtım Ltd.'):'');
  const [taxNo, setTaxNo] = useState<string>(demo?('05-294817-K'):'');
  const [companyAddress, setCompanyAddress] = useState<string>(demo?('Liman Yolu Sokak No:14, Gazimağusa / KKTC'):'');
  const [brokerName, setBrokerName] = useState<string>(demo?('Ahmet Yılmaz (Gümrük Komisyoncusu Ruhsat No: 142)'):'');

  // Declaration info
  const [declarationNo, setDeclarationNo] = useState<string>(demo?('2026/G-04819'):'');
  const [declarationDate, setDeclarationDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [gtipCode, setGtipCode] = useState<string>(initialGtip || (demo?'8703.22.90.00.00':''));
  const [goodsDescription, setGoodsDescription] = useState<string>(demo?('Binek Otomobil 1500cc Benzinli'):'');
  const [disputedAmountTry, setDisputedAmountTry] = useState<number>(initialDifferenceTry ?? (demo?45000:0));

  // Sync incoming navigation values (e.g. from ValuationRiskModule)
  useEffect(() => {
    if (initialGtip) {
      setGtipCode(initialGtip);
    }
    if (typeof initialDifferenceTry === 'number' && Number.isFinite(initialDifferenceTry)) {
      setDisputedAmountTry(Math.max(0, initialDifferenceTry));
      if (initialDifferenceTry > 0) {
        setSelectedTemplateId('emsal_kiymet');
      }
    }
  }, [initialGtip, initialDifferenceTry]);

  // Petition grounds
  const [customGroundsText, setCustomGroundsText] = useState<string>(
    demo?'Eşyanın faturasında beyan edilen birim fiyat, satıcı ile yapılan gerçek ticari müzakere ve döviz transfer dekontumuzla birebir örtüşmektedir. KKTC İthal Vergileri Tüzüğü Md. 4 uyarınca asıl olan işlem kıymetidir. Re’sen uygulanan emsal kıymet artışı ve tahakkuk ettirilen ek gümrük vergisi ile KDV tutarının iptal edilmesini arz ve talep ederiz.':''
  );

  const [copied, setCopied] = useState<boolean>(false);

  const selectedTemplate = useMemo(() => {
    return PETITION_TEMPLATES.find((t) => t.id === selectedTemplateId) || PETITION_TEMPLATES[0];
  }, [selectedTemplateId]);

  // Generate Formal KKTC Petition Text
  const petitionFullText = useMemo(() => {
    const today = new Date().toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

    return `KUZEY KIBRIS TÜRK CUMHURİYETİ
MALİYE BAKANLIĞI
GÜMRÜK VE RÜSUMAT DAİRESİ MÜDÜRLÜĞÜ
${customsOffice.toUpperCase()}

TARİH: ${today}
KONU: ${selectedTemplate.title}
YASAL DAYANAK: ${selectedTemplate.legalBasis}
REFERANS BEYANNAME NO: ${declarationNo} (Tescil Tarihi: ${declarationDate})
İTHALATÇI FİRMA: ${companyName} (Vergi No: ${taxNo})
EŞYA GTİP VE TANIMI: ${gtipCode} - ${goodsDescription}
İHTİLAFLI TUTAR: ₺${disputedAmountTry.toLocaleString('tr-TR')}

GÜMRÜK VE RÜSUMAT DAİRESİ MÜDÜRLÜĞÜ'NE,

Müdürlüğünüzün yukarıda referans numarası ve tescil tarihi belirtilen gümrük beyannamesi kapsamında ithali gerçekleştirilen eşya ile ilgili olarak;

1. GEREKÇE VE HUKUKİ İZAHAT:
${customGroundsText}

2. YASAL DEĞERLENDİRME:
Fasıl 313 Gümrük ve İstihsal Yasası ve ilgili mevzuat hükümleri uyarınca, mükellef tarafından sunulan resmi banka transfer belgeleri ve üretici tevsik edici evrakları aksine somut bir sahtelik veya manipülasyon tespit edilmedikçe beyan edilen işlem kıymetinin esas alınması amir hükümdür.

3. TALEP VE NETİCE:
Yukarıda arz ve izah edilen hukuki ve teknik gerekçeler muvacehesinde;
a) İtiraza konu ${declarationNo} sayılı beyannameye re’sen tatbik edilen ek tahakkukun / para cezasının İPTAL EDİLMESİNİ,
b) Fazladan tahsil edilen veya teminata bağlanan ₺${disputedAmountTry.toLocaleString('tr-TR')} tutarındaki meblağın tarafımıza iadesini / teminatımızın fekkini,
c) Dilekçemiz ekinde sunulan kanıtlayıcı belgelerin incelenerek dosyanın yeniden değerlendirilmesini saygılarımızla arz ve talep ederiz.


BAŞVURU SAHİBİ / VEKİLİ:
${companyName} Yetkili Temsilcisi
${brokerName}
Adres: ${companyAddress}
İmza ve Kaşe: _______________________


EKLER:
${selectedTemplate.requiredAttachments.map((att, i) => `${i + 1}. ${att}`).join('\n')}
`;
  }, [
    customsOffice,
    selectedTemplate,
    declarationNo,
    declarationDate,
    companyName,
    taxNo,
    gtipCode,
    goodsDescription,
    disputedAmountTry,
    customGroundsText,
    brokerName,
    companyAddress,
  ]);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(petitionFullText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadTxt = () => {
    downloadTextFile(
      `kktc_gumruk_itiraz_dilekcesi_${declarationNo.replace(/[/\\]/g, '_')}.txt`,
      petitionFullText,
      'text/plain;charset=utf-8;'
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Gümrük İtiraz, Düzeltme & Uzlaşma Dilekçesi Sihirbazı
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Fasıl 313 Md. 89-90 uyarınca Emsal Kıymet, GTİP uyuşmazlığı, vergi iadesi (refund) ve ceza uzlaşması için
            resmi KKTC Gümrük ve Rüsumat Dairesi formatında hukuki dilekçe üreticisi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />}
            <span>{copied ? 'Kopyalandı!' : 'Metni Kopyala'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>.txt İndir</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Resmi Dilekçeyi Yazdır (PDF)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Configuration & Inputs */}
        <div className="lg:col-span-5 space-y-5">
          {/* Petition Type Selector */}
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-blue-600" />
              <span>İtiraz / Başvuru Türü</span>
            </h2>

            <div className="space-y-2">
              {PETITION_TEMPLATES.map((tmpl) => {
                const isSelected = tmpl.id === selectedTemplateId;
                return (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(tmpl.id)}
                    className={`w-full text-left p-3 rounded-lg border text-xs transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 bg-white dark:border-slate-800 dark:bg-slate-900/60'
                    }`}
                  >
                    <span className="font-bold text-slate-900 dark:text-slate-100 block">{tmpl.title}</span>
                    <p className="mt-1 text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{tmpl.description}</p>
                    <span className="mt-2 block text-[10px] font-mono text-blue-700 dark:text-blue-400">
                      {tmpl.legalBasis.split('&')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form Fields Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Dilekçe & Beyanname Bilgileri
            </h3>

            {/* Customs Office */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Muhatap Gümrük Şube Amirliği
              </label>
              <select
                value={customsOffice}
                onChange={(e) => setCustomsOffice(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {CUSTOMS_OFFICES.map((off) => (
                  <option key={off} value={off}>
                    {off}
                  </option>
                ))}
              </select>
            </div>

            {/* Importer Info */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  İthalatçı Şirket Unvanı
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Vergi / MKK Numarası
                </label>
                <input
                  type="text"
                  value={taxNo}
                  onChange={(e) => setTaxNo(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Declaration Info */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Beyanname Tescil No
                </label>
                <input
                  type="text"
                  value={declarationNo}
                  onChange={(e) => setDeclarationNo(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Tescil Tarihi
                </label>
                <input
                  type="date"
                  value={declarationDate}
                  onChange={(e) => setDeclarationDate(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* GTIP & Disputed Amount */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    İhtilaflı Eşya GTİP
                  </label>
                  {onOpenInExplorer && gtipCode.trim() && (
                    <button
                      type="button"
                      onClick={() => onOpenInExplorer(gtipCode.trim())}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                    >
                      <span>Tarifede Gör</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={gtipCode}
                  onChange={(e) => setGtipCode(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  İhtilaflı Tutar (TRY)
                </label>
                <input
                  type="number"
                  min={0}
                  value={disputedAmountTry}
                  onChange={(e) => setDisputedAmountTry(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Custom Grounds */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                İtiraz Gerekçesi ve Savunma Metni
              </label>
              <textarea
                rows={4}
                value={customGroundsText}
                onChange={(e) => setCustomGroundsText(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 font-sans"
              />
            </div>

            {/* Broker & Address */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Gümrük Komisyoncusu
                </label>
                <input
                  type="text"
                  value={brokerName}
                  onChange={(e) => setBrokerName(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Şirket Tebligat Adresi
                </label>
                <input
                  type="text"
                  value={companyAddress}
                  onChange={(e) => setCompanyAddress(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Official Document Preview */}
        <div className="lg:col-span-7">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900 min-h-[620px] flex flex-col justify-between">
            <div>
              {/* Document Header */}
              <div className="text-center border-b border-slate-200 pb-4 mb-5 dark:border-slate-800">
                <span className="text-xs font-bold tracking-widest text-slate-700 dark:text-slate-300 uppercase block">
                  Kuzey Kıbrıs Türk Cumhuriyeti
                </span>
                <span className="text-xs font-bold tracking-wider text-slate-600 dark:text-slate-400 block mt-0.5">
                  Maliye Bakanlığı · Gümrük ve Rüsumat Dairesi
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-2">
                  {customsOffice.toUpperCase()}
                </h3>
              </div>

              {/* Pre-formatted Authentic Legal Body */}
              <div className="prose prose-sm dark:prose-invert max-w-none text-xs font-mono whitespace-pre-wrap text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-950/50 p-4 rounded-md border border-slate-200 dark:border-slate-800 overflow-x-auto">
                {petitionFullText}
              </div>
            </div>

            {/* Document Action Footer */}
            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Fasıl 313 Md. 89 uyarınca dilekçeye 30 gün içinde yazılı cevap verilmesi yasal zorunluluktur.
              </span>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-xs"
              >
                <Printer className="h-4 w-4" />
                <span>Yazdır / PDF Olarak Kaydet</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
