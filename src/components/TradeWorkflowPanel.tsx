import { useEffect, useState,type FormEvent } from 'react';
import type { DeclarationHeaderData, DeclarationLineItem, DeclarationDocumentFile } from '../types/tariff';
import { cleanCode, cleanKey, documentDifferences, documentKinds, matchingNotice, remaining, standardCosts,
  type DocumentFact,type TradeWorkflow,type LawNotice,type Cost,type SupplierLayout } from '../utils/tradeWorkflow';
import type { DeclarationSummaryTotals } from "../utils/declarationEngine";
import { makeRevision } from "../utils/declarationReview";
import { downloadTextFile } from '../utils/csvHelper';

const field='block w-full rounded border bg-transparent p-2';
const button='rounded border px-3 py-2 font-medium disabled:opacity-50';
const grid='grid gap-2 sm:grid-cols-2 lg:grid-cols-4';
const money=(amount:number)=>amount.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
const stages=['Evrak bekleniyor','İncelemede','Ek evrak gerekli','Tamamlandı'];
const sections={documents:'Evrak kontrolü',catalog:'Firma kataloğu',laws:'Mevzuat',cost:'Maliyet',orders:'Sipariş ve sevkiyat',portal:'Müşteri portalı',corrections:'Beyan düzeltmeleri',dashboard:'İş hacmi ve tarifeler'};
type Card={sku:string;model:string;material:string;origin:string;unit:string;gtip:string;description:string;rationale:string;documents:string;updated_at?:string;history?:{at:string;card:Card}[]};
type Portal={id:string;reference:string;requested:string;status:string;expires:string;uploads:{id:string;name:string;kind:string}[]};
type Summary={company:string;reference:string;workflow:{due?:string;stage?:string;customer?:string;processed?:number};documentCount:number};
type Props={header:DeclarationHeaderData;lines:DeclarationLineItem[];totals:DeclarationSummaryTotals;documents:DeclarationDocumentFile[];
  dossier?:string;approved:boolean;onChange:(patch:Partial<TradeWorkflow>)=>void;onSuggest:(lineId:string,code:string)=>void;
  onDocument:(file:DeclarationDocumentFile)=>void};
const blankFact:DocumentFact={id:'',kind:'invoice',file:'',page:1,row:'',sku:''};
const emptyCosts:Cost[]=standardCosts.map(label=>({label,note:''}));
function localToday(){
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia',dateStyle:'short'}).format(new Date());
}
function readFields(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=new FormData(event.currentTarget);
  return (name:string)=>String(form.get(name)??'').trim();
}
const Text=({label,name,type='text',required=false,max=150}:{label:string;name:string;type?:string;required?:boolean;max?:number})=>
  <label>{label}<input className={field} name={name} type={type} required={required} maxLength={max}/></label>;

export function TradeWorkflowPanel({header,lines,totals,documents,dossier,approved,onChange,onSuggest,onDocument}:Props){
  const [tab,setTab]=useState<keyof typeof sections>('documents');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [fact,setFact]=useState(blankFact);
  const [cards,setCards]=useState<Card[]>([]);
  const [catalogScope,setCatalogScope]=useState('');
  const [caseList,setCaseList]=useState<Portal[]>([]);
  const [link,setLink]=useState('');
  const [summaries,setSummaries]=useState<Summary[]>([]);
  const [settings,setSettings]=useState<{kind:string;entry:LawNotice|SupplierLayout}[]>([]);
  useEffect(()=>{api('settings').then(setSettings).catch(()=>{});},[]);
  const [orderIndex,setOrderIndex]=useState(0);
  const workflow=header.tradeWorkflow??{};
  const facts=workflow.facts??[];
  const costs=workflow.costs??emptyCosts;
  const orders=workflow.orders??[];
  const notices=settings.filter(row=>row.kind==='notice').map(row=>row.entry as LawNotice);
  const layouts=settings.filter(row=>row.kind==='layout').map(row=>row.entry as SupplierLayout);
  const corrections=workflow.corrections??[];
  const today=localToday();
  const date=header.declarationRegistrationDate||today;
  const relevant=notices.filter(notice=>matchingNotice(notice,date,lines));
  const totalCost=(key:'quote'|'forecast'|'actual')=>costs.reduce((sum,cost)=>sum+(cost[key]??0),0);
  async function api(route:string,body?:object){
    const response=await fetch('/api/trade-workflow/'+route,{method:body?'POST':'GET',
      headers:body?{'Content-Type':'application/json'}:undefined,body:body&&JSON.stringify(body)});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||'İşlem tamamlanamadı.');
    return result;
  }
  async function run(action:()=>Promise<void>){
    setBusy(true);setMessage('');
    try{await action();}catch(error){setMessage((error as Error).message);}finally{setBusy(false);}
  }
  const query=new URLSearchParams({tax:header.importerTaxNo,...(dossier?{dossier}:{})});
  const matchingCards=catalogScope===query.toString()?cards:[];
  function candidate(line:DeclarationLineItem,card:Card){
    return [
      [line.productCode,card.sku],[line.productModel,card.model],[line.productMaterial,card.material],
      [line.originCountryOverride||header.originCountry,card.origin],[line.unit,card.unit],
    ].every(([current,known])=>current&&known&&cleanKey(current)===cleanKey(known));
  }
  function saveFact(event:FormEvent){
    event.preventDefault();
    if(!fact.file.trim()||!Number.isInteger(fact.page)||fact.page<1||Boolean(fact.row.trim())!==Boolean(fact.sku.trim())){
      setMessage('Kaynak ve sayfa gerekli. Ürün kaydı için satır ve ürün kodunu birlikte girin.');return;
    }
    if(facts.length>=200&&!fact.id){setMessage('Bir dosyada 200 kaynak satırı tutulabilir.');return;}
    onChange({facts:fact.id?facts.map(row=>row.id===fact.id?fact:row):[...facts,{...fact,id:crypto.randomUUID()}]});
    setFact(blankFact);setMessage('Belge kaydı işlendi.');
  }
  function addNotice(event:FormEvent<HTMLFormElement>){
    const get=readFields(event);
    const source=get('url');
    let hostname='';
    try{const url=new URL(source);if(url.protocol==='https:')hostname=url.hostname;}catch{}
    const notice:LawNotice={title:get('title'),prefix:cleanCode(get('prefix')),date:get('date'),until:get('until'),url:source,effect:get('effect')};
    if(!/^[\da-z.-]+\.gov\.ct\.tr$/i.test(hostname)||!/^\d{2,12}$/.test(notice.prefix)||!notice.date||
      (notice.until&&notice.until<notice.date)){setMessage('KKTC resmî kaynak adresi, geçerli GTİP öneki ve yürürlük tarihi gerekli.');return;}
    event.currentTarget.reset();
    void run(async()=>{await api('settings',{kind:'notice',entry:notice});setSettings(await api('settings'));setMessage('Mevzuat kaydı eklendi.');});
  }
  return <section className="space-y-4 rounded-lg border border-slate-300 p-4 dark:border-slate-700">
    <h2 className="text-lg font-semibold">Ticari dosya yönetimi</h2>
    <nav className="flex flex-wrap gap-2" aria-label="Ticari dosya işlemleri">{Object.entries(sections).map(([key,label])=>
      <button type="button" className={button} aria-pressed={key===tab} key={key} onClick={()=>{setTab(key as keyof typeof sections);setMessage('');}}>{label}</button>)}</nav>
    {!!relevant.length&&<div className="rounded border border-amber-400 p-3"><strong>Dosyayı etkileyen mevzuat kayıtları</strong>
      <ul>{relevant.map((notice,index)=><li key={index}>{notice.prefix} · {notice.date} · {notice.effect} · <a className="underline" href={notice.url} target="_blank" rel="noreferrer">{notice.title}</a></li>)}</ul>
    </div>}
    {tab==='documents'&&<>
      <p>Fatura, çeki listesi, taşıma ve menşe belgelerini ürün koduyla, toplamları belge bazında karşılaştırın. OCR kaynak kayıtları burada görünür.</p>
      <details className="rounded border p-3">
        <summary className="cursor-pointer font-medium">OCR için tedarikçi belge düzenleri</summary>
        <p>Seçilen düzen, mevcut evrak ayrıştırmasına alan etiketi olarak aktarılır.</p>
        <label>Bu dosyada kullanılacak düzen<select className={field} value={workflow.supplierLayout?.supplier??''}
          onChange={event=>onChange({supplierLayout:layouts.find(layout=>layout.supplier===event.target.value)})}>
          <option value="">Otomatik algıla</option>{layouts.map(layout=><option key={layout.supplier}>{layout.supplier}</option>)}
        </select></label>
        <form className={grid} onSubmit={event=>{
          const get=readFields(event);
          const entry={supplier:get('supplier'),language:get('language'),skuLabel:get('sku'),quantityLabel:get('quantity'),amountLabel:get('amount')};
          void run(async()=>{await api('settings',{kind:'layout',entry});setSettings(await api('settings'));setMessage('Tedarikçi belge düzeni kaydedildi.');});
        }}>
          <Text label="Tedarikçi" name="supplier" required/>
          <label>Belge dili<select name="language" className={field}><option>Türkçe</option><option>İngilizce</option><option>Japonca</option></select></label>
          <Text label="Ürün kodu sütun başlığı" name="sku"/><Text label="Miktar sütun başlığı" name="quantity"/><Text label="Tutar sütun başlığı" name="amount"/>
          <button className={button} disabled={busy}>Belge düzenini kaydet</button>
        </form>
      </details>
      <form className={grid} onSubmit={saveFact}>
        <label>Belge türü<select className={field} value={fact.kind} onChange={e=>setFact({...fact,kind:e.target.value as DocumentFact['kind']})}>
          {Object.entries(documentKinds).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label>Dosya adı<input required className={field} list="trade-workflow-docs" maxLength={160} value={fact.file} onChange={e=>setFact({...fact,file:e.target.value})}/>
          <datalist id="trade-workflow-docs">{documents.map(file=><option key={file.id} value={file.name}/>)}</datalist></label>
        <label>Sayfa<input type="number" className={field} min="1" value={fact.page} onChange={e=>setFact({...fact,page:Number(e.target.value)})}/></label>
        {([['row','Belge satırı'],['sku','Ürün kodu'],['unit','Miktar birimi'],['currency','Döviz'],['origin','Menşe'],['hs','HS / GTİP']] as const).map(([key,label])=>
          <label key={key}>{label}<input className={field} maxLength={80} value={fact[key]??''} onChange={e=>setFact({...fact,[key]:e.target.value})}/></label>)}
        {([['quantity','Miktar'],['weight','Brüt kg'],['packages','Kap adedi']] as const).map(([key,label])=>
          <label key={key}>{label}<input className={field} type="number" min="0" step={key==='packages'?1:'any'} value={fact[key]??''} onChange={e=>setFact({...fact,[key]:e.target.value===''?undefined:Number(e.target.value)})}/></label>)}
        <label><input type="checkbox" checked={Boolean(fact.uncertain)} onChange={e=>setFact({...fact,uncertain:e.target.checked})}/> Okuma teyit bekliyor</label>
        <button className={button}>{fact.id?'Kaydı güncelle':'Belge verisi ekle'}</button>
      </form>
      <ul>{facts.map(row=><li className="py-1" key={row.id}>{documentKinds[row.kind]} · {row.file} · s. {row.page}{row.row?' · satır '+row.row:' · toplam'}{row.sku?' · '+row.sku:''}{row.uncertain?' · Teyit bekliyor':''}
        {' '}<button type="button" className="underline" onClick={()=>setFact(row)}>İncele</button>{' '}
        <button type="button" className="underline" onClick={()=>{onChange({facts:facts.filter(item=>item.id!==row.id)});if(fact.id===row.id)setFact(blankFact);}}>Kaldır</button></li>)}</ul>
      <h3 className="font-semibold">Belge farkları</h3>
      {facts.length?<ul>{documentDifferences(facts,header,lines).slice(0,200).map(({left,right,field,key,a,b},index)=><li key={index}>{key||'Toplam'} · {field}
        {' · '}{left.file} s. {left.page}{left.row&&' satır '+left.row} {a} / {right.file} s. {right.page}{right.row&&' satır '+right.row} {b}</li>)}</ul>:<p>Karşılaştırmak için belge verisi ekleyin.</p>}
      <p>Tekil ürün kodları karşılaştırılır. Teyit bekleyen ve yinelenen satırları belge üzerinden inceleyin.</p>
    </>}
    {tab==='catalog'&&<>
      <p>Onaylı ürünleri firma vergi numarasıyla bulutta kaydedin. Ortak dosyaya erişimi olan inceleyici, o firmanın kartlarını görüntüleyebilir.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={busy} onClick={()=>void run(async()=>{setCards(await api('catalog?'+query));setCatalogScope(query.toString());})}>Firma kataloğunu getir</button>
        <button type="button" className={button} disabled={!approved||busy} onClick={()=>void run(async()=>{
          const collected=lines.flatMap((line):Card[]=>{
            const gtip=cleanCode(line.confirmedGtip||'');
            const origin=line.originCountryOverride||header.originCountry;
            if(!line.productCode||!line.productModel||!line.productMaterial||!origin||!line.unit||!line.decision||cleanCode(line.decision.code)!==gtip)return [];
            return [{sku:line.productCode,model:line.productModel,material:line.productMaterial,origin,unit:line.unit,gtip,
              description:line.rawDescription,rationale:line.decision.rationale,documents:(line.evidence??[]).map(record=>record.fileName+' s. '+record.page).join(', ').slice(0,600)}];
          }).slice(0,100);
          if(!collected.length)throw new Error('Ürün kodu, model, malzeme, menşe, birim ve gerekçeli GTİP kararı bulunan bir kalem gerekli.');
          const result=await api('catalog',{tax:header.importerTaxNo,cards:collected});
          setCards(await api('catalog?'+query));setCatalogScope(query.toString());setMessage(result.count+' ürün kartı kaydedildi.');
        })}>Onaylı kalemleri kataloğa kaydet</button>
      </div>
      <ul>{matchingCards.map((card,index)=><li className="border-b py-2" key={index}><strong>{card.sku} · {card.gtip}</strong> · {card.description} · {card.model} · {card.material} · {card.origin} · {card.unit}
        <p>{card.rationale}{card.documents&&' · '+card.documents}{card.updated_at&&' · '+card.updated_at.slice(0,10)}</p>
        {!!card.history?.length&&<details><summary>Önceki GTİP kararları</summary><ul>{[...card.history].reverse().map((entry,i)=>
          <li key={i}>{entry.at.slice(0,10)} · {entry.card.gtip} · {entry.card.rationale} · {entry.card.documents}</li>)}</ul></details>}
        {lines.filter(line=>candidate(line,card)).map(line=><button key={line.id} type="button" className={button} onClick={()=>onSuggest(line.id,card.gtip)}>Kalem {line.lineNo} için GTİP adayı ekle</button>)}</li>)}</ul>
    </>}
    {tab==='laws'&&<>
      <p>Resmî yayımdan teyit ettiğiniz değişiklikleri kaydedin. GTİP ve yürürlük tarihi eşleşen kayıtlar dosya açıldığında uyarı verir.</p>
      <form className={grid} onSubmit={addNotice}>
        <Text label="Düzenleme" name="title" required/><Text label="GTİP öneki" name="prefix" required/>
        <Text label="Yürürlük tarihi" name="date" type="date" required/><Text label="Geçerlilik sonu" name="until" type="date"/>
        <Text label="Resmî kaynak adresi" name="url" type="url" max={500} required/><Text label="Etkilenen oran, izin veya belge" name="effect" required/>
        <button className={button}>Değişikliği kaydet</button>
      </form>
      <ul>{notices.map((notice,index)=><li key={index}>{notice.date} · {notice.title} · {notice.prefix}{' '}
        <button type="button" className="underline" onClick={()=>void run(async()=>{await api('settings',{kind:'notice',entry:notice,remove:true});setSettings(await api('settings'));})}>Kaldır</button></li>)}</ul>
    </>}
    {tab==='cost'&&<>
      <p>Tutarları TL olarak girin. Ön hesapta kullanılan kur {header.exchangeRate} {header.currency}/TRY.</p>
      <button type="button" className={button} onClick={()=>onChange({costs:costs.map(cost=>{
        const forecast:Record<string,number>={'Vergi':totals.totalTaxesTry,'Navlun':totals.totalFreightForeign*(header.currency==='TRY'?1:header.exchangeRate),'Sigorta':totals.totalInsuranceForeign*(header.currency==='TRY'?1:header.exchangeRate),'Mal bedeli':totals.totalFobForeign*(header.currency==='TRY'?1:header.exchangeRate)};
        return {...cost,forecast:forecast[cost.label]??cost.forecast};
      })})}>Beyandan ön hesap getir</button>
      <div className="overflow-x-auto"><table className="w-full text-left">
        <thead><tr>{['Gider','Teklif','Ön hesap','Gerçekleşen','Sapma','Açıklama / kur'].map(label=><th key={label}>{label}</th>)}</tr></thead>
        <tbody>{costs.map((cost,index)=><tr key={cost.label}><th>{cost.label}</th>
          {(['quote','forecast','actual'] as const).map((key,i)=><td key={key}><input type="number" min="0" step=".01" className={field} aria-label={cost.label+' '+['teklif','ön hesap','gerçekleşen'][i]}
            value={cost[key]??''} onChange={e=>onChange({costs:costs.map((row,n)=>n===index?{...row,[key]:e.target.value===''?undefined:Math.max(0,Number(e.target.value))}:row)})}/></td>)}
          <td>{'actual' in cost&&'forecast' in cost&&typeof cost.actual==='number'&&typeof cost.forecast==='number'?money(cost.actual-cost.forecast):'—'}</td>
          <td><input className={field} maxLength={160} aria-label={cost.label+' açıklaması'} value={cost.note} onChange={e=>onChange({costs:costs.map((row,n)=>n===index?{...row,note:e.target.value}:row)})}/></td>
        </tr>)}</tbody>
        <tfoot><tr><th>Toplam</th><td>{money(totalCost('quote'))}</td><td>{money(totalCost('forecast'))}</td><td>{money(totalCost('actual'))}</td></tr></tfoot>
      </table></div>
      {costs.some(cost=>cost.actual!==undefined)&&totals.totalCifTry>0&&<>
        <h3 className="font-medium">Ürün başına gerçekleşen maliyet dağılımı</h3>
        <p>Girilen giderler kalemlerin CIF payına göre dağıtılır.</p>
        <ul>{lines.filter(line=>line.quantity>0).map(line=><li key={line.id}>{line.rawDescription} · {money(
          totalCost('actual')*line.calcResult.cifTry/totals.totalCifTry/line.quantity)} / {line.unit}</li>)}</ul>
      </>}
    </>}
    {tab==='orders'&&<>
      <form className={grid} onSubmit={event=>{
        const get=readFields(event);const ordered=Number(get('quantity'));
        if(!(ordered>0)||!Number.isFinite(ordered)||orders.length>=40){setMessage('Geçerli pozitif miktar gerekli. En fazla 40 sipariş kalemi tutulabilir.');return;}
        if(orders.some(order=>cleanKey(order.order)===cleanKey(get('order'))&&cleanKey(order.sku)===cleanKey(get('sku')))){setMessage('Sipariş ve ürün kodu zaten kayıtlı.');return;}
        onChange({orders:[...orders,{order:get('order'),sku:get('sku'),unit:get('unit'),ordered,parts:[]}]});setOrderIndex(orders.length);event.currentTarget.reset();
      }}>
        <Text label="Sipariş numarası" name="order" required/><Text label="Ürün kodu" name="sku" required/><Text label="Birim" name="unit" required/>
        <label>Sipariş miktarı<input className={field} type="number" name="quantity" min="0" step="any" required/></label><button className={button}>Sipariş kalemi ekle</button>
      </form>
      {!!orders.length&&<form className={grid} onSubmit={event=>{
        const get=readFields(event),quantity=Number(get('quantity')),order=orders[orderIndex];
        if(!order||!Number.isFinite(quantity)||quantity<=0||quantity-remaining(order)>1e-8||order.parts.length>=40){setMessage('Parti miktarı kalan miktarı aşamaz. Her sipariş kaleminde en fazla 40 parti tutulabilir.');return;}
        onChange({orders:orders.map((row,i)=>i===orderIndex?{...row,parts:[...row.parts,{shipment:get('shipment'),declaration:get('declaration'),quantity}]}:row)});event.currentTarget.reset();
      }}>
        <label>Sipariş kalemi<select className={field} value={orderIndex} onChange={e=>setOrderIndex(Number(e.target.value))}>{orders.map((order,i)=><option key={i} value={i}>{order.order} · {order.sku}</option>)}</select></label>
        <Text label="Sevkiyat / konteyner" name="shipment" required/><Text label="Beyan referansı" name="declaration" required/>
        <label>Parti miktarı<input className={field} name="quantity" type="number" step="any" min="0" required/></label><button className={button}>Partiyi bağla</button>
      </form>}
      <ul>{orders.map((order,index)=><li key={index} className="border-b py-2"><strong>{order.order} · {order.sku}</strong> · Sipariş {order.ordered} {order.unit} · Kalan {remaining(order)} {order.unit}
        <ul>{order.parts.map((part,i)=><li key={i}>{part.shipment} · {part.declaration} · {part.quantity} {order.unit}{' '}
          <button type="button" className="underline" onClick={()=>onChange({orders:orders.map((row,n)=>n===index?{...row,parts:row.parts.filter((_,m)=>m!==i)}:row)})}>Partiyi kaldır</button></li>)}</ul></li>)}</ul>
    </>}
    {tab==='portal'&&<>
      <p>Dosya referansıyla 14 günlük evrak bağlantısı oluşturun ve ilgili kişiye iletin. Bağlantı sahibi yalnızca bu talebin durumunu ve yüklenen belge adlarını görür.</p>
      <form className={grid} onSubmit={event=>{
        const get=readFields(event),reference=get('reference')||header.invoiceNumber,requested=get('request');
        void run(async()=>{setLink((await api('portal',{reference,requested})).link);setCaseList(await api('portal'));});
      }}>
        <Text label="Müşterinin göreceği dosya referansı" name="reference" max={100}/><Text label="İstenen evrak" name="request" max={500}/>
        <button className={button} disabled={busy}>Dosya bağlantısı oluştur</button>
        <button type="button" className={button} disabled={busy} onClick={()=>void run(async()=>setCaseList(await api('portal')))}>Portal dosyalarını getir</button>
      </form>
      {link&&<label>Paylaşılacak bağlantı<input className={field} readOnly value={link} onFocus={e=>e.target.select()}/></label>}
      <ul>{caseList.map(record=><li key={record.id} className="border-b py-3">
        <strong>{record.reference}</strong> · {record.status} · {record.expires.slice(0,10)}
        {record.status!=='Bağlantı kapatıldı'&&<form className={grid} onSubmit={event=>{
          const get=readFields(event),status=get('status'),requested=get('request');
          void run(async()=>{await api('portal?'+new URLSearchParams({id:record.id}),{status,requested});setCaseList(await api('portal'));});
        }}>
          <label>Dosya durumu<select className={field} name="status" defaultValue={record.status}>{[...stages,'Bağlantı kapatıldı'].map(stage=><option key={stage}>{stage}</option>)}</select></label>
          <label>İstenen evrak<input name="request" className={field} maxLength={500} defaultValue={record.requested}/></label>
          <button className={button} disabled={busy}>Durumu güncelle</button>
        </form>}
        {record.uploads.map(upload=><p key={upload.id}>{upload.kind} · {upload.name}{' '}
          <button className="underline" type="button" disabled={busy} onClick={()=>void run(async()=>{
            const file=await api('portal?'+new URLSearchParams({id:upload.id}));
            const docCategories={Fatura:'invoice','Çeki listesi':'packing_list','Taşıma belgesi':'transport','Menşe belgesi':'origin'} as const;
            const bytes=atob(file.content).length;
            onDocument({id:upload.id,name:file.name,mimeType:file.mime,sizeBytes:bytes,base64Data:file.content,
              previewUrl:file.mime.startsWith('image/')?'data:'+file.mime+';base64,'+file.content:undefined,
              category:docCategories[upload.kind as keyof typeof docCategories]??'other'});
            setMessage('Evrak açık beyana eklendi.');
          })}>Açık beyana ekle</button>
        </p>)}
      </li>)}</ul>
    </>}
    {tab==='corrections'&&<>
      <p>Önceki beyan sürümünü seçin, düzeltme gerekçesini ve ek belgeleri kaydedin. Dışa aktarılan dosya önceki beyanla mevcut durumu birlikte içerir.</p>
      <form className={grid} onSubmit={event=>{
        const get=readFields(event),version=header.revisionHistory?.find(entry=>entry.id===get('before'));
        if(!version||!get('reason')){setMessage('Önceki sürüm ve gerekçe gerekli.');return;}
        if(corrections.length>=10){setMessage('Bir dosyada en fazla 10 düzeltme kaydı tutulabilir.');return;}
        onChange({corrections:[...corrections,{before:version.id,previous:version,reason:get('reason'),reference:get('reference'),documents:get('documents')}]});
        event.currentTarget.reset();
      }}>
        <label>Önceki beyan<select className={field} name="before" required><option value="">Sürüm seçin</option>
          {header.revisionHistory?.map(version=><option key={version.id} value={version.id}>{version.at.slice(0,16).replace('T',' ')} · {version.reviewer}</option>)}</select></label>
        <Text label="Düzeltme referansı" name="reference" required/><Text label="Düzeltme gerekçesi" name="reason" max={400} required/>
        <Text label="Ek belge adları" name="documents" max={300}/><button className={button}>Düzeltme kaydı aç</button>
      </form>
      <ul>{corrections.map((entry,index)=>{
        const before=entry.previous??header.revisionHistory?.find(version=>version.id===entry.before);
        return <li key={index} className="border-b py-2">{entry.reference} · {entry.reason} · {before?'Vergi farkı '+money((entry.corrected?.tax??totals.totalTaxesTry)-before.tax):'Önceki sürüm artık sürüm arşivinde yok'}
          {' '}<button type="button" className={button} disabled={!approved||Boolean(entry.corrected)} onClick={()=>{
            const approver=header.revisionHistory?.find(version=>version.stage==='approved')?.reviewer??'';
            const corrected=makeRevision(header,lines,documents.map(file=>file.name),approver,entry.reason,'approved');
            onChange({corrections:corrections.map((row,i)=>i===index?{...row,corrected}:row)});
          }}>Onaylı düzeltme sürümünü bağla</button>
          {' '}<button type="button" className={button} disabled={!before||!entry.corrected} onClick={()=>downloadTextFile(
            'beyan-duzeltme-'+(index+1)+'.json',JSON.stringify({reference:entry.reference,reason:entry.reason,additionalDocuments:entry.documents,
              before,after:entry.corrected,taxDifferenceTry:before&&entry.corrected?Math.round((entry.corrected.tax-before.tax)*100)/100:undefined},null,2),
            'application/json;charset=utf-8')}>Düzeltmeyi dışa aktar</button>
        </li>;
      })}</ul>
    </>}
    {tab==='dashboard'&&<>
      <p>Son tarih, aşama, müşteri ve işlenen evrak sayısı ortak dosya kaydedildiğinde iş hacmine yansır. Abonelik, kota ve ek belge bedeli üzerinden tahmini ücret hesaplanır.</p>
      <div className={grid}>
        <label>Müşteri<input className={field} maxLength={150} value={workflow.customer??''} onChange={e=>onChange({customer:e.target.value})}/></label>
        <label>Dosya aşaması<select className={field} value={workflow.stage??''} onChange={e=>onChange({stage:e.target.value})}><option value="">Aşama seçin</option>{stages.map(stage=><option key={stage}>{stage}</option>)}</select></label>
        <label>Son tarih<input className={field} type="date" value={workflow.due??''} onChange={e=>onChange({due:e.target.value})}/></label>
        {([['processed','Bu dönem işlenen evrak'],['subscription','Abonelik (TL)'],['quota','Dahil belge kotası'],['unitFee','Ek belge bedeli (TL)']] as const).map(([key,label])=>
          <label key={key}>{label}<input className={field} type="number" min="0" step={key==='quota'||key==='processed'?'1':'.01'} value={workflow[key]??''}
            onChange={e=>onChange({[key]:e.target.value===''?undefined:Math.max(0,Number(e.target.value))})}/></label>)}
      </div>
      <p>Tahmini dönem ücreti <strong>{money((workflow.subscription??0)+Math.max(0,(workflow.processed??documents.length)-(workflow.quota??0))*(workflow.unitFee??0))}</strong></p>
      <button type="button" disabled={busy} className={button} onClick={()=>void run(async()=>setSummaries(await api('summary')))}>Ortak dosya iş hacmini getir</button>
      {!!summaries.length&&<>
        <p>{summaries.filter(row=>row.workflow.stage!=='Tamamlandı').length} açık dosya · {summaries.filter(row=>row.workflow.due&&row.workflow.due<today&&row.workflow.stage!=='Tamamlandı').length} geciken dosya</p>
        <ul>{[...new Set(summaries.map(row=>row.workflow.customer||row.company))].map(customer=>{
          const customerRows=summaries.filter(row=>(row.workflow.customer||row.company)===customer);
          return <li key={customer} className="border-b py-2"><strong>{customer}</strong> · {customerRows.length} dosya · {customerRows.reduce((sum,row)=>sum+(row.workflow.processed??row.documentCount),0)} evrak
            <ul>{customerRows.map((row,index)=><li key={index}>{row.reference} · {row.workflow.stage||'Aşama girilmedi'} · {row.workflow.due||'Son tarih girilmedi'}
              {row.workflow.due&&row.workflow.due<today&&row.workflow.stage!=='Tamamlandı'?' · Gecikti':''}</li>)}</ul>
          </li>;
        })}</ul>
      </>}
    </>}
    {message&&<p role="status">{message}</p>}
  </section>;
}
