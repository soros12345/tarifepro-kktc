import type {DeclarationHeaderData,DeclarationLineItem,TaxCalculationInput,TaxCalculationResult} from '../types/tariff';
import {stripGtipDots} from './searchEngine';
import {levyKeys} from './tariffEdition';
import {runTariffPlan,type Facts,type TariffPlan} from './tariffPlan';

export function declarationTariffFacts(header:DeclarationHeaderData,line:DeclarationLineItem,input:TaxCalculationInput,result:TaxCalculationResult):Facts{
  const rate=input.currency==='TRY'?1:input.exchangeRate;
  const fact:Facts={
    ...line.planFacts,
    gtip:stripGtipDots(line.gtip),origin:line.originCountryOverride||header.originCountry,dispatch:line.originCoverage?.dispatch??'',
    regime:header.regimeRecord?.type??'import',originRegime:input.originRegime,date:header.declarationRegistrationDate??'',
    unit:line.unit,quantity:line.quantity,grossKg:line.grossWeightKg,netKg:line.netWeightKg,documentRef:line.originProof??'',
    transport:header.transportMode,cif:result.cifTry,invoice:input.fobAmount*rate,freight:input.freightAmount*rate,
    insurance:input.insuranceAmount*rate,domestic:input.domesticExpensesTry,vatBase:result.kdvBaseTry,currency:input.currency,rate,
    'fx.TRY':1,
  };
  if(rate>0&&input.currency!=='TRY')fact['fx.'+input.currency]=rate;
  for(const tax of levyKeys){
    fact['baseTax.'+tax]=result[`${tax}Try`];
    fact['rate.'+tax]=input[`${tax}Rate`];
  }
  return fact;
}
export function evaluateDeclarationTariff(plan:TariffPlan,header:DeclarationHeaderData,line:DeclarationLineItem,input:TaxCalculationInput,result:TaxCalculationResult){
  return runTariffPlan(plan,declarationTariffFacts(header,line.planFactsVersion===plan.id?line:{...line,planFacts:undefined},input,result));
}
