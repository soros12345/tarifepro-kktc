import {batchDuplicate76} from '../utils/customs76'
import {queue62,taxes58} from '../utils/operations63'
import {prepare53} from '../utils/prepare53'
import {Desk28} from './Desk28'
import {template} from '../utils/desk28'
import {BATCH_LIMIT,BATCH_WORKERS,BATCH_DEFAULT_WORKERS,groupBatch25,batchSize25} from '../utils/batch25'
import {records,writeSlot,DuplicateCaseError,entries,readSlot,demo,role,prefix} from '../utils/cloud'
import { measureFor, missingLevyMeasurement } from "../utils/tariffEdition";
import { useState, useEffect, useRef } from "react";
import type {
  DeclarationDocumentFile as Doc,
  DeclarationHeaderData as Head,
  DeclarationLineItem as Line,
  TariffItem,
  ConsistencyCheckRow,
  SourceRow,
} from "../types/tariff";
import {
  parseSet,
  readAndOptimizeDocumentFile,
  inferDocCategoryHint,
  memoryCode,
} from "./DocumentParserPanel";
import {
  createInitialDeclarationHeader,
  recalculateDeclaration,
  buildTaxInputForLine,
} from "../utils/declarationEngine";
type Work = {
  header: Head;
  lines: Line[];
  docs: Doc[];
  name: string;
  summary: string;
};
type Job = { name: string; status: string; work?: Work; caseId?: string; header?: Head; local?: boolean; remote?: boolean; finished?: boolean };
function store(key: string, value?: Work | null): Promise<Work | undefined> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(role==='admin'?'tarifepro-local-24':prefix+"work" , 1);
    open.onupgradeneeded = () => open.result.createObjectStore("work");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction(
          "work",
          value === undefined ? "readonly" : "readwrite",
        ),
        table = tx.objectStore("work");
      const q =
        value === undefined
          ? table.get(key)
          : value
            ? table.put(value, key)
            : table.delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve(typeof q.result === "object" ? q.result : undefined);
      };
      tx.onabort = () => {db.close();reject(tx.error)};
    };
  });
}
const css =
  "rounded-md border border-slate-300 px-3 py-2 hover:bg-blue-100 hover:text-blue-900 disabled:opacity-50";
function slotOf(w:Work){return w.header.caseId||'case-'+crypto.randomUUID()}
async function archiveWork(w:Work){
 const slot=slotOf(w)
 const label=[w.name,w.header.importerName,w.header.invoiceNumber].filter(Boolean).join(' · ')||'Taslak'
 const item={...w,header:{...w.header,caseId:slot}}
 let remote=false
 if(!demo)try{await writeSlot(slot,label,item);remote=true}catch(e){
  if(e instanceof DuplicateCaseError)return {slot:e.slot,item,local:false,remote:true,duplicate:true}
 }
 const local=await store(slot,item).then(()=>true,()=>false)
 return {slot,item,local,remote,duplicate:false}
}

function Viewer({
  doc,
  page,
  hit,
}: {
  doc: Doc;
  page: number;
  hit?: SourceRow;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [err, error] = useState("");
  const [zoom, setZoom] = useState(100);
  const [angle, rotate] = useState(0);
  useEffect(() => {
    let live = true;
    error("");
    async function draw() {
      const c = document.createElement("canvas"),
        ctx = c.getContext("2d")!;
      if (doc.mimeType === "application/pdf") {
        const pdf = await import("pdfjs-dist");
        pdf.GlobalWorkerOptions.workerSrc = "/pdf.js";
        const file = await pdf.getDocument({
          data: Uint8Array.from(atob(doc.base64Data), (x) => x.charCodeAt(0)),
          isEvalSupported: false,
        }).promise;
        try {
          const p = await file.getPage(page),
            viewport = p.getViewport({ scale: 1.7 });
          c.width = viewport.width;
          c.height = viewport.height;
          await p.render({ canvasContext: ctx, viewport }).promise;
        } finally {
          await file.destroy();
        }
      } else {
        const im = new Image();
        im.src = "data:" + doc.mimeType + ";base64," + doc.base64Data;
        await im.decode();
        c.width = im.width;
        c.height = im.height;
        ctx.drawImage(im, 0, 0);
      }
      if (!live || !ref.current) return;
      if (hit) {
        ctx.fillStyle = "#facc1566";
        ctx.fillRect(
          c.width * hit.x,
          c.height * hit.y,
          c.width * hit.w,
          c.height * hit.h,
        );
      }
      const out = ref.current;
      out.width = angle % 180 ? c.height : c.width;
      out.height = angle % 180 ? c.width : c.height;
      const g = out.getContext("2d")!;
      g.translate(out.width / 2, out.height / 2);
      g.rotate((angle * Math.PI) / 180);
      g.drawImage(c, -c.width / 2, -c.height / 2);
    }
    draw().catch(() => live && error("Önizleme açılamadı."));
    return () => {
      live = false;
    };
  }, [doc, page, hit, angle]);
  return (
    <>
      <div className="my-2 flex gap-3">
        <button onClick={() => setZoom(zoom >= 250 ? 100 : zoom + 50)}>
          Büyüt · %{zoom}
        </button>
        <button onClick={() => rotate((angle + 90) % 360)}>90° döndür</button>
      </div>
      <div className="max-h-[58vh] overflow-auto bg-slate-200">
        {err}
        <canvas ref={ref} style={{ width: zoom + "%", maxWidth: "none" }} />
      </div>
    </>
  );
}
export function ReviewDesk({
  work,plan,
  items,
  computed,
  checks,
  restore,
  edit,
  editLine,
}: {
  work: Work; plan?:Parameters<typeof recalculateDeclaration>[2];
  items: TariffItem[];
  computed: Line[];
  checks: ConsistencyCheckRow[];
  restore: (w: Work) => void;
  edit: (patch: Partial<Head>) => void;
  editLine: (id: string, p: Partial<Line>) => void;
}) {
  const { docs, header: h, lines } = work;
  const [concurrency,setConcurrency]=useState<number>(BATCH_DEFAULT_WORKERS);
  const batchRunning=useRef(false);
  const [jobs, setJobs] = useState<Job[]>([]),
    [busy, run] = useState(false),
    [message, msg] = useState(""),
    [saved, save] = useState(""),
    [prior, remember] = useState<Work>();
  const [index, select] = useState(0),
    [page, go] = useState(1),
    [hit, mark] = useState<SourceRow>(),
    [tip, note] = useState("");
  const doc = docs[index] || docs[0];
  const [local,setLocal]=useState<string[]>([])
  const [tick,bump]=useState(0)
  useEffect(()=>{
   function refresh(){bump(n=>n+1)}
   window.addEventListener('tp-sync',refresh)
   return()=>window.removeEventListener('tp-sync',refresh)
  },[])
  useEffect(()=>{
   const req=indexedDB.open(role==='admin'?'tarifepro-local-24':prefix+'work',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('work')
   req.onsuccess=()=>{const db=req.result;const q=db.transaction('work').objectStore('work').getAllKeys()
   q.onsuccess=()=>{setLocal(q.result.map(String).filter(k=>k.startsWith('case-')));db.close()}}
  },[tick,saved,busy])
  const latest = useRef(work);
  latest.current = work;
  const empty =
    !docs.length && !lines.length && !h.invoiceNumber && !h.importerName;
  useEffect(() => {
    store("recent")
      .then(remember)
      .catch(() => save("Yerel kayıt açılamadı"));
  }, []);
  useEffect(() => {
    if (empty||role==='reader') return;
    const write = () =>
      store("recent", latest.current)
        .then(() =>
          save("Cihaza kaydedildi · " + new Date().toLocaleTimeString("tr-TR")),
        )
        .catch(() => save("Kaydedilemedi. Cihaz alanını kontrol edin."));
    const timer = setTimeout(() => {
      void write();
      const current=latest.current
      void archiveWork(current).then(a=>{
        if(a.duplicate){save('Mükerrer beyan engellendi. Mevcut kaydı arşivden açın.');return}
        if(demo?!a.local:!a.remote)save('Merkezi kayıt doğrulanmadı. Yerel arşivi kontrol edin.')
        if(current.name)setJobs(prev=>prev.map(j=>j.caseId===current.header.caseId?{
          ...j,caseId:a.slot,header:a.item.header,local:a.local,remote:a.remote,
          work:a.local||a.remote?undefined:a.item,status:current.lines.length+' kalem · Düzenlendi'+(!demo&&!a.remote?' · Merkezde doğrulanmadı':'')
        }:j))
      }).catch(()=>save('Merkezi kayıt doğrulanmadı. Yerel arşivi kontrol edin.'))

    }, 450);
    window.addEventListener("pagehide", write);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", write);
    };
  }, [docs, lines, h, empty]);
  useEffect(() => {
    compare(0);flip(1);select(0);
    go(1);
    mark(undefined);
    note("");
  }, [docs]);
  function load(w: Work) {
    if (!empty && !confirm("Açık taslağın yerine bu kayıt açılsın mı?")) return;
    restore({...w,header:{...w.header,caseId:slotOf(w)}});
    remember(undefined);
  }
  async function openJob(j:Job){
    if(j.work){load(j.work);return}
    if(!j.caseId)return
    try{
      let item:Work|undefined
      if(j.local)try{item=await store(j.caseId)}catch{}
      if(!item&&j.remote)item=await readSlot(j.caseId)
      if(!item)throw Error()
      load(item)
    }catch{msg(j.name+' · Taslak arşivden açılamadı. Merkezi ve yerel kayıtları kontrol edin.')}
  }
  async function batch(files: File[]) {
    if(batchRunning.current)return
    if(jobs.some(j=>j.work&&!j.local&&!j.remote)){msg("Arşivlenemeyen taslak var. Önce taslağı açıp kaydedin; yeni kuyruk başlatılmadı.");return}
    let list:[string,File[]][]
    try{list=groupBatch25(files)}catch(e){msg((e as Error).message);return}
    batchRunning.current=true
    setJobs(list.map(([name]) => ({ name, status: "Sırada" })))
    run(true);msg("")
    try{
    const errors=await queue62(list,concurrency,async ([name, files], i) => {
        const update = (status: string, result?:Awaited<ReturnType<typeof archiveWork>>) =>
          setJobs(old=>old.map((j,n)=>n===i?result?{
            name,status,caseId:result.slot,header:result.item.header,local:result.local,remote:result.remote,
            finished:true,work:result.local||result.remote?undefined:result.item
          }:{name,status,finished:status.startsWith('Hata')}:j));
        const ds:Doc[]=[];try {
          batchSize25(files);
          ds.length=0;
          files.sort((a, b) =>
            a.name.localeCompare(b.name, "tr", { numeric: true }),
          );
          for (const f of files) {
            update("Yükleniyor " + (ds.length + 1) + "/" + files.length);
            const cat = inferDocCategoryHint(f.name);
            ds.push({
              id: crypto.randomUUID(),
              name: f.name,
              category: cat || "invoice",
              categoryUnconfirmed: !cat,
              ...(await readAndOptimizeDocumentFile(
                f,
                f.type as Doc["mimeType"],
              )),
            });
          }
          update("Okunuyor");
          const prepared=await prepare53(ds,createInitialDeclarationHeader(),(d,h,p)=>parseSet(d,h,items,p),()=>true,step=>update(step));
          const t=prepared.transfer;
          const w = {
            docs: prepared.docs,
            lines: t.builtLines,
            header: t.nextHeader,
            summary: t.summary,
            name,
          };
          const result = recalculateDeclaration(w.header, w.lines);
          const differences=taxes58(w.header,result.lines).filter(t=>t.state==='Fark').length;
          const absent = [
            "invoice",
            "packing_list",
            "transport",
            "origin",
          ].filter((k) => !w.docs.some((d) => !d.categoryUnconfirmed && d.category === k));
          const resultArchive=await archiveWork(w)
          if(resultArchive.duplicate){update('Mükerrer · Yeni beyan engellendi',resultArchive);return}
          const archive=resultArchive.remote?' · Arşivlendi':resultArchive.local?(demo?' · Örnek':' · Yerel arşiv · Merkezde doğrulanmadı'):' · Kayıt başarısız · Taslağı açık tutun'
          update(
            result.lines.length +
              " kalem · " +
              (absent.length ? absent.length + " eksik belge" : "İncele") + (differences?" · Vergi farkı: "+differences:"") +
              (w.header.exchangeRate &&
              result.lines.length &&
              result.lines.every((l) => l.gtip)
                ? " · " + result.totals.totalTaxesTry + " ₺ ön hesap"
                : "")+archive,
            resultArchive,
          );
        } catch (e) {
          const error=(e as Error).message
          const failed={header:createInitialDeclarationHeader(),docs:ds,name,lines:[],summary:'Okuma hatası · '+error}
          const failedArchive=ds.length?await archiveWork(failed):undefined
          update(failedArchive?.duplicate?"Mükerrer · Yeni beyan engellendi":"Hata · " + error,failedArchive);
        }
      });
    if(errors.length)msg(errors.length+" görev tamamlanamadı. Hatalı kayıtları yeniden deneyin.");
    }finally{batchRunning.current=false;run(false)}
  }
  function locate(value: string, kind: string, source = "") {
    const query = value.toLowerCase().trim();
    const matches = docs.flatMap((d, i) =>
      d.category === kind && (!source || source === d.name)
        ? (d.rows || [])
            .filter((r) => query && r.text.toLowerCase().includes(query))
            .map((r) => ({ i, r }))
        : [],
    );
    const a = matches[0];
    compare(0); flip(1);
    select(
      a?.i ??
        Math.max(
          0,
          docs.findIndex((d) => d.category === kind),
        ),
    );
    go(a?.r.page || 1);
    mark(a?.r);
    note(
      a
        ? (matches.length > 1 ? "İlk metin eşleşmesi · " : "") + a.r.text
        : "Tam eşleşme bulunamadı. Belgeyi kontrol edin.",
    );
  }
  let knownFirm=''
  try{const v=JSON.parse(records.getItem('tp28companies')||'{}')[h.importerTaxNo?.trim()];if(typeof v==='string')knownFirm=v}catch{}
  const [second,compare]=useState(0)
  const [secondPage,flip]=useState(1)
  const other=docs.filter(d=>d!==doc)
  const right=other[second]||other[0]
  const fields = [
    ["invoiceNumber", "Fatura no", "invoice"],
    ["importerName", "Alıcı", "invoice"],
    ["originCountry", "Menşe", "origin"],
    ["transportDocNo", "Konşimento", "transport"],
    ["declaredGrossWeightKg", "Brüt kg", "packing_list"],
    ["declaredNetWeightKg", "Net kg", "packing_list"],
    ["declaredPackageCount", "Kap", "packing_list"],
  ] as const;
  return (
    <section id="batch25" className="no-print rounded-xl border border-slate-300 p-4 text-sm">
    {knownFirm&&knownFirm!==h.importerName&&<button className={css} disabled={role==='reader'} onClick={()=>edit({importerName:knownFirm})}>Vergi numarasına göre onaylı adı kullan · {knownFirm}</button>}
    <Desk28 key={h.caseId} h={h} lines={computed} docs={docs} items={items} plan={plan} locate={(q,k,s)=>{locate(q,k,s);document.getElementById('source28')?.scrollIntoView({block:'center'})}}/>
    <details className="mb-3 rounded-lg border p-3"><summary className="cursor-pointer font-semibold">Beyan arşivi · {entries.filter(e=>e.slot.startsWith('case-')).length} merkezi / {local.length} yerel</summary>
    <p>Arşivden açılan kayıtlar yeniden kontrol edilir. “Yerel kaydı sil” yalnız son çalışma kopyasını temizler.</p>
    <div className="max-h-56 overflow-y-auto">{entries.filter(e=>e.slot.startsWith('case-')).map(e=><div className="flex flex-wrap items-center justify-between border-b" key={e.slot}><button className="block py-2 text-left underline" onClick={async()=>{try{load(await readSlot(e.slot))}catch{msg('Arşiv kaydı alınamadı')}}}>{e.label} · {new Date(e.changed).toLocaleString('tr-TR')}</button><button className={css} disabled={role==='reader'} onClick={async()=>{try{const old:Work=await readSlot(e.slot);load(template(old.header,old.lines,items))}catch{msg('Şablon alınamadı')}}}>Firma ve ürünleri yeni taslağa kopyala</button></div>)}
    {local.map(k=><button key={k} className="block py-1 text-left underline" onClick={async()=>{const v=await store(k);if(v)load({...v,header:{...v.header,caseId:k}})}}>Yerel kopyayı aç · {k.slice(5,13)}</button>)}</div></details>
      <div className="flex flex-wrap items-center gap-3">
        <strong>Toplu beyan kuyruğu · {BATCH_LIMIT} sevkiyat</strong><label> Eşzamanlı çalışan <select className={css} value={concurrency} disabled={busy} onChange={e=>setConcurrency(+e.target.value)}>{BATCH_WORKERS.map(n=><option key={n}>{n}</option>)}</select></label>
        <label className={css}>Sevkiyat koduyla eşleştir<input className="sr-only" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={busy||(!demo&&role!=='admin'&&role!=='editor')} onChange={e=>{void batch(Array.from(e.target.files||[]));e.target.value=''}}/></label>
        <small>Aynı sevkiyat için 01__fatura.pdf, 01__çeki.pdf gibi aynı ön eki kullanın veya her sevkiyatı ayrı alt klasöre koyun. Uyumlu faturalar birlikte okunur.</small>
        <label className={css}>
          Klasör seç · 1–{BATCH_LIMIT} beyan
          <input
            className="sr-only"
            type="file"
            multiple
            {...{ webkitdirectory: "" }}
            disabled={busy||(!demo&&role!=='admin'&&role!=='editor')}
            onChange={(e) => {
              void batch(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
        </label>
        <span role="status">{message || saved}</span>
        {prior && (
          <button className={css} onClick={() => load(prior)}>
            Son taslağı geri yükle · {prior.header.invoiceNumber || prior.name}
          </button>
        )}
        {(prior || saved) && (
          <button
            className={css}
            onClick={async () => {
              await store("recent", null);
              remember(undefined);
              save("Kayıt silindi");
            }}
          >
            Yerel kaydı sil
          </button>
        )}
      </div>
      <p className="my-2 text-xs">
        Bir yüklemede en fazla {BATCH_LIMIT} sevkiyat; her sevkiyat için 17 MB. En fazla 3 iş paralel yürütülür. Tarayıcı sekmesini işlem bitene kadar açık tutun. Açılan taslak belgeleriyle
        birlikte bu tarayıcıya kaydedilir. Başarıyla ayrıştırılan klasörler ayrı arşivlenir. Hatalı klasörleri düzeltip yeniden yükleyin.
      </p>
      {jobs.length>0&&<p role="status" className="rounded-lg bg-teal-50 p-3 text-teal-900">{jobs.length} sevkiyat · {jobs.filter(j=>j.finished&&!j.status.startsWith("Hata")&&!j.status.startsWith("Mükerrer")).length} işlendi · {jobs.filter(j=>j.status.startsWith("Mükerrer")).length} mükerrer engellendi · {jobs.filter(j=>j.status.startsWith("Hata")).length} hata · {jobs.filter(j=>!j.finished&&!j.status.startsWith("Hata")&&!j.status.startsWith("Mükerrer")).length} bekleyen veya işleniyor</p>}
      {batchDuplicate76(jobs.map(j=>({name:j.name,work:j.header?{header:j.header}:j.work}))).map((names,i)=><p key={i} className="rounded-lg border border-amber-500 p-2">V76 · Aynı firma/satıcı/fatura adayı: {names.join(" · ")}. Ayrı sevkiyat olup olmadığını doğrulayın; otomatik birleştirilmedi.</p>)}
      {jobs.map((j) => (
        <div
          key={j.name}
          className="flex flex-wrap items-center justify-between border-t py-2"
        >
          <strong>{j.name}</strong>
          {j.status}
          {(j.work||j.caseId) && (
            <button className={css} onClick={() => void openJob(j)}>
              {j.status.startsWith("Mükerrer")?"Mevcut beyanı aç":"Taslağı aç"}
            </button>
          )}
        </div>
      ))}
      {doc && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="min-w-0">
            <select
              className="max-w-full rounded border p-2"
              value={index}
              onChange={(e) => {
                select(+e.target.value);compare(0);flip(1);
                go(1);
                mark(undefined);
                note("");
              }}
            >
              {docs.map((d, i) => (
                <option key={d.id} value={i}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              className="m-1 border p-2"
              value={page}
              onChange={(e) => {
                go(+e.target.value);
                mark(undefined);
                note("");
              }}
            >
              {Array.from(
                { length: Math.max(1, ...(doc.rows || []).map((r) => r.page)) },
                (_, n) => (
                  <option key={n} value={n + 1}>
                    Sayfa {n + 1}
                  </option>
                ),
              )}
            </select>
            <div id="source28"/><Viewer doc={doc} page={page} hit={hit} />
            <p className="break-words">{tip}</p>
          </div>
          <div>
            {right&&<details><summary className="cursor-pointer font-bold">İkinci belgeyi yan yana aç</summary>
            <select className="max-w-full rounded border p-2" aria-label="İkinci belge" value={other.indexOf(right)} onChange={e=>{compare(+e.target.value);flip(1)}}>{other.map((d,i)=><option key={d.id} value={i}>{d.name}</option>)}</select>
            <label> Sayfa <input className="w-16 border" type="number" min={1} value={secondPage} onChange={e=>flip(Math.max(1,Math.floor(+e.target.value)))}/></label>
            <Viewer key={right.id+secondPage} doc={right} page={secondPage}/></details>}
            <strong>Belge ile karşılaştır</strong>
            <p className="my-2 text-xs">
              Kaynağı görmek için alan adına veya ürün satırına dokunun.
            </p>
            {fields.map(([k, label, kind]) => (
              <div className="mb-1 grid grid-cols-3 items-center gap-2" key={k}>
                <button
                  className="text-left text-blue-600 underline"
                  onClick={() => locate(String(h[k]).split(" / ")[0], kind)}
                >
                  {label}
                </button>
                <input
                  aria-label={label}
                  className="col-span-2 min-w-0 rounded border p-2"
                  value={h[k]}
                  type={typeof h[k] === "number" ? "number" : "text"}
                  onChange={(e) =>
                    edit({
                      [k]:
                        typeof h[k] === "number"
                          ? +e.target.value
                          : e.target.value,
                    })
                  }
                />
              </div>
            ))}
            {docs
              .filter((d) => d.category === "invoice")
              .map((d) => (
                <button
                  className="mr-2 underline"
                  key={d.id}
                  onClick={() => {
                    select(docs.indexOf(d));
                    go(1);
                    mark(undefined);
                    note("");
                  }}
                >
                  {d.name}
                </button>
              ))}
            <div className="max-h-64 overflow-auto">
              {computed.map((l) => (
                <div className="my-2 border-t pt-2" key={l.id}>
                  <button
                    className="text-left text-blue-600 underline"
                    onClick={() =>
                      locate(
                        l.rawDescription,
                        "invoice",
                        l.lineNote?.split(" · ")[0] || "",
                      )
                    }
                  >
                    {l.lineNo}. {l.rawDescription} · {l.gtip || "GTİP eksik"}
                  </button>
                  <p>{l.lineNote}</p>
                  {memoryCode(h, l.rawDescription, l.unit, items) && (
                    <p>
                      Onay geçmişi ·{" "}
                      {memoryCode(h, l.rawDescription, l.unit, items)} — yeniden
                      doğrulayın
                    </p>
                  )}
                  <label>
                    Miktar{" "}
                    <input
                      className="w-24 border p-1"
                      type="number"
                      value={l.quantity}
                      onChange={(e) =>
                        editLine(l.id, { quantity: +e.target.value })
                      }
                    />
                  </label>{" "}
                  <label>
                    Bedel{" "}
                    <input
                      className="w-28 border p-1"
                      type="number"
                      value={l.totalFob}
                      onChange={(e) =>
                        editLine(l.id, { totalFob: +e.target.value })
                      }
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {(docs.length > 0 || lines.length > 0) && (
        <>
          <details open className="mt-3">
            <summary className="cursor-pointer font-semibold">
              Çapraz belge kontrolü
            </summary>
            <div className="overflow-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr>
                    {["Alan", "Fatura", "Çeki", "Konşimento", "Fark"].map(
                      (x) => (
                        <th className="p-2" key={x}>
                          {x}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {checks.map((r) => (
                    <tr
                      key={r.id}
                      className={
                        r.status === "kritik"
                          ? "bg-red-100 text-red-900"
                          : "border-t"
                      }
                    >
                      {[
                        r.metricLabel,
                        r.invoiceValue,
                        r.packingListValue,
                        r.billOfLadingValue,
                        r.deltaSummary || r.status,
                      ].map((x, i) => (
                        <td className="p-2" key={i}>
                          {x || "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold">
              Vergiler nasıl hesaplandı? · TL
            </summary>
            {computed.map((l) => {
              const c = l.calcResult,
                t = buildTaxInputForLine(h, l);
              function formula(
                name: string,
                base: number,
                rate: number,
                result: number,
              ) {
                const k = name
                  .toLowerCase()
                  .replaceAll("̇", "")
                  .replaceAll("ı", "i") as
                  | "gv"
                  | "fif"
                  | "gtsf"
                  | "bandrol"
                  | "rihtim"
                  | "stopaj"
                  | "kdv";
                if (t.planTax?.[k] !== undefined)
                  return "Tarife planı · kalem hesap izine bakın";
                const rule = t.levyRules?.find((r) => r.tax === k);
                if (
                  rule &&
                  !missingLevyMeasurement(rule, t) &&
                  measureFor(rule, t) >= rule.threshold
                ) {
                  const m = measureFor(rule, t);
                  if (
                    Math.abs(
                      result -
                        Math.max(
                          rule.minimum,
                          (base * rule.percent) / 100 + rule.fixed * m,
                        ),
                    ) < 0.011
                  )
                    return (
                      "maks(" +
                      rule.minimum +
                      ", " +
                      base.toFixed(2) +
                      " × %" +
                      rule.percent +
                      " + " +
                      rule.fixed +
                      " × " +
                      m +
                      ")"
                    );
                }
                const fixed = k === "fif" ? c.appliedFifPerUnitTry : 0;
                return Math.abs(
                  (base * rate) / 100 + fixed * l.quantity - result,
                ) < 0.011
                  ? base.toFixed(2) +
                      " × %" +
                      rate +
                      (fixed ? " + " + fixed + " × " + l.quantity : "")
                  : "Özel hesap · kalem ayrıntısını inceleyin";
              }
              return (
                <div key={l.id} className="my-2 border-t py-2">
                  <strong>
                    {l.lineNo}. {l.rawDescription} · CIF {c.cifTry}
                  </strong>
                  {(
                    [
                      ["GV", c.cifTry, t.gvRate, c.gvTry],
                      ["FİF", c.cifTry, c.appliedFifRate, c.fifTry],
                      ["GTSF", c.cifTry + c.gvTry, t.gtsfRate, c.gtsfTry],
                      ["Bandrol", c.cifTry, t.bandrolRate, c.bandrolTry],
                      ["Rıhtım", c.cifTry, t.rihtimRate, c.rihtimTry],
                      ["Stopaj", c.cifTry, c.appliedStopajRate, c.stopajTry],
                      ["KDV", c.kdvBaseTry, c.appliedKdvRate, c.kdvTry],
                    ] as const
                  ).map(([name, base, rate, result]) => (
                    <p key={name}>
                      {name} · {formula(name, base, rate, result)} = {result} ₺
                    </p>
                  ))}
                  <p>
                    KDV matrahı = CIF + GV + FİF + GTSF + bandrol + rıhtım + iç
                    giderler = {c.kdvBaseTry}
                  </p>
                  <strong>
                    Damga {c.stampDutyTry} dahil toplam {c.totalTaxesTry} ₺
                  </strong>
                </div>
              );
            })}
          </details>
        </>
      )}
    </section>
  );
}
