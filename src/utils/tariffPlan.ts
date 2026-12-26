import {officialSource,validDate,levyKeys,type LevyKey} from './tariffEdition';

export const stages=['Rejim','İkili anlaşma','Muafiyet','İstisna'] as const;
export const referenceKinds=['Alt rejim','Bağlayıcı tarife','Belge','Ek kod','Kriter','Kısıt','Mesaj','Mevzuat','Muafiyet','Önlem','Öznitelik','İkili anlaşma','Tamamlayıcı bilgi','Yasak','Yatırım kalemi','Kota','Soru','Veri grubu','Sayaç','Tarife sabiti'] as const;
export const actionKinds=['Doğrulama','Mesaj','Soru','Belge','Vergi','Kota','Gözetim','Teminat','Peşin'] as const;
export type Scalar=string|number|boolean;
export type Facts=Record<string,Scalar>;
export type Condition={field:string;op:'eq'|'ne'|'prefix'|'in'|'gte'|'lte'|'exists';value?:Scalar|Scalar[]}|
  {all:Condition[]}|{any:Condition[]}|{ref:string};
export type Formula=number|string|{op:'+'|'-'|'*'|'/'|'MIN'|'MAX';args:Formula[]};
export type PlanReference={id:string;kind:typeof referenceKinds[number];name:string;source:string;prefix?:string;regime?:string;
  value?:Scalar;choices?:string[];unit?:string;limit?:number;used?:number;currency?:'TRY'|'USD'|'EUR';type?:'Metin'|'Sayı'|'Tarih'|'Seçenek';investment?:string};
export type Action={id:string;kind:typeof actionKinds[number];mode:'add'|'remove'|'clear';text:string;required?:boolean;ref?:string;
  tax?:LevyKey;formula?:Formula;minimum?:number;maximum?:number;reason?:string};
export type Rule={id:string;stage:typeof stages[number];name:string;source:string;when:Condition;actions:Action[]};
export type TariffPlan={id:string;name:string;source:string;from:string;until:string;author:string;reviewer?:string;approvedAt?:string;
  scope:'Detaylı beyan'|'Özet beyan';criteria:Record<string,Condition>;references:PlanReference[];rules:Rule[];order:LevyKey[]};
export type PlanTrace=ReturnType<typeof runTariffPlan>;
const idPattern=/^[a-zA-Z0-9_-]{1,50}$/;
const scalar=(x:unknown):x is Scalar=>typeof x==='boolean'||typeof x==='string'&&x.length<=500||typeof x==='number'&&Number.isFinite(x);
function fail(message:string):never{throw new Error(message);}
const summaryKeys=new Set(['gtip','origin','dispatch','regime','date','quantity','unit','grossKg','documentRef','transport']);
function validateCondition(value:Condition,criteria:TariffPlan['criteria'],scope:TariffPlan['scope'],path:string[]=[],depth=0,budget={remaining:3000}):void{
  if(!value||typeof value!=='object'||depth>12||--budget.remaining<0)fail('Kriter geçersiz, çok derin, döngüsel veya çok büyük.');
  if('ref' in value){
    if(!Object.hasOwn(criteria,value.ref)||path.includes(value.ref))fail('Kriter referansı bulunamadı veya döngüsel: '+value.ref);
    return validateCondition(criteria[value.ref],criteria,scope,[...path,value.ref],depth+1,budget);
  }
  if('all' in value||'any' in value){
    const children='all' in value?value.all:value.any;
    if(!Array.isArray(children)||children.length>30)fail('VE/VEYA koşulları geçersiz.');
    for(const child of children)validateCondition(child,criteria,scope,path,depth+1,budget);
    return;
  }
  if(typeof value.field!=='string'||!/^[a-zA-Z0-9_.-]{1,80}$/.test(value.field)||
    scope==='Özet beyan'&&!summaryKeys.has(value.field)||!['eq','ne','prefix','in','gte','lte','exists'].includes(value.op)||
    (value.op==='in'?(!Array.isArray(value.value)||!value.value.length||value.value.length>200||!value.value.every(scalar)):
      value.op==='prefix'?typeof value.value!=='string'||!value.value.trim():value.op==='gte'||value.op==='lte'?typeof value.value!=='number'||!scalar(value.value):value.op!=='exists'&&!scalar(value.value)))fail('Geçersiz kriter alanı veya değer.');
}
function checkFormula(expr:Formula,prior:LevyKey[],depth=0):void{
  if(depth>12)fail('Formül çok derin.');
  if(typeof expr==='number'&&Number.isFinite(expr))return;
  if(typeof expr==='string'&&/^[a-zA-Z0-9_.-]{1,80}$/.test(expr)){
    if(expr.startsWith('tax.')&&!prior.includes(expr.slice(4) as LevyKey))fail('Vergi bağımlılığı önceki hesap sırasına ait olmalı: '+expr);
    return;
  }
  if(!expr||typeof expr!=='object'||!['+','-','*','/','MIN','MAX'].includes(expr.op)||
    !Array.isArray(expr.args)||expr.args.length<2||expr.args.length>12)fail('Formül geçersiz.');
  expr.args.forEach(value=>checkFormula(value,prior,depth+1));
}
export function parseTariffPlan(input:unknown):TariffPlan{
  const x=input as TariffPlan;
  if(!x||typeof x.name!=='string'||!x.name.trim()||x.name.length>120||typeof x.author!=='string'||!x.author.trim()||x.author.length>120||
    !officialSource(x.source)||!validDate(x.from)||!validDate(x.until)||x.from>x.until||
    !['Detaylı beyan','Özet beyan'].includes(x.scope)||!Array.isArray(x.rules)||!x.rules.length||x.rules.length>150||
    !Array.isArray(x.references)||x.references.length>300||!x.criteria||typeof x.criteria!=='object'||Array.isArray(x.criteria)||Object.keys(x.criteria).length>150||
    !Array.isArray(x.order)||x.order.length>7||x.order.some(tax=>!levyKeys.includes(tax))||new Set(x.order).size!==x.order.length)fail('Plan adı, yazar, resmî kaynak, tarih, kapsam ve vergi sırası gerekli.');
  const duplicate=new Set<string>();
  for(const item of x.references){
    if(!item||!idPattern.test(item.id)||duplicate.has(item.id)||!referenceKinds.includes(item.kind)||typeof item.name!=='string'||!item.name.trim()||item.name.length>200||
      !officialSource(item.source)||item.prefix!==undefined&&!/^\d{2,12}$/.test(item.prefix)||
      item.regime!==undefined&&(typeof item.regime!=='string'||item.regime.length>80)||
      item.type!==undefined&&!['Metin','Sayı','Tarih','Seçenek'].includes(item.type)||
      item.choices!==undefined&&(!Array.isArray(item.choices)||item.choices.length>60||item.choices.some(choice=>typeof choice!=='string'||choice.length>80))||
      item.value!==undefined&&!scalar(item.value)||[item.limit,item.used].some(value=>value!==undefined&&(typeof value!=='number'||!Number.isFinite(value)||value<0))||
      item.unit!==undefined&&(typeof item.unit!=='string'||item.unit.length>30)||item.currency!==undefined&&!['TRY','USD','EUR'].includes(item.currency)||
      item.investment!==undefined&&(typeof item.investment!=='string'||item.investment.length>80))fail('Referans kaydı geçersiz veya tekrarlı.');
    duplicate.add(item.id);
  }
  for(const [id,condition] of Object.entries(x.criteria)){
    if(!idPattern.test(id))fail('Kriter kodu geçersiz.');
    validateCondition(condition,x.criteria,x.scope,[id]);
  }
  duplicate.clear();
  for(const rule of x.rules){
    if(!rule||!idPattern.test(rule.id)||duplicate.has(rule.id)||!stages.includes(rule.stage)||typeof rule.name!=='string'||!rule.name.trim()||rule.name.length>160||
      !officialSource(rule.source)||!Array.isArray(rule.actions)||!rule.actions.length||rule.actions.length>25)fail('Kural geçersiz veya tekrarlı.');
    duplicate.add(rule.id);
    validateCondition(rule.when,x.criteria,x.scope);
    for(const action of rule.actions){
      if(!action||!idPattern.test(action.id)||!actionKinds.includes(action.kind)||!['add','remove','clear'].includes(action.mode)||
        typeof action.text!=='string'||action.text.length>500||action.required!==undefined&&typeof action.required!=='boolean'||
        action.ref!==undefined&&!x.references.some(item=>item.id===action.ref)||
        [action.minimum,action.maximum].some(value=>value!==undefined&&(typeof value!=='number'||!Number.isFinite(value)||value<0))||
        action.minimum!==undefined&&action.maximum!==undefined&&action.maximum<action.minimum)fail('Koşullu işlem geçersiz.');
      if(action.kind==='Vergi'&&action.mode==='add'){
        if(!action.tax||!x.order.includes(action.tax)||action.formula===undefined)fail('Vergi formülü ve hesap sırası gerekli.');
        checkFormula(action.formula,x.order.slice(0,x.order.indexOf(action.tax)));
      }
    }
  }
  return {id:crypto.randomUUID(),name:x.name.trim(),source:x.source,from:x.from,until:x.until,author:x.author.trim(),
    scope:x.scope,criteria:x.criteria,references:x.references,rules:x.rules,order:x.order};
}
export function planForDate(plans:TariffPlan[],date:string,scope:TariffPlan['scope']='Detaylı beyan'){
  if(!validDate(date))return;
  return plans.filter(plan=>plan.approvedAt&&plan.scope===scope&&plan.from<=date&&plan.until>=date)
    .sort((a,b)=>b.from.localeCompare(a.from)||String(b.approvedAt).localeCompare(String(a.approvedAt)))[0];
}
function matches(condition:Condition,facts:Facts,criteria:TariffPlan['criteria']):boolean{
  if('ref' in condition)return matches(criteria[condition.ref],facts,criteria);
  if('all' in condition)return condition.all.every(item=>matches(item,facts,criteria));
  if('any' in condition)return condition.any.some(item=>matches(item,facts,criteria));
  const value=Object.hasOwn(facts,condition.field)?facts[condition.field]:undefined;
  if(value===undefined||value==='')return false;
  switch(condition.op){
    case 'exists':return true;
    case 'eq':return value===condition.value;
    case 'ne':return value!==condition.value;
    case 'prefix':return String(value).startsWith(String(condition.value));
    case 'in':return Array.isArray(condition.value)&&condition.value.includes(value);
    case 'gte':return typeof value==='number'&&typeof condition.value==='number'&&value>=condition.value;
    case 'lte':return typeof value==='number'&&typeof condition.value==='number'&&value<=condition.value;
  }
}
function evaluate(expr:Formula,facts:Facts):number{
  if(typeof expr==='number')return expr;
  if(typeof expr==='string'){
    const value=Object.hasOwn(facts,expr)?facts[expr]:undefined;
    if(typeof value!=='number'||!Number.isFinite(value))return fail('Sayısal girdi eksik: '+expr);
    return value;
  }
  const args=expr.args.map(value=>evaluate(value,facts));
  const [first,...rest]=args;
  switch(expr.op){
    case '+':return rest.reduce((a,b)=>a+b,first);
    case '-':return rest.reduce((a,b)=>a-b,first);
    case '*':return rest.reduce((a,b)=>a*b,first);
    case '/':return rest.reduce((a,b)=>b===0?fail('Sıfıra bölme'):a/b,first);
    case 'MIN':return Math.min(...args);
    case 'MAX':return Math.max(...args);
  }
}
export function runTariffPlan(plan:TariffPlan,facts:Facts){
  const factsIn={...facts};
  const reference=plan.references.filter(item=>(!item.prefix||String(facts.gtip??'').startsWith(item.prefix))&&(!item.regime||item.regime===facts.regime));
  for(const item of reference)if(typeof item.value==='number'){
    factsIn['ref.'+item.id]=item.value;
    if(item.currency)factsIn['tl.'+item.id]=item.value*(item.currency==='TRY'?1:Number(facts['fx.'+item.currency]??NaN));
  }
  const referenceById=new Map(reference.map(item=>[item.id,item]));
  const trace: {id:string;name:string;stage:string;source:string;matched:boolean;actions:string[]}[]=[];
  const selected=new Map<string,Action>();
  for(const rule of [...plan.rules].sort((a,b)=>stages.indexOf(a.stage)-stages.indexOf(b.stage))){
    const matched=matches(rule.when,factsIn,plan.criteria);
    trace.push({id:rule.id,name:rule.name,stage:rule.stage,source:rule.source,matched,actions:matched?rule.actions.map(a=>a.kind+' · '+a.mode+' · '+a.id):[]});
    if(!matched)continue;
    for(const action of rule.actions){
      const key=action.kind+'|'+action.id;
      if(action.mode==='add'&&(!action.ref||referenceById.has(action.ref)))selected.set(key,action);
      if(action.mode==='remove')selected.delete(key);
      if(action.mode==='clear')for(const existing of selected.keys())if(existing.startsWith(action.kind+'|'))selected.delete(existing);
    }
  }
  const effects=[...selected.values()];
  const taxes:Partial<Record<LevyKey,number>>={};
  const problems:string[]=[];
  const taxDetails:Partial<Record<LevyKey,{action:string;formula:Formula;minimum?:number;maximum?:number;uncapped:number;amount:number}>>={};
  for(const tax of plan.order){
    const entries=effects.filter(action=>action.kind==='Vergi'&&action.tax===tax);
    if(entries.length>1){problems.push(tax+' için birden fazla hesap kuralı eşleşti.');continue;}
    const action=entries[0];
    if(!action||action.formula===undefined)continue;
    try{
      const amount=evaluate(action.formula,factsIn);
      if(!Number.isFinite(amount)||amount<0)throw new Error('Vergi sonucu geçersiz.');
      const final=Math.min(action.maximum??Infinity,Math.max(action.minimum??0,amount));
      taxes[tax]=Math.round(final*100)/100;factsIn['tax.'+tax]=taxes[tax]!;
      taxDetails[tax]={action:action.id,formula:action.formula,minimum:action.minimum,maximum:action.maximum,uncapped:amount,amount:taxes[tax]!};
    }catch(error){problems.push(tax.toUpperCase()+' · '+(error as Error).message);}
  }
  const notices=effects.filter(action=>action.kind!=='Vergi').map(action=>{
    const item=action.ref?referenceById.get(action.ref):undefined;
    const key=(action.kind==='Soru'?'answer.':action.kind==='Belge'?'document.':'check.')+action.id;
    const value=factsIn[key];
    let pending=Boolean(action.required&&(value===undefined||value===''));
    let detail=action.text||item?.name||action.id;
    if(action.kind==='Soru'&&value!==undefined&&value!==''&&item?.type){
      const text=String(value);
      pending ||= item.type==='Sayı'?!text.trim()||!Number.isFinite(Number(text)):item.type==='Tarih'?!validDate(text):item.type==='Seçenek'?!item.choices?.includes(text):false;
    }
    if(action.kind==='Kota'||action.kind==='Gözetim'){
      const quantity=factsIn.quantity;
      const sameUnit=item?.unit&&String(factsIn.unit??'').toLocaleLowerCase('tr')===item.unit.toLocaleLowerCase('tr');
      const validQty=sameUnit&&typeof quantity==='number'&&quantity>0;
      if(action.kind==='Kota'){
        const known=item?.limit!==undefined&&item.used!==undefined&&validQty;
        const remaining=known?Math.max(0,item.limit!-item.used!):undefined;
        detail+=' · '+(remaining===undefined?'Kalan kota için GBS teyidi gerekli.':'Kayıtlı kalan miktar '+remaining+' '+item?.unit);
        pending=Boolean(action.required&&(!known||Number(quantity)>remaining!));
      }else{
        const rate=item?.currency&&item.currency!=='TRY'?factsIn['fx.'+item.currency]:1;
        const threshold=typeof rate==='number'&&rate>0&&item?.limit!==undefined?item.limit*rate:undefined;
        const measurement=validQty&&typeof factsIn.cif==='number'?factsIn.cif/quantity:undefined;
        detail+=' · '+(threshold===undefined||measurement===undefined?'Birim kıymet, ölçü veya kur teyidi gerekli.':
          'Birim kıymet '+measurement.toFixed(2)+' TL, eşik '+threshold.toFixed(2)+' TL.');
        pending=Boolean(action.required&&(threshold===undefined||measurement===undefined||measurement<threshold)&&!value);
      }
    }
    return {...action,detail,pending,inputKey:key,reference:item};
  });
  return {plan:plan.id,version:plan.approvedAt??'Taslak',trace,taxes,taxDetails,notices,problems,reference};
}
