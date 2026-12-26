import type {DeclarationHeaderData,DeclarationLineItem} from '../types/tariff';
import {buildTaxInputForLine} from './declarationEngine';
import {calculateImportTaxes,round2} from './taxCalculator';
import {amountsByTax,matchAssessment,type AssessmentRow} from './declarationReview';
import {normalizeTr} from './searchEngine';
import type {Replay} from './tariffEdition';

export function buildReplay(header:DeclarationHeaderData,lines:DeclarationLineItem[],documents:Replay['documents'],reviewer:string):Replay{
  return {id:crypto.randomUUID(),approvedAt:new Date().toISOString(),reviewer,reference:header.invoiceNumber,
    registrationDate:header.declarationRegistrationDate??'',currency:header.currency,exchangeRate:header.currency==='TRY'?1:header.exchangeRate,
    exchangeRateSource:header.exchangeRateSource??'',importer:header.importerTaxNo,supplier:header.exporterName,documents,
    lines:lines.map(line=>({number:line.lineNo,input:buildTaxInputForLine(header,line),result:line.calcResult,
      tariff:line.tariffApplied,planTrace:line.planTrace,decision:line.decision,review52:line.review52,permitTasks:line.permitTasks,notes:line.tariffNotes,evidence:line.evidence,origin:line.originCoverage,
      originCountry:line.originCountryOverride||header.originCountry,brand:line.productBrand,initialCode:line.suggestedGtip,sku:line.productCode,model:line.productModel,material:line.productMaterial,
      references:header.taxReferences?.[[line.id,line.gtip,line.originRegimeOverride||header.originRegime,header.importerStatus].join('|')]}))};
}
export function replayTotals(archive:Replay){
  return archive.lines.reduce((total,line)=>{
    const computed=calculateImportTaxes(line.input);
    return {original:round2(total.original+line.result.totalTaxesTry),replayed:round2(total.replayed+computed.totalTaxesTry),
      lineDifferences:total.lineDifferences+Number(JSON.stringify(computed)!==JSON.stringify(line.result))};
  },{original:0,replayed:0,lineDifferences:0});
}
export function supplierMatch(records:Replay[],header:DeclarationHeaderData,line:DeclarationLineItem){
  const keys=[line.productCode,line.productModel,line.productMaterial,line.originCountryOverride||header.originCountry,line.unit];
  if(!header.importerTaxNo.trim()||!header.exporterName.trim()||keys.some(value=>!value?.trim()))return [];
  return records.filter(record=>record.importer===header.importerTaxNo&&normalizeTr(record.supplier)===normalizeTr(header.exporterName))
    .flatMap(record=>record.lines.filter(candidate=>{
      if(!candidate.decision)return false;
      const fields=[candidate.sku,candidate.model,candidate.material,candidate.originCountry,candidate.input.unit];
      return fields.every((field,index)=>field&&normalizeTr(field)===normalizeTr(keys[index]??''));
    }).map(candidate=>({reference:record.reference,date:record.approvedAt,code:candidate.input.gtip})))
    .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
}
export function assessmentImpact(rows:AssessmentRow[],header:DeclarationHeaderData,lines:DeclarationLineItem[]){
  const matched=rows.map(row=>({row,line:matchAssessment(row,lines)}));
  return matched.map(({row,line})=>{
    const duplicates=line&&matched.filter(entry=>entry.row.tax===row.tax&&entry.line?.id===line.id).length>1;
    if(!line||duplicates)return {row,line,problem:duplicates?'Yinelenen tahakkuk':'Eşleşmeyen tahakkuk'};
    const input=buildTaxInputForLine(header,line);
    const key=amountsByTax[row.tax];
    const original=line.calcResult[key];
    const rate=row.exchangeRate;
    const value=row.officialValue;
    const changedRate=rate!==undefined&&input.currency!=='TRY'?{...input,exchangeRate:rate}:input;
    const atRate=calculateImportTaxes(changedRate);
    const afterValue=value===undefined?atRate:calculateImportTaxes({...changedRate,fobAmount:value});
    const basis=row.tax==='kdv'?afterValue.kdvBaseTry:row.tax==='gtsf'?afterValue.cifTry+afterValue.gvTry:afterValue.cifTry;
    const percent={gv:input.gvRate,fif:afterValue.appliedFifRate,gtsf:input.gtsfRate,bandrol:input.bandrolRate,rihtim:input.rihtimRate,
      stopaj:afterValue.appliedStopajRate,kdv:afterValue.appliedKdvRate,stamp:0}[row.tax];
    const simple=row.tax!=='stamp'&&input.planTax?.[row.tax]===undefined&&!input.levyRules?.some(rule=>rule.tax===row.tax)&&!(row.tax==='fif'&&afterValue.appliedFifPerUnitTry>0);
    const baseImpact=simple&&row.base!==undefined?round2((row.base-basis)*percent/100):0;
    const rateImpact=simple&&row.rate!==undefined?round2(((row.base??basis)*(row.rate-percent))/100):0;
    return {row,line,original,exchange:round2(atRate[key]-original),value:round2(afterValue[key]-atRate[key]),base:baseImpact,rate:rateImpact,
      residual:round2(row.amount-afterValue[key]-baseImpact-rateImpact),complex:!simple};
  });
}
