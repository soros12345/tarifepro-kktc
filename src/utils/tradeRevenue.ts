import type {GrowthRecord} from '../../tradeGrowth';
import {campaignLink,tryMoney} from './tradeGrowthTools';

export const corridorGuides = [
  {id:'turkiye',name:'Türkiye → KKTC',checks:['Fatura, çeki listesi ve taşıma belgesindeki miktarları karşılaştır.','Menşe belgesini ve eşya bazlı ön izinleri dosya özelinde teyit et.','Liman ve yurtiçi teslim giderlerini taşıma teklifinde ayır.']},
  {id:'ingiltere',name:'Birleşik Krallık → KKTC',checks:['GBP teklifini TL’ye çevirirken kur tarihini kaydet.','İhracat çıkış ve taşıma belgelerini teslim şekliyle karşılaştır.','Navlun, sigorta ve varış masraflarını ayrı kalemlerde iste.']},
  {id:'japonya',name:'Japonya → KKTC',checks:['JPY tutar ve kur birimini kontrol et.','Japonca belge ve teknik ürün açıklamasını ticari fatura ile eşleştir.','Aktarma, sigorta ve tahmini teslim süresini tekliflere ayrı yaz.']},
] as const;

export function channelPackage(route:typeof corridorGuides[number],channel:string) {
  const url=campaignLink(channel,route.id+'-kktc');
  const heading=route.name+' | Ticaret maliyeti ve belge kontrolü';
  const message=heading+'\n\n'+route.checks.map(item=>'• '+item).join('\n')+
    '\n\nÖn maliyet hesabı ve uzman inceleme talebi\n'+url;
  return {heading,url,message,whatsapp:'https://wa.me/?text='+encodeURIComponent(message)};
}
export function commercialTotals(records:GrowthRecord[]){
  const bills=records.filter(row=>row.kind==='bill'&&row.data.billStage!=='İptal');
  return {
    billed:bills.reduce((sum,row)=>sum+Number(row.data.price),0),
    paid:bills.reduce((sum,row)=>sum+Number(row.data.paid),0),
    customers:new Set(bills.filter(row=>row.data.billStage==='Tahsil edildi').map(row=>row.data.reference)).size,
  };
}
export function paymentMessage(bill:GrowthRecord){
  const data=bill.data;
  if(data.billStage==='İptal'||data.billStage==='Tahsil edildi')throw new Error('Bu dosya için açık ödeme yok.');
  const remaining=Number(data.price)-Number(data.paid);
  return [String(data.title),'Dosya '+data.reference,'Hizmet kapsamı '+(data.checklist||'Dosyada belirtilen ön inceleme'),
    'Kalan tutar '+tryMoney(remaining),'Ödeme yöntemi '+data.method,
    data.paymentLink?String(data.paymentLink):'Ödeme bilgilerini sağlayıcıdan teyit edin.'].join('\n');
}
