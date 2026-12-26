import type { DeclarationDocumentFile, TariffItem } from "../types/tariff";
import {num} from './check27'
import {rows55} from './operations63'
const field = (s: string, r: RegExp) => s.match(r)?.[1]?.trim() || "";
const gross = (s: string) =>
  num(
    field(
      s,
      /(?:gross(?: weight)?|br[üu]t(?: a[ğg][ıi]rl[ıi]k)?)\s*[:=]?\s*([\d.,]+)/i,
    ),
  );
const net = (s: string) =>
  num(field(s, /net(?: weight| a[ğg][ıi]rl[ıi]k)?\s*[:=]?\s*([\d.,]+)/i));
const packs = (s: string) =>
  num(field(s, /(?:packages|cartons|koli|kap)(?: sayısı)?\s*[:=]?\s*(\d+)/i));
export async function readLocal(
  docs: DeclarationDocumentFile[],
  items: TariffItem[],
  progress?: (done:number,total:number)=>void,
) {
  let worker: any;
  let rows: NonNullable<DeclarationDocumentFile["rows"]> = [];
  const originals: { doc: DeclarationDocumentFile; text: string }[] = [];
  async function scan(image: any, page = 1) {
    if (!worker)
      worker = await (
        await import("tesseract.js")
      ).createWorker(["eng", "tur"], 1, {
        workerPath: location.origin + "/ocr.js",
        corePath: location.origin + "/core.js",
        langPath: location.origin,
        workerBlobURL: false,
      });
    const result = (
      await worker.recognize(image, {}, { text: true, blocks: true })
    ).data;
    const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
    if(!width||!height)throw Error("Belge görüntü boyutu okunamadı");
    for (const block of result.blocks || [])
      for (const para of block.paragraphs)
        for (const l of para.lines) {
          const { x0, y0, x1, y1 } = l.bbox;
          rows.push({
            page,
            text: l.text.trim(),
            x: x0 / width,
            y: y0 / height,
            w: (x1 - x0) / width,
            h: (y1 - y0) / height,
          });
        }
    return result.text;
  }
  const texts: Record<string, string> = {};
  try {
    for (const d of docs) {
      let text = "";
      rows = [];
      if (d.mimeType === "application/pdf") {
        const pdf = await import("pdfjs-dist");
        pdf.GlobalWorkerOptions.workerSrc = "/pdf.js";
        const file = await pdf.getDocument({
          data: Uint8Array.from(atob(d.base64Data), (c) => c.charCodeAt(0)),
          isEvalSupported: false,
        }).promise;
        try {
          for (let n = 1; n <= file.numPages; n++) {
            const page = await file.getPage(n);
            const v = page.getViewport({ scale: 1 });
            let part = "";
            for (const t of (await page.getTextContent()).items)
              if ("str" in t) {
                const [x, y] = v.convertToViewportPoint(
                  t.transform[4],
                  t.transform[5],
                );
                if (t.str.trim())
                  rows.push({
                    page: n,
                    text: t.str.trim(),
                    x: x / v.width,
                    y: (y - t.height) / v.height,
                    w: t.width / v.width,
                    h: (t.height * 1.25) / v.height,
                  });
                part += t.str + (t.hasEOL ? "\n" : " ");
              }
            if (part.trim().length < 15) {
              const c = document.createElement("canvas"),
                viewport = page.getViewport({ scale: Math.min(2,Math.sqrt(16000000/(v.width*v.height))) });
              c.width = viewport.width;
              c.height = viewport.height;
              await page.render({
                canvasContext: c.getContext("2d")!,
                viewport,
              }).promise;
              rows=rows.filter(r=>r.page!==n);
              part = await scan(c, n);
            }
            text += part + "\n";
          }
        } finally {
          await file.destroy();
        }
      } else if(d.mimeType.startsWith("image/")) {
        const im = new Image();
        im.src = "data:" + d.mimeType + ";base64," + d.base64Data;
        await im.decode();
        text = await scan(im);
      } else {throw Error(d.name+" yerel OCR için desteklenmiyor. PDF veya resim olarak yükleyin.");}
      if (!text.trim())
        throw Error(d.name + " okunamadı. Daha net bir kopya yükleyin.");
      d.rows = rows;
      if (!d.explicitCategory) {
        const top = text.slice(0, 650).toLowerCase().replaceAll("\u0307", "");
        const kind =
          /^(?:certificate of origin|menşe (şahadetnamesi|belgesi))/m.test(top) ||
          (/country of origin\s*:/.test(top) && !/commercial invoice|invoice no|packing list|bill of lading|fatura|konşimento|çeki listesi/.test(top))
            ? "origin"
            : /bill of lading|konşimento|b\/l no/.test(top)
              ? "transport"
              : /packing list|çeki listesi/.test(top)
                ? "packing_list"
                : /invoice|fatura/.test(top)
                  ? "invoice"
                  : gross(text) && net(text) && packs(text)
                    ? "packing_list"
                    : null;
        if (kind) {
          d.category = kind;
          d.categoryUnconfirmed = false;
        }
      }
      originals.push({ doc: d, text });
      if (d.categoryUnconfirmed)
        throw Error(d.name + " için belge türünü seçin.");
      texts[d.category] = (texts[d.category] || "") + text + "\n";
      progress?.(originals.length,docs.length);
    }
  } finally {
    await worker?.terminate();
  }
  const {
    invoice: i = "",
    packing_list: p = "",
    transport: b = "",
    origin: o = "",
  } = texts;
  const date = field(
    i,
    /(?:date|tarih[i]?)\s*[:#]?\s*(\d{1,4}[-./]\d{1,2}[-./]\d{2,4})/i,
  ).split(/[-./]/);
  if (date[0].length !== 4) date.reverse();
  const bills = originals.filter((x) => x.doc.category === "invoice");
  const ids = bills.map(({ text }) =>
    field(
      text,
      /(?:invoice|fatura)\s*(?:number|no\.?|#|numarası)\s*[:#]?\s*([\w./-]+)/i,
    ),
  );
  const currencies = bills.map(({ text }) =>
    field(text, /\b(USD|EUR|GBP|TRY|JPY)\b/i).toUpperCase(),
  );
  const buyers = bills.map(({ text }) =>
    field(text, /(?:tax id|vkn|vergi no)\s*:\s*([\w-]+)/i),
  );
  const names = bills.map(({ text }) =>
    field(
      text,
      /(?:importer|buyer|bill to|ithalatçı|alıcı)\s*:\s*([^\n]+)/i,
    ).toLowerCase(),
  );
  const sellers = bills.map(({ text }) =>
    field(text, /(?:exporter|seller|ihracatçı)\s*:\s*([^\n]+)/i).toLowerCase(),
  );
  const terms = bills.map(({ text }) =>
    field(text, /\b(CIF|FOB|CFR|EXW|FCA|CPT|CIP|DAP|DDP|DPU)\b/i).toUpperCase(),
  );
  if (bills.length > 1) {
    if (ids.some((x) => !x) || new Set(ids).size !== ids.length)
      throw Error("Fatura numaraları eksik veya tekrarlı. Belgeleri ayırın.");
    if (
      currencies.some(c=>!c) || sellers.some(x=>!x) || names.some((x,i)=>!x&&!buyers[i]) || terms.some(x=>!x) ||
      [
        currencies,
        names.filter(Boolean),
        sellers.filter(Boolean),
        buyers.filter(Boolean),
        terms.filter(Boolean),
      ].some((a) => new Set(a).size > 1)
    )
      throw Error(
        "Fatura dövizi, satıcı, alıcı veya teslim şekli eksik ya da uyuşmuyor. Ayrı taslak oluşturun veya belgeleri doğrulayın.",
      );
  }
  const sum = (r: RegExp) =>
    bills.reduce((a, x) => a + num(field(x.text, r)), 0);
  const lines: Array<{lineNote:string, rawDescription:string, hsFromInvoice:string, suggestedGtip?:string, quantity:number, unit:string, totalFob:number, uncertain:boolean,sourcePage?:number}> = [];
  for (const [index, bill] of bills.entries())
    for (const {text:row,page} of (bill.doc.rows?.length?rows55(bill.doc.rows):bill.text.split("\n").map(text=>({text,page:undefined})))) {
      const m = row.replace(/[;|\t\u00a0\u202f]+/g,' ').replace(/(?:USD|EUR|GBP|TRY|JPY)\s*(?=[0-9])/gi,' ').replace(/([0-9]) +[x×] +(?=[0-9])/g,'$1 ')
        .trim()
        .match(
          /^(.*?)\s+([\d.,]+)\s*([a-zA-ZğüşıöçĞÜŞİÖÇ²³]+)?\s+(?:([\d.,]+)\s+)?(?:USD|EUR|TRY|GBP|JPY)?\s*([\d.,]+)(?:\s*(?:USD|EUR|TRY|GBP|JPY))?$/i,
        );
      if (
        !m ||
        /^(total|toplam|subtotal|vat|freight|insurance|kdv|net |gross |invoice|fatura|date|tarih|discount|iskonto|page|sayfa|bank|tax|vergi|currency|döviz|balance|amount due|payment|ödeme|packing|packages|cartons|koli|kap )/i.test(
          m[1],
        )
      )
        continue;
      const hs = field(m[1], /\b(\d{4}(?:\.?\d{2}){1,4})\b/);
      const rawDescription = m[1]
        .replace(hs, "")
        .replace(/^\d+[.)]?\s+/, "")
        .trim();
      if (!/[a-zA-Zçğışöü]/i.test(rawDescription)) continue;
      const words = rawDescription
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length >= 4);
      const candidate = hs
        ? undefined
        : items.find(
            (t) =>
              words.length &&
              words.every((w) => t.description.toLowerCase().includes(w)),
          );
      const u=(m[3]||'').toLocaleLowerCase('tr').replaceAll('ı','i')
      const known=/^(pcs?|adet|kg|units?|pieces?|sets?|box(es)?|ctns?|cartons?|kutu|koli|paket|packs?|pair(s)?|çift|lt|litre|l|m|m²|m³|metre|ton|g|gr|tane|takim|rolls?|bags?|şişe|sise)$/.test(u)
      const mismatch=m[4]&&Math.abs(num(m[2])*num(m[4])-num(m[5]))>0.011
      const uncertain=[m[2],m[4],m[5]].some(v=>v&&num(v)===0&&/[1-9]/.test(v))
      const reason=[!known?'Birim belirsiz':null,mismatch?'Miktar × fiyat tutarsız':null,uncertain?'Ondalık ayırıcı belirsiz':null].filter(Boolean).join(' · ')
      lines.push({
        lineNote: bill.doc.name + " · " + ids[index]+(reason?" · Kontrol: "+reason+" · "+row:""),
        rawDescription,
        sourcePage:page,
        hsFromInvoice: hs,
        suggestedGtip: candidate?.rawCode,
        quantity: reason?0:num(m[2]),
        unit: m[3] || "Adet",
        totalFob: uncertain?0:num(m[5]),
        uncertain: true,
      });
    }
  if (
    bills.length > 1 &&
    bills.some(
      (b, j) => !lines.some((l) => l.lineNote.startsWith(b.doc.name + " · " + ids[j])),
    )
  )
    throw Error(
      "Bir faturada ürün satırı bulunamadı. Faturaları ayrı inceleyin.",
    );
  if (lines.length > 500)
    throw Error("500 kalem sınırı aşıldı. Dosyaları ayırın.");
  if (lines.length === 1)
    Object.assign(lines[0], {
      grossWeightKg: gross(p) || gross(b),
      netWeightKg: net(p),
      packageCount: packs(p) || packs(b),
    });
  const total = sum(
    /(?:grand total|invoice total|genel toplam|^total)\s*[: ]*\s*(?:EUR|USD|GBP|TRY)?\s*([\d.,]+)/im,
  );
  return {
    foundDocumentTypes: Object.keys(texts),
    lines,
    header: {
      invoiceNumber: ids.join(" / "),
      invoiceDate:
        date.length === 3 ? date.map((v) => v.padStart(2, "0")).join("-") : "",
      importerName: field(
        i,
        /(?:importer|buyer|bill to|ithalatçı|alıcı)\s*:\s*([^\n]+)/i,
      ),
      importerTaxNo: field(i, /(?:tax id|vkn|vergi no)\s*:\s*([\w-]+)/i),
      exporterName: field(i, /(?:exporter|seller|ihracatçı)\s*:\s*([^\n]+)/i),
      currency: field(i, /\b(USD|EUR|TRY|GBP|JPY)\b/i).toUpperCase(),
      incoterm: field(i, /\b(CIF|FOB|CFR|EXW|FCA|CPT|CIP|DAP|DDP|DPU)\b/i),
      transportDocNo: field(
        b,
        /\b(?:B\/?L|bill of lading|konşimento)[ \t]*(?:(?:no\.?|number|#)[ \t]*[:#]?[ \t]*|:[ \t]*|[ \t]+(?=[\w./-]*\d))([\w./-]+)/i,
      ),
      originCountry: field(
        o,
        /(?:country of origin|origin|menşe(?: ülke(?:si)?)?)\s*:\s*([^\n]+)/i,
      ),
      declaredPackageCount: packs(p) || packs(b),
      declaredGrossWeightKg: gross(p) || gross(b),
      declaredNetWeightKg: net(p),
      totalFreightAmount: sum(/freight\s*[: ]+\s*([\d.,]+)/i),
      totalInsuranceAmount: sum(/insurance\s*[: ]+\s*([\d.,]+)/i),
    },
    sourceComparison: {
      invoiceGrossWeightKg: sum(/gross weight\s*:?\s*([\d.,]+)/i) || undefined,
      invoicePackageCount: sum(/packages\s*:?\s*(\d+)/i) || undefined,
      packingGrossWeightKg: gross(p) || undefined,
      packingNetWeightKg: net(p) || undefined,
      packingPackageCount: packs(p) || undefined,
      blGrossWeightKg: gross(b) || undefined,
      blPackageCount: packs(b) || undefined,
      invoiceTotalAmount: total || undefined,
    },
    summary:
      (originals.some(x=>/\b[1-9]\d{0,2}[.,]\d{3}(?![.,]\d|\d)/.test(x.text))?"Üç basamaklı ayırıcı görüldü. Belirsiz tutar ve ağırlıkları aslıyla kontrol edip elle girin. ":"") +
      (bills.length > 1
        ? bills.length +
          " fatura birleştirildi. İlk faturanın tarihi kullanıldı. Satıcıları, tarihleri ve her fatura toplamını kontrol edin. "
        : "") +
      (!/\b(USD|EUR|TRY|GBP|JPY)\b/i.test(i)
        ? "Döviz okunamadı. Varsayılan USD seçimini düzeltin. "
        : "") +
      docs.length +
      " belge cihazda okundu. " +
      lines.length +
      " kalem bulundu. " +
      (lines.length
        ? "Tüm satırları, dövizi, teslim şeklini ve tutarları asıllarıyla karşılaştırın."
        : "Fatura satırlarını elle veya Excel ile ekleyin."),
  };
}
