import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, FileText, Mail, Printer, X } from 'lucide-react';
import {
  ConsistencyReportData,
  DeclarationAuditCheck,
  DeclarationDocCategory,
  DeclarationHeaderData,
  DeclarationLineItem,
} from '../types/tariff';
import { AggregatedAuthorityItem, DECLARATION_DOC_CATEGORIES } from '../utils/declarationEngine';
import { copyTextToClipboard } from '../utils/csvHelper';

interface DocumentLettersModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'petition' | 'missing_docs';
  header: DeclarationHeaderData;
  lines: DeclarationLineItem[];
  authorities: AggregatedAuthorityItem[];
  consistencyReport: ConsistencyReportData;
  auditChecks: DeclarationAuditCheck[];
  uploadedCategories: Set<DeclarationDocCategory>;
}

const STANDARD_DEPARTMENTS = [
  'Ticaret Dairesi (İthalat İzin Şubesi)',
  'Tarım Dairesi (Zirai Karantina / Bitki Sağlığı)',
  'Veteriner Dairesi',
  'İlaç ve Eczacılık Dairesi / Sağlık Bakanlığı',
  'Bilgi Teknolojileri ve Haberleşme Kurumu (BTHK)',
  'Ekonomi ve Enerji Bakanlığı (47/2000 Teşvik / Sanayi Dairesi)',
];

function buildPetitionText(
  targetDept: string,
  header: DeclarationHeaderData,
  lines: DeclarationLineItem[],
  authorities: AggregatedAuthorityItem[]
): string {
  const todayStr = new Date().toLocaleDateString('tr-TR');
  const importer = header.importerName || '[KKTC İthalatçı Firma Unvanı]';
  const taxNo = header.importerTaxNo || '[Vergi / Sicil No]';
  const exporter = header.exporterName || '[Gönderici / İhracatçı Firma]';
  const invNo = header.invoiceNumber || '[Fatura No]';
  const invDate = header.invoiceDate || todayStr;
  const port = header.portOfEntry || 'Gazimağusa Limanı';
  const origin = header.originCountry || header.exporterCountry || '[Menşe Ülke]';

  const matchingAuth = authorities.find(
    (a) =>
      a.department === targetDept ||
      targetDept.toLowerCase().includes(a.department.toLowerCase().split(' ')[0])
  );

  const relevantLines = matchingAuth
    ? lines.filter((l) => matchingAuth.lineNumbers.includes(l.lineNo))
    : lines;

  const linesBlock =
    relevantLines.length > 0
      ? relevantLines
          .map(
            (l) =>
              `  - Kalem #${l.lineNo} | GTİP: ${l.gtip} | Tanım: ${l.rawDescription} | Miktar: ${l.quantity} ${l.unit} | Kıymet: ${l.totalFob.toFixed(2)} ${header.currency}`
          )
          .join('\n')
      : '  - [İthal edilecek ürün GTİP, tanım ve miktar bilgileri eklenecektir]';

  return `KUZEY KIBRIS TÜRK CUMHURİYETİ
${targetDept.toLocaleUpperCase('tr-TR')} MÜDÜRLÜĞÜ'NE
Tarih: ${todayStr}

Konu: İthalat Ön İzin / Uygunluk Onayı Talebi hk.

Sayın Yetkili,

Aşağıda bilgileri sunulan ticari sevkiyat kapsamında KKTC'ye ithalini gerçekleştirmek istediğimiz eşyalar için yürürlükteki mevzuat ve Fasıl 313 Gümrük ve İstihsal Yasası gereğince gerekli ithalat ön izninin / uygunluk belgesinin düzenlenmesini saygılarımızla arz ederiz.

İTHALATÇI VE SEVKİYAT BİLGİLERİ:
• İthalatçı Firma Unvanı   : ${importer}
• Vergi / İthalatçı Sicil No: ${taxNo}
• İhracatçı / Gönderici     : ${exporter} (${origin})
• Fatura No / Tarihi        : ${invNo} / ${invDate}
• Giriş Gümrük Kapısı       : ${port}
• Konşimento / Taşıma No    : ${header.transportDocNo || '[Konşimento / AWB No]'}

ÖN İZNE KONU EŞYA LİSTESİ:
${linesBlock}

EKLER:
1. Ticari Fatura (Proforma / Kesin Fatura) Örneği
2. Menşe Şahadetnamesi / EUR.1 Belgesi
3. İthalatçı Kayıt / Sicil Belgesi Fotokopisi
${matchingAuth ? `4. İlgili Kurum / İzin Aşaması: ${matchingAuth.ministry} — ${matchingAuth.permitStage}` : ''}

Bilgilerinize ve gereğine arz olunur.

${importer}
Yetkili İmza / Kaşe`;
}

function buildMissingDocsLetter(
  lang: 'tr' | 'en',
  header: DeclarationHeaderData,
  consistencyReport: ConsistencyReportData,
  auditChecks: DeclarationAuditCheck[],
  uploadedCategories: Set<DeclarationDocCategory>
): { subject: string; body: string } {
  const missingRequired = DECLARATION_DOC_CATEGORIES.filter(
    (c) => c.required && !uploadedCategories.has(c.id)
  );
  const discrepancies = consistencyReport.rows.filter(
    (r) => r.status === 'fark_var' || r.status === 'kritik'
  );
  const criticalAudits = auditChecks.filter((a) => a.severity === 'kritik');
  const invRef = header.invoiceNumber || '[Invoice No]';
  const exporter = header.exporterName || (lang === 'tr' ? 'Sayın Yetkili' : 'Dear Export Team');
  const importer = header.importerName || (lang === 'tr' ? 'KKTC İthalatçı Firma' : 'TRNC Importer');

  if (lang === 'en') {
    const bullets: string[] = [];

    if (header.originDocType === 'atr') {
      bullets.push(
        'CRITICAL — Origin Certificate Replacement: A.TR Movement Certificate is NOT valid for North Cyprus (TRNC) Customs. Please issue an official Certificate of Origin (endorsed by the Turkish Chamber of Commerce) or EUR.1 instead of A.TR.'
      );
    }

    for (const doc of missingRequired) {
      bullets.push(`Missing Mandatory Document: ${doc.shortLabel} (${doc.hint})`);
    }

    for (const row of discrepancies) {
      bullets.push(
        `Document Discrepancy [${row.metricLabel}]: Invoice="${row.invoiceValue}" | Packing List="${row.packingListValue}" | B/L="${row.billOfLadingValue}" (${row.deltaSummary}). Please revise to ensure exact consistency.`
      );
    }

    if (bullets.length === 0) {
      bullets.push(
        'All mandatory shipping documents are present. Please confirm final shipping schedule and original document courier tracking.'
      );
    }

    const subject = `TRNC Customs Clearance — Missing Documents / Revision Request (Ref: ${invRef})`;
    const body = `Dear ${exporter},

Regarding our shipment under Commercial Invoice ${invRef} for consignee ${importer}, our customs brokerage pre-audit identified the following items required for TRNC (KKTC) import customs clearance:

${bullets.map((b, idx) => `${idx + 1}. ${b}`).join('\n')}

Note for TRNC Customs compliance: Commercial Invoice, Packing List, and Bill of Lading weights, package counts, and HS codes must match strictly, and Turkish origin goods require an official Certificate of Origin (not A.TR).

Please send revised PDF copies at your earliest convenience so we can proceed with customs declaration.

Best regards,
${importer} / Customs Clearance Desk`;

    return { subject, body };
  }

  const bulletsTr: string[] = [];

  if (header.originDocType === 'atr') {
    bulletsTr.push(
      'KRİTİK — A.TR Yerine Menşe Şahadetnamesi Talebi: KKTC Gümrük Mevzuatı gereğince A.TR Dolaşım Belgesi KKTC’de geçerli değildir. İhracatçı tarafından Ticaret/Sanayi Odası onaylı TC Menşe Şahadetnamesi (veya AB eşyası için EUR.1) düzenlenmesini rica ederiz.'
    );
  }

  for (const doc of missingRequired) {
    bulletsTr.push(`Eksik Zorunlu Evrak: ${doc.shortLabel} (${doc.hint})`);
  }

  for (const row of discrepancies) {
    bulletsTr.push(
      `Evrak Tutarsızlığı [${row.metricLabel}]: Fatura="${row.invoiceValue}" · Çeki="${row.packingListValue}" · Konşimento="${row.billOfLadingValue}" (${row.deltaSummary}). İlgili belgenin revize edilmesini rica ederiz.`
    );
  }

  for (const audit of criticalAudits) {
    if (!audit.title.includes('A.TR')) {
      bulletsTr.push(`Mevzuat Uyarısı [${audit.title}]: ${audit.recommendation}`);
    }
  }

  if (bulletsTr.length === 0) {
    bulletsTr.push(
      'Zorunlu sevkiyat evrakları tamdır; varsa son ıslak imzalı nüshaların ve takip numarasının paylaşılmasını rica ederiz.'
    );
  }

  const subject = `KKTC İthalat İşlemi — Eksik Evrak / Revizyon Talebi (Fatura Ref: ${invRef})`;
  const body = `Sayın ${exporter} Yetkilisi,

${importer} adına düzenlenen ${invRef} numaralı faturaya ait sevkiyatın KKTC gümrük beyanı öncesinde yapılan ön kontrolünde aşağıdaki evrak ve bilgi eksiklerinin / tutarsızlıklarının giderilmesi gerekmektedir:

${bulletsTr.map((b, idx) => `${idx + 1}. ${b}`).join('\n')}

KKTC Gümrük ve Rüsumat Dairesi kuralları gereğince Fatura, Çeki Listesi ve Konşimento üzerindeki brüt ağırlık, kap adedi ve kıymet bilgilerinin birebir örtüşmesi gerekmektedir.

Düzeltilmiş evrakların PDF olarak tarafımıza iletilmesini rica eder, iyi çalışmalar dileriz.

Saygılarımızla,
${importer} / Gümrük Müşavirliği Birimi`;

  return { subject, body };
}

export function DocumentLettersModal({
  isOpen,
  onClose,
  initialTab = 'petition',
  header,
  lines,
  authorities,
  consistencyReport,
  auditChecks,
  uploadedCategories,
}: DocumentLettersModalProps) {
  const [activeTab, setActiveTab] = useState<'petition' | 'missing_docs'>(initialTab);
  const [lang, setLang] = useState<'tr' | 'en'>('tr');
  const [copiedFlag, setCopiedFlag] = useState<'body' | 'subject' | null>(null);

  const departmentOptions = useMemo(() => {
    const authDepts = authorities.map((a) => a.department);
    const merged = [...authDepts];
    for (const d of STANDARD_DEPARTMENTS) {
      if (!merged.includes(d)) merged.push(d);
    }
    return merged;
  }, [authorities]);

  const [selectedDept, setSelectedDept] = useState<string>(departmentOptions[0] || STANDARD_DEPARTMENTS[0]);
  const [petitionDraft, setPetitionDraft] = useState<string>('');
  const [letterSubject, setLetterSubject] = useState<string>('');
  const [letterBody, setLetterBody] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      const firstDept = departmentOptions[0] || STANDARD_DEPARTMENTS[0];
      setSelectedDept(firstDept);
      setPetitionDraft(buildPetitionText(firstDept, header, lines, authorities));
      const { subject, body } = buildMissingDocsLetter(
        lang,
        header,
        consistencyReport,
        auditChecks,
        uploadedCategories
      );
      setLetterSubject(subject);
      setLetterBody(body);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    setPetitionDraft(buildPetitionText(selectedDept, header, lines, authorities));
  }, [selectedDept, header, lines, authorities, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const { subject, body } = buildMissingDocsLetter(
      lang,
      header,
      consistencyReport,
      auditChecks,
      uploadedCategories
    );
    setLetterSubject(subject);
    setLetterBody(body);
  }, [lang, header, consistencyReport, auditChecks, uploadedCategories, isOpen]);

  useEffect(() => {
    if (!copiedFlag) return;
    const t = window.setTimeout(() => setCopiedFlag(null), 2200);
    return () => window.clearTimeout(t);
  }, [copiedFlag]);

  if (!isOpen) return null;

  const activePrintText =
    activeTab === 'petition'
      ? petitionDraft
      : `Konu / Subject: ${letterSubject}\n\n${letterBody}`;

  const handleCopy = async (text: string, type: 'body' | 'subject') => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedFlag(type);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 print:static print:block print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Ön İzin Dilekçesi ve Eksik Evrak Yazısı Üretici"
    >
      {/* Screen UI Modal */}
      <div className="no-print flex max-h-[90vh] w-full max-w-4xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Resmi Ön İzin Dilekçesi &amp; Eksik Evrak Yazısı Üretici
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tespit edilen GTİP izinleri, eksik evraklar ve evrak farkları otomatik olarak düzenlenebilir metne dökülür.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Switcher & Quick Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('petition')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'petition'
                  ? 'border-blue-700 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Bakanlık Ön İzin Dilekçesi</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('missing_docs')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'missing_docs'
                  ? 'border-blue-700 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Eksik Evrak / Düzeltme Talebi</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'missing_docs' && (
              <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setLang('tr')}
                  className={`rounded px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    lang === 'tr'
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Türkçe
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`rounded px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    lang === 'en'
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  English
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                handleCopy(activeTab === 'petition' ? petitionDraft : letterBody, 'body')
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedFlag === 'body' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700 dark:text-emerald-400">Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Metni Kopyala</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Yazdır</span>
            </button>
          </div>
        </div>

        {/* Editor Area */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {activeTab === 'petition' ? (
            <>
              <label className="block text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Muhatap KKTC Daire / Bakanlık
                </span>
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {departmentOptions.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </label>

              <textarea
                rows={18}
                value={petitionDraft}
                onChange={(e) => setPetitionDraft(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-slate-50/50 p-3.5 font-mono text-xs leading-relaxed text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </>
          ) : (
            <>
              <div className="flex items-end gap-2">
                <label className="block flex-1 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    E-posta Konusu (Subject)
                  </span>
                  <input
                    type="text"
                    value={letterSubject}
                    onChange={(e) => setLetterSubject(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => handleCopy(letterSubject, 'subject')}
                  className="inline-flex h-9 items-center gap-1 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedFlag === 'subject' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>Konuyu Kopyala</span>
                </button>
              </div>

              <textarea
                rows={17}
                value={letterBody}
                onChange={(e) => setLetterBody(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-slate-50/50 p-3.5 font-sans text-xs leading-relaxed text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </>
          )}
        </div>
      </div>

      {/* Print-Only Formal Letter Sheet */}
      <div className="print-only-sheet hidden print:block p-6 text-slate-900">
        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
          {activePrintText}
        </pre>
      </div>
    </div>
  );
}
