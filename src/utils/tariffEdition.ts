import {validateFunds671,type FundRule671} from './funds671';
import type { PlanTrace } from './tariffPlan';
import type {DeclarationHeaderData,DeclarationLineItem,OriginRegime,TaxCalculationInput,TaxCalculationResult} from '../types/tariff';
import {stripGtipDots} from './searchEngine';

export const levyKeys=['gv','fif','gtsf','bandrol','rihtim','stopaj','kdv'] as const;
export type LevyKey=typeof levyKeys[number];
export type LevyRule={tax:LevyKey;percent:number;fixed:number;minimum:number;threshold:number;unit:'adet'|'net kg'|'brüt kg';source:string};
export type TariffNote={level:'Bölüm'|'Fasıl'|'Pozisyon';reference:string;text:string};
export type EditionRow={code:string;description:string;regime:OriginRegime;rates:Partial<Record<LevyKey,number>>;rules:LevyRule[];notes:TariffNote[];keywords:string[];exceptions:string;source?:string;sourceRow?:number;sourceFile?:string;fundRules?:FundRule671[]};
export type Edition={id:string;name:string;source:string;from:string;until:string;rows:EditionRow[];partial?:boolean;approvedAt?:string;approvedBy?:string};
export type TariffApplied={edition:string;editionName?:string;date:string;source:string;regime:OriginRegime;code:string;rates:EditionRow['rates'];rules:LevyRule[];sourceRow?:number;sourceFile?:string;fundRules?:FundRule671[]};
export type OriginCoverage={dispatch:string;reference:string;quantity:number;unit:string;until:string};
export type Replay={id:string;approvedAt:string;reviewer:string;reference:string;registrationDate:string;currency:string;exchangeRate:number;exchangeRateSource:string;importer:string;supplier:string;
  documents:{name:string;category:string}[]; lines:{number:number;input:TaxCalculationInput;result:TaxCalculationResult;tariff?:TariffApplied;
    brand?:string;initialCode?:string;sku?:string;model?:string;material?:string;originCountry:string;references?:Record<string,{source:string;effectiveDate:string}>;
    planTrace?:PlanTrace;
    decision?:DeclarationLineItem['decision'];review52?:DeclarationLineItem['review52'];permitTasks?:DeclarationLineItem['permitTasks'];notes?:TariffNote[];evidence?:DeclarationLineItem['evidence'];origin?:OriginCoverage}[]};

const regimes=['third_country','tr_origin','eu_eur1','sta_origin'];
const number=(n:unknown,max=1e9):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max;
export function validDate(value:unknown):value is string{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+'T00:00:00Z');
  return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===value;
}
export function officialSource(value:unknown):value is string{
  if(typeof value!=='string'||value.length>500)return false;
  try{const url=new URL(value);return url.protocol==='https:'&&url.hostname.endsWith('.gov.ct.tr')&&!url.username&&!url.password;}
  catch{return false;}
}
export function readEdition(value:unknown):Edition{
  const file=value as Edition;
  if(!file||typeof file.name!=='string'||!file.name.trim()||file.name.length>120||!officialSource(file.source)||
    !validDate(file.from)||!validDate(file.until)||file.until<file.from||!Array.isArray(file.rows)||!file.rows.length||file.rows.length>30000)
    throw new Error('Cetvel adı, resmî kaynak, geçerlilik tarihleri ve 1–30.000 satır gerekli.');
  const seen=new Set<string>();
  const rows=file.rows.map((row,index)=>{
    const fail=()=>{throw new Error('Cetvel satırı '+(index+1)+' · GTİP, rejim, kaynak, oran veya not biçimi geçersiz.');};
    if(!row||typeof row.code!=='string'||!/^(\d{12}|\d{4}(\.\d{2}){4})$/.test(row.code)||!regimes.includes(row.regime)||
      typeof row.description!=='string'||!row.description.trim()||row.description.length>500||
      !row.rates||typeof row.rates!=='object'||Array.isArray(row.rates)||
      Object.entries(row.rates).some(([key,rate])=>!levyKeys.includes(key as LevyKey)||!number(rate,10000)))fail();
    const code=stripGtipDots(row.code),key=code+'|'+row.regime;
    if(seen.has(key))throw new Error('Aynı GTİP ve menşe rejimi iki kez kullanılmış: '+key);
    seen.add(key);
    const rules=row.rules??[], notes=row.notes??[],keywords=row.keywords??[],exceptions=row.exceptions??'';
    if(!Array.isArray(rules)||rules.length>7||new Set(rules.map(rule=>rule?.tax)).size!==rules.length||rules.some(rule=>
      !rule||!levyKeys.includes(rule.tax)||!number(rule.percent,10000)||![rule.fixed,rule.minimum,rule.threshold].every(n=>number(n))||
      !['adet','net kg','brüt kg'].includes(rule.unit)||!officialSource(rule.source)))fail();
    if(!Array.isArray(notes)||notes.length>16||notes.some(note=>!note||!['Bölüm','Fasıl','Pozisyon'].includes(note.level)||
      typeof note.reference!=='string'||!note.reference.trim()||note.reference.length>80||typeof note.text!=='string'||!note.text.trim()||note.text.length>1200))fail();
    if(!Array.isArray(keywords)||keywords.length>20||keywords.some(word=>typeof word!=='string'||word.length>100)||typeof exceptions!=='string'||exceptions.length>500)fail();
    if(row.source!==undefined&&!officialSource(row.source)||row.sourceRow!==undefined&&(!Number.isSafeInteger(row.sourceRow)||row.sourceRow<1)||
      row.sourceFile!==undefined&&(typeof row.sourceFile!=='string'||row.sourceFile.length>240))fail();
    const fundRules=row.fundRules===undefined?undefined:validateFunds671(row.fundRules,file.from,file.until);
    const rates=Object.fromEntries(levyKeys.filter(tax=>row.rates[tax]!==undefined).map(tax=>[tax,row.rates[tax]]));
    return {code,regime:row.regime,description:row.description.trim(),rates,notes,rules,keywords,exceptions,source:row.source,sourceRow:row.sourceRow,sourceFile:row.sourceFile,...(fundRules?{fundRules}:{})};
  });
  return {id:crypto.randomUUID(),name:file.name.trim(),source:file.source,from:file.from,until:file.until,partial:file.partial===true||undefined,rows};
}
export const rowKey=(row:{code:string;regime:OriginRegime})=>row.code+'|'+row.regime;
export function editionForDate(editions:Edition[],date:string){
  if(!validDate(date))return;
  return editions.filter(e=>e.approvedAt&&e.from<=date&&e.until>=date)
    .sort((a,b)=>b.from.localeCompare(a.from)||String(b.approvedAt).localeCompare(String(a.approvedAt)))[0];
}
export function resolvedEditionRows(editions:Edition[],date:string){
  const result=new Map<string,{row:EditionRow;edition:Edition}>();
  if(!validDate(date))return result;
  const valid=editions.filter(edition=>edition.approvedAt&&edition.from<=date&&edition.until>=date)
    .sort((a,b)=>b.from.localeCompare(a.from)||String(b.approvedAt).localeCompare(String(a.approvedAt)));
  for(const edition of valid){
    for(const row of edition.rows)if(!result.has(rowKey(row)))result.set(rowKey(row),{row,edition});
    if(!edition.partial)break;
  }
  return result;
}
export function editionDiff(older:Edition|undefined,newer:Edition){
  const before=new Map((older?.rows??[]).map(row=>[rowKey(row),row]));
  const after=new Map(newer.rows.map(row=>[rowKey(row),row]));
  return [...new Set([...before.keys(),...after.keys()])].flatMap<{key:string;change:string;previous?:EditionRow;next?:EditionRow}>(key=>{
    const previous=before.get(key),next=after.get(key);
    if(!previous)return [{key,change:'Eklendi',previous,next}];
    if(!next)return [{key,change:'Yeni cetvelde yok',previous,next}];
    return JSON.stringify(previous)===JSON.stringify(next)?[]:[{key,change:'Değişti',previous,next}];
  });
}
export function measureFor(rule:LevyRule,input:Pick<TaxCalculationInput,'quantity'|'unit'|'netWeightKg'|'grossWeightKg'>){
  if(rule.unit==='net kg')return input.netWeightKg??0;
  if(rule.unit==='brüt kg')return input.grossWeightKg??0;
  return ['adet','ad','pcs','piece','pieces'].includes(input.unit.trim().toLowerCase())?input.quantity:0;
}
export function missingLevyMeasurement(rule:LevyRule,input:Parameters<typeof measureFor>[1]){
  return (rule.fixed>0||rule.threshold>0)&&!(measureFor(rule,input)>0);
}
export function levyAmount(rule:LevyRule|undefined,input:TaxCalculationInput,base:number,ordinary:number){
  if(!rule||missingLevyMeasurement(rule,input))return ordinary;
  const measure=measureFor(rule,input);
  if(measure<rule.threshold)return ordinary;
  return Math.max(rule.minimum,base*rule.percent/100+rule.fixed*measure);
}
export function coverageIssue(line:DeclarationLineItem,header:DeclarationHeaderData){
  const regime=line.originRegimeOverride??header.originRegime;
  if(regime==='third_country'||!line.originCoverage)return '';
  const coverage=line.originCoverage;
  if(!coverage.dispatch||!coverage.reference||!(coverage.quantity>=line.quantity)||coverage.unit.trim().toLowerCase()!==line.unit.trim().toLowerCase()||
    (coverage.until&&(!validDate(header.declarationRegistrationDate)||coverage.until<header.declarationRegistrationDate)))return 'Menşe belgesinin sevk, miktar, birim veya geçerlilik kapsamı eksik.';
  return '';
}
