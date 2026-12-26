import {readEdition,type Edition,type EditionRow} from './tariffEdition';
import {normalizeTr} from './searchEngine';
export const workbookPath='/data/excel-vergiler-inceleme.json';
export const columns=['GV · AB-EFTA','GV · Genel','FİF · TC / AB-EFTA','FİF · Genel','Stopaj','Rıhtım harcı',
  'Güvenlik Kuvvetleri Katılım Payı','Bandrol','Genel Tarım Sigorta Fonu','Turizm Teşvik Fonu','KDV'];
type SourceCell=string|number|boolean|null;
export type WorkbookSource={name:string;sheet:string;modified?:string;rows:[number,...SourceCell[]][]};
export type RateCell={raw:string;kind:'blank'|'percent'|'specific'|'mixed'|'footnote'|'text';value?:number;currency?:string;unit?:string};
export type WorkbookRow={line:number;code:string;description:string;unit:string;rates:RateCell[];notes:string[];duplicate:boolean;existing:boolean};
const clean=(value:unknown)=>String(value??'').trim();
const numberSyntax=/^[+-]?\d+(?:[.,]\d+)?$/;
export function classifyCell(value:unknown):RateCell{
  const raw=clean(value);
  if(!raw)return {raw,kind:'blank'};
  if(numberSyntax.test(raw))return {raw,kind:'percent',value:Number(raw.replace(',','.'))};
  if(/\(\d+\)\s*$/.test(raw))return {raw,kind:'footnote'};
  const sub=raw.match(/^([\d.,]+)\s*(TL|USD|EUR|EURO|\$|€|KRŞ|KRS)\s*(.*)$/i);
  const perThousand=/^\d+\s*(?:ad\.?|adet)\s*için\s*[\d.,]+\s*TL$/i.test(raw);
  if(sub||perThousand){
    const currency=sub?.[2].toUpperCase();
    const unit=sub?.[3].match(/^(?:\/|her\s+)?\s*([a-zçğıöşü%.0-9]+(?:\s+[a-zçğıöşü]+)?)/i)?.[1];
    return {raw,kind:sub&&/[+*]|-\s*\d/.test(sub[3])?'mixed':'specific',
      currency:currency==='EUR'||currency==='EURO'||currency==='€'?'EUR':currency==='$'?'USD':currency??'TRY',unit:unit??(perThousand?'1.000 adet':undefined)};
  }
  return {raw,kind:'text'};
}
export function workbookRows(source:WorkbookSource,catalog:Set<string>){
  const counts=new Map<string,number>();
  const rows=source.rows.flatMap(([line,...cells]):WorkbookRow[]=>{
    const raw=clean(cells[0]);
    if(!/^(?:\d{12}|\d{4}(?:\.\d{2}){4})$/.test(raw))return [];
    const code=raw.replaceAll('.','');
    counts.set(code,(counts.get(code)??0)+1);
    return [{line,code,description:clean(cells[1]),unit:clean(cells[2]),rates:Array.from({length:11},(_,i)=>classifyCell(cells[i+3])),
      notes:cells.slice(14).map(clean).filter(Boolean),duplicate:false,existing:catalog.has(code)}];
  });
  rows.forEach(row=>{row.duplicate=(counts.get(row.code)??0)>1;});
  return {rows,codes:counts};
}
export function requireStandardReview(row:WorkbookRow){
  const notes:string[]=[];
  if(row.duplicate)notes.push('Çift GTİP satırı');
  if(row.rates.every(cell=>cell.kind==='blank'))notes.push('Vergi alanlarının tümü boş');
  else if(row.rates.some(cell=>cell.kind==='blank'))notes.push('Eksik vergi alanı');
  if(row.rates.some(cell=>!['blank','percent'].includes(cell.kind)))notes.push('Özel ifade veya dipnot');
  if(row.notes.length)notes.push('Açıklama veya koşul var');
  return notes;
}
const generalMap={gv:1,fif:3,stopaj:4,rihtim:5,bandrol:7,kdv:10} as const;
export function approvalIssues(row:WorkbookRow){
  const problems:string[]=[];
  if(row.duplicate)problems.push('Çift GTİP kaydı');
  if(row.notes.length)problems.push('Satır açıklaması veya koşulu var');
  if(Object.values(generalMap).some(index=>row.rates[index].kind!=='percent'||row.rates[index].value!<0))
    problems.push('Genel hesap alanında boş veya özel ifade var');
  if([6,8,9].some(index=>row.rates[index].kind!=='percent'||row.rates[index].value!==0))
    problems.push('Mevcut hesapta ayrı karşılığı olmayan bir vergi var');
  return problems;
}
export function workbookEdition(rows:WorkbookRow[],metadata:Pick<Edition,'name'|'source'|'from'|'until'>,filename:string){
  if(!rows.length||rows.some(row=>approvalIssues(row).length))throw new Error('Genel oran aktarımı için uygun ve doğrulanmış satırlar seçin.');
  return readEdition({...metadata,partial:true,rows:rows.map(row=>({
    code:row.code,description:row.description,regime:'third_country',rates:Object.fromEntries(Object.entries(generalMap).map(([tax,index])=>[tax,row.rates[index].value])),
    sourceRow:row.line,sourceFile:filename,source:metadata.source,notes:[],rules:[],keywords:[],exceptions:'',
  } satisfies EditionRow))});
}
export function filterWorkbook(rows:WorkbookRow[],query:string,mode:string){
  const text=normalizeTr(query);
  const code=query.trim().replace(/[.\s]/g,'');
  return rows.filter(row=>(!text&&!code||/^\d+$/.test(code)&&row.code.includes(code)||!!text&&normalizeTr(row.description).includes(text))&&
    (mode==='all'||mode==='existing'&&row.existing||mode==='new'&&!row.existing||mode==='issues'&&(requireStandardReview(row).length>0||approvalIssues(row).length>0)||
      mode==='duplicate'&&row.duplicate||mode==='eligible'&&!approvalIssues(row).length));
}
