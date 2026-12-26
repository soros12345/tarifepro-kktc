import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { DeclarationDocumentFile, DeclarationHeaderData, DeclarationLineItem, OriginRegime, TariffItem } from '../types/tariff';
import { downloadTextFile } from '../utils/csvHelper';
import { formatTry } from '../utils/taxCalculator';
import { normalizeTr, stripGtipDots } from '../utils/searchEngine';
import { taxBasisRows } from './TaxBasisPanel';
import { buildTaxInputForLine } from '../utils/declarationEngine';
import { amountsByTax, assessmentRows, bulkDeclarationRows, changedLines, emptyRegime,
  makeRevision, matchAssessment, parseReviewCsv, regimes, taxNames, type AssessmentRow,
  type BulkLine, type PermitTask, type Regime, type RegimeRecord, type Revision } from '../utils/declarationReview';

const input = 'block w-full rounded border border-slate-300 bg-transparent p-1.5 dark:border-slate-700';
const button = 'rounded border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50';
const originOptions: Record<OriginRegime,string> = {
  third_country:'Genel tarife', tr_origin:'Türkiye menşei', eu_eur1:'AB / EUR.1', sta_origin:'STA menşei',
};
const fields = {rawDescription:'Eşya tanımı',quantity:'Miktar',unit:'Birim',totalFob:'Fatura satır tutarı',originCountryOverride:'Kalemin menşe ülkesi'} as const;
type Field = keyof typeof fields;
const revisionLabels = {no:'Kalem numarası',gtip:'GTİP',origin:'Menşe',regime:'Menşe rejimi',value:'Kıymet',currency:'Döviz',quantity:'Miktar',
  unit:'Birim',tax:'Vergi',cif:'CIF',rates:'Oranlar',rationale:'Karar gerekçesi',evidence:'Belge kaynağı',sources:'Mevzuat kaynağı',id:'Kalem kimliği'};
const differenceReasons=['Kur','Matrah','Oran','Yuvarlama','Muafiyet','Diğer'];
type Props = {
  header: DeclarationHeaderData;
  lines: DeclarationLineItem[];
  documents: DeclarationDocumentFile[];
  items: TariffItem[];
  onHeader: (patch: Partial<DeclarationHeaderData>)=>void;
  onLine: (id:string,patch:Partial<DeclarationLineItem>)=>void;
  onDecision: (id:string,item:TariffItem,decision:NonNullable<DeclarationLineItem['decision']>)=>void;
  onBulk: (rows:BulkLine[])=>void;
};

function xmlAssessment(text:string) {
  const xml=new DOMParser().parseFromString(text,'application/xml');
  if(xml.querySelector('parsererror') || xml.doctype) throw new Error('Geçerli, DTD içermeyen bir XML dosyası gerekli.');
  const entries=[...xml.querySelectorAll('ITEM, Item, item')];
  const get=(el:Element,key:string)=>el.querySelector(key)?.textContent?.trim()??'';
  const table:unknown[][]=[['kalem','gtip','vergi','tutar','matrah','oran']];
  const tags={gv:'GvTry',fif:'FifTry',gtsf:'GtsfTry',bandrol:'BandrolTry',rihtim:'RihtimTry',stopaj:'StopajTry',kdv:'KdvTry',stamp:'StampDutyTry'};
  for (const entry of entries) for(const [tax,tag] of Object.entries(tags)){
    if (!get(entry,tag)) continue;
    table.push([entry.getAttribute('no')||get(entry,'LineNo'),get(entry,'GTIP12')||get(entry,'GTIP'),tax,get(entry,tag),'','']);
  }
  if(table.length===1) throw new Error('XML’de tanınan kalem ve vergi bulunamadı. Tahakkuk CSV şablonunu kullanabilirsiniz.');
  return assessmentRows(table);
}

async function rowsFromFile(file:File) {
  if(file.size>2*1024*1024)throw new Error('Dosya en fazla 2 MB olabilir.');
  if(/\.xlsx$/i.test(file.name))return (await import('read-excel-file')).default(file);
  if(/\.csv$/i.test(file.name))return parseReviewCsv(await file.text());
  throw new Error('Excel (.xlsx) veya CSV dosyası seçin.');
}
const blankTask=():PermitTask=>({authority:'',document:'',assignee:'',due:'',reference:'',validUntil:'',scope:'',state:'missing'});

export function DeclarationReviewPanel({header,lines,documents,items,onHeader,onLine,onDecision,onBulk}:Props) {
  const [tab,setTab]=useState('lines');
  const [selected,setSelected]=useState('');
  const line=lines.find((entry)=>entry.id===selected)??lines[0];
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [bulk,setBulk]=useState<{parsed:BulkLine[];errors:string[]}>();
  const [fileId,setFileId]=useState('');
  const document=documents.find((entry)=>entry.id===fileId);
  const [pdfUrl,setPdfUrl]=useState('');
  useEffect(()=>{
    if(document?.mimeType!=='application/pdf'||document.previewUrl){setPdfUrl('');return;}
    try {
      const binary=atob(document.base64Data.replace(/^data:[^,]+,/, ''));
      const bytes=Uint8Array.from(binary,(character)=>character.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      setPdfUrl(url);
      return ()=>URL.revokeObjectURL(url);
    } catch {
      setPdfUrl('');
    }
  },[document]);
  const previewUrl=document?.previewUrl||pdfUrl;
  const [page,setPage]=useState(1);
  const [field,setField]=useState<Field>('rawDescription');
  const [observed,setObserved]=useState('');
  const [correction,setCorrection]=useState('');
  const [reason,setReason]=useState('');
  const [query,setQuery]=useState('');
  const [candidate,setCandidate]=useState('');
  const [rationale,setRationale]=useState('');
  const [source,setSource]=useState('');
  const [reviewer,setReviewer]=useState('');
  const [revisionNote,setRevisionNote]=useState('');
  const [revisionId,setRevisionId]=useState('');
  const [exit,setExit]=useState({date:'',quantity:'',reference:''});
  const work=header.regimeRecord??emptyRegime;
  const quantitiesReconciled=lines.length>0 && work.exits.every((row)=>lines.some((line)=>line.id===row.lineId)) &&
    lines.every((line)=>Math.abs(line.quantity-work.exits.filter((row)=>row.lineId===line.id).reduce((sum,row)=>sum+row.quantity,0))<=1e-8);
  const closed=Boolean(work.closed && quantitiesReconciled && work.fields.reference?.trim());
  const revisions=header.revisionHistory??[];
  const previous=revisions.find((version)=>version.id===revisionId)??revisions[0];
  const current=previous ? makeRevision(header,lines,documents.map((file)=>file.name),'','', 'draft') : undefined;
  const differences=previous&&current?changedLines(previous,current):[];
  const assessments=header.assessmentRows??[];
  const candidateItems=useMemo(()=>{
    const text=query.trim()||line?.gtip.slice(0,4)||line?.suggestedGtip.slice(0,4)||'';
    if (!text) return [];
    const digits=/^[\d.\s]+$/.test(text)?stripGtipDots(text):'';
    const words=normalizeTr(text).split(' ').filter(Boolean);
    if(!digits&&!words.length)return [];
    return items.filter((item)=>digits?item.rawCode.startsWith(digits):
      words.every((word)=>normalizeTr(item.description+' '+item.headingTitle).includes(word))).slice(0,12);
  },[query,line?.gtip,line?.suggestedGtip,items]);

  function resetLine(id:string){
    setSelected(id);setObserved('');setCorrection('');setReason('');setQuery('');setCandidate('');setRationale('');setSource('');setMessage('');
  }
  function addEvidence(event:FormEvent){
    event.preventDefault();
    if(!line||!document||!observed.trim()||!Number.isInteger(page)||page<1){setMessage('Belge, sayfa ve okunan değer gerekli.');return;}
    const value=correction.trim()||observed.trim();
    if (value!==String(line[field]??'')&&!reason.trim()){setMessage('Değişiklik için gerekçe yazın.');return;}
    const numeric=field==='quantity'||field==='totalFob';
    const converted=numeric?Number(value.replace(',','.')):value;
    if(numeric&&(!Number.isFinite(converted)||Number(converted)<0)){setMessage('Geçerli pozitif sayısal değer girin.');return;}
    if((line.evidence?.length??0)>=12){setMessage('Bu kalem için en fazla 12 belge kaydı tutulur.');return;}
    const patch={ [field]: converted, evidence:[...(line.evidence??[]),{
      fileId:document.id,fileName:document.name,page,observed:observed.trim(),previous:String(line[field]??''),
      value:value.slice(0,220),reason:reason.trim(),recordedAt:new Date().toISOString(),field,
    }]};
    onLine(line.id,patch);setMessage('Belge dayanağı ve alan değişikliği kaydedildi.');setObserved('');setCorrection('');setReason('');
  }

  async function loadBulk(file:File) {
    setBusy(true);setMessage('');setBulk(undefined);
    try{setBulk(bulkDeclarationRows(await rowsFromFile(file)));}
    catch(error){setMessage((error as Error).message);}
    finally{setBusy(false);}
  }
  async function loadAssessment(file:File) {
    setBusy(true);setMessage('');
    try{
      if(file.size>2*1024*1024)throw new Error('Dosya en fazla 2 MB olabilir.');
      const rows=/\.xml$/i.test(file.name)?xmlAssessment(await file.text()):assessmentRows(await rowsFromFile(file));
      if(assessments.length&&!window.confirm('Mevcut kalem tahakkuk listesi güncellenecek. Devam edilsin mi?'))return;
      onHeader({assessmentRows:rows});setMessage(rows.length+' tahakkuk satırı alındı.');
    }catch(error){setMessage((error as Error).message);}
    finally{setBusy(false);}
  }
  function updateWork(patch:Partial<RegimeRecord>){onHeader({regimeRecord:{...work,...patch}});}
  function addExit(){
    const quantity=Number(exit.quantity);
    const used=work.exits.filter((row)=>row.lineId===line?.id).reduce((sum,row)=>sum+row.quantity,0);
    if(!line||!exit.date||!exit.reference.trim()||!Number.isFinite(quantity)||quantity<=0||quantity>line.quantity-used+1e-8){
      setMessage('Kalem, tarih, referans ve kalan miktarı aşmayan çıkış miktarı gerekli.');return;
    }
    updateWork({exits:[...work.exits,{id:crypto.randomUUID(),lineId:line.id,date:exit.date,quantity,reference:exit.reference.trim()}]});
    setExit({date:'',quantity:'',reference:''});setMessage('');
  }
  function setTask(index:number,patch:Partial<PermitTask>){
    if(!line)return;
    const tasks=[...(line.permitTasks??[])];
    tasks[index]={...tasks[index],...patch};
    onLine(line.id,{permitTasks:tasks});
  }

  return <section className="space-y-3 rounded-lg border border-slate-300 p-4 dark:border-slate-700">
    <h2 className="font-semibold">Tarife Beyan çalışma alanı</h2>
    <nav aria-label="Beyan çalışma alanı" className="flex flex-wrap gap-2">
      {([['lines','Belge ve GTİP kararı'],['bulk','Excel kalem aktarımı'],['value','Kıymet ve menşe'],['tasks','İzin görevleri'],['versions','Sürüm farkı'],['assessment','Kalem tahakkuku'],['regimes','Rejim ve kapanış']] as const).map(([key,label])=>
        <button key={key} type="button" aria-pressed={tab===key} className={button+(tab===key?' bg-blue-700 text-white':'')}
          onClick={()=>{setTab(key);setMessage('');}}>{label}</button>)}
    </nav>
    {['lines','value','tasks','regimes'].includes(tab)&&lines.length>0&&<label className="block text-xs">Beyan kalemi
      <select className={input} value={line?.id??''} onChange={(event)=>resetLine(event.target.value)}>
        {lines.map((entry)=><option key={entry.id} value={entry.id}>{entry.lineNo} · {entry.gtip||'GTİP eksik'} · {entry.rawDescription}</option>)}
      </select></label>}
    {['lines','value','tasks'].includes(tab)&&!line&&<p className="text-sm">Elle veya Excel’den beyan kalemi ekleyin.</p>}

    {tab==='lines'&&line&&<>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-2 rounded border p-2 text-xs">
          <label>Kaynak evrak<select className={input} value={fileId} onChange={(event)=>{setFileId(event.target.value);setPage(1);}}>
            <option value="">Belge seçin</option>{documents.map((file)=><option key={file.id} value={file.id}>{file.name}</option>)}
          </select></label>
          <label>Sayfa<input className={input} type="number" min="1" max="999" value={page} onChange={(event)=>setPage(Number(event.target.value))}/></label>
          {!documents.length&&<p>Önizleme için mevcut evrak bölümünden belge yükleyin.</p>}
          {previewUrl&&document?.mimeType==='application/pdf'&&<iframe className="h-80 w-full" title={document.name}
            src={previewUrl.split('#')[0]+'#page='+Math.max(1,page)}/>}
          {document?.previewUrl&&document.mimeType!=='application/pdf'&&<img className="max-h-80 w-full object-contain" src={document.previewUrl} alt={document.name}/>}
          {document&&!previewUrl&&<a className="underline" href={'data:'+document.mimeType+';base64,'+document.base64Data.replace(/^data:[^,]+,/, '')}
            download={document.name}>Belgeyi indir</a>}
        </div>
        <form onSubmit={addEvidence} className="grid gap-2 text-xs">
          <label>Belgeye bağlanacak alan<select className={input} value={field} onChange={(event)=>setField(event.target.value as Field)}>
            {Object.entries(fields).map(([key,label])=><option key={key} value={key}>{label}</option>)}
          </select></label>
          <p>Mevcut değer · {String(line[field]??'—')}</p>
          <label>Belgede okunan değer<input className={input} value={observed} maxLength={220} required onChange={(event)=>setObserved(event.target.value)}/></label>
          <label>Düzeltilen değer<input className={input} value={correction} maxLength={220} onChange={(event)=>setCorrection(event.target.value)}/></label>
          <label>Değişiklik gerekçesi<input className={input} value={reason} maxLength={180} onChange={(event)=>setReason(event.target.value)}/></label>
          <button className={button} type="submit" disabled={!document}>Kaynağı ve değeri kaydet</button>
        </form>
      </div>
      {line.evidence?.length ? <ul className="space-y-1 text-xs">{line.evidence.map((record,index)=><li key={index}>
        <button className="underline" type="button" onClick={()=>{setFileId(record.fileId);setPage(record.page);}}>{record.fileName} · Sayfa {record.page}</button>
        {' · '}{fields[record.field as Field]} · Okunan {record.observed} · Önceki {record.previous||'—'} · Yeni {record.value} · {record.reason||'Değişiklik yok'}
      </li>)}</ul>:null}
      <div className="space-y-2 rounded border p-3 text-xs">
        <h3 className="font-semibold">GTİP adayları ve karar kaydı</h3>
        {line.decision&&<p>Kaydedilen karar · {line.decision.code} · {line.decision.rationale} {line.decision.source&&' · '+line.decision.source}</p>}
        <div className="grid gap-2 md:grid-cols-3">
          <label>GTİP / eşya ara<input className={input} value={query} onChange={(event)=>{setQuery(event.target.value);setCandidate('');}} placeholder={line.gtip.slice(0,4)||'Ör. 8418'}/></label>
          <label>Firma ürün kodu<input className={input} maxLength={80} value={line.productCode??''} onChange={(event)=>onLine(line.id,{productCode:event.target.value})}/></label>
          <label>Model / teknik özellik<input className={input} maxLength={80} value={line.productModel??''} onChange={(event)=>onLine(line.id,{productModel:event.target.value})}/></label>
          <label>Malzeme<input className={input} maxLength={80} value={line.productMaterial??''} onChange={(event)=>onLine(line.id,{productMaterial:event.target.value})}/></label>
          <label>Karar gerekçesi<input className={input} maxLength={220} value={rationale} onChange={(event)=>setRationale(event.target.value)}/></label>
          <label>Dayanak belge / kural<input className={input} maxLength={160} value={source} onChange={(event)=>setSource(event.target.value)}/></label>
        </div>
        <p>Adayları malzeme, kullanım amacı ve eşyanın tamamlanmış ürün veya parça olması bakımından karşılaştırın.</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {candidateItems.map((item)=><label key={item.gtip} className="rounded border p-2">
            <input type="radio" name="review-gtip" checked={candidate===item.gtip} onChange={()=>setCandidate(item.gtip)}/>
            {' '}{item.gtip} · {item.description} · {item.unit}
          </label>)}
        </div>
        <button type="button" className={button} disabled={!candidate||!rationale.trim()||!source.trim()} onClick={()=>{
          const item=candidateItems.find((entry)=>entry.gtip===candidate);
          if(item)onDecision(line.id,item,{code:item.gtip,rationale:rationale.trim(),source:source.trim(),
            material:line.productMaterial??'',model:line.productModel??'',recordedAt:new Date().toISOString()});
          setMessage('GTİP kararı kaydedildi.');
        }}>GTİP kararını kaydet</button>
      </div>
    </>}

    {tab==='bulk'&&<div className="space-y-2 text-xs">
      <p>Tutarlar beyanın fatura dövizindedir. Excel veya CSV’deki kalemler mevcut beyana eklenir.</p>
      <button type="button" className={button} onClick={()=>downloadTextFile('beyan-kalem-sablonu.csv',
        'urun_kodu;urun;gtip;miktar;birim;mal_bedeli;mense;model;malzeme\nSKU-1;Örnek ürün;;1;Adet;1000;Japonya;Model A;Çelik')}>Kalem şablonu</button>
      <label>Excel / CSV<input className={input} type="file" disabled={busy} accept=".xlsx,.csv" onChange={(event)=>{
        const file=event.target.files?.[0];event.target.value='';if(file)void loadBulk(file);
      }}/></label>
      {bulk&&<>
        <p>{bulk.parsed.length} geçerli · {bulk.errors.length} hatalı satır</p>
        <ul>{bulk.errors.map((error)=><li key={error}>{error}</li>)}</ul>
        <ul>{bulk.parsed.slice(0,8).map((row)=><li key={row.row}>Satır {row.row} · {row.description} · {row.quantity} {row.unit}</li>)}</ul>
        <button type="button" className={button} disabled={!bulk.parsed.length||Boolean(bulk.errors.length)||lines.length+bulk.parsed.length>500}
          onClick={()=>{onBulk(bulk.parsed);setMessage(bulk.parsed.length+' kalem eklendi.');setBulk(undefined);}}>Kalemleri ekle</button>
      </>}
    </div>}

    {tab==='value'&&line&&<div className="space-y-2 text-xs">
      <div className="grid gap-2 md:grid-cols-4">
        <label>Kalemin menşe ülkesi<input className={input} value={line.originCountryOverride??''} maxLength={80} onChange={(event)=>onLine(line.id,{originCountryOverride:event.target.value})}/></label>
        <label>Kalemin menşe rejimi<select className={input} value={line.originRegimeOverride??''} onChange={(event)=>onLine(line.id,{originRegimeOverride:(event.target.value||undefined) as OriginRegime|undefined})}>
          <option value="">Dosya başlığından al</option>{Object.entries(originOptions).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select></label>
        <label>Menşe belge no / dayanak<input className={input} value={line.originProof??''} maxLength={160} onChange={(event)=>onLine(line.id,{originProof:event.target.value})}/></label>
        <label>İskonto (eksi) / ek kıymet ({header.currency})<input className={input} type="number" step="0.01"
          value={line.valuationAdjustment??''} onChange={(event)=>onLine(line.id,{valuationAdjustment:event.target.value===''?undefined:Number(event.target.value)})}/></label>
        <label>Kıymet düzeltmesi dayanağı<input className={input} value={line.valuationNote??''} maxLength={180} onChange={(event)=>onLine(line.id,{valuationNote:event.target.value})}/></label>
      </div>
      <p>Fatura {line.totalFob} + düzeltme {line.valuationAdjustment??0} + navlun {line.allocatedFreight} + sigorta {line.allocatedInsurance} ({header.currency}) · CIF {formatTry(line.calcResult.cifTry)}.</p>
      <p>Vergi oranı ve kaynak alanları aşağıdaki dayanak dökümünde tutulur. Farklı menşe tercihleri için kalem dayanağını kaydedin.</p>
    </div>}

    {tab==='tasks'&&line&&<div className="space-y-2 text-xs">
      {(line.permitTasks??[]).map((task,index)=><div className="grid gap-2 rounded border p-2 sm:grid-cols-3" key={index}>
        {([['authority','Kurum'],['document','Gereken belge'],['assignee','Sorumlu'],['due','Son tarih'],['reference','Belge numarası'],['validUntil','Geçerlilik sonu'],['scope','Kapsanan ürün / miktar']] as const).map(([key,label])=>
          <label key={key}>{label}<input className={input} maxLength={160} type={key==='due'||key==='validUntil'?'date':'text'}
            value={task[key]} onChange={(event)=>setTask(index,{[key]:event.target.value,state:task.state==='verified'?'added':task.state})}/></label>)}
        <label>Durum<select className={input} value={task.state} onChange={(event)=>setTask(index,{state:event.target.value as PermitTask['state']})}>
          <option value="missing">Eksik</option><option value="added">Eklendi</option>
          <option value="verified" disabled={!task.reference.trim()||!task.scope.trim()||!task.document.trim()||!task.authority.trim()}>Teyit edildi</option>
        </select></label>
        <button type="button" className={button} onClick={()=>onLine(line.id,{permitTasks:line.permitTasks?.filter((_,i)=>i!==index)})}>Görevi kaldır</button>
      </div>)}
      <button type="button" className={button} disabled={(line.permitTasks?.length??0)>=12}
        onClick={()=>onLine(line.id,{permitTasks:[...(line.permitTasks??[]),blankTask()]})}>İzin görevi ekle</button>
    </div>}

    {tab==='versions'&&<div className="space-y-2 text-xs">
      <div className="flex flex-wrap gap-2">
        <label>Kaydı hazırlayan<input className={input} maxLength={100} value={reviewer} onChange={(event)=>setReviewer(event.target.value)}/></label>
        <label>Revizyon gerekçesi<input className={input} maxLength={180} value={revisionNote} onChange={(event)=>setRevisionNote(event.target.value)}/></label>
        <button type="button" className={button} disabled={!lines.length||!reviewer.trim()||!revisionNote.trim()} onClick={()=>{
          const version=makeRevision(header,lines,documents.map((file)=>file.name),reviewer,revisionNote,'draft');
          onHeader({revisionHistory:[version,...revisions].slice(0,5)});setRevisionId(version.id);
        }}>Taslak sürüm kaydet</button>
      </div>
      <p>En son beş sürüm taslak veya ortak dosyayla saklanır. Sürümde kalem, kur, vergi, dayanak ve evrak listesi tutulur.</p>
      {previous&&current&&<>
        <label>Karşılaştırılan sürüm<select className={input} value={previous.id} onChange={(event)=>setRevisionId(event.target.value)}>
          {revisions.map((version)=><option key={version.id} value={version.id}>{version.at.slice(0,16).replace('T',' ')} · {version.stage==='approved'?'İç onay':'Taslak'} · {version.reviewer} · {version.note}</option>)}
        </select></label>
        <p>Kur {previous.rate} → {current.rate} · Vergi farkı {formatTry(current.tax-previous.tax)} · Rejim {regimes[previous.regime].label} → {regimes[current.regime].label}</p>
        <p>Önceki evrak: {previous.documents.join(', ')||'—'} · Şimdi: {current.documents.join(', ')||'—'}</p>
        <ul>{differences.map(({id,before,after,fields:changes})=><li key={id}>
          Kalem {after?.no??before?.no} · {before?.gtip||'—'} → {after?.gtip||'—'} · {before&&after?changes.map((key)=>revisionLabels[key]).join(', '):after?'Eklendi':'Çıkarıldı'} · Vergi {formatTry(before?.tax??0)} → {formatTry(after?.tax??0)}
        </li>)}</ul>
        {!differences.length&&<p>Kalem farkı yok.</p>}
      </>}
    </div>}

    {tab==='assessment'&&<div className="space-y-2 text-xs">
      <button type="button" className={button} onClick={()=>downloadTextFile('tahakkuk-kalem-sablonu.csv',
        'kalem;gtip;vergi;tutar;matrah;oran;kur;kiymet_doviz;neden\n1;;gv;100;1000;10;;;')}>Tahakkuk şablonu</button>
      <label>Tahakkuk XML / Excel / CSV<input className={input} type="file" disabled={busy} accept=".xml,.xlsx,.csv" onChange={(event)=>{
        const file=event.target.files?.[0];event.target.value='';if(file)void loadAssessment(file);
      }}/></label>
      <p>Vergi kodları {Object.keys(taxNames).join(', ')}. Kalem numarası veya benzersiz GTİP ile eşleştirilir. Yinelenen vergi satırları incelemeye bırakılır.</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-xs">
        <thead><tr><th>Kalem</th><th>Vergi</th><th>Beyan</th><th>Tahakkuk</th><th>Fark</th><th>Fark nedeni</th></tr></thead>
        <tbody>{assessments.map((entry,index)=>{
          const actualLine=matchAssessment(entry,lines);
          const duplicate=actualLine && assessments.filter((other)=>other.tax===entry.tax&&matchAssessment(other,lines)?.id===actualLine.id).length>1;
          const current=actualLine&&!duplicate?actualLine.calcResult[amountsByTax[entry.tax]]:undefined;
          const basis=actualLine&&!duplicate?taxBasisRows(buildTaxInputForLine(header,actualLine),actualLine.calcResult).find((row)=>row.id===entry.tax):undefined;
          const issues=[entry.base!==undefined&&basis?.base!==undefined&&Math.abs(entry.base-basis.base)>=.01?'Matrah farkı':'',
            entry.rate!==undefined&&basis?.rate!==undefined&&Math.abs(entry.rate-basis.rate)>=.0001?'Oran farkı':''].filter(Boolean);
          return <tr key={index} className="border-t">
            <td>{duplicate?'Yinelenen':actualLine?actualLine.lineNo:'Eşleşmedi'}</td><td>{taxNames[entry.tax]}</td>
            <td>{current===undefined?'—':formatTry(current)}</td><td>{formatTry(entry.amount)}</td>
            <td>{current===undefined?'İncele':formatTry((Math.round(entry.amount*100)-Math.round(current*100))/100)} {issues.join(' · ')}</td>
            <td><select className={input} aria-label="Fark türü" value={entry.reasonCode??''}
              onChange={(event)=>onHeader({assessmentRows:assessments.map((row,i)=>i===index?{...row,reasonCode:event.target.value}:row)})}>
              <option value="">Fark türü seçin</option>{differenceReasons.map((reason)=><option key={reason}>{reason}</option>)}
            </select><input className={input} maxLength={180} aria-label="Fark açıklaması" value={entry.reason??''}
              onChange={(event)=>onHeader({assessmentRows:assessments.map((row,i)=>i===index?{...row,reason:event.target.value}:row)})}/></td>
          </tr>;
        })}</tbody>
      </table></div>
    </div>}

    {tab==='regimes'&&<div className="space-y-2 text-xs">
      <label>İşlem rejimi<select className={input} value={work.type} onChange={(event)=>{
        const type=event.target.value as Regime;
        if((work.exits.length||Object.values(work.fields).some(Boolean))&&!window.confirm('Mevcut rejim alanları ve çıkış listesi değişecek. Devam edilsin mi?'))return;
        onHeader({regimeRecord:{...emptyRegime,type}});
      }}>
        {Object.entries(regimes).map(([key,regime])=><option key={key} value={key}>{regime.label}</option>)}
      </select></label>
      <div className="grid gap-2 sm:grid-cols-3">
        {regimes[work.type].fields.map(([key,label])=><label key={key}>{label}<input className={input} maxLength={100} type={key==='deadline'?'date':'text'}
          value={work.fields[key]??''} onChange={(event)=>updateWork({fields:{...work.fields,[key]:event.target.value},closed:false})}/></label>)}
      </div>
      {work.type!=='import'&&<p>Bu rejim iç takip şablonunu kullanır. İthalat vergi ön hesabı bu rejimin resmî hesabı olarak kullanılmaz.</p>}
      {['transit','warehouse','temporary'].includes(work.type)&&<>
        <h3 className="font-semibold">Kısmi çıkış ve kapanış</h3>
        <div className="grid gap-2 sm:grid-cols-3">
          <label>Çıkış tarihi<input className={input} type="date" value={exit.date} onChange={(event)=>setExit({...exit,date:event.target.value})}/></label>
          <label>Çıkış miktarı<input className={input} type="number" min="0" step="any" value={exit.quantity} onChange={(event)=>setExit({...exit,quantity:event.target.value})}/></label>
          <label>Çıkış referansı<input className={input} maxLength={100} value={exit.reference} onChange={(event)=>setExit({...exit,reference:event.target.value})}/></label>
        </div>
        <button type="button" className={button} disabled={!line||closed} onClick={addExit}>Seçili kaleme çıkış kaydet</button>
        <ul>{work.exits.map((row)=><li key={row.id}>{row.date} · Kalem {lines.find((entry)=>entry.id===row.lineId)?.lineNo??'silindi'} · {row.quantity} · {row.reference}
          {!closed&&<button type="button" className="ml-2 underline" onClick={()=>updateWork({exits:work.exits.filter((item)=>item.id!==row.id)})}>Çıkış satırını kaldır</button>}</li>)}</ul>
        {work.closed&&!closed&&<p>Kalemler değişti. Kapanış miktarlarını yeniden kontrol edin.</p>}
        <p>{line&&'Seçili kalem kalan: '+(Math.round((line.quantity-work.exits.filter((row)=>row.lineId===line.id).reduce((sum,row)=>sum+row.quantity,0))*1e8)/1e8)}</p>
        <button type="button" className={button} onClick={()=>{
          if(closed){updateWork({closed:false});return;}
          if(!work.fields.reference?.trim()||!quantitiesReconciled){
            setMessage('Kapanış için rejim referansı ve tüm kalemlerde kapanmış miktar gerekli.');return;
          }
          updateWork({closed:true});setMessage('İç takip kapatıldı.');
        }}>{closed?'İç takibi yeniden aç':'İç takibi kapat'}</button>
      </>}
    </div>}
    {message&&<p role="status" className="text-sm">{message}</p>}
  </section>;
}
