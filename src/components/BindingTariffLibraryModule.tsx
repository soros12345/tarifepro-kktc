import {demo} from '../utils/cloud'
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookMarked,
  BookOpen,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Filter,
  HelpCircle,
  Lightbulb,
  Printer,
  Scale,
  Search,
  Sparkles,
} from 'lucide-react';

interface BtbDecisionItem {
  id: string;
  decisionNo: string;
  issueDate: string;
  validUntil: string;
  commercialName: string;
  gtipCode: string;
  category: 'Elektronik' | 'Gıda & Takviye' | 'Tütün & Alternatif' | 'Taşıt & Mobilite' | 'Kimya & Kozmetik' | 'Makine & Enerji';
  productSpecs: string;
  girJustification: string;
  labReportRef?: string;
  customsOffice: string;
}

const OFFICIAL_BTB_DATABASE: BtbDecisionItem[] = [
  {
    id: 'btb_01',
    decisionNo: 'KKTC-BTB-2025/0014',
    issueDate: '2025-03-12',
    validUntil: '2028-03-12',
    commercialName: 'Akıllı Saat (Smartwatch - Kalp Ritmi, GPS ve Bluetooth Çağrı Özellikli)',
    gtipCode: '8517.62.00.00.00',
    category: 'Elektronik',
    productSpecs: 'Dahili mikroişlemci, dokunmatik AMOLED ekran, optik nabız sensörü ve hücresel/bluetooth ses ve veri iletim modülü içeren kol saati formunda akıllı cihaz.',
    girJustification: 'Genel Yorum Kuralı (GİR) 1 ve 3(b) uyarınca; eşyaya asli karakterini veren fonksiyon saat fonksiyonu (9102) değil, hücresel ve kablosuz veri/ses alıp-verme kabiliyetidir (8517.62).',
    labReportRef: 'BTHK Tip Onayı: BTHK-2025/891',
    customsOffice: 'KKTC Gümrük ve Rüsumat Dairesi Merkez Müdürlüğü',
  },
  {
    id: 'btb_02',
    decisionNo: 'KKTC-BTB-2025/0029',
    issueDate: '2025-05-18',
    validUntil: '2028-05-18',
    commercialName: 'Elektronik Sigara Likit Kartuşu (Nikotin Tuzu İçeren Pod Ambalaj)',
    gtipCode: '2404.12.00.00.00',
    category: 'Tütün & Alternatif',
    productSpecs: 'Propilen glikol, bitkisel gliserin, aroma ve %2 nikotin tuzu solüsyonu içeren, tek kullanımlık pod tipi sızdırmaz kartuş.',
    girJustification: 'GİR 1 ve Fasıl 24 Not 2 uyarınca; tütün içermeyen ancak nikotin içeren ve yanma olmaksızın solunmak üzere tasarlanan ürünler 2404.12 tarife alt pozisyonunda mütalaa edilir. 51/2026 BRTK bandrolüne tabidir.',
    labReportRef: 'Devlet Kimyagerliği Rapor No: DK-2025/4412',
    customsOffice: 'Gazimağusa Liman Gümrük Şube Amirliği',
  },
  {
    id: 'btb_03',
    decisionNo: 'KKTC-BTB-2024/0088',
    issueDate: '2024-09-05',
    validUntil: '2027-09-05',
    commercialName: 'Hidrolize Kollajen Peptit & C Vitamini Takviye Edici Gıda (Toz)',
    gtipCode: '2106.90.98.00.00',
    category: 'Gıda & Takviye',
    productSpecs: 'Sığır kaynaklı hidrolize kollajen peptitleri (%92), L-askorbik asit (%5), hyaluronik asit ve çinko içeren saşe ambalajlı gıda takviyesi.',
    girJustification: 'GİR 1 uyarınca ilaç (3004) vasfı bulunmayan, tedavi edici iddiası olmayan ve başka bir yerde belirtilmeyen gıda müstahzarları 2106.90 pozisyonunda sınıflandırılır. Tarım Dairesi ithal iznine tabidir.',
    labReportRef: 'Sağlık Bakanlığı İlaç Eczacılık Görüşü: 2024/1190',
    customsOffice: 'Lefkoşa Merkez Gümrüğü',
  },
  {
    id: 'btb_04',
    decisionNo: 'KKTC-BTB-2025/0045',
    issueDate: '2025-07-22',
    validUntil: '2028-07-22',
    commercialName: 'Elektrikli Scooter (E-Scooter 350W Fırçasız Motor, Katlanabilir)',
    gtipCode: '8711.60.90.00.00',
    category: 'Taşıt & Mobilite',
    productSpecs: '36V lityum bataryalı, 350W fırçasız elektrik motoru, iki tekerlekli, gidondan hız kontrollü yetişkin tipi elektrikli taşıt.',
    girJustification: 'GİR 1 uyarınca oyuncak (9503) sınıfına girmeyen, insan taşıma amaçlı elektrik motorlu iki tekerlekli araçlar 8711.60 pozisyonunda değerlendirilir. Fasıl 313 Karayolları Araç Tüzüğüne tabidir.',
    labReportRef: 'Trafik Dairesi Tip Uygunluk: TRF-2025/51',
    customsOffice: 'Gazimağusa Liman Gümrüğü',
  },
  {
    id: 'btb_05',
    decisionNo: 'KKTC-BTB-2024/0112',
    issueDate: '2024-11-14',
    validUntil: '2027-11-14',
    commercialName: 'Hibrit Güneş İnvertörü (Solar On-Grid/Off-Grid Inverter 10kW)',
    gtipCode: '8504.40.88.00.00',
    category: 'Makine & Enerji',
    productSpecs: 'Fotovoltaik DC güneş enerjisini 230V/400V AC şebeke elektriğine çeviren, MPPT şarj kontrol ünitesi entegre statik konvertör.',
    girJustification: 'GİR 1 ve GİR 6 uyarınca elektrik enerjisinin dönüştürülmesini sağlayan statik invertörler 8504.40 altında sınıflandırılır. Yenilenebilir enerji teşvikleri kapsamında KDV muafiyetine tabidir.',
    labReportRef: 'KIB-TEK Şebeke Bağlantı Onayı: KT-2024/990',
    customsOffice: 'Gazimağusa Liman Gümrüğü',
  },
  {
    id: 'btb_06',
    decisionNo: 'KKTC-BTB-2025/0061',
    issueDate: '2025-08-30',
    validUntil: '2028-08-30',
    commercialName: 'Kameralı İnsansız Hava Aracı (4K Video Kayıtlı Drone, 249 gram)',
    gtipCode: '8806.22.00.00.00',
    category: 'Elektronik',
    productSpecs: 'Dört rotorlu (quadcopter), entegre 4K gimballi kamera, GPS ve engelden kaçınma sensörlü, azami kalkış ağırlığı 249 gram olan uzaktan kumandalı hava aracı.',
    girJustification: 'Dünya Gümrük Örgütü (WCO) 2022 TGTC revizyonu uyarınca kameralı insansız hava araçları 8525 kamera pozisyonundan çıkarılmış olup müstakil olarak 8806 pozisyonunda sınıflandırılmaktadır.',
    labReportRef: 'Sivil Havacılık Dairesi İthal İzni: SHD-2025/302',
    customsOffice: 'Ercan Havalimanı Gümrüğü',
  },
];

export function BindingTariffLibraryModule({ onOpenInExplorer }: { onOpenInExplorer?: (q: string) => void }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedBtb, setSelectedBtb] = useState<BtbDecisionItem | null>(OFFICIAL_BTB_DATABASE[0]);
  const [applicationModalOpen, setApplicationModalOpen] = useState(false);

  // New Application Wizard state
  const [applicantCompany, setApplicantCompany] = useState(demo?('Akdeniz İthalat Ltd.'):'');
  const [applicantTaxNo, setApplicantTaxNo] = useState(demo?('05-339912-K'):'');
  const [productTradeName, setProductTradeName] = useState(demo?('Akıllı Ev Güvenlik Kamerası (AI Hareket Tespiti)'):'');
  const [proposedGtip, setProposedGtip] = useState(demo?('8525.89.00.00.00'):'');
  const [technicalDetails, setTechnicalDetails] = useState(demo?('Wi-Fi bağlantılı, 2K çözünürlük, gece görüşlü, MicroSD yuvalı IP güvenlik kamerası.'):'');

  const filteredDecisions = useMemo(() => {
    return OFFICIAL_BTB_DATABASE.filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        item.decisionNo.toLowerCase().includes(q) ||
        item.commercialName.toLowerCase().includes(q) ||
        item.gtipCode.toLowerCase().includes(q) ||
        item.girJustification.toLowerCase().includes(q);
      const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <BookMarked className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Bağlayıcı Tarife Bilgisi (BTB) & İdare Emsal Kararları Kütüphanesi
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Fasıl 313 ve Gümrük Tarife Cetveli Genel Yorum Kuralları (GİR) uyarınca KKTC Gümrük ve Rüsumat Dairesi
            tarafından verilmiş resmi bağlayıcı tarife kararları ve emsal sınıflandırma gerekçeleri.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setApplicationModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-xs"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Yeni BTB Başvuru Dilekçesi Hazırla</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Decision List & Search */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5 text-blue-600" />
                <span>Emsal Karar Arama</span>
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {filteredDecisions.length} / {OFFICIAL_BTB_DATABASE.length} Karar
              </span>
            </div>

            <input
              type="text"
              placeholder="Eşya, GTİP veya Karar No ara (örn. 8517, drone, kollajen)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded border border-slate-300 p-2 text-xs dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {['all', 'Elektronik', 'Gıda & Takviye', 'Tütün & Alternatif', 'Taşıt & Mobilite', 'Makine & Enerji'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2 py-1 rounded whitespace-nowrap font-medium text-[11px] cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-blue-700 text-white dark:bg-blue-600'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {cat === 'all' ? 'Tümü' : cat}
                </button>
              ))}
            </div>

            {/* List */}
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {filteredDecisions.map((dec) => {
                const isSelected = selectedBtb?.id === dec.id;
                return (
                  <button
                    key={dec.id}
                    type="button"
                    onClick={() => setSelectedBtb(dec)}
                    className={`w-full text-left p-3 rounded-lg border text-xs transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white dark:border-slate-800 dark:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-mono font-bold text-blue-700 dark:text-blue-400">{dec.decisionNo}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {dec.category}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">{dec.commercialName}</p>
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between font-mono text-[11px]">
                      <span className="text-slate-800 dark:text-slate-200 font-bold">{dec.gtipCode}</span>
                      <span className="text-slate-400">{dec.issueDate}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Full Official Decision Viewer */}
        <div className="lg:col-span-7">
          {selectedBtb ? (
            <div className="rounded-lg border-2 border-slate-300 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 space-y-4">
              {/* Decision Header */}
              <div className="border-b-2 border-slate-800 dark:border-slate-700 pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">
                      KUZEY KIBRIS TÜRK CUMHURİYETİ · MALİYE BAKANLIĞI
                    </span>
                    <h3 className="text-base font-extrabold mt-0.5 text-slate-900 dark:text-slate-100">
                      BAĞLAYICI TARİFE BİLGİSİ (BTB) RESMİ KARARI
                    </h3>
                    <span className="text-xs text-blue-700 dark:text-blue-400 font-semibold">
                      {selectedBtb.customsOffice}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-xs font-bold px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded inline-block">
                      {selectedBtb.decisionNo}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-1">Geçerlilik: 3 Yıl ({selectedBtb.validUntil}'e kadar)</p>
                  </div>
                </div>
              </div>

              {/* Boxed Grid */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Ticari Eşya Tanımı</span>
                  <p className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-0.5">{selectedBtb.commercialName}</p>
                </div>
                <div>
                  <span className="text-[10px] text-blue-600 dark:text-blue-400 uppercase font-bold block">
                    Sınıflandırılan GTİP Kodu
                  </span>
                  <p className="font-mono font-black text-blue-800 dark:text-blue-300 text-base mt-0.5">
                    {selectedBtb.gtipCode}
                  </p>
                </div>
              </div>

              {/* Technical Specs */}
              <div>
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                  Eşyanın Tanımı ve Teknik Özellikleri:
                </span>
                <p className="p-3 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 leading-relaxed font-sans">
                  {selectedBtb.productSpecs}
                </p>
              </div>

              {/* Legal Justification */}
              <div>
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
                  <Scale className="h-4 w-4 text-blue-600" />
                  <span>GİR (Genel Yorum Kuralları) Hukuki Gerekçesi:</span>
                </span>
                <div className="p-3 rounded bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 leading-relaxed text-blue-950 dark:text-blue-200">
                  {selectedBtb.girJustification}
                </div>
              </div>

              {selectedBtb.labReportRef && (
                <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5">
                  <FileCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Laboratuvar & Tip Onayı Dayanağı: {selectedBtb.labReportRef}</span>
                </div>
              )}

              {/* Action Bar */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Bu karar Fasıl 313 uyarınca tüm KKTC gümrük kapılarında bağlayıcıdır.
                </span>
                <div className="flex gap-2">
                  {onOpenInExplorer && (
                    <button
                      type="button"
                      onClick={() => onOpenInExplorer(selectedBtb.gtipCode)}
                      className="px-3 py-1.5 rounded border border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                    >
                      Tarifede İncele
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-1.5 rounded bg-blue-700 text-white font-semibold hover:bg-blue-800 cursor-pointer"
                  >
                    Resmi Kararı Yazdır
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400 border border-dashed rounded-lg">
              Sol menüden bir BTB emsal kararı seçiniz.
            </div>
          )}
        </div>
      </div>

      {/* New BTB Application Wizard Modal */}
      {applicationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 text-xs">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-blue-600" />
                <span>Resmi Bağlayıcı Tarife Bilgisi (BTB) Başvuru Dilekçesi</span>
              </h3>
              <button
                type="button"
                onClick={() => setApplicationModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Başvuru Sahibi Firma</label>
                <input
                  type="text"
                  value={applicantCompany}
                  onChange={(e) => setApplicantCompany(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Vergi / MKK No</label>
                <input
                  type="text"
                  value={applicantTaxNo}
                  onChange={(e) => setApplicantTaxNo(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Eşyanın Ticari Adı</label>
                <input
                  type="text"
                  value={productTradeName}
                  onChange={(e) => setProductTradeName(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Önerilen GTİP Kodu</label>
                <input
                  type="text"
                  value={proposedGtip}
                  onChange={(e) => setProposedGtip(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Teknik Özellikler & Kullanım Amacı</label>
                <textarea
                  rows={2}
                  value={technicalDetails}
                  onChange={(e) => setTechnicalDetails(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-950 font-mono text-slate-800 dark:text-slate-200 border rounded whitespace-pre-wrap leading-relaxed text-[11px] max-h-[260px] overflow-y-auto">
{`KUZEY KIBRIS TÜRK CUMHURİYETİ
MALİYE BAKANLIĞI
GÜMRÜK VE RÜSUMAT DAİRESİ MÜDÜRLÜĞÜ
LEFKOŞA

TARİH: ${new Date().toLocaleDateString('tr-TR')}
KONU: Bağlayıcı Tarife Bilgisi (BTB) Talebi (Fasıl 313)
BAŞVURU SAHİBİ: ${applicantCompany} (Vergi No: ${applicantTaxNo})
EŞYANIN TİCARİ ADI: ${productTradeName}
ÖNERİLEN GTİP: ${proposedGtip}
TEKNİK ÖZELLİKLER: ${technicalDetails}

GÜMRÜK VE RÜSUMAT DAİRESİ MÜDÜRLÜĞÜ'NE,

Şirketimiz tarafından KKTC'ye ithali planlanan ve yukarıda ticari unvanı ile teknik özellikleri belirtilen eşyanın gümrük tarife cetvelindeki doğru istatistik pozisyonunun (GTİP) tespit edilerek tarafımıza Bağlayıcı Tarife Bilgisi (BTB) verilmesini arz ederiz.

Eşyaya ait üretici teknik kataloğu, ürün kullanım kılavuzu, kimyasal bileşim formu (MSDS) ve numuneler dilekçemiz ekinde sunulmuştur.

Gereğini saygılarımızla arz ederiz.

Firma Yetkilisi / Yetkili Gümrük Müşaviri
İmza ve Kaşe`}
            </div>

            <div className="mt-4 flex items-center justify-between pt-3 border-t">
              <span className="text-slate-500 text-[11px]">KKTC Gümrük ve İstihsal Yasası Md. 34 BTB Hükümleri</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded bg-blue-700 text-white font-semibold hover:bg-blue-800 cursor-pointer"
                >
                  Dilekçeyi Yazdır (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => setApplicationModalOpen(false)}
                  className="px-3 py-1.5 rounded border border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
