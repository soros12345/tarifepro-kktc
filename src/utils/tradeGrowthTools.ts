import { recalculateDeclaration } from './declarationEngine';
import type { DeclarationHeaderData, DeclarationLineItem } from '../types/tariff';

const tradeGuide='https://tarifepro-ticaret.yasar12345.chatgpt.site/';
const customs='https://gumruk.gov.ct.tr/';
const permits='https://ticaret.gov.ct.tr/MEVZUAT/DIS-TICARET-MEVZUATI';
export const guideTopics=[
  {id:'makine-yedek-parca',title:'KKTC’ye makine ve yedek parça ithalatı',description:'Makine ve yedek parça için ürün tanımı, sınıflandırma, evrak ve ön maliyet adımları.',
    steps:['Ürün modeli, işlevi, malzemesi ve parça numarasını faturada ya da teknik katalogda belgeleyin.',
      'Bağımsız makine, parça ve aksesuar için tarife açıklamalarını ve ilgili bölüm notlarını inceleyin.',
      'Fatura, çeki listesi ve taşıma belgesi üzerinden miktar ve ağırlık kontrolü yapın.']},
  {id:'gida',title:'KKTC’ye gıda ithalatı',description:'Gıda ithalatı için etiket, izin ve sevkiyat öncesi kontrol adımları.',
    steps:['İçerik, ambalaj, saklama koşulu ve son kullanma tarihini üreticiden alın.',
      'Ürünün türüne ve menşeine göre ilgili kurumdan ön izin veya sağlık belgesi gerekliliğini teyit edin.',
      'Parti numarası, miktar, soğuk zincir ve taşıma belgelerini dosyaya bağlayın.']},
  {id:'tekstil',title:'KKTC’ye tekstil ithalatı',description:'Tekstilde lif oranları, menşe, ticari evrak ve navlun hesabı.',
    steps:['Lif bileşimi, örme veya dokuma yapısı ve ürün kullanımını tedarikçiyle doğrulayın.',
      'Ürün bazında faturayı ve çeki listesini eşleştirin. Menşe beyanının kapsamını teyit edin.',
      'Kur, navlun ve sigorta bilgilerini ön hesapta ayrı ayrı gösterin.']},
  {id:'ihracat',title:'KKTC ticari ihracat evrakları',description:'İhracat öncesi fatura, taşıma, hedef ülke ve izin kontrolü.',
    steps:['Ürün, miktar, teslim şekli ve hedef ülke şartlarını alıcıyla doğrulayın.',
      'Ticari fatura, çeki listesi ve taşıma belgesi için aynı ürün ve referans bilgilerini kullanın.',
      'Eşyaya ve varış ülkesine göre ihracat izni ve menşe belgesi gerekliliklerini teyit edin.']},
] as const;

export type Scenario = {title:string;currency:DeclarationHeaderData['currency'];incoterm:string;transport:string;rate:number;goods:number;
  freight:number;insurance:number;local:number};
export const tryMoney=(value:number)=>value.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
export function scenarioFromDeclaration(title:string, header:DeclarationHeaderData, lines:DeclarationLineItem[]):Scenario {
  const rate=header.currency==='TRY'?1:header.exchangeRate;
  const convert=(amount:number,custom?:number)=>custom===undefined||rate<=0?amount:Math.round(amount*custom/rate*100)/100;
  return {title,currency:header.currency,incoterm:header.incoterm||'FOB',
    transport:header.transportMode==='air'?'Hava':header.transportMode==='land'?'Kara':'Deniz',rate,
    goods:lines.reduce((sum,line)=>sum+Math.max(0,line.totalFob+(line.valuationAdjustment??0)),0),
    freight:convert(header.totalFreightAmount,header.freightRateTry),insurance:convert(header.totalInsuranceAmount,header.insuranceRateTry),local:header.domesticExpensesTry};
}
export function calculateScenario(input:Scenario,header:DeclarationHeaderData,lines:DeclarationLineItem[]){
  const original=lines.reduce((sum,line)=>sum+Math.max(0,line.totalFob+(line.valuationAdjustment??0)),0);
  const amounts=[input.rate,input.goods,input.freight,input.insurance,input.local];
  if(!lines.length||!original||amounts.some(value=>!Number.isFinite(value)||value<0)||!input.goods||input.currency!=='TRY'&&!input.rate)return;
  // Preserve the proportions of the original declaration lines and allocate rounding residue to the last positive line.
  const positiveLines=lines.filter(line=>line.totalFob+(line.valuationAdjustment??0)>0);
  let allocated=0;
  const cents=Math.round(input.goods*100);
  const adjusted=lines.map(line=>{
    const value=Math.max(0,line.totalFob+(line.valuationAdjustment??0));
    const share=value<=0?0:line===positiveLines.at(-1)?cents-allocated:
      Math.min(cents-allocated,Math.round(value/original*cents));
    allocated+=share;
    return {...line,totalFob:share/100,valuationAdjustment:0};
  });
  const {totals}=recalculateDeclaration({...header,currency:input.currency,exchangeRate:input.currency==='TRY'?1:input.rate,incoterm:input.incoterm,
    invoiceIncludesFreight:undefined,invoiceIncludesInsurance:undefined,freightRateTry:undefined,insuranceRateTry:undefined,
    totalFreightAmount:input.freight,totalInsuranceAmount:input.insurance,domesticExpensesTry:input.local},adjusted);
  return {cif:totals.totalCifTry,tax:totals.totalTaxesTry,total:totals.grandTotalCostTry};
}
const escape=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]??char);
export function campaignLink(channel:string,name:string){
  const url=new URL(tradeGuide);
  url.search=new URLSearchParams({utm_source:'tarifepro',utm_medium:channel,utm_campaign:name}).toString();
  return url.href;
}
function page(title:string,description:string,body:string){
  return '<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+escape(title)+'</title><meta name="description" content="'+escape(description)+'"><style>'+
    'body{font:16px system-ui;margin:auto;max-width:52rem;padding:1.5rem;color:#152c46;background:#f7faff}h1{line-height:1.2}a{color:#154c8a}'+
    'label{display:block;margin:.6rem 0}input,button{font:inherit;padding:.35rem}output{font-size:1.15rem;font-weight:bold}</style>'+
    '<main><h1>'+escape(title)+'</h1>'+body+'</main></html>';
}
export function corridorDocument(title:string,checks:readonly string[],campaignUrl:string){
  const description=title+' için fatura, izin, navlun ve ön maliyet kontrol listesi.';
  const url=new URL(campaignUrl);
  if(url.origin!==new URL(tradeGuide).origin)throw new Error('Ticaret Rehberi bağlantısı gerekli.');
  return page(title+' | KKTC ithalat rehberi',description,'<p>'+escape(description)+'</p><h2>Sevkiyat öncesi kontrol</h2><ol>'+
    checks.map(step=>'<li>'+escape(step)+'</li>').join('')+'</ol><h2>Ön hesap ve uzman yardımı</h2>'+
    '<p><a href="'+escape(url.href)+'">Ticaret Rehberi’nde işlem maliyetini hesapla</a></p>'+
    '<p><a href="'+customs+'">Gümrük ve Rüsumat Dairesi</a> · <a href="'+permits+'">Ticaret Dairesi mevzuatı</a></p>');
}
export function guideDocument(topic:typeof guideTopics[number]){
  return page(topic.title,topic.description,'<p>'+escape(topic.description)+'</p><ol>'+
    topic.steps.map(step=>'<li>'+escape(step)+'</li>').join('')+'</ol><p><a href="'+customs+'">Gümrük ve Rüsumat Dairesi</a> · <a href="'+permits+'">Ticaret Dairesi mevzuatı</a></p>'+
    '<p><a href="'+escape(campaignLink('arama',topic.id))+'">İşlemini hesapla veya uzman yardımı iste</a></p>');
}
export function widgetDocument(brand:string){
  const fields=[['goods','Mal bedeli'],['freight','Navlun'],['insurance','Sigorta'],['rate','Kur (TL)']];
  return page(brand.trim()||'TarifePro CIF ön hesabı','Mal bedeli, navlun ve sigorta ile CIF ön hesabı.',
    '<p>Mal bedeli, navlun ve sigortayı aynı para biriminde girin. CIF toplamı kur ile TL’ye çevrilir.</p><form>'+
    fields.map(([name,label])=>'<label>'+label+' <input name="'+name+'" type="number" min="'+(name==='rate'?'0.000001':'0')+
      '" step="any" value="'+(name==='rate'?'1':'0')+'" required></label>').join('')+
    '<button type="submit">CIF hesapla</button></form><p><output aria-live="polite"></output></p><p>Vergi, liman ve yerel giderleri ayrıntılı hesapta inceleyin.</p>'+
    '<p><a target="_blank" rel="noopener" href="'+escape(campaignLink('widget',brand.trim()||'tarifepro'))+'">Ticaret Rehberi’nde ayrıntılı hesap</a></p>'+
    '<script>const form=document.querySelector("form");form.addEventListener("submit",event=>{event.preventDefault();const values=new FormData(form);'+
    'const total=(Number(values.get("goods"))+Number(values.get("freight"))+Number(values.get("insurance")))*Number(values.get("rate"));'+
    'document.querySelector("output").textContent=Number.isFinite(total)?new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY"}).format(total):"Tutarları kontrol edin.";});</script>');
}
export function embedSnippet(source:string){
  const url=new URL(source);
  if(url.protocol!=='https:'||url.username||url.password)throw new Error('Yayımladığınız widget için HTTPS bağlantısı girin.');
  return '<iframe title="TarifePro CIF hesaplayıcısı" src="'+escape(url.href)+'" loading="lazy" width="100%" height="510" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe>';
}
export function exportedComparison(brand:string, rows:{scenario:Scenario;result:NonNullable<ReturnType<typeof calculateScenario>>}[]){
  return page(brand.trim()||'TarifePro', 'İthalat maliyeti senaryoları',
    '<h2>İthalat maliyeti karşılaştırması</h2><p>Beyan kalemlerinden üretilen ön hesap.</p>'+
    rows.map(({scenario,result})=>'<h3>'+escape(scenario.title)+'</h3><p>'+escape([scenario.currency,scenario.incoterm,scenario.transport].join(' · '))+
      ' · Kur '+escape(String(scenario.rate))+' · CIF '+escape(tryMoney(result.cif))+' · Vergi '+escape(tryMoney(result.tax))+
      ' · Toplam '+escape(tryMoney(result.total))+'</p>').join(''));
}
