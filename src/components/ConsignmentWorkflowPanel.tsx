import {useState,type FormEvent} from 'react';
import type {DeclarationHeaderData,DeclarationLineItem} from '../types/tariff';
import {allocationError,cents,charges,checkDay,closeReasons,consignmentSignature,deadlines,declarationTaxBreakdown,emptyConsignment,groupGbsAssessments,
  milestones,paymentBalance,qty,stockBalance,transportBalance,type Charge,type ConsignmentWorkflow,type Milestone} from '../utils/consignmentWorkflow';
import {formatTry} from '../utils/taxCalculator';
import {downloadTextFile} from '../utils/csvHelper';

const tabs={transport:'Özet beyan ve taşıma',timeline:'Zaman çizelgesi',money:'Tahakkuk ve makbuz',stock:'Antrepo defteri',deadlines:'Sevkiyat ve son tarihler'} as const;
type Tab=keyof typeof tabs;
const input='block w-full rounded border border-slate-300 bg-transparent p-2 dark:border-slate-700';
const button='rounded border border-slate-300 px-3 py-2 font-medium disabled:opacity-50 dark:border-slate-700';
const grid='grid gap-2 sm:grid-cols-2 lg:grid-cols-3';
const localDate=()=>new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeZone:'Asia/Nicosia'}).format(new Date());
function Field({name,label,type='text',optional=false,value=''}:{name:string;label:string;type?:string;optional?:boolean;value?:string}){
  return <label>{label}<input name={name} className={input} type={type} defaultValue={value}
    step={type==='number'?(name==='amount'?'.01':'.000001'):undefined} min={type==='number'?0:undefined} required={!optional} maxLength={type==='text'?180:undefined}/></label>;
}
function read(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=new FormData(event.currentTarget);
  return (name:string)=>String(form.get(name)??'').trim();
}
const goodQty=(value:number)=>Number.isFinite(value)&&qty(value)>0&&value<=1e8;
const goodMoney=(value:number)=>Number.isFinite(value)&&cents(value)>0&&value<=1e10;

export function ConsignmentWorkflowPanel({header,lines,hasInvoice,actor,onChange}:{
  header:DeclarationHeaderData;lines:DeclarationLineItem[];hasInvoice:boolean;actor:string;onChange:(value:ConsignmentWorkflow)=>void;
}){
  const [tab,setTab]=useState<Tab>('transport');
  const [message,setMessage]=useState('');
  const [selected,setSelected]=useState('');
  const work=header.consignmentWorkflow??emptyConsignment;
  const today=localDate();
  const regime=header.regimeRecord?.type??'import';
  const reasons=closeReasons(work,lines,hasInvoice,regime);
  const signature=consignmentSignature(work,lines,hasInvoice,regime);
  const isClosed=!!work.closed&&!reasons.length&&work.closed.signature===signature;
  const book=declarationTaxBreakdown(lines);
  const activeDeadline=work.deadlines.filter(row=>!row.doneRef);
  const overdue=activeDeadline.filter(row=>row.due<today);
  const actualTotal=work.assessments.reduce((sum,row)=>sum+cents(row.amount),0)/100;
  const paid=work.payments.reduce((sum,row)=>sum+cents(row.amount),0)/100;
  const declarationTotal=Object.values(book).reduce((sum,value)=>sum+cents(value),0)/100;
  const events=[
    ...work.events.map(row=>({id:row.id,date:row.date,title:row.kind+' · '+row.reference,detail:row.note,open:row.open})),
    ...work.payments.map(row=>({id:row.id,date:row.date,title:'Makbuz · '+row.receipt,detail:formatTry(row.amount),open:false})),
    ...work.stock.flatMap(row=>[{id:row.id,date:row.date,title:'Antrepo girişi · '+row.entry,detail:row.quantity+' '+row.unit,open:false},
      ...row.outs.map(out=>({id:out.id,date:out.date,title:'Antrepo çıkışı · '+out.reference,detail:out.quantity+' '+row.unit,open:false}))]),
  ].sort((a,b)=>b.date.localeCompare(a.date));
  const lineLabel=(id:string)=>{const line=lines.find(row=>row.id===id);return line?'Kalem '+line.lineNo+' · '+(line.gtip||line.rawDescription):'Açık beyanda bulunamayan kalem';};
  function apply(patch:Partial<ConsignmentWorkflow>,notice:string){
    onChange({...work,...patch,...(patch.assessments?{assessmentVariance:undefined}:{}),closed:undefined});setMessage(notice);
  }
  function reject(reason:string){setMessage(reason);}
  function confirmRemove(){return window.confirm('Seçili iç takip kaydı kaldırılsın mı?');}
  return <details className="rounded-lg border border-slate-300 p-4 dark:border-slate-700">
    <summary className="cursor-pointer text-base font-semibold">Sevkiyattan beyan kapanışına dosya takibi</summary>
    <div className="mt-3 space-y-4">
      <p>İç takip kayıtları beyan taslağıyla birlikte saklanır. Paylaşım için Firma ortak dosyası bölümünden kaydet.</p>
      <div className="flex flex-wrap gap-3 text-sm"><strong>{isClosed?'İç takip kapalı':work.closed?'Kayıt değişti · kapanış yeniden değerlendirilmeli':'İç takip açık'}</strong>
        <span>{reasons.length} kapanış kontrolü bekliyor</span><span>{overdue.length} geciken süre</span></div>
      <nav className="flex flex-wrap gap-2" aria-label="Dosya takibi">
        {Object.entries(tabs).map(([key,title])=><button type="button" aria-pressed={tab===key} className={button+' aria-pressed:border-blue-700'}
          key={key} onClick={()=>{setTab(key as Tab);setSelected('');setMessage('');}}>{title}</button>)}
      </nav>

      {tab==='transport'&&<>
        <form className={grid} onSubmit={event=>{
          const get=read(event),quantity=Number(get('quantity'));
          const summary=get('summary'),notice=get('notice'),bill=get('bill'),unit=get('unit'),container=get('container');
          if(!summary||!notice||!bill||!unit||!goodQty(quantity))return reject('Referanslar, birim ve geçerli miktar gerekli.');
          if(work.transport.length>=100||work.transport.some(row=>row.summary===summary&&row.bill===bill&&row.container===container&&row.notice===notice))
            return reject('Bu taşıma kaydı zaten var veya kayıt sınırı doldu.');
          apply({transport:[...work.transport,{id:crypto.randomUUID(),summary,notice,bill,unit,container,quantity:qty(quantity),allocations:[]}]},'Taşıma satırı eklendi.');
          event.currentTarget.reset();
        }}>
          <Field name="summary" label="Özet beyan referansı"/><Field name="notice" label="Varış / çıkış bildirimi referansı"/>
          <Field name="bill" label="Taşıma senedi / konşimento satırı" value={header.transportDocNo}/>
          <Field name="container" label="Konteyner veya plaka" value={header.containerOrPlateNo} optional/>
          <Field name="quantity" label="Taşınan miktar" type="number"/><Field name="unit" label="Birim"/>
          <button className={button}>Taşıma satırı ekle</button>
        </form>
        {work.transport.length>0&&lines.length>0&&<form className={grid} onSubmit={event=>{
          const get=read(event),transport=work.transport.find(row=>row.id===get('transport')),line=lines.find(row=>row.id===get('line'));
          if(!transport||!line)return reject('Taşıma ve beyan kalemini seçin.');
          const quantity=Number(get('quantity'));
          const error=allocationError(work,transport,line,quantity);
          if(error)return reject(error);
          apply({transport:work.transport.map(row=>row.id===transport.id?{...row,allocations:[...row.allocations,{lineId:line.id,quantity:qty(quantity)}]}:row)},'Beyan kalemi bağlandı.');
          event.currentTarget.reset();
        }}>
          <label>Taşıma satırı<select className={input} name="transport" required><option value="">Seçin</option>
            {work.transport.map(row=><option value={row.id} key={row.id}>{row.bill} · {row.summary} · Kalan {transportBalance(row)} {row.unit}</option>)}</select></label>
          <label>Beyan kalemi<select className={input} name="line" required><option value="">Seçin</option>
            {lines.map(row=><option key={row.id} value={row.id}>{lineLabel(row.id)} · {row.quantity} {row.unit}</option>)}</select></label>
          <Field name="quantity" label="Bağlanacak miktar" type="number"/><button className={button}>Beyan kalemine bağla</button>
        </form>}
        <ul className="divide-y">{work.transport.map(row=><li className="py-3" key={row.id}>
          <strong>{row.bill}</strong> · Özet beyan {row.summary} · Bildirim {row.notice}{row.container?' · '+row.container:''}
          <p>Taşınan {row.quantity} {row.unit} · Kalan {transportBalance(row)} {row.unit}</p>
          <ul>{row.allocations.map(match=><li key={match.lineId}>{lineLabel(match.lineId)} · {match.quantity} {row.unit}{' '}
            <button type="button" className="underline" onClick={()=>{if(confirmRemove())apply({transport:work.transport.map(item=>item.id===row.id?
              {...item,allocations:item.allocations.filter(entry=>entry.lineId!==match.lineId)}:item)},'Bağlantı kaldırıldı.');}}>Bağlantıyı kaldır</button></li>)}</ul>
          {!row.allocations.length&&<button type="button" className="underline" onClick={()=>{if(confirmRemove())apply({transport:work.transport.filter(item=>item.id!==row.id)},'Taşıma satırı kaldırıldı.');}}>Boş taşıma satırını kaldır</button>}
        </li>)}</ul>
      </>}

      {tab==='timeline'&&<>
        <form className={grid} onSubmit={event=>{
          const get=read(event),kind=get('kind') as Milestone,date=get('date'),reference=get('reference'),note=get('note');
          if(!milestones.includes(kind)||!checkDay(date)||!reference||work.events.length>=150)return reject('Geçerli olay, tarih ve referans gerekli.');
          apply({events:[...work.events,{id:crypto.randomUUID(),kind,date,reference,note,open:get('open')==='on'}]},'Olay kaydedildi.');
          event.currentTarget.reset();
        }}>
          <label>Olay<select className={input} name="kind">{milestones.map(value=><option key={value}>{value}</option>)}</select></label>
          <Field name="date" label="Olay tarihi" type="date" value={today}/><Field name="reference" label="GBS / belge referansı"/>
          <Field name="note" label="Açıklama" optional/><label className="self-center"><input type="checkbox" name="open"/> Takip bekliyor</label>
          <button className={button}>Olay ekle</button>
        </form>
        <ul className="divide-y">{events.map(row=><li className="py-2" key={row.id}>
          <strong>{row.date} · {row.title}</strong>{row.detail?' · '+row.detail:''}{row.open?' · Açık':''}
          {row.open&&<form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={event=>{
            const get=read(event),reply=get('reply');
            if(!reply)return reject('Sonuç veya belge referansı gerekli.');
            apply({events:work.events.map(item=>item.id===row.id?{...item,open:false,note:[item.note,'Sonuç '+reply].filter(Boolean).join(' · ').slice(0,400)}:item)},'Görev kapatıldı.');
          }}><Field name="reply" label="Sonuç / belge referansı"/><button className={button}>Görevi tamamla</button></form>}
        </li>)}</ul>
        <section className="space-y-2 rounded border p-3">
          <h3 className="font-semibold">Dosya kapanış kontrolü</h3>
          {reasons.length?<ul className="list-disc pl-5">{reasons.map(reason=><li key={reason}>{reason}</li>)}</ul>:
            <p>{isClosed?'İç takip '+work.closed?.date+' tarihinde '+work.closed?.actor+' tarafından kapatıldı.':'İç kapanış kontrolleri tamam.'}</p>}
          <button type="button" className={button} disabled={!!reasons.length||!actor||isClosed} onClick={()=>{
            onChange({...work,closed:{date:today,actor,signature}});setMessage('İç takip kapatıldı.');
          }}>İç takibi kapat</button>
          {isClosed&&<button type="button" className={button} onClick={()=>apply({},'Dosya yeniden açıldı.')}>Yeniden aç</button>}
        </section>
      </>}

      {tab==='money'&&<>
        <div className={grid}><p>Beyan hesabı <strong>{formatTry(declarationTotal)}</strong></p>
          <p>Kaydedilen tahakkuk <strong>{formatTry(actualTotal)}</strong></p><p>Tahakkuk farkı <strong>{formatTry(actualTotal-declarationTotal)}</strong></p>
          <p>Makbuz toplamı <strong>{formatTry(paid)}</strong></p><p>Kalan <strong>{formatTry(actualTotal-paid)}</strong></p></div>
        {!!header.assessmentRows?.length&&<form className={grid} onSubmit={event=>{
          const get=read(event),reference=get('reference');
          if(!reference||work.assessments.some(row=>row.reference===reference))return reject('Yeni bir tahakkuk referansı girin.');
          try{
            const grouped=groupGbsAssessments(header.assessmentRows??[],lines);
            if(!grouped.length||work.assessments.length+grouped.length>100)return reject('Pozitif tahakkuk kaydı bulunamadı veya kayıt sınırı doldu.');
            apply({assessments:[...work.assessments,...grouped.map(row=>({...row,reference,id:crypto.randomUUID()}))]},'Beyana yüklenen tahakkuk vergi türüne göre aktarıldı.');
            event.currentTarget.reset();
          }catch(error){reject((error as Error).message);}
        }}><Field name="reference" label="Yüklenen tahakkukun belge referansı"/><button className={button}>Yüklenen GBS tahakkukunu aktar</button></form>}
        {work.assessments.length>0&&<label className="block">Beyan ve tahakkuk farkının gerekçesi
          <textarea className={input} rows={2} maxLength={400} value={work.assessmentVariance??''}
            onChange={e=>{onChange({...work,assessmentVariance:e.target.value,closed:undefined});}}/>
        </label>}
        <form className={grid} onSubmit={event=>{
          const get=read(event),tax=get('tax') as Charge,reference=get('reference'),amount=Number(get('amount'));
          if(!reference||!Object.hasOwn(charges,tax)||!goodMoney(amount)||work.assessments.length>=100)return reject('Tahakkuk referansı, vergi türü ve pozitif tutar gerekli.');
          if(work.assessments.some(row=>row.reference===reference&&row.tax===tax))return reject('Bu tahakkuk ve vergi türü zaten kaydedilmiş.');
          apply({assessments:[...work.assessments,{id:crypto.randomUUID(),reference,tax,amount:cents(amount)/100}]},'Tahakkuk satırı eklendi.');
          event.currentTarget.reset();
        }}>
          <Field name="reference" label="Tahakkuk referansı"/>
          <label>Vergi<select name="tax" className={input}>{Object.entries(charges).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
          <Field name="amount" label="Tahakkuk tutarı (TL)" type="number"/><button className={button}>Tahakkuk ekle</button>
        </form>
        {work.assessments.length>0&&<form className={grid} onSubmit={event=>{
          const get=read(event),assessment=work.assessments.find(row=>row.id===get('assessment')),amount=Number(get('amount')),date=get('date'),receipt=get('receipt');
          if(!assessment||!checkDay(date)||!receipt||!goodMoney(amount)||work.payments.length>=150)return reject('Tahakkuk, makbuz, geçerli tarih ve tutar gerekli.');
          if(cents(amount)>cents(paymentBalance(assessment,work.payments)))return reject('Ödeme kalan tahakkuk bakiyesini aşıyor.');
          if(work.payments.some(row=>row.assessmentId===assessment.id&&row.receipt===receipt))return reject('Bu makbuz bu vergi satırında zaten kayıtlı.');
          apply({payments:[...work.payments,{id:crypto.randomUUID(),assessmentId:assessment.id,date,receipt,amount:cents(amount)/100}]},'Makbuz eşleştirildi.');
          event.currentTarget.reset();
        }}>
          <label>Tahakkuk satırı<select required name="assessment" className={input}><option value="">Seçin</option>{work.assessments.map(row=>
            <option key={row.id} value={row.id}>{row.reference} · {charges[row.tax]} · Kalan {formatTry(paymentBalance(row,work.payments))}</option>)}</select></label>
          <Field name="receipt" label="Makbuz numarası"/><Field name="date" label="Ödeme tarihi" type="date" value={today}/>
          <Field name="amount" label="Bu satıra ayrılan ödeme (TL)" type="number"/><button className={button}>Makbuzu bağla</button>
        </form>}
        <div className="overflow-auto"><table className="w-full text-left text-sm"><thead><tr>
          {['Vergi','Beyan hesabı','Tahakkuk','Fark','Makbuz','Kalan'].map(label=><th key={label} className="p-1">{label}</th>)}</tr></thead>
          <tbody>{Object.entries(charges).map(([tax,label])=>{
            const rows=work.assessments.filter(row=>row.tax===tax);
            const value=rows.reduce((sum,row)=>sum+cents(row.amount),0)/100;
            const amount=book[tax as Charge]??0;
            const balance=rows.reduce((sum,row)=>sum+cents(paymentBalance(row,work.payments)),0)/100;
            return <tr className="border-t" key={tax}><th scope="row">{label}</th>
              {[amount,value,value-amount,value-balance,balance].map((item,i)=><td className="p-1" key={i}>{formatTry(item)}</td>)}</tr>;
          })}</tbody></table></div>
        <ul className="divide-y">{work.assessments.map(row=><li key={row.id} className="py-2">
          <strong>{row.reference} · {charges[row.tax]}</strong> · {formatTry(row.amount)} · Kalan {formatTry(paymentBalance(row,work.payments))}
          {!work.payments.some(payment=>payment.assessmentId===row.id)&&<button type="button" className="ml-2 underline" onClick={()=>{
            if(confirmRemove())apply({assessments:work.assessments.filter(item=>item.id!==row.id)},'Tahakkuk satırı kaldırıldı.');
          }}>Kaldır</button>}
          <ul>{work.payments.filter(item=>item.assessmentId===row.id).map(item=><li key={item.id}>{item.date} · {item.receipt} · {formatTry(item.amount)}
            <button type="button" className="ml-2 underline" onClick={()=>{if(confirmRemove())apply({payments:work.payments.filter(payment=>payment.id!==item.id)},'Makbuz bağlantısı kaldırıldı.');}}>Makbuz bağlantısını kaldır</button>
          </li>)}</ul>
        </li>)}</ul>
      </>}

      {tab==='stock'&&<>
        <form className={grid} onSubmit={event=>{
          const get=read(event),line=lines.find(row=>row.id===get('line')),date=get('date'),entry=get('entry'),warehouse=get('warehouse'),quantity=Number(get('quantity'));
          if(!line||!line.unit.trim()||!checkDay(date)||!warehouse||!entry||!goodQty(quantity)||work.stock.length>=100)return reject('Kalem, antrepo, giriş belgesi, tarih ve miktar gerekli.');
          if(work.stock.some(row=>row.entry===entry&&row.lineId===line.id&&row.warehouse===warehouse))return reject('Bu kalem için antrepo giriş referansı zaten kayıtlı.');
          if(qty(work.stock.filter(row=>row.lineId===line.id).reduce((sum,row)=>sum+row.quantity,0)+quantity-line.quantity)>0)
            return reject('Toplam antrepo girişi beyan kaleminin miktarını aşıyor.');
          apply({stock:[...work.stock,{id:crypto.randomUUID(),entry,warehouse,lineId:line.id,quantity:qty(quantity),date,unit:line.unit,outs:[]}]},'Antrepo girişi eklendi.');
          event.currentTarget.reset();
        }}>
          <label>Beyan kalemi<select required name="line" className={input}><option value="">Seçin</option>{lines.map(row=><option value={row.id} key={row.id}>{lineLabel(row.id)} · {row.quantity} {row.unit}</option>)}</select></label>
          <Field name="warehouse" label="Antrepo / yer kodu"/><Field name="entry" label="Giriş belge referansı"/><Field name="date" label="Giriş tarihi" type="date" value={today}/>
          <Field name="quantity" label="Giren miktar (kalem birimi)" type="number"/><button className={button} disabled={!lines.length}>Antrepo girişi ekle</button>
        </form>
        {work.stock.length>0&&<form className={grid} onSubmit={event=>{
          const get=read(event),row=work.stock.find(entry=>entry.id===get('stock')),date=get('date'),reference=get('reference'),quantity=Number(get('quantity'));
          if(!row||!checkDay(date)||date<row.date||!reference||!goodQty(quantity)||row.outs.length>=40)return reject('Antrepo girişi, teslim referansı, tarih ve miktar gerekli.');
          if(qty(quantity-stockBalance(row))>0)return reject('Çıkış miktarı stok bakiyesini aşıyor.');
          if(row.outs.some(item=>item.reference===reference))return reject('Bu çıkış belgesi zaten kayıtlı.');
          apply({stock:work.stock.map(entry=>entry.id===row.id?{...entry,outs:[...row.outs,{id:crypto.randomUUID(),reference,date,quantity:qty(quantity)}]}:entry)},'Teslim kaydı eklendi.');
          event.currentTarget.reset();
        }}>
          <label>Kaynak stok<select required name="stock" className={input}><option value="">Seçin</option>{work.stock.map(row=>
            <option key={row.id} value={row.id}>{row.entry} · {lineLabel(row.lineId)} · Kalan {stockBalance(row)} {row.unit}</option>)}</select></label>
          <Field name="reference" label="Çıkış / teslim belge referansı"/><Field name="date" label="Teslim tarihi" type="date" value={today}/>
          <Field name="quantity" label="Çıkan miktar" type="number"/><button className={button}>Kısmi veya tam teslim ekle</button>
        </form>}
        <ul className="divide-y">{work.stock.map(row=><li className="py-2" key={row.id}>
          <strong>{row.warehouse} · {row.entry} · {lineLabel(row.lineId)}</strong>
          <p>Giren {row.quantity} {row.unit} · Kalan {stockBalance(row)} {row.unit} · {stockBalance(row)===0?'Tam teslim':row.outs.length?'Kısmi teslim':'Çıkış bekliyor'}</p>
          {!row.outs.length&&<button type="button" className="underline" onClick={()=>{if(confirmRemove())apply({stock:work.stock.filter(item=>item.id!==row.id)},'Boş antrepo girişi kaldırıldı.');}}>Girişi kaldır</button>}
          <ul>{row.outs.map(out=><li key={out.id}>{out.date} · {out.reference} · {out.quantity} {row.unit}{' '}
            <button type="button" className="underline" onClick={()=>{if(confirmRemove())apply({stock:work.stock.map(item=>item.id===row.id?{...item,outs:item.outs.filter(entry=>entry.id!==out.id)}:item)},'Teslim kaydı kaldırıldı.');}}>Teslimi kaldır</button></li>)}</ul>
        </li>)}</ul>
      </>}

      {tab==='deadlines'&&<>
        <p>Son tarihleri taşıyıcı, ambar veya GBS belgesinden gir. Açık süreler tarih sırasıyla gösterilir.</p>
        <form className={grid} onSubmit={event=>{
          const get=read(event),type=get('type') as typeof deadlines[number],due=get('date'),reference=get('reference');
          if(!reference||!checkDay(due)||!deadlines.includes(type)||work.deadlines.length>=100)return reject('Süre türü, kaynak ve geçerli son tarih gerekli.');
          if(selected){
            apply({deadlines:work.deadlines.map(row=>row.id===selected?{...row,type,due,reference}:row)},'Son tarih güncellendi.');
            setSelected('');
          }else apply({deadlines:[...work.deadlines,{id:crypto.randomUUID(),type,due,reference}]},'Son tarih eklendi.');
          event.currentTarget.reset();
        }} key={selected||'yeni'}>
          <label>Süre türü<select name="type" className={input} defaultValue={work.deadlines.find(row=>row.id===selected)?.type}>{deadlines.map(type=><option key={type}>{type}</option>)}</select></label>
          <Field name="reference" label="Konteyner / beyan / teyit referansı" value={work.deadlines.find(row=>row.id===selected)?.reference}/>
          <Field name="date" label="Geçerli son tarih" type="date" value={work.deadlines.find(row=>row.id===selected)?.due}/>
          <button className={button}>{selected?'Son tarihi güncelle':'Süre ekle'}</button>
        </form>
        <ul className="divide-y">{[...work.deadlines].sort((a,b)=>Number(!!a.doneRef)-Number(!!b.doneRef)||a.due.localeCompare(b.due)).map(row=>
          <li className="py-2" key={row.id}><strong>{row.type}</strong> · {row.reference} · {row.due} ·
            {' '}{row.doneRef?'Tamamlandı · '+row.doneRef:row.due<today?'Gecikti':row.due===today?'Bugün':'Bekliyor'}
            {!row.doneRef&&<form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={event=>{
              const get=read(event),doneRef=get('proof');if(!doneRef)return reject('Tamamlama referansı gerekli.');
              apply({deadlines:work.deadlines.map(item=>item.id===row.id?{...item,doneRef}:item)},'Süre görevi tamamlandı.');
            }}><Field name="proof" label="Tamamlama / teslim referansı"/><button className={button}>Tamamla</button>
              <button type="button" className={button} onClick={()=>setSelected(row.id)}>Tarihi düzenle</button>
            </form>}
          </li>)}</ul>
      </>}

      <button type="button" className={button} onClick={()=>downloadTextFile('sevkiyat-beyan-takibi.json',JSON.stringify({
        invoice:header.invoiceNumber,regime,work,summary:{declarationTotal,actualTotal,paid,overdue:overdue.length,isClosed,reasons},
      },null,2),'application/json')}>Dosya takip kaydını indir</button>
      {message&&<p role="status" className="rounded border p-2">{message}</p>}
    </div>
  </details>;
}
