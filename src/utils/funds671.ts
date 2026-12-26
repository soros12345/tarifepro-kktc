/** V67.1: separate, dated and explicitly reviewed liabilities. Never infer rates from Excel. */
export const fundKeys671=['gkkp','agriculturalInsurance','tourismFund'] as const;
export type FundKey671=typeof fundKeys671[number];
export const fundNames671:Record<FundKey671,string>={gkkp:'Güvenlik Kuvvetleri Katılım Payı',agriculturalInsurance:'Genel Tarım Sigorta Fonu',tourismFund:'Turizm Teşvik Fonu'};
export const baseTaxes671=['gv','fif','gtsf','bandrol','rihtim','stopaj','stamp'] as const;
export type BaseTax671=typeof baseTaxes671[number];
export type FundRule671={key:FundKey671;source:string;article:string;from:string;until:string;status:'taxable'|'exempt'|'not_applicable';scope:string;proof?:string;basis:'invoice'|'cif'|'cif_plus';includeTaxes:BaseTax671[];percent:number;fixedTry:number;unit:'adet'|'1000 adet'|'net kg'|'brüt kg'|'litre';kdvIncluded:boolean};
export type FundResult671={key:FundKey671;amountTry:number;baseTry:number;kdvIncluded:boolean;source:string;article:string;status:FundRule671['status']};
const validDate=(x:unknown):x is string=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
const official=(x:unknown):x is string=>{try{const u=new URL(String(x));return u.protocol==='https:'&&u.hostname.endsWith('.gov.ct.tr')&&!u.username&&!u.password&&u.pathname.length>1}catch{return false}};
const text=(x:unknown)=>typeof x==='string'&&x.trim().length>=3&&x.length<=500;
const positive=(x:unknown)=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1e9;
export function validateFunds671(value:unknown,from?:string,until?:string):FundRule671[] {
 if(!Array.isArray(value)||value.length!==3||new Set(value.map(x=>x?.key)).size!==3)throw Error('V67.1: Üç fon için ayrı, açık kayıt gerekli (muaf / uygulanmaz dahil).');
 return value.map(r=>{
  if(!r||!fundKeys671.includes(r.key)||!official(r.source)||!text(r.article)||!text(r.scope)||!validDate(r.from)||!validDate(r.until)||r.from>r.until||
    (from&&r.from<from)||(until&&r.until>until)||!['taxable','exempt','not_applicable'].includes(r.status)||!['invoice','cif','cif_plus'].includes(r.basis)||
    !Array.isArray(r.includeTaxes)||r.includeTaxes.some((x:BaseTax671)=>!baseTaxes671.includes(x))||new Set(r.includeTaxes).size!==r.includeTaxes.length||
    (r.basis!=='cif_plus'&&r.includeTaxes.length>0)||!positive(r.percent)||r.percent>10000||!positive(r.fixedTry)||
    !['adet','1000 adet','net kg','brüt kg','litre'].includes(r.unit)||typeof r.kdvIncluded!=='boolean'||
    (r.status!=='taxable'&&(r.percent!==0||r.fixedTry!==0||!text(r.proof)))||
    (r.status==='taxable'&&r.percent===0&&r.fixedTry===0))throw Error('V67.1: '+String(r?.key||'fon')+' · Kaynak, madde, kapsam, tarih, matrah, oran, maktu/birim, KDV dahil durumu ve muafiyet kanıtını doğrulayın.');
  return {...r,includeTaxes:[...r.includeTaxes]};
 });
}
export type FundInputs671={date?:string;invoiceTry?:number;cifTry:number;quantity:number;unit:string;netWeightKg?:number;grossWeightKg?:number;taxes:Record<BaseTax671,number>};
const cents=(n:number)=>Math.round((n+Number.EPSILON)*100)/100;
function measurement671(r:FundRule671,x:FundInputs671){
 const u=x.unit.trim().toLocaleLowerCase('tr-TR');
 if(r.unit==='net kg')return x.netWeightKg;
 if(r.unit==='brüt kg')return x.grossWeightKg;
 if(r.unit==='litre')return ['lt','l','litre','liter'].includes(u)?x.quantity:undefined;
 if(r.unit==='1000 adet')return ['1000 ad.','1000 adet','1.000 adet'].includes(u)?x.quantity:['adet','ad','ad.','pcs','piece','pieces'].includes(u)?x.quantity/1000:undefined;
 return ['adet','ad','ad.','pcs','piece','pieces'].includes(u)?x.quantity:undefined;
}
export function calculateFunds671(rules:FundRule671[]|undefined,x:FundInputs671){
 const funds:FundResult671[]=[];const issues:string[]=[];
 if(!rules)return {funds,issues,totalTry:0,kdvAdditionTry:0};
 let clean:FundRule671[];try{clean=validateFunds671(rules)}catch(e){return {funds,issues:[(e as Error).message],totalTry:0,kdvAdditionTry:0}}
 for(const r of clean){
  if(!validDate(x.date)||x.date<r.from||x.date>r.until){issues.push(fundNames671[r.key]+' · Yürürlük tarihi dışında.');continue}
  if(r.status!=='taxable'){funds.push({key:r.key,amountTry:0,baseTry:0,kdvIncluded:r.kdvIncluded,source:r.source,article:r.article,status:r.status});continue}
  const base=r.basis==='invoice'?x.invoiceTry:r.basis==='cif'?x.cifTry:x.cifTry+r.includeTaxes.reduce((n,k)=>n+x.taxes[k],0);
  const measure=r.fixedTry>0?measurement671(r,x):0;
  if((r.percent>0&&(!positive(base)||Number(base)<=0))||(r.fixedTry>0&&(!positive(measure)||Number(measure)<=0))){issues.push(fundNames671[r.key]+' · Matrah veya maktu ölçü eksik.');continue}
  const amount=cents((r.percent>0?base!*r.percent/100:0)+r.fixedTry*measure!);
  if(!Number.isFinite(amount)||amount<0){issues.push(fundNames671[r.key]+' · Hesap sonucu geçersiz.');continue}
  funds.push({key:r.key,amountTry:amount,baseTry:r.percent>0?cents(base!):0,kdvIncluded:r.kdvIncluded,source:r.source,article:r.article,status:r.status});
 }
 // Do not partially activate a set of three if any selected rule is invalid.
 if(issues.length)return {funds:[],issues,totalTry:0,kdvAdditionTry:0};
 return {funds,issues,totalTry:cents(funds.reduce((n,r)=>n+r.amountTry,0)),kdvAdditionTry:cents(funds.reduce((n,r)=>n+(r.kdvIncluded?r.amountTry:0),0))};
}
export function fundIssues671(date:string,applied:FundRule671[]|undefined,approved:FundRule671[]|undefined,result?:ReturnType<typeof calculateFunds671>){
 if(!applied||!approved||JSON.stringify(applied)!==JSON.stringify(approved))return ['V67.1 · Üç ek mali yükümlülük için tarihli, onaylı ve kaleme uygulanmış dayanak gerekli.'];
 if(!validDate(date)||applied.some(r=>date<r.from||date>r.until))return ['V67.1 · Fon kuralının yürürlük tarihini doğrulayın.'];
 if(!result||result.funds.length!==3)return ['V67.1 · Fon hesabı tamamlanmadı.',...(result?.issues||[])];
 return result.issues;
}
