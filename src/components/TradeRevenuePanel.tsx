import {useState,type FormEvent} from 'react';
import {enums,recordFields,type GrowthRecord} from '../../tradeGrowth';
import type {DeclarationHeaderData,DeclarationLineItem} from '../types/tariff';
import {downloadTextFile,copyTextToClipboard} from '../utils/csvHelper';
import {corridorDocument,tryMoney} from '../utils/tradeGrowthTools';
import {channelPackage,commercialTotals,corridorGuides,paymentMessage} from '../utils/tradeRevenue';

type Kind='offer'|'bill'|'repeat'|'target';
type Page=Kind|'traffic';
type Values=Record<string,string|number|boolean>;
type Input=[key:string,label:string,type?:'number'|'date'|'url'];
const tabNames={traffic:'Rota kampanyaları',bill:'Hizmet satışı ve tahsilat',offer:'Gelen teklifleri kıyasla',repeat:'Tedarikçi geçmişi',target:'Maliyet hedefi'};
const fields:Record<Kind,Input[]>={
  bill:[['reference','Dosya referansı'],['title','Satılan hizmet'],['checklist','Dahil olanlar'],['price','Anlaşılan bedel (TL)','number'],
    ['paid','Banka / kasa üzerinden doğrulanan tutar (TL)','number'],['method','Ödeme yöntemi'],['billStage','Tahsilat durumu'],
    ['paymentLink','İşletmenin banka veya ödeme kuruluşu bağlantısı','url'],['receipt','Tahsilat referansı']],
  offer:[['reference','Teklif talebi referansı'],['title','Hizmet sağlayıcı'],['service','Hizmet'],['price','Baz fiyat (TL)','number'],
    ['extras','Dahil olmayan ek giderler (TL)','number'],['days','Tahmini teslim (gün)','number'],['until','Teklif geçerlilik sonu','date'],['checklist','Kapsam ve dahil olmayan giderler']],
  repeat:[['reference','Dosya referansı'],['title','Ürün'],['sku','Ürün kodu'],['supplier','Tedarikçi'],['route','Rota'],['quantity','Miktar','number'],
    ['unit','Birim'],['currency','İşlem dövizi'],['rate','İşlem kuru (TL)','number'],['price','Gerçekleşen toplam maliyet (TL)','number'],
    ['freight','Gerçekleşen navlun (TL)','number'],['days','Gerçekleşen teslim (gün)','number']],
  target:[['reference','Beyan / fatura referansı'],['title','Hedef adı'],['currency','Beyan dövizi'],['price','Hedef birim maliyet (TL)','number']],
};
const field='block w-full rounded border border-slate-300 bg-transparent px-2 py-2 dark:border-slate-700';
const button='rounded border border-slate-300 px-3 py-2 font-medium disabled:opacity-50 dark:border-slate-700';
const grid='grid gap-3 sm:grid-cols-2 lg:grid-cols-3';
const optional=new Set(['checklist','receipt','paymentLink']);
const dateNow=()=>new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeZone:'Asia/Nicosia'}).format(new Date());
const isPage=(value:Page):value is Kind=>value!=='traffic';

type Props={header:DeclarationHeaderData;lines:DeclarationLineItem[];records:GrowthRecord[];busy:boolean;
  onSave:(kind:Kind,value:Values,current?:GrowthRecord)=>Promise<void>;onDelete:(row:GrowthRecord)=>void};
export function TradeRevenuePanel({header,lines,records,busy,onSave,onDelete}:Props){
  const [page,setPage]=useState<Page>('traffic');
  const [routeIndex,selectRoute]=useState(0);
  const [channel,setChannel]=useState('whatsapp');
  const [edit,setEdit]=useState<GrowthRecord>();
  const [prefill,setPrefill]=useState<Values>({});
  const [filter,setFilter]=useState('');
  const [status,setStatus]=useState('');
  const route=corridorGuides[routeIndex];
  const campaign=channelPackage(route,channel);
  const totals=commercialTotals(records);
  const reference=header.invoiceNumber||'';
  const single=lines.length===1?lines[0]:undefined;
  const archived=records.filter(row=>row.kind==='repeat');
  const pageRows=records.filter(row=>row.kind===page&&Object.values(row.data).join(' ').toLocaleLowerCase('tr').includes(filter.toLocaleLowerCase('tr').trim()));
  const offers=pageRows.filter(row=>row.kind==='offer').sort((a,b)=>Number(a.data.price)+Number(a.data.extras)-Number(b.data.price)-Number(b.data.extras));
  function go(next:Page){setPage(next);setEdit(undefined);setFilter('');setPrefill({});setStatus('');}
  async function copy(value:string,label:string){
    setStatus(await copyTextToClipboard(value)?label:'Panoya kopyalanamadı.');
  }
  function submit(event:FormEvent<HTMLFormElement>,kind:Kind){
    event.preventDefault();
    const form=event.currentTarget;
    const data=new FormData(form);
    const values=Object.fromEntries(fields[kind].map(([key,,type])=>[key,type==='number'?Number(data.get(key)):String(data.get(key)??'')]));
    setStatus('');
    void onSave(kind,values,edit).then(()=>{form.reset();setPrefill({});setEdit(undefined);setStatus('Kayıt kaydedildi.');}).catch(error=>setStatus((error as Error).message));
  }
  function repeatFrom(row:GrowthRecord){
    const {title,sku,supplier,route,quantity,unit,currency,rate,freight}=row.data;
    setEdit(undefined);
    setPrefill({title,sku,supplier,route,quantity,unit,currency,rate,freight,reference,price:0,days:0});
    setStatus('Yeni sevkiyat taslağı. Gerçekleşen maliyeti ve teslim süresini gir.');
  }
  return <section className="space-y-4 rounded-lg border border-slate-300 p-4 dark:border-slate-700">
    <h3 className="text-lg font-semibold">KKTC satış ve müşteri kazanımı</h3>
    <nav className="flex flex-wrap gap-2" aria-label="KKTC satış araçları">
      {Object.entries(tabNames).map(([key,label])=><button className={button+' aria-pressed:border-blue-600'} aria-pressed={page===key}
        key={key} type="button" onClick={()=>go(key as Page)}>{label}</button>)}
    </nav>
    {page==='traffic'&&<>
      <div className={grid}>
        <label>İthalat rotası<select className={field} value={routeIndex} onChange={e=>selectRoute(Number(e.target.value))}>
          {corridorGuides.map((item,index)=><option value={index} key={item.id}>{item.name}</option>)}</select></label>
        <label>Kampanya kanalı<select className={field} value={channel} onChange={e=>setChannel(e.target.value)}>
          <option value="whatsapp">WhatsApp</option><option value="ortak">İş ortağı sitesi</option><option value="sosyal">Sosyal medya</option><option value="qr">Afiş / QR bağlantısı</option>
        </select></label>
      </div>
      <label>Paylaşılacak rota içeriği<textarea className={field} rows={7} readOnly value={campaign.message}/></label>
      <div className="flex flex-wrap gap-2">
        <button className={button} type="button" onClick={()=>void copy(campaign.url,'Kampanya bağlantısı kopyalandı.')}>Kampanya bağlantısını kopyala</button>
        <button className={button} type="button" onClick={()=>void copy(campaign.message,'Rota mesajı kopyalandı.')}>Mesajı kopyala</button>
        <a className={button} href={campaign.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp paylaşım ekranı</a>
        <button className={button} type="button" onClick={()=>downloadTextFile('kktc-'+route.id+'.txt',campaign.message,'text/plain;charset=utf-8')}>Rota içeriğini indir</button>
        <button className={button} type="button" onClick={()=>downloadTextFile('kktc-'+route.id+'.html',corridorDocument(route.name,route.checks,campaign.url),
          'text/html;charset=utf-8')}>Yayımlanabilir rota sayfasını indir</button>
      </div>
    </>}
    {page==='bill'&&<>
      <p>Banka havalesini veya işletmenin kendi ödeme bağlantısını kullan. Banka veya kasa kayıtlarınla doğruladığın tahsilatı burada kaydet.</p>
      <div className={grid}><p>Hizmet bedeli <strong>{tryMoney(totals.billed)}</strong></p><p>Doğrulanmış tahsilat <strong>{tryMoney(totals.paid)}</strong></p>
        <p>Tam tahsil edilen dosya <strong>{totals.customers}</strong></p></div>
      {records.some(row=>row.kind==='review')&&<label>Ön inceleme kaydından hazırla
        <select className={field} value="" onChange={e=>{
          const row=records.find(item=>item.id===e.target.value&&item.kind==='review');
          if(row){setEdit(undefined);setPrefill({reference:row.data.reference,title:row.data.title,price:row.data.price,checklist:row.data.checklist});}
        }}>
          <option value="">İnceleme seç</option>{records.filter(row=>row.kind==='review').map(row=><option key={row.id} value={row.id}>{row.data.title} · {row.data.reference||'Referans girilecek'}</option>)}
        </select>
      </label>}
    </>}
    {page==='offer'&&<>
      <p>Aynı talep referansındaki teklifleri filtrele. Sıra, baz fiyat ve ek giderlerin toplamına göre belirlenir.</p>
      {!!offers.length&&<div className="overflow-auto"><table className="w-full text-left">
        <thead><tr><th>Sağlayıcı</th><th>Talep</th><th>Toplam TL</th><th>Teslim</th><th>Son geçerlilik</th></tr></thead>
        <tbody>{offers.map(row=><tr className="border-t" key={row.id}>
          <td>{row.data.title}</td><td>{row.data.reference}</td><td>{tryMoney(Number(row.data.price)+Number(row.data.extras))}</td>
          <td>{row.data.days} gün</td><td>{row.data.until}{String(row.data.until)<dateNow()?' · Süresi doldu':''}</td>
        </tr>)}</tbody></table></div>}
    </>}
    {page==='repeat'&&<p>Ürün koduna göre gerçek sevkiyatları bul. Önceki tedarikçi ve rota bilgilerini kullanarak yeni sevkiyat taslağı aç.</p>}
    {page==='target'&&<p>Aynı referansı ve dövizi kullanan tek kalemli açık beyanda hedefi anlık karşılaştırır. Beyandaki kur veya gider değiştiğinde sonuç güncellenir.</p>}
    {isPage(page)&&<>
      <form key={page+':'+(edit?.id??JSON.stringify(prefill))} className={grid} onSubmit={event=>submit(event,page)}>
        {fields[page].map(([key,label,type])=>{
          const schema=(recordFields[page] as Record<string,number|readonly string[]>)[key];
          const defaults:Values={reference,currency:header.currency,rate:header.currency==='TRY'?1:header.exchangeRate,
            ...(page==='repeat'&&single?{title:single.rawDescription,sku:single.productCode??'',quantity:single.quantity,unit:single.unit}:{})};
          const value=String(edit?.data[key]??prefill[key]??defaults[key]??'');
          return <label key={key}>{label}{Array.isArray(schema)?<select name={key} className={field} defaultValue={value}>
            {schema.map(option=><option key={option}>{option}</option>)}
          </select>:<input className={field} name={key} type={type??'text'} defaultValue={value}
            min={type==='number'?0:undefined} step={type==='number'?key==='days'?1:'any':undefined}
            maxLength={typeof schema==='number'&&type!=='number'?schema:undefined} required={!optional.has(key)&&!['extras','paid','freight'].includes(key)}/>}</label>;
        })}
        <div className="flex items-end gap-2"><button className={button} disabled={busy}>{edit?'Güncelle':'Kaydet'}</button>
          {edit&&<button className={button} type="button" onClick={()=>setEdit(undefined)}>Vazgeç</button>}</div>
      </form>
      <label>Kayıtları filtrele<input className={field} placeholder="Dosya referansı, firma veya ürün kodu" value={filter} onChange={e=>setFilter(e.target.value)}/></label>
      <ul className="divide-y">{pageRows.map(row=>{
        const comparable=single&&reference===row.data.reference&&header.currency===row.data.currency&&single.quantity>0&&
          (header.currency==='TRY'||header.exchangeRate>0)&&single.calcResult.cifTry>0;
        const unitCost=comparable?single.calcResult.totalCostTry/single.quantity:undefined;
        const similar=row.kind==='repeat'?archived.filter(item=>item.data.sku===row.data.sku&&item.data.unit===row.data.unit).slice(0,3):[];
        return <li className="space-y-2 py-3" key={row.id}>
          <p><strong>{row.data.title}</strong> · {row.data.reference}</p>
          {row.kind==='bill'&&<p>{row.data.billStage} · {row.data.method} · Kalan {tryMoney(Number(row.data.price)-Number(row.data.paid))}</p>}
          {row.kind==='offer'&&<p>{row.data.service} · {row.data.checklist}</p>}
          {row.kind==='target'&&<p>Hedef {tryMoney(Number(row.data.price))} / birim
            {unitCost===undefined?' · Bu hedefe ait beyanı aç.':' · Açık beyan '+tryMoney(unitCost)+' / birim · '+(unitCost<=Number(row.data.price)?'Hedefe ulaşıldı':'Hedefin üstünde')}</p>}
          {row.kind==='repeat'&&<><p>{row.data.sku} · {row.data.supplier} · {row.data.route}</p>
            <ul>{similar.map(item=><li key={item.id}>{item.data.reference} · {item.data.currency} kur {item.data.rate} ·
              {' '}{tryMoney(Number(item.data.freight))} navlun · {item.data.days} gün · {tryMoney(Number(item.data.price)/Number(item.data.quantity))} / {item.data.unit}</li>)}</ul></>}
          <div className="flex flex-wrap gap-4">
            <button type="button" className="underline" onClick={()=>setEdit(row)}>Düzenle</button>
            <button type="button" className="underline" disabled={busy} onClick={()=>onDelete(row)}>Sil</button>
            {row.kind==='repeat'&&<button type="button" className="underline" onClick={()=>repeatFrom(row)}>Yeni sevkiyata kopyala</button>}
            {row.kind==='bill'&&['Ödeme bekliyor','Kısmi ödeme'].includes(String(row.data.billStage))&&
              <button type="button" className="underline" onClick={()=>void copy(paymentMessage(row),'Müşteri ödeme metni kopyalandı.')}>Ödeme metnini kopyala</button>}
          </div>
        </li>;
      })}</ul>
    </>}
    {status&&<p role="status">{status}</p>}
  </section>;
}
