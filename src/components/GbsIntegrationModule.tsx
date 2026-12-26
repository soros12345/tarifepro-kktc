import {demo} from '../utils/cloud'
import { GbsCalculationsPanel } from "./GbsCalculationsPanel";
import { aiRequest } from '../utils/aiRequest';
import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bot,
  BookOpen,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  FileCheck2,
  FileCode2,
  FileJson2,
  FileText,
  FolderPlus,
  Globe,
  Info,
  KeyRound,
  Lock,
  Play,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  buildGbsDbyPayloadFromDossier,
  GBS_CUSTOMS_OFFICES,
  GBS_DOCUMENT_CODES,
  GBS_PORTAL_MODULES,
  GBS_PRIMEFACES_FIELDS,
  GBS_REGIME_CODES,
  GBS_TAX_CODES,
  GBS_TRANSPORT_CODES,
  GBS_UNIT_CODES,
} from '../data/gbsCodes';
import { CustomsDossier } from '../types/dossier';
import { TariffItem } from '../types/tariff';
import { copyTextToClipboard, downloadTextFile } from '../utils/csvHelper';
import {
  buildDossierFromGbsPayload,
  GbsParsedPayload,
  getGbsBookmarkletCode,
  parseGbsPastedText,
  parseGbsXml,
} from '../utils/gbsParser';

function normalizeAiGbsPayload(raw: Record<string, unknown>): GbsParsedPayload {
  const num = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  const str = (v: unknown, fallback = '') =>
    typeof v === 'string' && v.trim() ? v.trim() : fallback;

  const gvTry = num(raw.gvTry);
  const fifTry = num(raw.fifTry);
  const gtsfTry = num(raw.gtsfTry);
  const bandrolTry = num(raw.bandrolTry);
  const stopajTry = num(raw.stopajTry);
  const kdvTry = num(raw.kdvTry);
  const summed = gvTry + fifTry + gtsfTry + bandrolTry + stopajTry + kdvTry;
  const totalTaxesPaidTry = num(raw.totalTaxesPaidTry) || summed;

  const docKindRaw = str(raw.documentKind, 'beyanname');
  const documentKind: GbsParsedPayload['documentKind'] =
    docKindRaw === 'vezne_makbuzu' ||
    docKindRaw === 'on_izin' ||
    docKindRaw === 'tarife_listesi' ||
    docKindRaw === 'diger'
      ? docKindRaw
      : 'beyanname';

  const regimeRaw = str(raw.regime, 'ithalat');
  const regime: GbsParsedPayload['regime'] =
    regimeRaw === 'ihracat' ||
    regimeRaw === 'antrepo' ||
    regimeRaw === 'transit' ||
    regimeRaw === 'gecici_kabul'
      ? regimeRaw
      : 'ithalat';

  const hatRaw = str(raw.inspectionHat, 'sari');
  const inspectionHat: GbsParsedPayload['inspectionHat'] =
    hatRaw === 'yesil' || hatRaw === 'kirmizi' || hatRaw === 'mavi' ? hatRaw : 'sari';

  const curRaw = str(raw.cifCurrency, 'TRY').toUpperCase();
  const cifCurrency: GbsParsedPayload['cifCurrency'] =
    curRaw === 'EUR' || curRaw === 'USD' || curRaw === 'GBP' || curRaw === 'JPY' ? curRaw : 'TRY';

  return {
    documentKind,
    declarationNo: str(raw.declarationNo, `26DB010300IM${Math.floor(100000 + Math.random() * 899999)}`),
    registeredDate: str(raw.registeredDate, new Date().toISOString().split('T')[0]),
    customsOffice: str(raw.customsOffice, '020000 - Gazimağusa Liman Gümrük Şube Amirliği'),
    clientName: str(raw.clientName, 'GBS İthalatçı Firma'),
    clientTaxNo: str(raw.clientTaxNo, '05-000000-M'),
    regime,
    inspectionHat,
    vesselName: str(raw.vesselName),
    billOfLadingNo: str(raw.billOfLadingNo),
    containerNos: Array.isArray(raw.containerNos) ? raw.containerNos.map(String).filter(Boolean) : [],
    primaryGtip: str(raw.primaryGtip, '8507.60.00.00.00'),
    goodsDescription: str(raw.goodsDescription, 'GBS Aktarılan Eşya'),
    cifCurrency,
    cifAmount: num(raw.cifAmount),
    exchangeRate: num(raw.exchangeRate) || (cifCurrency === 'TRY' ? 1 : 0),
    cifTry: num(raw.cifTry),
    gvTry,
    fifTry,
    gtsfTry,
    bandrolTry,
    stopajTry,
    kdvTry,
    totalTaxesPaidTry,
    vezneReceiptNo: str(raw.vezneReceiptNo),
    notes: str(raw.notes, 'Yapay zeka OCR tarafından çözümlendi.'),
    sourceMethod: 'ai_ocr',
  };
}

interface GbsIntegrationModuleProps {
  items: TariffItem[];
  dossiers: CustomsDossier[];
  onOpenInExplorer: (query: string) => void;
  onSendToDeclaration: () => void;
  onImportDossier?: (dossier: CustomsDossier) => void;
  onOpenDossiers?: () => void;
}

interface GbsCheckStatus {
  reachable: boolean;
  statusCode: number;
  requiresAuth: boolean;
  checkedAt: string;
  message: string;
}

const SAMPLE_GBS_TEXT = `KKTC GÜMRÜK VE RÜSUMAT DAİRESİ - GBS DETAYLI BEYANNAME & TAHAKKUK ÖZETİ
Gümrük Şubesi: 010300 - Lefkoşa Kargo Gümrük Şube Amirliği
Rejim: 4000 - Serbest Dolaşıma Giriş (İthalat)
Tescil No: 26DB010300IM026746
Tahakkuk No: 26THK010300034001
Özet Beyan No: 26OB010300001842
Tarih: 18.11.2026
İthalatçı: Akdeniz Güneş Enerjisi Sistemleri Ltd.
Vergi No: 047001244
Hat Durumu: Sarı Hat
GTİP: 8541.43.00.00.00
Eşya Tanımı: Monokristal Güneş Paneli ve İnvertör Seti
CIF Kıymet: 1.150.000,00 TRY
[9000] Gümrük Vergisi: 0,00 TRY
[9040] Fiyat İstikrar Fonu (FİF): 23.000,00 TRY
[9726] BRT Bandrol Ücreti (%1): 11.500,00 TRY
[9186] İthalde Alınan Stopaj (%4): 46.000,00 TRY
[9015] İthalat KDV (%16): 189.520,00 TRY
Toplam Vergi: 270.020,00 TRY`;

export function GbsIntegrationModule({
  items,
  dossiers,
  onOpenInExplorer,
  onSendToDeclaration,
  onImportDossier,
  onOpenDossiers,
}: GbsIntegrationModuleProps) {
  const [gbsTab, setGbsTab] = useState<'import' | 'export' | 'agent' | 'schema_ref' | 'tarife' | 'api_roadmap'>('import');
  const [importMethod, setImportMethod] = useState<'paste' | 'file' | 'bookmarklet'>('paste');

  // Reachability state
  const [checkingServer, setCheckingServer] = useState(false);
  const [serverStatus, setServerStatus] = useState<GbsCheckStatus | null>(null);

  // Paste & File states
  const [pastedText, setPastedText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  const [parsedResult, setParsedResult] = useState<GbsParsedPayload | null>(null);
  const [importedNotice, setImportedNotice] = useState('');
  const [bookmarkletCopied, setBookmarkletCopied] = useState(false);

  // JSON Export Preview state
  const [selectedExportDossierId, setSelectedExportDossierId] = useState<string>(dossiers[0]?.id || '');
  const [jsonCopied, setJsonCopied] = useState(false);

  // Local Playwright Bridge (:3100) state — never stores GBS passwords in TarifePro
  const [agentBaseUrl, setAgentBaseUrl] = useState<string>('http://localhost:3100');
  const [agentRegNo, setAgentRegNo] = useState<string>(demo?('26DB010300IM026746'):'');
  const [agentAssessmentNo, setAgentAssessmentNo] = useState<string>(demo?('26THK010300034001'):'');
  const [agentSummaryQuery, setAgentSummaryQuery] = useState<string>(demo?('26OB010300001842'):'');
  const [agentSubmitMode, setAgentSubmitMode] = useState<'draft' | 'register'>('draft');
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentResponse, setAgentResponse] = useState<{
    ok: boolean;
    endpoint: string;
    status?: number;
    payload: string;
  } | null>(null);

  // Tariff quick lookup
  const [searchGtip, setSearchGtip] = useState('8507.60.00.00.00');
  const matchingItem = useMemo(() => {
    const clean = searchGtip.replace(/\./g, '');
    return items.find((i) => i.gtip.replace(/\./g, '') === clean) || items[0];
  }, [items, searchGtip]);

  const selectedExportDossier = useMemo(
    () => dossiers.find((d) => d.id === selectedExportDossierId) || dossiers[0] || null,
    [dossiers, selectedExportDossierId]
  );

  const selectedExportPayload = useMemo(
    () => (selectedExportDossier ? buildGbsDbyPayloadFromDossier(selectedExportDossier, agentSubmitMode) : null),
    [selectedExportDossier, agentSubmitMode]
  );

  const handleCheckServer = async () => {
    setCheckingServer(true);
    try {
      const res = await fetch('/api/gbs/check');
      const data = (await res.json()) as GbsCheckStatus;
      setServerStatus(data);
    } catch {
      setServerStatus({
        reachable: false,
        statusCode: 0,
        requiresAuth: true,
        checkedAt: new Date().toISOString(),
        message: 'Bağlantı kontrolü sırasında sunucuya ulaşılamadı.',
      });
    } finally {
      setCheckingServer(false);
    }
  };

  // Local fast parse first; fallback/upgrade to AI if user clicks AI button
  const handleLocalParseText = () => {
    setParseError('');
    setImportedNotice('');
    if (!pastedText.trim()) {
      setParseError('Lütfen önce gbs.gov.ct.tr sayfasından kopyaladığınız metni kutuya yapıştırın.');
      return;
    }
    const parsed = parseGbsPastedText(pastedText);
    if (!parsed) {
      setParseError('Yapıştırılan metin çözümlenemedi. Yapay Zeka ile Çözümle butonunu deneyebilirsiniz.');
      return;
    }
    setParsedResult(parsed);
  };

  const handleAiParseText = async () => {
    setParseError('');
    setImportedNotice('');
    if (!pastedText.trim()) {
      setParseError('Lütfen çözümlenecek GBS metnini yapıştırın.');
      return;
    }
    setParsing(true);
    try {
      const res = await aiRequest('/api/ai/parse-gbs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: pastedText }),
      });
      const data = await res.json();
      if (!res.ok) {
        // Fallback smoothly to local heuristic parser if AI key is unavailable
        const localFallback = parseGbsPastedText(pastedText);
        if (localFallback) {
          setParsedResult(localFallback);
          setParseError(
            `${data.error || 'AI servisi kullanılamadı'} — Bunun yerine dahili hızlı ayrıştırıcı ile veriler çıkarıldı.`
          );
        } else {
          setParseError(data.error || 'Metin ayrıştırılamadı.');
        }
        return;
      }
      setParsedResult(normalizeAiGbsPayload(data as Record<string, unknown>));
    } catch {
      setParseError('Ayrıştırma isteği sırasında ağ hatası oluştu.');
    } finally {
      setParsing(false);
    }
  };

  const handleFileUpload = async (file: File | null) => {
    if (!file) return;
    setParseError('');
    setImportedNotice('');
    const lowerName = file.name.toLowerCase();

    // 1. XML or CSV/TXT -> Parse instantly in browser
    if (lowerName.endsWith('.xml') || lowerName.endsWith('.txt') || lowerName.endsWith('.json')) {
      const text = await file.text();
      const xmlParsed = parseGbsXml(text);
      if (xmlParsed) {
        setParsedResult(xmlParsed);
        return;
      }
      const textParsed = parseGbsPastedText(text);
      if (textParsed) {
        setParsedResult(textParsed);
        return;
      }
      setParseError('Yüklenen XML/metin dosyasında geçerli GBS beyanname etiketi bulunamadı.');
      return;
    }

    // 2. PDF / JPG / PNG / WebP -> Send to AI OCR parser
    const allowedMimes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
    if (!allowedMimes.has(file.type)) {
      setParseError('Desteklenen formatlar: PDF, JPG, PNG, WebP veya XML/TXT.');
      return;
    }

    setParsing(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Dosya okunamadı.'));
        reader.readAsDataURL(file);
      });

      const res = await aiRequest('/api/ai/parse-gbs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          base64Data,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setParseError(data.error || 'GBS PDF / ekran görüntüsü çözümlenemedi.');
        return;
      }
      setParsedResult(normalizeAiGbsPayload(data as Record<string, unknown>));
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Dosya yükleme hatası.');
    } finally {
      setParsing(false);
    }
  };

  const handleCommitToDossiers = () => {
    if (!parsedResult || !onImportDossier) return;
    const newDossier = buildDossierFromGbsPayload(parsedResult);
    onImportDossier(newDossier);
    setImportedNotice(
      `"${newDossier.dossierNo}" (Tescil: ${newDossier.declarationNo}) İş Dosyaları Kanban panosuna başarıyla eklendi.`
    );
  };

  const handleCopyBookmarklet = async () => {
    const ok = await copyTextToClipboard(getGbsBookmarkletCode());
    if (ok) {
      setBookmarkletCopied(true);
      setTimeout(() => setBookmarkletCopied(false), 2500);
    }
  };

  const handleDownloadDossierJson = (dossier: CustomsDossier, mode: 'draft' | 'register' = 'draft') => {
    const payload = buildGbsDbyPayloadFromDossier(dossier, mode);
    const slug = (dossier.declarationNo || dossier.dossierNo).replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadTextFile(
      `gbs_dby_${slug}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8;'
    );
  };

  const handleCopyExportJson = async () => {
    if (!selectedExportPayload) return;
    const ok = await copyTextToClipboard(JSON.stringify(selectedExportPayload, null, 2));
    if (ok) {
      setJsonCopied(true);
      setTimeout(() => setJsonCopied(false), 2500);
    }
  };

  const callLocalPlaywrightAgent = async (
    path: string,
    method: 'GET' | 'POST' = 'GET',
    bodyObj?: unknown
  ) => {
    if(demo){alert("Örnek ortamda dış aktarım kapalı.");return}
    const base = agentBaseUrl.replace(/\/+$/, '');
    const fullUrl = `${base}${path}`;
    setAgentBusy(true);
    try {
      const res = await fetch(fullUrl, {
        method,
        headers: bodyObj ? { 'Content-Type': 'application/json' } : undefined,
        body: bodyObj ? JSON.stringify(bodyObj) : undefined,
      });
      const text = await res.text();
      let formatted = text;
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // leave plain text
      }
      setAgentResponse({
        ok: res.ok,
        endpoint: fullUrl,
        status: res.status,
        payload: formatted,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bağlantı başarısız';
      setAgentResponse({
        ok: false,
        endpoint: fullUrl,
        payload:
          `Yerel Playwright servisine ulaşılamadı (${msg}).\n\n` +
          `Kontrol Listesi:\n` +
          `1. Kendi bilgisayarınızda GBS API sunucusunu başlatın (örn: npm start -> port 3100).\n` +
          `2. Sunucudaki .env dosyasında GBS_USERNAME / GBS_PASSWORD değerlerinin tanımlı olduğundan emin olun.\n` +
          `3. Tarayıcıdan doğrudan ${base} adresine erişim için CORS'un açık olduğundan emin olun.`,
      });
    } finally {
      setAgentBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <GbsCalculationsPanel />
      {/* Header Card */}
      <div className="rounded-2xl border border-blue-900/20 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md">
              <Globe className="h-6 w-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight">
                  KKTC Gümrük Bilgi Sistemi (GBS) Veri Köprüsü
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 border border-amber-400/30">
                  <Lock className="h-3 w-3" />
                  Şifreli Portal · Güvenli İçe Aktarım
                </span>
              </div>
              <p className="text-xs text-blue-100/80 mt-1 max-w-3xl">
                <strong>https://gbs.gov.ct.tr/</strong> şifreli bir devlet portalı olduğu için TarifePro şifrenizi istemez ve sizin adınıza portala girmez.
                Kendi tarayıcınızda GBS'ye giriş yaptıktan sonra bilgileri <strong>3 basit yöntemle</strong> doğrudan buraya aktarabilirsiniz.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCheckServer}
              disabled={checkingServer}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/40 bg-blue-900/60 px-3 py-2 text-xs font-semibold text-blue-100 hover:bg-blue-800/80 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingServer ? 'animate-spin' : ''}`} />
              <span>{checkingServer ? 'Kontrol Ediliyor...' : 'GBS Bağlantısını Test Et'}</span>
            </button>

            <a
              href="https://gbs.gov.ct.tr"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-500 transition-colors shadow-sm"
            >
              <span>gbs.gov.ct.tr Aç</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Live Server Check Result */}
        {serverStatus && (
          <div
            className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
              serverStatus.reachable
                ? 'border-emerald-400/40 bg-emerald-950/50 text-emerald-100'
                : 'border-amber-400/40 bg-amber-950/50 text-amber-100'
            }`}
          >
            {serverStatus.reachable ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" />
            )}
            <div>
              <span className="font-bold">
                {serverStatus.reachable
                  ? `Sunucu Erişilebilir (HTTP ${serverStatus.statusCode})`
                  : 'Doğrudan Dış Erişim Yanıt Vermedi'}
                :
              </span>{' '}
              <span>{serverStatus.message}</span>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
          {(
            [
              { id: 'import', label: "📥 GBS'den Bilgi Al" },
              { id: 'export', label: "📤 GBS DBY JSON / XML Hazırla" },
              { id: 'agent', label: '🤖 Yerel Playwright Köprüsü (:3100)' },
              { id: 'schema_ref', label: '📋 GBS Kodlar & PrimeFaces Haritası' },
              { id: 'tarife', label: '🔍 Fasıl 313 GTİP & Vergi' },
              { id: 'api_roadmap', label: '🏛️ Kurumsal Entegrasyon' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGbsTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                gbsTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'bg-white/10 text-blue-100 hover:bg-white/20'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: GBS'DEN BİLGİ ALMA YÖNTEMLERİ */}
      {gbsTab === 'import' && (
        <div className="space-y-6">
          {/* 3 Simple Method Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setImportMethod('paste')}
              className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                importMethod === 'paste'
                  ? 'border-blue-600 bg-blue-50/70 shadow-sm dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                  1. YÖNTEM · EN KOLAYI
                </span>
                <ClipboardCopy className="h-4 w-4 text-blue-600" />
              </div>
              <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                GBS Ekranından Kopyala & Yapıştır
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                gbs.gov.ct.tr sayfasındaki beyanname veya vezne tablosunu seçip (Ctrl+C) buraya yapıştırın (Ctrl+V).
              </p>
            </button>

            <button
              type="button"
              onClick={() => setImportMethod('file')}
              className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                importMethod === 'file'
                  ? 'border-blue-600 bg-blue-50/70 shadow-sm dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                  2. YÖNTEM · PDF / XML
                </span>
                <Upload className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                GBS Çıktısı PDF, Görsel veya XML Yükle
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                GBS'den indirdiğiniz beyanname PDF'i, ekran görüntüsü veya ASYCUDA XML dosyasını sürükleyip bırakın.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setImportMethod('bookmarklet')}
              className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                importMethod === 'bookmarklet'
                  ? 'border-blue-600 bg-blue-50/70 shadow-sm dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                  3. YÖNTEM · TEK TIK KÖPRÜ
                </span>
                <FileCode2 className="h-4 w-4 text-purple-600" />
              </div>
              <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                Tarayıcı Yardımcısı (Şifre Paylaşmadan)
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Açık GBS sekmenizdeki tabloları tek tıkla kopyalayan güvenli tarayıcı yer imi aracını kullanın.
              </p>
            </button>
          </div>

          {/* Method 1: Copy & Paste */}
          {importMethod === 'paste' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    GBS Sayfa Metnini / Tablosunu Buraya Yapıştırın
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tescil No, GTİP, İthalatçı, GV, FİF, Stopaj, KDV ve Vezne makbuzu satırları otomatik tanınır.
                  </p>
                </div>
                <button
                  type="button"
                  hidden={!demo} disabled={!demo} onClick={() => setPastedText(SAMPLE_GBS_TEXT)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                >
                  Örnek GBS Çıktısı Doldur
                </button>
              </div>

              <textarea
                rows={7}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="gbs.gov.ct.tr ekranından kopyaladığınız beyanname özetini, vezne dökümünü veya Tarayıcı Yardımcısı çıktısını buraya yapıştırın..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleLocalParseText}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>Hızlı Çözümle (Anında)</span>
                </button>

                <button
                  type="button"
                  onClick={handleAiParseText}
                  disabled={parsing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{parsing ? 'Yapay Zeka Okuyor...' : 'Yapay Zeka ile Derin Çözümle'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Method 2: File Upload */}
          {importMethod === 'file' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  GBS Beyanname PDF'i, Ekran Görüntüsü veya XML Yükleyin
                </h2>
                <p className="text-xs text-slate-500">
                  XML ve TXT dosyaları tarayıcınızda anında, PDF ve PNG/JPG ekran görüntüleri yapay zeka OCR ile okunur.
                </p>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center transition-colors hover:border-blue-500 dark:border-slate-700 dark:bg-slate-950/50">
                <Upload className="h-8 w-8 text-blue-600 mb-2" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {parsing ? 'Belge okunuyor, lütfen bekleyin...' : 'GBS Dosyası Seçin veya Buraya Sürükleyin'}
                </span>
                <span className="mt-1 text-[11px] text-slate-500">
                  Desteklenenler: .PDF, .PNG, .JPG, .XML (ASYCUDA), .TXT
                </span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.xml,.txt,.json"
                  onChange={(e) => handleFileUpload(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          {/* Method 3: Bookmarklet */}
          {importMethod === 'bookmarklet' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div className="flex items-start gap-3">
                <KeyRound className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Güvenli Tarayıcı Yardımcısı (Şifre Paylaşmadan Veri Çekme)
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Bu yöntem kendi bilgisayarınızda çalışır. Hiçbir şifre veya oturum çerezi dış sunuculara gönderilmez.
                  </p>
                </div>
              </div>

              <ol className="list-decimal list-inside space-y-2 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl">
                <li>Aşağıdaki <strong>"Yardımcı Kodu Kopyala"</strong> butonuna tıklayın.</li>
                <li>Tarayıcınızın yer imleri (Bookmarks) çubuğuna yeni bir yer imi ekleyin ve URL kısmına kopyaladığınız kodu yapıştırın (Adı: <em>GBS Kopyala</em>).</li>
                <li><strong>gbs.gov.ct.tr</strong> adresine kendi şifrenizle girip bir beyanname veya liste açtığınızda bu yer imine tıklayın.</li>
                <li>Sayfadaki tüm tablolar panonuza kopyalanacaktır. TarifePro'da <strong>"1. Yöntem: Kopyala & Yapıştır"</strong> kutusuna yapıştırıp anında iş dosyasına çevirin.</li>
              </ol>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyBookmarklet}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700 cursor-pointer"
                >
                  <ClipboardCopy className="h-4 w-4" />
                  <span>{bookmarkletCopied ? 'Kod Kopyalandı ✓' : 'Yardımcı Kodu Kopyala'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Error / Notice */}
          {parseError && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}

          {importedNotice && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <span>{importedNotice}</span>
              </div>
              {onOpenDossiers && (
                <button
                  type="button"
                  onClick={onOpenDossiers}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  İş Dosyalarını Gör →
                </button>
              )}
            </div>
          )}

          {/* Parsed Result Preview & Editable Confirmation */}
          {parsedResult && (
            <div className="rounded-xl border-2 border-emerald-500/40 bg-white p-5 shadow-md dark:bg-slate-900 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    GBS Verisi Çözümlendi — Aktarım Öncesi Kontrol
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  Kaynak: {parsedResult.sourceMethod.toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500">GBS Tescil No</label>
                  <input
                    type="text"
                    value={parsedResult.declarationNo}
                    onChange={(e) => setParsedResult({ ...parsedResult, declarationNo: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono font-bold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500">İthalatçı Firma</label>
                  <input
                    type="text"
                    value={parsedResult.clientName}
                    onChange={(e) => setParsedResult({ ...parsedResult, clientName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500">Birincil GTİP</label>
                  <input
                    type="text"
                    value={parsedResult.primaryGtip}
                    onChange={(e) => setParsedResult({ ...parsedResult, primaryGtip: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500">Gümrük Şubesi</label>
                  <input
                    type="text"
                    value={parsedResult.customsOffice}
                    onChange={(e) => setParsedResult({ ...parsedResult, customsOffice: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500">CIF Kıymet (TRY)</span>
                  <div className="font-bold">₺{parsedResult.cifTry.toLocaleString('tr-TR')}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500">[9000] Gümrük Resmi (GV)</span>
                  <div className="font-bold">₺{parsedResult.gvTry.toLocaleString('tr-TR')}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500">[9040] FİF + [9186] Stopaj</span>
                  <div className="font-bold">
                    ₺{(parsedResult.fifTry + parsedResult.stopajTry).toLocaleString('tr-TR')}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500">[9015] İthalat KDV</span>
                  <div className="font-bold">₺{parsedResult.kdvTry.toLocaleString('tr-TR')}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500">Toplam Vergi ([9726] Bnd dahil)</span>
                  <div className="font-bold text-emerald-700 dark:text-emerald-400">
                    ₺{parsedResult.totalTaxesPaidTry.toLocaleString('tr-TR')}
                  </div>
                </div>
              </div>

              {(parsedResult.assessmentNo || parsedResult.summaryDeclNo || parsedResult.vezneReceiptNo) && (
                <div className="flex flex-wrap gap-3 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  {parsedResult.assessmentNo && (
                    <span className="rounded bg-blue-50 px-2 py-0.5 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                      Tahakkuk (TAH): {parsedResult.assessmentNo}
                    </span>
                  )}
                  {parsedResult.summaryDeclNo && (
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                      Özet Beyan (OBY): {parsedResult.summaryDeclNo}
                    </span>
                  )}
                  {parsedResult.vezneReceiptNo && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                      Vezne / Makbuz: {parsedResult.vezneReceiptNo}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setParsedResult(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Temizle
                </button>
                {onImportDossier && (
                  <button
                    type="button"
                    onClick={handleCommitToDossiers}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 shadow-sm cursor-pointer"
                  >
                    <FolderPlus className="h-4 w-4" />
                    <span>İş Dosyalarına Aktar (Kanban'a Ekle)</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GBS'YE VERİ HAZIRLA */}
      {gbsTab === 'export' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  GBS DBY Bölüm 5 JSON &amp; ASYCUDA XML Dışa Aktarımı
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  İş dosyalarından Bölüm 5 JSON ve XML taslağı hazırlayın. GBS dosya kabulü için resmî şemayı ve yetkili test ortamını doğrulayın.
                </p>
              </div>
              <button
                type="button"
                onClick={onSendToDeclaration}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer shrink-0"
              >
                <FileText className="h-4 w-4" />
                <span>Beyanname Hazırla &amp; Dışa Aktar</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-[10px] uppercase font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Dosya / Tescil No</th>
                    <th className="px-4 py-2.5">Müvekkil</th>
                    <th className="px-4 py-2.5">GTİP</th>
                    <th className="px-4 py-2.5">Gümrük Şubesi</th>
                    <th className="px-4 py-2.5 text-right">GBS Çıktısı</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {dossiers.map((d) => (
                    <tr
                      key={d.id}
                      className={selectedExportDossier?.id === d.id ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''}
                    >
                      <td className="px-4 py-2.5 font-mono font-bold text-blue-700 dark:text-blue-400">
                        {d.declarationNo || d.dossierNo}
                      </td>
                      <td className="px-4 py-2.5 font-medium">{d.clientName}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">{d.primaryGtip}</td>
                      <td className="px-4 py-2.5 text-slate-500">{d.customsOffice}</td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedExportDossierId(d.id)}
                            className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                          >
                            JSON Önizle
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadDossierJson(d, agentSubmitMode)}
                            className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            <Download className="h-3 w-3" />
                            <span>DBY JSON</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {selectedExportPayload && selectedExportDossier && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileJson2 className="h-4 w-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Canlı GBS Bölüm 5 Payload Önizleme ({selectedExportDossier.dossierNo})
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={agentSubmitMode}
                    onChange={(e) => setAgentSubmitMode(e.target.value as 'draft' | 'register')}
                    className="rounded border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="draft">submitMode: draft (Taslak)</option>
                    <option value="register">submitMode: register (Tescil)</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleCopyExportJson}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    <ClipboardCopy className="h-3.5 w-3.5" />
                    <span>{jsonCopied ? 'Kopyalandı ✓' : 'JSON Kopyala'}</span>
                  </button>
                </div>
              </div>
              <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-3.5 text-[11px] font-mono text-emerald-300">
                {JSON.stringify(selectedExportPayload, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: YEREL PLAYWRIGHT KÖPRÜSÜ (:3100) */}
      {gbsTab === 'agent' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  <Bot className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Yerel GBS Playwright API Köprüsü (Port 3100)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
                    Kendi bilgisayarınızda çalıştırdığınız Playwright tabanlı GBS servisine (şifreler yalnızca sizin yerel <code className="font-mono">.env</code> dosyanızda kalır; TarifePro asla şifre istemez veya saklamaz) doğrudan istek gönderin.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={agentBaseUrl}
                  onChange={(e) => setAgentBaseUrl(e.target.value)}
                  placeholder="http://localhost:3100"
                  className="h-9 w-56 rounded-lg border border-slate-300 bg-slate-50 px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              {/* Left: Declaration Submit & Validate */}
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                  <Server className="h-4 w-4 text-blue-600" />
                  <span>1. Detaylı Beyanname (DBY) İşlemleri</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Gönderilecek İş Dosyası
                  </label>
                  <select
                    value={selectedExportDossier?.id || ''}
                    onChange={(e) => setSelectedExportDossierId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {dossiers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.dossierNo} · {d.clientName} ({d.primaryGtip})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={agentBusy || !selectedExportPayload}
                    onClick={() =>
                      callLocalPlaywrightAgent('/api/declarations/validate', 'POST', selectedExportPayload)
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200 cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>POST /api/declarations/validate</span>
                  </button>

                  <button
                    type="button"
                    disabled={agentBusy || !selectedExportPayload}
                    onClick={() =>
                      callLocalPlaywrightAgent('/api/declarations/submit', 'POST', selectedExportPayload)
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>POST /api/declarations/submit ({agentSubmitMode})</span>
                  </button>
                </div>
              </div>

              {/* Right: Status, Assessments & OBY */}
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                  <Search className="h-4 w-4 text-purple-600" />
                  <span>2. Tescil Durumu, Tahakkuk (TAH) &amp; Özet Beyan (OBY)</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={agentRegNo}
                    onChange={(e) => setAgentRegNo(e.target.value)}
                    placeholder="26DB010300IM026746"
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    disabled={agentBusy || !agentRegNo.trim()}
                    onClick={() =>
                      callLocalPlaywrightAgent(`/api/declarations/status/${encodeURIComponent(agentRegNo.trim())}`)
                    }
                    className="rounded-lg bg-slate-800 px-3 py-1.5 font-semibold text-white hover:bg-slate-700 dark:bg-slate-700 cursor-pointer disabled:opacity-50"
                  >
                    Durum Sor
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={agentAssessmentNo}
                    onChange={(e) => setAgentAssessmentNo(e.target.value)}
                    placeholder="26THK010300034001"
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    disabled={agentBusy || !agentAssessmentNo.trim()}
                    onClick={() =>
                      callLocalPlaywrightAgent(`/api/assessments/${encodeURIComponent(agentAssessmentNo.trim())}`)
                    }
                    className="rounded-lg bg-slate-800 px-3 py-1.5 font-semibold text-white hover:bg-slate-700 dark:bg-slate-700 cursor-pointer disabled:opacity-50"
                  >
                    Tahakkuk
                  </button>
                  <button
                    type="button"
                    disabled={agentBusy || !agentAssessmentNo.trim()}
                    onClick={() =>
                      callLocalPlaywrightAgent('/api/assessments/download', 'POST', {
                        referenceNumber: agentAssessmentNo.trim(),
                      })
                    }
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50"
                  >
                    PDF İndir
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={agentSummaryQuery}
                    onChange={(e) => setAgentSummaryQuery(e.target.value)}
                    placeholder="Konşimento / 26OB..."
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    disabled={agentBusy || !agentSummaryQuery.trim()}
                    onClick={() =>
                      callLocalPlaywrightAgent(
                        `/api/summary-declarations/search?q=${encodeURIComponent(agentSummaryQuery.trim())}`
                      )
                    }
                    className="rounded-lg bg-slate-800 px-3 py-1.5 font-semibold text-white hover:bg-slate-700 dark:bg-slate-700 cursor-pointer disabled:opacity-50"
                  >
                    OBY Ara
                  </button>
                </div>
              </div>
            </div>

            {agentResponse && (
              <div
                className={`rounded-xl border p-4 text-xs ${
                  agentResponse.ok
                    ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20'
                    : 'border-amber-300 bg-amber-50/40 dark:border-amber-900 dark:bg-amber-950/20'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[11px] font-bold mb-2">
                  <span>{agentResponse.endpoint}</span>
                  <span>{agentResponse.status ? `HTTP ${agentResponse.status}` : 'BAĞLANTI BEKLENİYOR'}</span>
                </div>
                <pre className="max-h-64 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-slate-100">
                  {agentResponse.payload}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: GBS KODLAR, PRIMEFACES HARİTASI & FORMÜLLER */}
      {gbsTab === 'schema_ref' && (
        <div className="space-y-6">
          {/* Portal Modules */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Canlı KKTC GBS Portal Modülleri (JSF 2.x + PrimeFaces 7.0)
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {GBS_PORTAL_MODULES.map((mod) => (
                <div key={mod.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-700 dark:text-blue-400">
                      [{mod.id}] {mod.name}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 break-all">{mod.url}</div>
                  <p className="text-slate-600 dark:text-slate-400">{mod.description}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {mod.keySelectors.map((sel) => (
                      <code
                        key={sel}
                        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {sel}
                      </code>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tax Codes & Document Codes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Resmî GBS Vergi &amp; Fon Kodları
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {Object.values(GBS_TAX_CODES).map((t) => (
                  <div key={t.code} className="py-2 flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono font-bold text-blue-700 dark:text-blue-400 mr-2">
                        [{t.code}]
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{t.fullName}</span>
                      <div className="text-[11px] text-slate-500 mt-0.5">{t.formulaNote}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Resmî GBS Belge (Evrak) Kodları
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {GBS_DOCUMENT_CODES.map((doc) => (
                  <div key={doc.code} className="py-2 flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 mr-2">
                        {doc.code}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{doc.label}</span>
                      <div className="text-[11px] text-slate-500 mt-0.5">{doc.description}</div>
                    </div>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold ${
                        doc.required
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {doc.required ? 'Zorunlu' : 'Şartlı'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Offices, Regimes, Transport & Units */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-slate-100">Gümrük Şube Kodları</h4>
              {GBS_CUSTOMS_OFFICES.map((o) => (
                <div key={o.code} className="text-[11px] text-slate-600 dark:text-slate-400">
                  <strong className="font-mono text-slate-900 dark:text-slate-200">{o.code}</strong> · {o.name}
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-slate-100">Rejim Kodları</h4>
              {GBS_REGIME_CODES.map((r) => (
                <div key={r.code} className="text-[11px] text-slate-600 dark:text-slate-400">
                  {r.label}
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-slate-100">Taşıma Modu Kodları</h4>
              {GBS_TRANSPORT_CODES.map((tr) => (
                <div key={tr.code} className="text-[11px] text-slate-600 dark:text-slate-400">
                  {tr.label}
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-slate-100">Ölçü Birimi Kodları</h4>
              {GBS_UNIT_CODES.map((u) => (
                <div key={u.code} className="text-[11px] text-slate-600 dark:text-slate-400">
                  {u.label}
                </div>
              ))}
            </div>
          </div>

          {/* PrimeFaces Field Selectors */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              DBY PrimeFaces DOM Seçicileri &amp; Alan Haritası
            </h3>
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-[10px] uppercase font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Bölüm</th>
                    <th className="px-3 py-2">Alan Adı</th>
                    <th className="px-3 py-2">PrimeFaces Seçici</th>
                    <th className="px-3 py-2">Örnek Değer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {GBS_PRIMEFACES_FIELDS.map((f) => (
                    <tr key={`${f.section}-${f.label}`}>
                      <td className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-300">{f.section}</td>
                      <td className="px-3 py-2">{f.label}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-indigo-700 dark:text-indigo-300">{f.selector}</td>
                      <td className="px-3 py-2 text-[11px] text-slate-500">{f.example}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FASIL 313 TARİFE & VERGİ KONTROLÜ */}
      {gbsTab === 'tarife' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Fasıl 313 GTİP &amp; Güncel Vergi Oranı Kontrolü
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchGtip}
                onChange={(e) => setSearchGtip(e.target.value)}
                placeholder="GTİP Kodu girin (Örn: 8507.60.00.00.00)"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button
              type="button"
              onClick={() => onOpenInExplorer(searchGtip)}
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
            >
              Tarife Cetvelinde Aç
            </button>
          </div>

          {matchingItem && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-blue-700 dark:text-blue-400">
                  {matchingItem.gtip}
                </span>
                <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                  Fasıl {matchingItem.chapterCode}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                {matchingItem.description}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <div className="rounded-lg bg-white p-2.5 dark:bg-slate-900">
                  <span className="text-[10px] text-slate-500 block">[9000] Gümrük Resmi</span>
                  <strong>%{matchingItem.taxes.gvThirdCountry}</strong>
                </div>
                <div className="rounded-lg bg-white p-2.5 dark:bg-slate-900">
                  <span className="text-[10px] text-slate-500 block">[9040] FİF</span>
                  <strong>%{matchingItem.taxes.fif}</strong>
                </div>
                <div className="rounded-lg bg-white p-2.5 dark:bg-slate-900">
                  <span className="text-[10px] text-slate-500 block">[9726] Bandrol</span>
                  <strong>%{matchingItem.taxes.bandrol}</strong>
                </div>
                <div className="rounded-lg bg-white p-2.5 dark:bg-slate-900">
                  <span className="text-[10px] text-slate-500 block">[9186] Stopaj</span>
                  <strong>%{matchingItem.taxes.stopaj}</strong>
                </div>
                <div className="rounded-lg bg-white p-2.5 dark:bg-slate-900">
                  <span className="text-[10px] text-slate-500 block">[9015] KDV</span>
                  <strong className="text-emerald-600">%{matchingItem.taxes.kdv}</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: RESMİ KURUMSAL API ENTEGRASYONU */}
      {gbsTab === 'api_roadmap' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Resmî Kurumlar Arası Otomatik API / Web Servis Bağlantısı Nasıl Kurulur?
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Ticari aşamada gümrük müşavirliği firmanız için şifresiz ve otomatik beyanname senkronizasyonu sağlamak isterseniz izlenecek resmi adımlar:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <span className="font-bold text-blue-700 dark:text-blue-400 block mb-1">
                1. Gümrük & Bilişim Dairesi Başvurusu
              </span>
              <p className="text-slate-600 dark:text-slate-400">
                Gümrük ve Rüsumat Dairesinden servis erişimi, kullanım yetkisi ve teknik dokümanların kapsamını teyit edin.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <span className="font-bold text-blue-700 dark:text-blue-400 block mb-1">
                2. Teknik sözleşme ve kimlik doğrulama
              </span>
              <p className="text-slate-600 dark:text-slate-400">
                Dosya şeması, test adresi, kimlik doğrulama yöntemi ve izinler idarenin teknik sözleşmesiyle belirlenir.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <span className="font-bold text-blue-700 dark:text-blue-400 block mb-1">
                3. Test ortamında kabul kontrolü
              </span>
              <p className="text-slate-600 dark:text-slate-400">
                Canlı tescil ve otomatik sonuç aktarımı, yetkili test ortamında beyan gönderimi ve dönüş kayıtları doğrulandıktan sonra kurulabilir.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
