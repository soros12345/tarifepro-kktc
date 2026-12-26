import type { DeclarationHeaderData, DeclarationLineItem } from '../types/tariff';
import { normalizeTr, stripGtipDots } from './searchEngine';

export const regimes = {
  import: { label:'Serbest dolaşıma giriş', fields:[['reference','Beyan / fatura referansı']] },
  export: { label:'İhracat', fields:[['destination','Hedef ülke'],['reference','İhracat referansı']] },
  transit: { label:'Transit', fields:[['destination','Varış gümrüğü'],['reference','Transit referansı'],['deadline','Süre sonu'],['guarantee','Teminat referansı']] },
  warehouse: { label:'Antrepo', fields:[['location','Antrepo kodu'],['reference','Giriş beyannamesi'],['deadline','Varsa süre sonu'],['guarantee','Teminat referansı']] },
  temporary: { label:'Geçici ithalat', fields:[['reference','İzin / beyan referansı'],['deadline','Yeniden ihracat süresi'],['guarantee','Teminat referansı']] },
} as const;
export type Regime = keyof typeof regimes;
export type RegimeRecord = { type: Regime; fields: Record<string,string>; exits: {id:string; lineId:string; date:string; quantity:number; reference:string}[]; closed?: boolean };
export type Evidence = { fileId: string; fileName: string; page: number; observed: string; previous: string; value: string; reason: string; recordedAt: string; field: string };
export type Decision = { code: string; rationale: string; material: string; model: string; source: string; recordedAt: string };
export type PermitTask = { meta52?:import('./preflight52').PermitMeta52; authority: string; document: string; assignee: string; due: string; reference: string; validUntil: string; scope: string; state: 'missing'|'added'|'verified' };
export type AssessmentRow = { lineNo?: number; gtip?: string; tax: TaxCode; amount: number; base?: number; rate?: number; reason?: string; reasonCode?: string; exchangeRate?:number; officialValue?:number };
export const taxNames = { gv:'Gümrük vergisi', fif:'FİF', gtsf:'GTSF', bandrol:'Bandrol', rihtim:'Rıhtım', stopaj:'Stopaj', kdv:'KDV', stamp:'Damga' } as const;
export type TaxCode = keyof typeof taxNames;
export const amountsByTax = { gv:'gvTry', fif:'fifTry', gtsf:'gtsfTry', bandrol:'bandrolTry', rihtim:'rihtimTry', stopaj:'stopajTry', kdv:'kdvTry', stamp:'stampDutyTry' } as const;

export type ReviewLine = { id:string; no:number; gtip:string; origin:string; regime:string; value:number; currency:string; quantity:number; unit:string; tax:number; cif:number; rates:number[]; rationale?:string; evidence:string[]; sources:string[] };
export type Revision = { id:string; at:string; reviewer:string; note:string; stage:'draft'|'approved'; rate:number; rateDate:string; rateSource:string; regime:Regime; rules:string[]; documents:string[]; lines:ReviewLine[]; tax:number };
export type BulkLine = { row:number; sku:string; description:string; gtip:string; quantity:number; unit:string; amount:number; origin:string; model:string; material:string };
export const emptyRegime: RegimeRecord = {type:'import',fields:{},exits:[]};

export function parseReviewNumber(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  const text = String(value ?? '').trim();
  if (!text || !/^-?(?:\d+(?:\.\d+)?|(?:\d{1,3}(?:\.\d{3})+|\d+),\d+)$/.test(text)) return;
  const normalized = text.includes(',') ? text.replaceAll('.','').replace(',','.') : text;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseReviewCsv(source:string): string[][] {
  const delimiter = source.split(/\r?\n/,1)[0].includes(';') ? ';' : ',';
  const rows:string[][]=[]; let row:string[]=[]; let value=''; let quoted=false;
  for(let i=0;i<source.length;i++){
    const ch=source[i];
    if(ch==='"'){
      if(quoted&&source[i+1]==='"'){value+='"';i++;}
      else quoted=!quoted;
    } else if(!quoted&&ch===delimiter){row.push(value);value='';}
    else if(!quoted&&(ch==='\r'||ch==='\n')){
      row.push(value);rows.push(row);row=[];value='';
      if(ch==='\r'&&source[i+1]==='\n')i++;
    } else value+=ch;
  }
  if(quoted)throw new Error('Tabloda kapanmamış tırnak var.');
  if(row.length||value){row.push(value);rows.push(row);}
  return rows;
}

export function reviewTable(table: unknown[][], required: string[]) {
  const columns=(table[0]??[]).map((cell)=>String(cell??'').replace(/^\uFEFF/,'').trim().toLowerCase());
  if (!required.every((key)=>columns.includes(key))) throw new Error('Gerekli sütunlar: ' + required.join(', '));
  return table.slice(1).map((row,index)=>({row,index:index+2})).filter(({row})=>row.some((cell)=>String(cell??'').trim())).map(({row,index})=>({
    index, cell:(key:string)=>row[columns.indexOf(key)], text:(key:string)=>String(row[columns.indexOf(key)]??'').trim(),
  }));
}

export function bulkDeclarationRows(table: unknown[][]) {
  const parsed: BulkLine[]=[]; const errors: string[]=[];
  const rows=reviewTable(table,['urun','miktar','birim','mal_bedeli']);
  if (!rows.length || rows.length>100) throw new Error('Bir seferde 1–100 kalem aktarılabilir.');
  for (const {index,text,cell} of rows) {
    const quantity=parseReviewNumber(cell('miktar'));
    const amount=parseReviewNumber(cell('mal_bedeli'));
    const input=text('gtip');
    const code=typeof cell('gtip')==='number' && /^\d{11}$/.test(input) ? '0'+input : stripGtipDots(input);
    if (!text('urun') || !text('birim') || quantity===undefined || quantity<=0 || quantity>1e8 ||
        amount===undefined || amount<=0 || amount>1e10 ||
        (input && (!/^[\d.\s]+$/.test(input)||!/^\d{12}$/.test(code)))) {
      errors.push('Satır '+index+' · Ürün, pozitif miktar, birim, bedel ve varsa 12 haneli GTİP kontrol edilmeli.');
      continue;
    }
    parsed.push({row:index,sku:text('urun_kodu').slice(0,80),description:text('urun').slice(0,220),gtip:code,quantity,unit:text('birim').slice(0,32),
      amount,origin:text('mense').slice(0,80),model:text('model').slice(0,80),material:text('malzeme').slice(0,80)});
  }
  return {parsed,errors};
}

export function matchAssessment(row: AssessmentRow, lines: DeclarationLineItem[]) {
  if (row.lineNo !== undefined) return lines.find((line)=>line.lineNo===row.lineNo && (!row.gtip || stripGtipDots(line.gtip)===row.gtip));
  const matches=lines.filter((line)=>row.gtip && stripGtipDots(line.gtip)===row.gtip);
  return matches.length===1 ? matches[0] : undefined;
}

export function assessmentRows(table: unknown[][]) {
  const rows=reviewTable(table,['vergi','tutar']);
  if (!rows.length || rows.length>600) throw new Error('1–600 tahakkuk satırı gerekli.');
  return rows.map(({index,text,cell}):AssessmentRow=>{
    const tax=text('vergi').toLowerCase();
    const amount=parseReviewNumber(cell('tutar'));
    const base=parseReviewNumber(cell('matrah'));
    const rate=parseReviewNumber(cell('oran'));
    const exchangeRate=parseReviewNumber(cell('kur'));
    const officialValue=parseReviewNumber(cell('kiymet_doviz'));
    if((text('kur')&&(exchangeRate===undefined||exchangeRate<=0||exchangeRate>1e6))||
       (text('kiymet_doviz')&&(officialValue===undefined||officialValue<0||officialValue>1e12)))
      throw new Error('Tahakkuk satırı '+index+' · Kur veya döviz kıymeti geçersiz.');
    const lineNo=text('kalem')?parseReviewNumber(cell('kalem')):undefined;
    const rawGtip=text('gtip');
    const gtip=typeof cell('gtip')==='number' && /^\d{11}$/.test(rawGtip) ? '0'+rawGtip : rawGtip ? stripGtipDots(rawGtip) : undefined;
    if ((!lineNo&&!gtip) || (text('kalem')&&(lineNo===undefined||!Number.isInteger(lineNo)||lineNo<=0)) ||
        (rawGtip&&(!/^[\d.\s]+$/.test(rawGtip)||!/^\d{12}$/.test(gtip??''))) || !Object.hasOwn(taxNames,tax) || amount===undefined || amount<0 || amount>1e12 ||
        (text('matrah') && (base===undefined || base<0)) || (text('oran') && (rate===undefined || rate<0))) {
      throw new Error('Tahakkuk satırı '+index+' · Kalem/GTİP, vergi ve tutarı kontrol edin.');
    }
    return {lineNo,gtip,tax:tax as TaxCode,amount,base,rate,exchangeRate,officialValue,reason:text('neden').slice(0,180)};
  });
}

function reviewLines(header: DeclarationHeaderData, lines: DeclarationLineItem[]): ReviewLine[] {
  return lines.map((line)=>({
    id:line.id,no:line.lineNo,gtip:line.gtip,origin:line.originCountryOverride||header.originCountry,
    regime:line.originRegimeOverride||header.originRegime,value:line.totalFob+(line.valuationAdjustment??0),currency:header.currency,quantity:line.quantity,unit:line.unit,
    tax:line.calcResult.totalTaxesTry,cif:line.calcResult.cifTry, rates:[line.gvRate,line.fifRate,line.fifPerUnitTry,line.gtsfRate,line.bandrolRate,line.rihtimRate,line.stopajRate,line.kdvRate],
    rationale:line.decision?.rationale,
    evidence:line.evidence?.map((entry)=>entry.fileName+'#'+entry.page)??[],
    sources:Object.values(header.taxReferences?.[[line.id,line.gtip,line.originRegimeOverride||header.originRegime,header.importerStatus].join('|')]??{}).map((ref)=>ref.source+' '+ref.effectiveDate),
  }));
}

export function makeRevision(header: DeclarationHeaderData, lines: DeclarationLineItem[], documents:string[], reviewer:string, note:string, stage:Revision['stage']):Revision {
  return {id:crypto.randomUUID(),at:new Date().toISOString(),reviewer:reviewer.trim(),note:note.trim(),stage,
    rate:header.exchangeRate,rateDate:header.exchangeRateDate??'',rateSource:header.exchangeRateSource??'',regime:header.regimeRecord?.type??'import',
    rules:[header.exchangeRateRule,...(header.lawReview?.references??[])].filter((value):value is string=>Boolean(value)),
    documents:[...new Set([...documents,...lines.flatMap((line)=>line.evidence?.map((entry)=>entry.fileName)??[])])],lines:reviewLines(header,lines),tax:lines.reduce((sum,line)=>sum+Math.round(line.calcResult.totalTaxesTry*100),0)/100};
}

export function changedLines(previous: Revision, current: Revision) {
  const old = new Map(previous.lines.map((line)=>[line.id,line]));
  const now = new Map(current.lines.map((line)=>[line.id,line]));
  return [...new Set([...old.keys(),...now.keys()])].flatMap((id)=>{
    const before=old.get(id);const after=now.get(id);
    const fields = before && after ? (Object.keys(after) as (keyof ReviewLine)[]).filter((key)=>key!=='id'&&JSON.stringify(before[key])!==JSON.stringify(after[key])) : [];
    return fields.length||!before||!after ? [{id,before,after,fields}] : [];
  });
}

export function productHistoryKey(taxNo:string,line:{sku?:string;model?:string;material?:string;origin?:string;unit?:string}) {
  if (!/^\d{5,20}$/.test(taxNo.trim()) || !line.sku || !line.model || !line.material || !line.origin || !line.unit) return '';
  return JSON.stringify([taxNo.trim(),line.sku,line.model,line.material,line.origin,line.unit].map(normalizeTr));
}
