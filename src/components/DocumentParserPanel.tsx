import {prepare53,type SourceProgress} from '../utils/prepare53'
import {fx,quote} from '../Control'
import {records} from '../utils/cloud';
import { bulkDeclarationRows, parseReviewCsv, type BulkLine } from '../utils/declarationReview';
import { downloadTextFile } from '../utils/csvHelper';

import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState, useImperativeHandle, type Ref } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle2,
  FileCheck2,
  FileText,
  FolderInput,
  FolderOpen,
  Info,
  Loader2,
  ScanText,
  Ship,
  Sparkles,
  Stamp,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DeclarationAiExtractResponse,
  DeclarationDocCategory,
  DeclarationDocumentFile,
  DeclarationHeaderData,
  DeclarationLineItem,
  DeclarationOriginDocType,
  DeclarationTransportMode,
  OriginRegime,
  TariffItem,
} from '../types/tariff';
import {
  buildDeclarationLine,
  createInitialDeclarationHeader,
  DECLARATION_DOC_CATEGORIES,
} from '../utils/declarationEngine';

export interface ParsedDeclarationTransfer {
  nextHeader: DeclarationHeaderData;
  builtLines: DeclarationLineItem[];
  foundContentTypes: DeclarationDocCategory[];
  summary: string;
  observations: Array<{ severity: 'kritik' | 'uyari' | 'bilgi'; title: string; detail: string }>;
  folderName?: string;
}

interface DocumentParserPanelProps {
  items: TariffItem[];
  documents: DeclarationDocumentFile[];
  foundContentTypes: DeclarationDocCategory[];
  uploadedCategories: Set<DeclarationDocCategory>;
  header: DeclarationHeaderData;
  computedLines: DeclarationLineItem[];
  activeFolderName: string;
  aiSummary: string;
  aiError: string;
  onDocumentsChange: (
    updater:
      | DeclarationDocumentFile[]
      | ((prev: DeclarationDocumentFile[]) => DeclarationDocumentFile[])
  ) => void;
  onStartFolderReplace: (folderName: string) => DeclarationHeaderData;
  onFolderName?:(name:string)=>void;
  onFolderInvoice?:(rows:BulkLine[],source:string)=>void;
  onApplyParsedDeclaration: (transfer: ParsedDeclarationTransfer) => void;
  onSetAiError: (message: string) => void;
  prepareRef?: Ref<()=>void>;
  onPrepareBusy?: (busy:boolean)=>void;
  readOnly?: boolean;
  onOpenLineCatalogPicker: (lineId: string) => void;
  onScrollToLinesTable: () => void;
}

interface LocalDocEntry extends DeclarationDocumentFile {
  explicitCategory?: boolean;
}

interface CollectedFileItem {
  file: File;
  relativePath: string;
}

interface WebkitEntryLike {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath?: string;
  file?: (success: (f: File) => void, error?: (err: unknown) => void) => void;
  createReader?: () => {
    readEntries: (
      success: (entries: WebkitEntryLike[]) => void,
      error?: (err: unknown) => void
    ) => void;
  };
}

const ACCEPTED_MIME_TYPES = new Set<DeclarationDocumentFile['mimeType']>([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_TOTAL_BYTES = 17 * 1024 * 1024;
const OCR_REQUEST_BYTES = 24 * 1024 * 1024;
const MAX_FILES_COUNT = 20;
const IGNORED_OS_FILES = new Set(['.ds_store', 'thumbs.db', 'desktop.ini']);

const CORE_OCR_SLOTS: Array<{
  category: DeclarationDocCategory;
  title: string;
  subtitle: string;
  acceptLabel: string;
}> = [
  {
    category: 'invoice',
    title: 'Ticari Fatura (Invoice)',
    subtitle: 'Ürün satırları, HS/GTİP, FOB tutar, döviz ve incoterm OCR',
    acceptLabel: 'Fatura Yükle',
  },
  {
    category: 'packing_list', title:'Çeki listesi', subtitle:'Kap sayısı, brüt ve net ağırlık', acceptLabel:'Çeki listesi yükle'
  },{
    category: 'transport',
    title: 'Konşimento (B/L · AWB · CMR)',
    subtitle: 'Taşıma senedi no, konteyner/plaka, kap ve brüt ağırlık OCR',
    acceptLabel: 'Konşimento Yükle',
  },
  {
    category: 'origin',
    title: 'Menşe Belgesi (Menşe · EUR.1 · A.TR)',
    subtitle: 'Menşe ülke, belge türü tespiti ve TC A.TR uyumluluk kontrolü',
    acceptLabel: 'Menşe Yükle',
  },
];

const ORIGIN_DOC_LABELS: Record<DeclarationOriginDocType, string> = {
  mense_tr: 'TC Menşe Şahadetnamesi',
  eur1: 'AB EUR.1 Dolaşım Belgesi',
  atr: 'A.TR (KKTC geçersiz uyarısı)',
  mense_third: 'Üçüncü Ülke Menşe Belgesi',
  none: 'Menşe Belgesi Yok',
  unknown: 'Tespit Edilmedi',
};

function resolveSupportedMime(file: File): DeclarationDocumentFile['mimeType'] | null {
  if (ACCEPTED_MIME_TYPES.has(file.type as DeclarationDocumentFile['mimeType'])) {
    return file.type as DeclarationDocumentFile['mimeType'];
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return null;
}

async function readDirectoryEntriesRecursive(
  entry: WebkitEntryLike,
  parentPath = ''
): Promise<CollectedFileItem[]> {
  if (entry.isFile && entry.file) {
    const file = await new Promise<File>((resolve, reject) => {
      entry.file?.(resolve, reject);
    });
    const rel = parentPath ? `${parentPath}/${file.name}` : file.name;
    return [{ file, relativePath: rel }];
  }

  if (entry.isDirectory && entry.createReader) {
    const reader = entry.createReader();
    const allEntries: WebkitEntryLike[] = [];
    while (true) {
      const batch = await new Promise<WebkitEntryLike[]>((resolve, reject) => {
        reader.readEntries(resolve, reject);
      });
      if (!batch || batch.length === 0) break;
      allEntries.push(...batch);
    }

    const nextParent = parentPath ? `${parentPath}/${entry.name}` : entry.name;
    const nested = await Promise.all(
      allEntries.map((child) => readDirectoryEntriesRecursive(child, nextParent))
    );
    return nested.flat();
  }

  return [];
}

async function collectDroppedItems(dataTransfer: DataTransfer): Promise<{
  items: CollectedFileItem[];
  hasDirectory: boolean;
  folderName: string;
}> {
  const dtItems = dataTransfer.items;
  if (dtItems && dtItems.length > 0) {
    const entries: WebkitEntryLike[] = [];
    for (let i = 0; i < dtItems.length; i++) {
      const item = dtItems[i] as DataTransferItem & {
        webkitGetAsEntry?: () => WebkitEntryLike | null;
      };
      const entry = item.webkitGetAsEntry?.();
      if (entry) entries.push(entry);
    }

    if (entries.length > 0) {
      const dirEntry = entries.find((e) => e.isDirectory);
      const collected = (
        await Promise.all(entries.map((e) => readDirectoryEntriesRecursive(e, '')))
      ).flat();
      return {
        items: collected,
        hasDirectory: Boolean(dirEntry),
        folderName: dirEntry?.name || '',
      };
    }
  }

  const fallbackFiles = Array.from(dataTransfer.files || []).map((file) => ({
    file,
    relativePath:
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
  }));
  return { items: fallbackFiles, hasDirectory: false, folderName: '' };
}

export function inferDocCategoryHint(nameOrPath: string): DeclarationDocCategory | null {
  const lower = nameOrPath.toLowerCase().replaceAll('\u0307','');
  if (/荷渡指図|荷渡依頼|delivery[ _-]*order/.test(lower)) return 'delivery_order';
  if (/船荷証券|bill[ _-]*of[ _-]*lading/.test(lower)) return 'transport';
  if (/梱包明細|梱包リスト/.test(lower)) return 'packing_list';
  if (/原産地証明|certificate[ _-]*of[ _-]*origin/.test(lower)) return 'origin';
  if (/請求書|仕入書/.test(lower)) return 'invoice';
  if (lower.includes('ordino') || lower.includes('delivery') || lower.includes('teslim')) {
    return 'delivery_order';
  }
  if (
    lower.includes('konşimento') ||
    lower.includes('konsimento') ||
    lower.includes('waybill') ||
    lower.includes('b_l') ||
    lower.includes('b-l') ||
    lower.includes('awb') ||
    lower.includes('cmr') ||
    lower.includes('bill_of_lading') ||
    /(^|[/_ .-])bl([/_ .-]|$)/.test(lower)
  ) {
    return 'transport';
  }
  if (lower.includes('ceki') || lower.includes('çeki') || lower.includes('packing') || lower.includes('pkl')) {
    return 'packing_list';
  }
  if (
    lower.includes('mense') ||
    lower.includes('menşe') ||
    lower.includes('eur1') ||
    lower.includes('eur.1') ||
    lower.includes('eur_1') ||
    /(^|[/_ .-])atr([/_ .-]|$)/.test(lower) ||
    lower.includes('a.tr') ||
    lower.includes('origin')
  ) {
    return 'origin';
  }
  if (lower.includes('navlun') || lower.includes('freight')) {
    return 'freight';
  }
  if (lower.includes('sigorta') || lower.includes('insurance') || lower.includes('police') || lower.includes('poliçe')) {
    return 'insurance';
  }
  if (
    lower.includes('banka') ||
    lower.includes('swift') ||
    lower.includes('dekont') ||
    lower.includes('payment') ||
    lower.includes('makbuz') ||
    lower.includes('odeme') ||
    lower.includes('ödeme')
  ) {
    return 'bank';
  }
  if (lower.includes('vekalet') || lower.includes('sicil') || lower.includes('kayit') || lower.includes('kayıt')) {
    return 'importer_auth';
  }
  if (
    lower.includes('izin') ||
    lower.includes('muaf') ||
    lower.includes('tesvik') ||
    lower.includes('teşvik') ||
    lower.includes('permit') ||
    lower.includes('veteriner') ||
    lower.includes('tarim') ||
    lower.includes('tarım') ||
    lower.includes('saglik') ||
    lower.includes('sağlık') ||
    lower.includes('bthk')
  ) {
    return 'permit';
  }
  if (lower.includes('fatura') || lower.includes('invoice') || /(^|[/_ .-])inv([/_ .-]|$)/.test(lower)) {
    return 'invoice';
  }
  return null;
}

function readRawDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`"${file.name}" dosyası okunamadı.`));
    reader.readAsDataURL(file);
  });
}

export async function readAndOptimizeDocumentFile(
  file: File,
  mime: DeclarationDocumentFile['mimeType']
): Promise<{
  base64Data: string;
  mimeType: DeclarationDocumentFile['mimeType'];
  sizeBytes: number;
  previewUrl?: string;
}> {
  const rawDataUrl = await readRawDataUrl(file);
  if (!mime.startsWith('image/')) {
    const commaIdx = rawDataUrl.indexOf(',');
    return {
      base64Data: commaIdx >= 0 ? rawDataUrl.slice(commaIdx + 1) : rawDataUrl,
      mimeType: mime,
      sizeBytes: file.size,
      previewUrl: undefined,
    };
  }

  if (file.size <= 950 * 1024) {
    const commaIdx = rawDataUrl.indexOf(',');
    return {
      base64Data: commaIdx >= 0 ? rawDataUrl.slice(commaIdx + 1) : rawDataUrl,
      mimeType: mime,
      sizeBytes: file.size,
      previewUrl: rawDataUrl,
    };
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = rawDataUrl;
    });

    const maxEdge = 2000;
    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const compressedUrl = canvas.toDataURL('image/jpeg', 0.85);
      const commaIdx = compressedUrl.indexOf(',');
      const b64 = commaIdx >= 0 ? compressedUrl.slice(commaIdx + 1) : compressedUrl;
      const estimatedBytes = Math.round((b64.length * 3) / 4);
      if (estimatedBytes < file.size) {
        return {
          base64Data: b64,
          mimeType: 'image/jpeg',
          sizeBytes: estimatedBytes,
          previewUrl: compressedUrl,
        };
      }
    }
  } catch {
    // Fallback to raw image if canvas decode fails
  }

  const commaIdx = rawDataUrl.indexOf(',');
  return {
    base64Data: commaIdx >= 0 ? rawDataUrl.slice(commaIdx + 1) : rawDataUrl,
    mimeType: mime,
    sizeBytes: file.size,
    previewUrl: rawDataUrl,
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentParserPanel({
  items,
  documents,
  uploadedCategories,
  header,
  computedLines,
  activeFolderName,
  aiSummary,
  aiError,
  onDocumentsChange,
  onStartFolderReplace,
  onFolderName,onFolderInvoice,
  onApplyParsedDeclaration,
  onSetAiError,
  prepareRef,onPrepareBusy,readOnly=false,
  onOpenLineCatalogPicker,
  onScrollToLinesTable,
}: DocumentParserPanelProps) {
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceFolder,setReplaceFolder]=useState(!onFolderName);
  const [isReading,setIsReading]=useState(false);
  const [invoiceTables,setInvoiceTables]=useState<{path:string;rows:BulkLine[]}[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string>('');
  const [uploadNotice, setUploadNotice] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [prepareStage,setPrepareStage]=useState('');
  const busyRef=useRef(false);
  const mounted=useRef(true);
  const latest=useRef({documents,header,computedLines,items});
  latest.current={documents,header,computedLines,items};
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;}},[]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  useEffect(()=>{if(!activeFolderName)setInvoiceTables([]);},[activeFolderName]);

  useEffect(() => {
    const el = folderInputRef.current;
    if (el) {
      el.setAttribute('webkitdirectory', '');
      el.setAttribute('directory', '');
    }
  }, []);

  const matchStats = useMemo(() => {
    const matched = computedLines.filter((l) => l.isCatalogMatched).length;
    return {
      total: computedLines.length,
      matched,
      manualNeeded: computedLines.length - matched,
    };
  }, [computedLines]);

  const analyzeDocumentSet = async () => {
    if(readOnly||busyRef.current||isReading||!documents.length)return;
    const start=latest.current;
    const fresh=createInitialDeclarationHeader();
    const nonempty=computedLines.length>0||Object.keys(header).some(key=>key!=='caseId'&&JSON.stringify(header[key as keyof DeclarationHeaderData])!==JSON.stringify(fresh[key as keyof DeclarationHeaderData]));
    if(nonempty&&!window.confirm('Açık taslağın üst bilgileri ve kalemleri yeniden oluşturulacak. Mevcut kayıtlı taslak değişmez. Devam edilsin mi?'))return;
    busyRef.current=true;
    setIsAnalyzing(true);onPrepareBusy?.(true);onSetAiError('');
    try{
      const result=await prepare53(documents,nonempty?{...fresh,declarationRegistrationDate:header.declarationRegistrationDate}:header,
        (docs,h,progress)=>parseSet(docs,h,items,progress),
        ()=>mounted.current&&latest.current.documents===start.documents&&latest.current.header===start.header&&latest.current.computedLines===start.computedLines&&latest.current.items===start.items,
        setPrepareStage);
      onDocumentsChange(result.docs);
      onApplyParsedDeclaration(result.transfer);
      setLastSyncedAt(new Date().toLocaleTimeString('tr-TR',{timeZone:'Asia/Famagusta',hour:'2-digit',minute:'2-digit',second:'2-digit'}));
      setPrepareStage('Taslak oluşturuldu · inceleme ve onay bekliyor');
    }catch(err){
      if(mounted.current){onSetAiError(err instanceof Error?err.message:'Belge okuma başarısız. Açık taslak korundu.');setPrepareStage('Taslak oluşturulmadı');}
    }finally{
      busyRef.current=false;
      if(mounted.current){setIsAnalyzing(false);onPrepareBusy?.(false);}
    }
  };
  useImperativeHandle(prepareRef,()=>()=>{void analyzeDocumentSet();});

  const ingestCollectedFiles = async (
    incoming: CollectedFileItem[],
    options: {
      replaceExisting: boolean;
      folderName?: string;
      forcedCategory?: DeclarationDocCategory;
      isFolder?:boolean;
    }
  ) => {
    if (readOnly || incoming.length === 0 || busyRef.current || isReading) return;
    setIsReading(true);onPrepareBusy?.(true);
    try{
    setUploadError('');
    setUploadNotice('');

    const existingDocs = options.replaceExisting ? [] : documents;
    let runningBytes = existingDocs.reduce((acc, d) => acc + d.sizeBytes, 0);
    const added: LocalDocEntry[] = [];
    const skippedNames: string[] = [];
    const newTables:{path:string;rows:BulkLine[]}[]=[];
    const folderErrors:string[]=[];

    for (const entry of incoming) {
      const { file, relativePath } = entry;
      const lowerName = file.name.toLowerCase();
      if (IGNORED_OS_FILES.has(lowerName) || lowerName.startsWith('._')) {
        continue;
      }

      if(options.isFolder&&onFolderInvoice&&/\.(xlsx|csv)$/i.test(file.name)){
        if(file.size>2*1024*1024||newTables.length>=10){folderErrors.push(relativePath+' · tablo sınırı aşıldı.');continue;}
        try{
          const rows=/\.xlsx$/i.test(file.name)?await (await import('read-excel-file')).default(file):parseReviewCsv(await file.text());
          const result=bulkDeclarationRows(rows);
          if(result.errors.length)folderErrors.push(...result.errors.slice(0,4).map(error=>relativePath+' · '+error));
          if(result.parsed.length)newTables.push({path:relativePath,rows:result.parsed});
        }catch(error){folderErrors.push(relativePath+' · '+(error as Error).message);}
        continue;
      }

      const mime = resolveSupportedMime(file);
      if (!mime) {
        skippedNames.push(file.name);
        continue;
      }

      if (existingDocs.length + added.length >= MAX_FILES_COUNT) {
        setUploadError(
          `Tek beyanname klasöründe en fazla ${MAX_FILES_COUNT} evrak işlenebilir; ilk ${MAX_FILES_COUNT} dosya alındı.`
        );
        break;
      }

      if (file.size > MAX_FILE_BYTES) {
        setUploadError(`"${file.name}" 12 MB sınırını aştığı için atlandı.`);
        continue;
      }

      try {
        const optimized = await readAndOptimizeDocumentFile(file, mime);
        if (runningBytes + optimized.sizeBytes > MAX_TOTAL_BYTES) {
          setUploadError('Toplam belge sınırı 17 MB. Sınıra sığmayan dosyalar atlandı.');
          continue;
        }
        if([...existingDocs,...added].some(doc=>doc.name===file.name&&doc.base64Data===optimized.base64Data))continue;
        runningBytes += optimized.sizeBytes;
        const hint=options.forcedCategory||inferDocCategoryHint(file.name)||inferDocCategoryHint(relativePath.split('/').slice(1,-1).join('/'));
        const resolvedCategory=hint||'invoice';
        added.push({
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          relativePath,
          mimeType: optimized.mimeType,
          sizeBytes: optimized.sizeBytes,
          category: resolvedCategory,
          categoryUnconfirmed:!hint,
          explicitCategory: Boolean(options.forcedCategory),
          previewUrl: optimized.previewUrl,
          base64Data: optimized.base64Data,
        });
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Dosya okunurken hata oluştu.');
      }
    }

    if (skippedNames.length > 0) {
      setUploadNotice(
        `Desteklenmeyen format nedeniyle atlanan dosyalar (${skippedNames.length}): ${skippedNames.slice(0, 4).join(', ')}${skippedNames.length > 4 ? '…' : ''}`
      );
    }

    if(folderErrors.length)setUploadError(folderErrors.slice(0,6).join(' · '));
    if (added.length === 0 && newTables.length===0) {
      if (skippedNames.length > 0 && !uploadError) {
        setUploadError('Klasörde desteklenen PDF, JPG, PNG veya WebP evrak dosyası bulunamadı.');
      }
      return;
    }

    if(options.replaceExisting&&(documents.length||computedLines.length||header.invoiceNumber||header.importerName)&&
      !window.confirm('Açık beyan taslağı ve evrakları değişecek. Klasörü yeni bir dosya olarak açmak istiyor musunuz?'))return;
    if(options.replaceExisting)onStartFolderReplace(options.folderName||'Seçilen Evrak Klasörü');
    if(options.folderName&&!options.replaceExisting)onFolderName?.(options.folderName);
    setInvoiceTables(previous=>options.replaceExisting?newTables:[...previous,...newTables.filter(row=>!previous.some(item=>item.path===row.path))].slice(0,20));

    const finalDocs: LocalDocEntry[] = [...existingDocs, ...added];
    onDocumentsChange(finalDocs);
    setPrepareStage('');
    }finally{setIsReading(false);onPrepareBusy?.(false);}
  };

  const handleFolderInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const itemsList: CollectedFileItem[] = Array.from(fileList).map((file) => ({
      file,
      relativePath:
        (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
    }));
    const firstRel = itemsList[0]?.relativePath || '';
    const folderName = firstRel.includes('/') ? firstRel.split('/')[0] : 'Evrak Klasörü';
    e.target.value = '';
    void ingestCollectedFiles(itemsList, { replaceExisting: replaceFolder, folderName, isFolder:true });
  };

  const handleFileInputChange = (
    e: ChangeEvent<HTMLInputElement>,
    forcedCategory?: DeclarationDocCategory
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const itemsList: CollectedFileItem[] = Array.from(fileList).map((file) => ({
      file,
      relativePath: file.name,
    }));
    e.target.value = '';
    void ingestCollectedFiles(itemsList, {
      replaceExisting: false,
      forcedCategory,
    });
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if(isReading||isAnalyzing)return;
    let dropped;
    try{dropped=await collectDroppedItems(e.dataTransfer);}catch{setUploadError('Klasör okunamadı. Evrak klasörü seç düğmesini kullanın.');return;}
    const {items:droppedItems,hasDirectory,folderName}=dropped;
    await ingestCollectedFiles(droppedItems, {
      replaceExisting: hasDirectory && replaceFolder,
      folderName,isFolder:hasDirectory,
    });
  };

  return (
    <section id="beyan-evrak-klasoru" className="scroll-mt-6 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      {/* Header & Primary OCR Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <ScanText className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Evrakları yükleyin
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            PDF veya görsel seçin. Belgeler bu cihazda okunur. İlk tarama biraz sürebilir.
            {activeFolderName ? ` · Aktif Klasör: ${activeFolderName} (${documents.length} dosya)` : ''}
            {lastSyncedAt ? ` · Son aktarım: ${lastSyncedAt}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            id="prepare66" onClick={analyzeDocumentSet}
            disabled={readOnly || documents.length === 0 || isAnalyzing || isReading}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Beyan hazırlanıyor…</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Tek tuşla beyan taslağı hazırla</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 3 Core OCR Slots: Fatura, Konşimento, Menşe */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {CORE_OCR_SLOTS.map((slot) => {
          const isDetected = documents.some(d=>!d.categoryUnconfirmed&&d.category===slot.category);
          const matchingDocs = documents.filter(
            (d) => d.category === slot.category || d.detectedCategory === slot.category
          );
          const Icon =
            slot.category === 'invoice'
              ? FileText
              : slot.category === 'transport'
                ? Ship
                : Stamp;

          let extractedLine = 'Henüz OCR verisi yok';
          if (slot.category === 'invoice') {
            if (header.invoiceNumber || computedLines.length > 0) {
              extractedLine = `${header.invoiceNumber ? `Fatura #${header.invoiceNumber}` : 'Fatura'} · ${header.currency} · ${header.incoterm} · ${computedLines.length} kalem`;
            }
          } else if (slot.category === 'transport') {
            if (header.transportDocNo || header.declaredGrossWeightKg > 0) {
              extractedLine = `${header.transportDocNo || 'Taşıma Senedi'} · ${header.declaredPackageCount} kap · ${header.declaredGrossWeightKg} kg`;
            }
          } else if (slot.category === 'origin') {
            if (header.originCountry || header.originDocType !== 'unknown') {
              extractedLine = `${header.originCountry || 'Ülke —'} · ${ORIGIN_DOC_LABELS[header.originDocType]}`;
            }
          }

          return (
            <div
              key={slot.category}
              className={`flex flex-col justify-between rounded-md border p-3.5 transition-colors ${
                isDetected
                  ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800/80 dark:bg-emerald-950/20'
                  : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0 text-slate-600 dark:text-slate-300" />
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {slot.title}
                    </span>
                  </div>
                  {isDetected ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Eklendi</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">Bekleniyor</span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {slot.subtitle}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
                <span className="truncate font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300">
                  {matchingDocs.length > 0 && extractedLine === 'Henüz OCR verisi yok'
                    ? `${matchingDocs.length} dosya eklendi`
                    : extractedLine}
                </span>
                <label className="inline-flex h-7 shrink-0 items-center rounded border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer">
                  <span>{slot.acceptLabel}</span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) => handleFileInputChange(e, slot.category)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* 10-Document KKTC Checklist */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {DECLARATION_DOC_CATEGORIES.map((cat) => {
          const hasDoc = uploadedCategories.has(cat.id);
          return (
            <div
              key={cat.id}
              title={cat.hint}
              className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                hasDoc
                  ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : cat.required
                    ? 'border-slate-200 bg-slate-50/80 text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300'
                    : 'border-dashed border-slate-200 bg-white text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 font-medium">
                <span className="truncate">{cat.shortLabel}</span>
                {hasDoc ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <span className="text-[11px] text-slate-400">
                    {cat.required ? 'Temel' : 'Opsiyonel'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dropzone (Supports recursive folders + multi-page PDF / scan images) */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`mt-4 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-5 text-center transition-colors ${
          isDragging
            ? 'border-blue-600 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/20'
            : 'border-slate-300 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-950/40'
        }`}
      >
        {isAnalyzing ? (
          <Loader2 className="h-7 w-7 animate-spin text-blue-600 dark:text-blue-400" />
        ) : (
          <Upload className="h-6 w-6 text-slate-400 dark:text-slate-500" />
        )}

        <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
          {isAnalyzing
            ? prepareStage
            : 'Sevkiyat klasörünü veya karışık evrak PDF/taramalarını buraya sürükleyin'}
        </p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Alt klasörler dahil PDF, JPG, PNG ve WebP ({MAX_FILES_COUNT} belge, toplam 17 MB). {onFolderInvoice&&' Şablondaki XLSX veya CSV tabloları da klasörden alınabilir.'}
        </p>

        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5">
          <label className="inline-flex h-9 items-center gap-2 rounded-md bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer">
            <FolderInput className="h-4 w-4" />
            <span>Evrak klasörü seç</span>
            <input
              ref={folderInputRef}
              disabled={isReading||isAnalyzing}
              type="file"
              multiple
              onChange={handleFolderInputChange}
              className="sr-only"
            />
          </label>

          <label className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer">
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Çoklu Dosya Ekle</span>
            <input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              id="upload43"
              onChange={(e) => handleFileInputChange(e)}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      <div className="my-3 flex flex-wrap items-center gap-3 text-sm">
        <label><input type="checkbox" checked={replaceFolder} onChange={e=>setReplaceFolder(e.target.checked)}/> Klasörü yeni beyan olarak aç</label>
        {onFolderInvoice&&<button type="button" className="underline" onClick={()=>downloadTextFile('fatura-tablosu.csv','urun;gtip;miktar;birim;mal_bedeli;urun_kodu;mense;model;malzeme\nÖrnek ürün;;1;adet;100;;;;')}>Excel / CSV fatura şablonu</button>}
        {isReading&&<span role="status">Klasördeki belgeler hazırlanıyor…</span>}
      </div>
      {!!invoiceTables.length&&<div className="rounded border p-3">
        <p className="font-medium">Klasördeki fatura tabloları</p>
        {invoiceTables.map(table=><div key={table.path} className="flex flex-wrap gap-2 py-1">
          <span>{table.path} · {table.rows.length} kalem</span>
          <button type="button" className="underline" disabled={isReading||isAnalyzing||computedLines.length+table.rows.length>500}
            onClick={()=>{onFolderInvoice?.(table.rows,table.path);setInvoiceTables(previous=>previous.filter(row=>row.path!==table.path));}}>Tablo kalemlerini taslağa ekle</button>
        </div>)}
      </div>}
      {/* Notices & Errors */}
      {uploadNotice && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{uploadNotice}</span>
        </div>
      )}

      {uploadError && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {prepareStage&&<p role="status" className="mt-3 text-sm font-medium">{prepareStage}</p>}
      {aiError && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{aiError}</span>
        </div>
      )}

      {aiSummary && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-100">
          <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
          <span>{aiSummary}</span>
        </div>
      )}

      {/* Uploaded Documents List */}
      {documents.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50/60 p-2.5 dark:border-slate-800 dark:bg-slate-950/50"
            >
              {doc.previewUrl ? (
                <img
                  src={doc.previewUrl}
                  alt={doc.name}
                  className="h-11 w-11 shrink-0 rounded border border-slate-200 object-cover dark:border-slate-700"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  <FileText className="h-5 w-5" />
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    title={doc.relativePath || doc.name}
                    className="truncate text-xs font-medium text-slate-900 dark:text-slate-100"
                  >
                    {doc.relativePath && doc.relativePath.includes('/')
                      ? doc.relativePath
                      : doc.name}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500">
                    {formatBytes(doc.sizeBytes)}
                  </span>
                </div>

                <select
                  aria-label={`${doc.name} evrak türü`}
                  disabled={readOnly||isAnalyzing||isReading}
                  value={doc.categoryUnconfirmed||(!doc.explicitCategory&&!doc.rows?.length)?'':doc.category}
                  onChange={(e) => {
                    const nextCat = e.target.value as DeclarationDocCategory;
                    onDocumentsChange((prev) =>
                      prev.map((d) => (d.id === doc.id ? { ...d, category: nextCat,categoryUnconfirmed:false,explicitCategory:true } : d))
                    );
                  }}
                  className="h-7 w-full rounded border border-slate-200 bg-white px-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {(doc.categoryUnconfirmed||(!doc.explicitCategory&&!doc.rows?.length))&&<option value="" disabled>Türü seçin (dosya adı önerisi: {doc.category})</option>}
                  {DECLARATION_DOC_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                {doc.confidenceNote && (
                  <div className="truncate text-[11px] text-emerald-700 dark:text-emerald-400">
                    OCR Tespiti: {doc.confidenceNote}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onDocumentsChange((prev) => prev.filter((d) => d.id !== doc.id))}
                aria-label={`${doc.name} dosyasını kaldır`}
                className="rounded p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Item-by-Item OCR Extraction & State Transfer Verification Table */}
      {computedLines.length > 0 && (
        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                OCR Kalem Eşleştirme &amp; State Aktarım Özeti
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Toplam {matchStats.total} kalem ayrıştırıldı · {matchStats.matched} kalem resmi KKTC tarife cetveliyle eşleşti
                {matchStats.manualNeeded > 0
                  ? ` · ${matchStats.manualNeeded} kalem için manuel GTİP teyidi önerilir`
                  : ' · Tümü otomatik aktarıldı'}
              </p>
            </div>

            <button
              type="button"
              onClick={onScrollToLinesTable}
              className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              <span>Beyanname Kalemlerine İn</span>
            </button>
          </div>

          <div className="mt-2.5 overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Faturadan Okunan Ürün (OCR)</th>
                  <th className="px-3 py-2">Fatura HS</th>
                  <th className="px-3 py-2">Eşleşen KKTC 12 Hane GTİP</th>
                  <th className="px-3 py-2 text-right">Miktar &amp; FOB</th>
                  <th className="px-3 py-2 text-right">Eşleşme</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {computedLines.slice(0, 8).map((line) => (
                  <tr
                    key={line.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-3 py-2 font-mono tabular-nums text-slate-500">
                      {line.lineNo}
                    </td>
                    <td className="max-w-[260px] px-3 py-2">
                      <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {line.rawDescription}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {line.matchedDescription}
                      </div>
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {line.hsFromInvoice || '—'}
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                      {line.gtip}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {line.quantity} {line.unit} · {line.totalFob.toFixed(2)} {header.currency}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {line.isCatalogMatched ? (
                        <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          Cetvel Eşleşti
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenLineCatalogPicker(line.id)}
                          className="text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400 cursor-pointer"
                        >
                          Cetvelden Seç
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {computedLines.length > 8 && (
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              İlk 8 kalem gösteriliyor. Tüm {computedLines.length} kalemi aşağıdaki beyanname kalem tablosundan düzenleyebilirsiniz.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export function memoryKey(h:DeclarationHeaderData,desc:string,unit:string){
 return JSON.stringify([h.importerTaxNo,h.originCountry,desc.trim().toLocaleLowerCase('tr'),unit.toLowerCase()])
}
export function memoryCode(h:DeclarationHeaderData,desc:string,unit:string,items:TariffItem[]){
 try{const value=JSON.parse(records.getItem('tp24history')||'{}')[memoryKey(h,desc,unit)]
 return value&&items.some(t=>t.rawCode===value)?value:''}catch{return ''}
}
export async function parseSet(targetDocs:DeclarationDocumentFile[],baseHeader:DeclarationHeaderData,items:TariffItem[],progress?:SourceProgress):Promise<ParsedDeclarationTransfer>{
      const payload = await (await import('../utils/localRead')).readLocal(targetDocs,items,progress) as unknown as DeclarationAiExtractResponse;
      const validCategoryIds = new Set(DECLARATION_DOC_CATEGORIES.map((c) => c.id));
      const detectedList = payload.detectedFiles||[];
      const h = payload.header;
      const contentSet = new Set<DeclarationDocCategory>();
      if (Array.isArray(payload.foundDocumentTypes)) {
        for (const ct of payload.foundDocumentTypes) {
          if (validCategoryIds.has(ct)) contentSet.add(ct);
        }
      }
      for (const df of detectedList) {
        if (validCategoryIds.has(df.detectedCategory)) {
          contentSet.add(df.detectedCategory);
        }
      }
      if (h?.invoiceNumber || (Array.isArray(payload.lines) && payload.lines.length > 0)) {
        contentSet.add('invoice');
      }
      if (h?.transportDocNo) contentSet.add('transport');
      if (h?.deliveryOrderNo) contentSet.add('delivery_order');
      if (h?.originDocType && h.originDocType !== 'none' && h.originDocType !== 'unknown') {
        contentSet.add('origin');
      }
      if (Number(h?.declaredPackageCount) > 0 || Number(h?.declaredGrossWeightKg) > 0) {
        contentSet.add('packing_list');
      }
      if (Number(h?.totalFreightAmount) > 0) contentSet.add('freight');
      if (Number(h?.totalInsuranceAmount) > 0) contentSet.add('insurance');
      if (Number(h?.bankTransferAmount) > 0) contentSet.add('bank');

      const validCur =
        h?.currency === 'EUR' || h?.currency === 'GBP' || h?.currency === 'JPY' || h?.currency === 'TRY' ? h.currency : 'USD';
      const validRegime: OriginRegime =
        h?.suggestedOriginRegime === 'tr_origin' ||
        h?.suggestedOriginRegime === 'eu_eur1' ||
        h?.suggestedOriginRegime === 'sta_origin'
          ? h.suggestedOriginRegime
          : 'third_country';
      const validOriginDoc: DeclarationOriginDocType =
        h?.originDocType === 'mense_tr' ||
        h?.originDocType === 'eur1' ||
        h?.originDocType === 'atr' ||
        h?.originDocType === 'mense_third' ||
        h?.originDocType === 'none'
          ? h.originDocType
          : 'unknown';
      const validMode: DeclarationTransportMode =
        h?.transportMode === 'sea' || h?.transportMode === 'air' || h?.transportMode === 'land'
          ? h.transportMode
          : 'sea';

      const sc = payload.sourceComparison;
      const docSourceMetrics = sc
        ? Object.fromEntries(Object.entries(sc).filter(([, value]) =>
            typeof value === 'number' && Number.isFinite(value) && value >= 0))
        : undefined;

      const documentFacts = Array.isArray(payload.documentFacts) ? payload.documentFacts.slice(0,200).flatMap((fact) => {
        if (!fact || !['invoice','packing_list','transport','origin'].includes(fact.kind) ||
            typeof fact.file !== 'string' || !Number.isSafeInteger(fact.page) || fact.page < 1) return [];
        const numbers = Object.fromEntries(Object.entries(fact).filter(([key,value]) =>
          ['quantity','weight','packages'].includes(key) && typeof value === 'number' && Number.isFinite(value) && value >= 0));
        const strings = Object.fromEntries(Object.entries(fact).filter(([key,value]) =>
          ['row','sku','unit','currency','origin','hs'].includes(key) && typeof value === 'string').map(([key,value])=>[key,String(value).slice(0,100)]));
        return [{...numbers,...strings,id:crypto.randomUUID(),kind:fact.kind,file:fact.file.slice(0,160),page:fact.page,
          row:typeof fact.row==='string'?fact.row.slice(0,50):'',sku:typeof fact.sku==='string'?fact.sku.slice(0,80):'',
          uncertain:fact.uncertain===true||!targetDocs.some((doc)=>doc.name===fact.file)}];
      }) : [];
      const nextHeader: DeclarationHeaderData = {
        ...baseHeader,
        exporterName: h?.exporterName || baseHeader.exporterName,
        exporterCountry: h?.exporterCountry || baseHeader.exporterCountry,
        importerName: h?.importerName || baseHeader.importerName,
        importerTaxNo: h?.importerTaxNo || baseHeader.importerTaxNo,
        invoiceNumber: h?.invoiceNumber || baseHeader.invoiceNumber,
        invoiceDate: h?.invoiceDate || baseHeader.invoiceDate,
        currency: validCur,
        exchangeRate:
          validCur === baseHeader.currency
            ? baseHeader.exchangeRate
            : (validCur === 'TRY' ? 1 : 0),
        exchangeRateSource: validCur === baseHeader.currency ? baseHeader.exchangeRateSource : undefined,
        exchangeRateDate: validCur === baseHeader.currency ? baseHeader.exchangeRateDate : undefined,
        incoterm: (h?.incoterm || baseHeader.incoterm || 'FOB').toUpperCase(),
        transportMode: validMode,
        transportDocNo: h?.transportDocNo || baseHeader.transportDocNo,
        containerOrPlateNo: h?.containerOrPlateNo || baseHeader.containerOrPlateNo,
        deliveryOrderNo: h?.deliveryOrderNo || baseHeader.deliveryOrderNo,
        portOfEntry: h?.portOfEntry || baseHeader.portOfEntry,
        originCountry: h?.originCountry || baseHeader.originCountry,
        originDocType: validOriginDoc,
        paymentMethod: h?.paymentMethod || baseHeader.paymentMethod,
        bankTransferAmount: Number(h?.bankTransferAmount) || 0,
        bankTransferCurrency: h?.bankTransferCurrency || validCur,
        declaredGrossWeightKg: Number(h?.declaredGrossWeightKg) || 0,
        declaredNetWeightKg: Number(h?.declaredNetWeightKg) || 0,
        declaredPackageCount: Number(h?.declaredPackageCount) || 0,
        totalFreightAmount: Number(h?.totalFreightAmount) || 0,
        totalInsuranceAmount: Number(h?.totalInsuranceAmount) || 0,
        originRegime: validRegime,
        docSourceMetrics,
        tradeWorkflow: documentFacts.length ? {...baseHeader.tradeWorkflow,facts:documentFacts} : baseHeader.tradeWorkflow,
      };

      if(progress&&!h?.incoterm)nextHeader.incoterm='';
      if(progress&&!h?.currency){nextHeader.exchangeRate=0;nextHeader.exchangeRateSource=undefined;nextHeader.exchangeRateDate=undefined;}
      if((!progress||h?.currency)&&validCur!=='TRY'&&fx(validCur)>0&&(!nextHeader.declarationRegistrationDate||nextHeader.declarationRegistrationDate===quote().date)){
        nextHeader.exchangeRate=fx(validCur);nextHeader.exchangeRateDate=quote().date;nextHeader.exchangeRateSource=quote().source;nextHeader.exchangeRateChecked=false
      }
      const extractedLines = Array.isArray(payload.lines) ? payload.lines : [];
      const builtLines = extractedLines.slice(0,500).map((ln, idx) =>
        ({...buildDeclarationLine({
          id: `line-${Date.now()}-${idx}`,
          lineNo: idx + 1,
          rawDescription: ln.rawDescription || `Fatura Kalemi #${idx + 1}`,
          hsFromInvoice: ln.hsFromInvoice || '',
          suggestedGtip: (ln.hsFromInvoice?'':memoryCode(nextHeader,ln.rawDescription,ln.unit||'Adet',items))||ln.suggestedGtip || ln.hsFromInvoice || '',
          quantity: Number(ln.quantity) || 0,
          unit: ln.unit || 'Adet',
          totalFob: Number(ln.totalFob) || 0,
          grossWeightKg: Number(ln.grossWeightKg) || 0,
          netWeightKg: Number(ln.netWeightKg) || 0,
          packageCount: Number(ln.packageCount) || 0,
          lineNote: [ln.lineNote,ln.sourcePage ? 'Fatura sayfası '+ln.sourcePage : '',ln.uncertain ? 'OCR alanları teyit edilmeli' : ''].filter(Boolean).join(' · '),
          header: nextHeader,
          items,
        }),productCode:typeof ln.productCode==='string'?ln.productCode.slice(0,80):undefined})
      );

      return ({
        nextHeader,
        builtLines,
        foundContentTypes: Array.from(contentSet),
        summary:
          payload.summary ||
          'Fatura, konşimento ve menşe belgeleri OCR ile ayrıştırılıp DeclarationModule durumuna aktarıldı.',
        observations: Array.isArray(payload.aiAuditObservations)
          ? payload.aiAuditObservations
          : [],
      });
}
