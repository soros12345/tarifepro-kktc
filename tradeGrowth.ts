export const recordKinds = ['scenario','quote','watch','partner','review','campaign','offer','bill','repeat','target'] as const;
export type RecordKind = typeof recordKinds[number];
const reference = 120;
const enums = {
  service:['Nakliye','Gümrükleme','Nakliye ve gümrükleme','Antrepo','Sigorta'],
  stage:['Taslak','İletildi','Teklif alındı','Kazanıldı','Kapandı'],
  review:['İlk evrak kontrolü','Ayrıntılı dosya incelemesi','GTİP görüşü'],
  reviewStage:['Bekliyor','İncelemede','Tamamlandı','İptal'],
  channel:['Arama','Hesaplayıcı','İş ortağı','Bülten','Doğrudan'],
  currency:['TRY','USD','EUR','GBP','JPY'],
  incoterm:['EXW','FCA','FOB','CFR','CIF','CPT','CIP','DAP','DPU','DDP'],
  transport:['Deniz','Hava','Kara'],
} as const;

const positive = 1e14;
export const recordFields = {
  scenario:{reference,title:100,currency:enums.currency,incoterm:enums.incoterm,transport:enums.transport,
    rate:1e6,goods:positive,freight:positive,insurance:positive,local:positive,cif:positive,tax:positive,total:positive},
  quote:{reference,title:120,route:120,service:enums.service,partner:120,load:400,source:enums.channel,
    status:enums.stage,consent:true,offer:positive,won:positive},
  watch:{title:120,gtip:12,route:120,source:180},
  partner:{title:120,route:120,service:enums.service,email:180,website:350,featured:true},
  review:{reference,title:120,tier:enums.review,checklist:420,status:enums.reviewStage,price:positive,paid:positive},
  campaign:{title:120,source:enums.channel,visits:1e9,calculations:1e9,quotes:1e9,customers:1e9,revenue:positive},
  offer:{reference,title:120,days:365,until:10,price:positive,extras:positive,checklist:420,service:enums.service},
  bill:{reference,title:120,price:positive,paid:positive,paymentLink:350,receipt:120,checklist:420,
    method:['Banka havalesi','Banka / ödeme kuruluşu bağlantısı','Elden'], billStage:['Ödeme bekliyor','Kısmi ödeme','Tahsil edildi','İptal']},
  repeat:{reference,title:120,route:120,sku:80,supplier:120,quantity:1e8,unit:80,currency:enums.currency,rate:1e6,price:positive,freight:positive,days:365},
  target:{reference,title:120,currency:enums.currency,price:positive},
} as const;
type Primitive = string|number|boolean;
type FieldValue<T> = T extends readonly string[] ? T[number] : T extends true ? boolean : number|string;
export type GrowthInput<K extends RecordKind> = {[P in keyof typeof recordFields[K]]: FieldValue<typeof recordFields[K][P]>};
export type GrowthRecord = {id:string;kind:RecordKind;data:Record<string,Primitive>;revision:number;updated_at:string};
const numericFields=new Set(['rate','goods','freight','insurance','local','cif','tax','total','offer','won','price','paid','visits','calculations','quotes','customers','revenue','extras','days','quantity']);
const optionalFields=new Set(['reference','partner','website','email','checklist','gtip','receipt','paymentLink']);
const websiteProtocols=['https:','http:'];
export function cleanGrowthRecord(kind:RecordKind,value:unknown):Record<string,Primitive>{
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Kayıt alanları gerekli.');
  const input=value as Record<string,unknown>;
  const data:Record<string,Primitive>={};
  for(const [key,rule] of Object.entries(recordFields[kind])){
    const raw=input[key];
    if(rule===true){
      if(typeof raw!=='boolean')throw new Error('Onay alanını kontrol edin.');
      data[key]=raw;
    }else if(Array.isArray(rule)){
      if(typeof raw!=='string'||!rule.includes(raw))throw new Error('Seçim alanını kontrol edin.');
      data[key]=raw;
    }else if(numericFields.has(key)&&typeof rule==='number'){
      if(typeof raw!=='number'||!Number.isFinite(raw)||raw<0||raw>rule)throw new Error('Tutar ve adetler geçerli olmalı.');
      if(['visits','calculations','quotes','customers'].includes(key)&&!Number.isInteger(raw))throw new Error('Ziyaret ve işlem sayıları tam sayı olmalı.');
      data[key]=raw;
    }else{
      const field=typeof raw==='string'?raw.trim():'';
      if(typeof rule!=='number'||(!field&&!optionalFields.has(key))||field.length>rule)throw new Error('Zorunlu metin alanlarını veya metin uzunluklarını kontrol edin.');
      data[key]=field;
    }
  }
  if(kind==='watch'&&data.gtip&&!/^\d{2,12}$/.test(String(data.gtip)))throw new Error('GTİP öneki 2–12 hane olmalı.');
  if(kind==='partner'&&data.website){
    let url: URL;
    try{url=new URL(String(data.website));}catch{throw new Error('Geçerli bir web adresi girin.');}
    if(!websiteProtocols.includes(url.protocol)||url.username||url.password)throw new Error('Güvenli bir web adresi girin.');
  }
  if(kind==='partner'&&data.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email)))throw new Error('Geçerli e-posta adresi girin.');
  if(kind==='quote'&&data.status!=='Taslak'&&!data.consent)throw new Error('İletim veya sonuç kaydı için müşteri paylaşım onayı gerekli.');
  if(kind==='offer'&&(!data.reference||!/^\d{4}-\d{2}-\d{2}$/.test(String(data.until))||!Number.isInteger(data.days)))throw new Error('Talep referansı, geçerlilik tarihi ve tam gün bilgisi gerekli.');
  if(kind==='repeat'&&(!data.reference||Number(data.quantity)<=0||Number(data.rate)<=0||!Number.isInteger(data.days)))throw new Error('Dosya referansı, pozitif miktar, kur ve tam gün bilgisi gerekli.');
  if(kind==='target'&&(!data.reference||Number(data.price)<=0))throw new Error('Fatura veya beyan referansı ve pozitif hedef gerekli.');
  if(kind==='bill'){
    const {price,paid,billStage,paymentLink,method,receipt}=data;
    if(!data.reference||Number(price)<=0||Number(paid)>Number(price)||
      (billStage!=='İptal'&&(billStage==='Tahsil edildi'?paid!==price:billStage==='Kısmi ödeme'?(Number(paid)<=0||paid===price):Number(paid)!==0))||
      (Number(paid)>0&&!receipt))throw new Error('Dosya referansı, ödeme durumu, tutar ve varsa tahsilat referansı gerekli.');
    if(method==='Banka / ödeme kuruluşu bağlantısı'){
      let url:URL;
      try{url=new URL(String(paymentLink));}catch{throw new Error('Geçerli ödeme adresi gerekli.');}
      if(url.protocol!=='https:'||url.username||url.password)throw new Error('Ödeme bağlantısı HTTPS olmalı.');
    }else data.paymentLink='';
  }
  if(kind==='scenario'&&(Number(data.rate)<=0||Number(data.goods)<=0))throw new Error('Pozitif kur ve mal bedeli gerekli.');
  return data;
}
export {enums};
