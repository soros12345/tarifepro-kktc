import type {DeclarationLineItem} from '../types/tariff';
import {validDate} from './tariffEdition';
import {normalizeTr} from './searchEngine';
import {matchAssessment,type AssessmentRow} from './declarationReview';

export const milestones=['Varış bildirimi','Çıkış bildirimi','Tescil kaydı','Muayene sonucu','Redrese talebi','İptal talebi','Ek süre talebi',
  'Eksik evrak talebi','Tamamlayıcı beyan','Evrak teslimi','Tahlil sonucu','Teslim kaydı'] as const;
export type Milestone=typeof milestones[number];
export const deadlines=['Geçici depolama','Transit teyidi','Konteyner saha çıkışı','Konteyner iadesi','Ek belge teslimi','Ek süre sonu'] as const;
export const charges={gv:'Gümrük vergisi',fif:'FİF',gtsf:'GTSF',bandrol:'Bandrol',rihtim:'Rıhtım',stopaj:'Stopaj',kdv:'KDV',stamp:'Damga',gkkp:'Güvenlik Kuvvetleri Katılım Payı',agriculturalInsurance:'Genel Tarım Sigorta Fonu',tourismFund:'Turizm Teşvik Fonu',other:'Diğer'} as const;
export type Charge=keyof typeof charges;
export type Transport={id:string;summary:string;notice:string;bill:string;container:string;quantity:number;unit:string;allocations:{lineId:string;quantity:number}[]};
export type Event={id:string;kind:Milestone;date:string;reference:string;note:string;open:boolean};
export type Assessment={id:string;reference:string;tax:Charge;amount:number};
export type Payment={id:string;assessmentId:string;date:string;receipt:string;amount:number};
export type Stock={id:string;entry:string;warehouse:string;lineId:string;quantity:number;date:string;unit:string;outs:{id:string;reference:string;date:string;quantity:number}[]};
export type Deadline={id:string;type:typeof deadlines[number];reference:string;due:string;doneRef?:string};
export type ConsignmentWorkflow={
  transport:Transport[];events:Event[];assessments:Assessment[];payments:Payment[];stock:Stock[];deadlines:Deadline[];
  assessmentVariance?:string;
  closed?:{date:string;actor:string;signature:string};
};
export const emptyConsignment:ConsignmentWorkflow={transport:[],events:[],assessments:[],payments:[],stock:[],deadlines:[]};
const sum=(values:number[])=>values.reduce((total,value)=>total+value,0);
export const qty=(quantity:number)=>Math.round(quantity*1e6)/1e6;
export const cents=(money:number)=>Math.round(money*100);
export function stockBalance(stock:Stock){return qty(stock.quantity-sum(stock.outs.map(row=>row.quantity)));}
export function transportBalance(transport:Transport){return qty(transport.quantity-sum(transport.allocations.map(row=>row.quantity)));}
export function paymentBalance(assessment:Assessment,payments:Payment[]){
  return (cents(assessment.amount)-sum(payments.filter(row=>row.assessmentId===assessment.id).map(row=>cents(row.amount))))/100;
}
const equalUnit=(a:string,b:string)=>!!a&&!!b&&normalizeTr(a)===normalizeTr(b);
export function allocationError(work:ConsignmentWorkflow,transport:Transport,line:DeclarationLineItem,value:number){
  if(!Number.isFinite(value)||qty(value)<=0||value>1e8)return 'Pozitif miktar girin.';
  if(!equalUnit(transport.unit,line.unit))return 'Taşıma satırı ile beyan kalemi aynı birimde olmalı.';
  if(transport.allocations.some(row=>row.lineId===line.id))return 'Bu taşıma ve beyan kalemi zaten eşleştirilmiş.';
  if(qty(value-transportBalance(transport))>0)return 'Miktar taşıma satırındaki bakiyeyi aşıyor.';
  const assigned=work.transport.flatMap(row=>row.allocations).filter(row=>row.lineId===line.id).map(row=>row.quantity);
  if(qty(sum(assigned)+value-line.quantity)>0)return 'Miktar beyan kalemindeki bakiyeyi aşıyor.';
  return '';
}
export function declarationTaxBreakdown(lines:DeclarationLineItem[]){
  const props={gv:'gvTry',fif:'fifTry',gtsf:'gtsfTry',bandrol:'bandrolTry',rihtim:'rihtimTry',stopaj:'stopajTry',kdv:'kdvTry',stamp:'stampDutyTry'} as const;
  return {...Object.fromEntries(Object.entries(props).map(([tax,field])=>[tax,sum(lines.map(line=>cents(line.calcResult[field])))/100])),...Object.fromEntries(['gkkp','agriculturalInsurance','tourismFund'].map(key=>[key,sum(lines.map(line=>cents(line.calcResult.funds671?.funds.find(f=>f.key===key)?.amountTry??0)))/100]))} as Partial<Record<Charge,number>>;
}
export function groupGbsAssessments(rows:AssessmentRow[],lines:DeclarationLineItem[]){
  const totals=new Map<Charge,number>();
  const unique=new Set<string>();
  for(const row of rows){
    const line=matchAssessment(row,lines);
    const key=line?.id+'|'+row.tax;
    if(!line||unique.has(key)||!Object.hasOwn(charges,row.tax)||!Number.isFinite(row.amount)||row.amount<0)
      throw new Error('GBS tahakkukunda eşleşmeyen veya yinelenen satırlar var.');
    unique.add(key);
    totals.set(row.tax,(totals.get(row.tax)??0)+cents(row.amount));
  }
  return [...totals].filter(([,amount])=>amount>0).map(([tax,amount])=>({tax,amount:amount/100}));
}
export function closeReasons(work:ConsignmentWorkflow,lines:DeclarationLineItem[],hasInvoice:boolean,regime:string){
  const reasons:string[]=[];
  if(!lines.length)reasons.push('Beyan kalemi yok.');
  if(!hasInvoice&&regime==='import')reasons.push('Fatura kaydı eksik.');
  if(!work.events.some(event=>event.kind==='Tescil kaydı'&&event.reference))reasons.push('Tescil referansı kaydedilmeli.');
  if(!work.events.some(event=>event.kind==='Teslim kaydı'&&event.reference))reasons.push('Teslim referansı kaydedilmeli.');
  if(work.events.some(event=>event.open))reasons.push('Açık evrak, düzeltme veya başka bir görev var.');
  if(work.deadlines.some(row=>!row.doneRef))reasons.push('Tamamlanmamış son tarih kaydı var.');
  if(!work.transport.length)reasons.push('Özet beyan ve taşıma kaydı eksik.');
  if(work.transport.some(row=>transportBalance(row)!==0))reasons.push('Taşıma satırında eşleşmemiş miktar var.');
  const byId=new Map(lines.map(line=>[line.id,line]));
  const allocated=new Map<string,number>();
  for(const transport of work.transport)for(const row of transport.allocations){
    const line=byId.get(row.lineId);
    if(!line||!equalUnit(transport.unit,line.unit)){
      if(!reasons.includes('Taşıma bağlantısında silinmiş kalem veya birim uyuşmazlığı var.'))
        reasons.push('Taşıma bağlantısında silinmiş kalem veya birim uyuşmazlığı var.');
      continue;
    }
    allocated.set(row.lineId,(allocated.get(row.lineId)??0)+row.quantity);
  }
  if(lines.some(line=>qty((allocated.get(line.id)??0)-line.quantity)!==0))reasons.push('Beyan kalemlerinin tamamı taşıma satırlarına bağlanmalı.');
  const breakdown=declarationTaxBreakdown(lines);
  if(regime==='import'&&!work.assessments.length&&Object.values(breakdown).some(amount=>amount>0))reasons.push('Tahakkuk kaydı eksik.');
  if(work.assessments.some(row=>paymentBalance(row,work.payments)!==0))reasons.push('Tahakkuk ve makbuz bakiyesi kapanmadı.');
  if(work.assessments.length&&!work.assessmentVariance?.trim()&&Object.keys(charges).some(tax=>
    sum(work.assessments.filter(row=>row.tax===tax).map(row=>cents(row.amount)))!==cents(breakdown[tax as Charge]??0)))
    reasons.push('Beyan ve tahakkuk arasındaki farkın gerekçesi eksik.');
  if(lines.some(line=>qty(sum(work.stock.filter(row=>row.lineId===line.id).map(row=>row.quantity))-line.quantity)>0))
    reasons.push('Antrepo girişleri toplamı güncel beyan miktarını aşıyor.');
  if(work.stock.some(row=>stockBalance(row)!==0||!byId.has(row.lineId)||!equalUnit(row.unit,byId.get(row.lineId)!.unit)))
    reasons.push('Antrepo stok bakiyesi veya kalem bağlantısı kontrol edilmeli.');
  return reasons;
}
export function checkDay(date:string){return validDate(date);}
export function consignmentSignature(work:ConsignmentWorkflow,lines:DeclarationLineItem[],invoice:boolean,regime:string){
  const {closed,...open}=work;
  const serialized=JSON.stringify([open,lines.map(row=>[row.id,row.gtip,row.quantity,row.unit,row.calcResult.totalTaxesTry]),declarationTaxBreakdown(lines),invoice,regime]);
  let hash=2166136261;
  for(let i=0;i<serialized.length;i++)hash=Math.imul(hash^serialized.charCodeAt(i),16777619);
  return (hash>>>0).toString(16);
}
