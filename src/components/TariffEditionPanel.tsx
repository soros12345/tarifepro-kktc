import { chapterColumns,importTariffChapter } from '../utils/tariffChapterImport';
import { parseReviewCsv } from '../utils/declarationReview';
import {useMemo,useState} from 'react';
import type {TariffItem,SavedDeclarationDraft,DeclarationLineItem} from '../types/tariff';
import {addArchive} from '../utils/tariffArchiveStorage';
import {editionDiff,editionForDate,readEdition,resolvedEditionRows,rowKey,type Edition} from '../utils/tariffEdition';
import {downloadTextFile,toCsvRow} from '../utils/csvHelper';
import {stripGtipDots} from '../utils/searchEngine';

const field='rounded border bg-transparent px-2 py-1';
const button='rounded border px-3 py-2 disabled:opacity-50';
const today=()=>new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeZone:'Asia/Nicosia'}).format(new Date());
const template={name:'Cetvel sürümü',source:'https://basimevi.gov.ct.tr/',from:'2026-01-01',until:'2026-12-31',
  rows:[{code:'000000000000',description:'Örnek satırı resmî cetvelle değiştirin',regime:'third_country',rates:{},
    notes:[],rules:[],keywords:[],exceptions:''}]};
export function TariffEditionPanel({editions,onApprove,drafts=[],items=[],lines=[]}:{
  editions:Edition[];onApprove:(edition:Edition)=>void;drafts?:SavedDeclarationDraft[];items?:TariffItem[];lines?:DeclarationLineItem[];
}){
  const [date,setDate]=useState(today);
  const [search,setSearch]=useState('');
  const [candidate,setCandidate]=useState<Edition>();
  const [message,setMessage]=useState('');
  const [reviewer,setReviewer]=useState('');
  const [busy,setBusy]=useState(false);
  const [chapter,setChapter]=useState('87');
  const [baseEdition,setBaseEdition]=useState('');
  const [chapterName,setChapterName]=useState('');
  const [chapterSource,setChapterSource]=useState('');
  const [chapterUntil,setChapterUntil]=useState('');
  const [impact,setImpact]=useState<{drafts:{company:string;reference:string}[];products:{tax_no:string;sku:string;description:string;gtip:string}[]}>();
  async function checkShared(){
    setBusy(true);setMessage('');setImpact(undefined);
    try{
      const response=await fetch('/api/tariff-edition-impact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({codes:[...affected]})});
      const value=await response.json();
      if(!response.ok)throw new Error(value.error||'Ortak dosya taraması tamamlanamadı.');
      setImpact(value);
    }catch(error){setMessage((error as Error).message);}
    finally{setBusy(false);}
  }
  const current=editionForDate(editions,date);
  const comparison=useMemo(()=>candidate?editionDiff(editionForDate(editions,candidate.from)??editions.filter(e=>e.from<=candidate.from)
    .sort((a,b)=>b.from.localeCompare(a.from))[0],candidate):[],[editions,candidate]);
  const affected=new Set(comparison.map(change=>change.key.split('|')[0]));
  const open=lines.filter(line=>affected.has(stripGtipDots(line.gtip)));
  const saved=drafts.filter(draft=>draft.lines.some(line=>affected.has(stripGtipDots(line.gtip))));
  const products=items.filter(item=>affected.has(item.rawCode));
  const query=search.trim().replaceAll('.','').toLocaleLowerCase('tr');
  const datedRows=useMemo(()=>[...resolvedEditionRows(editions,date).values()],[editions,date]);
  const results=datedRows.filter(({row})=>!query||row.code.includes(query)||row.description.toLocaleLowerCase('tr').includes(query)).slice(0,80);
  async function load(file:File){
    setCandidate(undefined);setMessage('');setImpact(undefined);
    try{
      if(file.size>16*1024*1024||!/\.json$/i.test(file.name))throw new Error('En fazla 16 MB boyutunda bir JSON cetveli seçin.');
      const data=readEdition(JSON.parse(await file.text()));
      if(data.rows.some(row=>/^0{12}$/.test(row.code)))throw new Error('Şablondaki örnek kodu resmî cetvel satırlarıyla değiştirin.');
      setCandidate(data);setDate(data.from);
    }catch(error){setMessage((error as Error).message);}
  }
  async function loadChapter(file:File){
    setBusy(true);setMessage('');setCandidate(undefined);setImpact(undefined);
    try{
      if(file.size>8*1024*1024||!/\.(csv|xlsx)$/i.test(file.name))throw new Error('En fazla 8 MB XLSX veya CSV seçin.');
      const table=/\.xlsx$/i.test(file.name)?await (await import('read-excel-file')).default(file):parseReviewCsv(await file.text());
      const before=editions.find(row=>row.id===baseEdition);
      const parsed=importTariffChapter(table,chapter,{name:chapterName,source:chapterSource,from:date,until:chapterUntil},before);
      setCandidate(parsed);
      setMessage('Fasıl dosyası önizlemeye alındı.');
    }catch(error){setMessage((error as Error).message);}
    finally{setBusy(false);}
  }
  async function approve(){
    if(!candidate||!reviewer.trim())return;
    if(!window.confirm('Kaynağı ve geçerlilik tarihlerini inceleyip bu cetvel sürümünü onaylıyor musunuz?'))return;
    setBusy(true);
    try{
      const edition={...candidate,approvedAt:new Date().toISOString(),approvedBy:reviewer.trim()};
      await addArchive('editions',edition);
      onApprove(edition);setCandidate(undefined);setMessage('Cetvel sürümü onaylandı.');
    }catch(error){setMessage((error as Error).message||'Cetvel sürümü kaydedilemedi.');}
    finally{setBusy(false);}
  }
  return <details className="rounded-lg border p-4">
    <summary className="cursor-pointer font-semibold">Tarihli tarife ve cetvel güncellemeleri</summary>
    <div className="mt-3 space-y-3">
      <p>Onaylanan cetveller bu tarayıcıda saklanır. Tarih aralığı dışında veya karşılığı bulunmayan kodlar için düzenleme kaynağını inceleyin.</p>
      <div className="flex flex-wrap gap-3">
        <label>Tescil tarihi <input className={field} type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
        <label>GTİP veya eşya <input className={field} value={search} onChange={e=>setSearch(e.target.value)}/></label>
        <button type="button" className={button} onClick={()=>downloadTextFile('tarife-surumu-sablonu.json',JSON.stringify(template,null,2),'application/json')}>JSON şablonu</button>
        <label>Yeni cetvel <input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{
          const file=e.target.files?.[0];e.target.value='';if(file)void load(file);
        }}/></label>
      </div>
      <details className="space-y-2 rounded border p-3"><summary className="cursor-pointer font-medium">Fasıl Excel / CSV aktar</summary>
        <p>Excel yalnızca seçilen faslı günceller. Diğer fasılları devralmak için önceki sürümü seçin. Maktu ve karma kurallar ilgili satırın JSON verisinde düzenlenebilir.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <label>Fasıl <input className={field} maxLength={2} value={chapter} onChange={e=>setChapter(e.target.value)}/></label>
          <label>Yeni sürüm adı <input className={field} value={chapterName} maxLength={120} onChange={e=>setChapterName(e.target.value)}/></label>
          <label>Resmî kaynak <input className={field} type="url" value={chapterSource} onChange={e=>setChapterSource(e.target.value)}/></label>
          <label>Geçerlilik sonu <input className={field} type="date" value={chapterUntil} onChange={e=>setChapterUntil(e.target.value)}/></label>
          <label>Diğer fasılların alınacağı sürüm <select className={field} value={baseEdition} onChange={e=>setBaseEdition(e.target.value)}>
            <option value="">Yalnızca yüklenen fasıl</option>{editions.map(row=><option key={row.id} value={row.id}>{row.name} · {row.from}</option>)}</select></label>
          <label>Fasıl tablosu <input type="file" accept=".xlsx,.csv" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void loadChapter(file);}}/></label>
        </div>
        <p>Başlangıç için yukarıdaki tescil tarihi kullanılır. Rejim kodları third_country, tr_origin, eu_eur1 ve sta_origin.</p>
        <button type="button" className={button} onClick={()=>downloadTextFile('fasıl-sablonu.csv',chapterColumns.join(';')+'\n'+chapter+'0000000000;Örnek satırı değiştirin;third_country')}>Fasıl şablonu indir</button>
      </details>
      {current?<><p>{current.name} · {current.from} – {current.until} · {current.approvedBy} · <a href={current.source} className="underline" target="_blank" rel="noreferrer">Resmî kaynak</a></p>
        <ul className="max-h-64 overflow-auto">{results.map(({row,edition})=><li className="border-b py-1" key={rowKey(row)}>{row.code} · {row.description} · {row.regime}
          {' · '}{Object.entries(row.rates).map(([tax,rate])=>tax.toUpperCase()+' %'+rate).join(', ')||'Oran kaydı eksik'}{row.fundRules&&' · V67.1: '+row.fundRules.map(f=>f.key+' '+f.status+' / '+f.article).join(' · ')}{row.exceptions&&' · '+row.exceptions}{row.sourceRow&&' · Excel satırı '+row.sourceRow}{' · '}<a href={row.source??edition.source} target="_blank" rel="noreferrer" className="underline">{edition.name}</a></li>)}</ul></>:
        <p>Seçilen tarihte onaylı cetvel bulunamadı.</p>}
      {candidate&&<section className="space-y-2 rounded border p-3">
        <h3 className="font-semibold">{candidate.name} · güncelleme karşılaştırması</h3>
        <p>{comparison.filter(row=>row.change==='Eklendi').length} eklendi · {comparison.filter(row=>row.change==='Yeni cetvelde yok').length} yeni dosyada yok · {comparison.filter(row=>row.change==='Değişti').length} değişti</p>
        <a className="underline" href={candidate.source} target="_blank" rel="noreferrer">Onaydan önce resmî kaynağı aç</a>
        <p>Etkilenen açık kalem {open.length} · Bu tarayıcıda kayıtlı taslak {saved.length} · Katalog ürünü {products.length}</p>
        {!!saved.length&&<ul>{saved.slice(0,12).map(draft=><li key={draft.id}>{draft.title}</li>)}</ul>}
        <button type="button" className={button} disabled={busy||!affected.size} onClick={()=>void checkShared()}>Ortak beyanları ve firma ürünlerini tara</button>
        {impact&&<div>
          <p>Ortak beyan eşleşmesi {impact.drafts.length} · Firma ürünü eşleşmesi {impact.products.length} (liste başına en fazla 100)</p>
          <ul className="max-h-44 overflow-auto">
            {impact.drafts.map((entry,index)=><li key={'d'+index}>{entry.company} · Beyan {entry.reference}</li>)}
            {impact.products.map((entry,index)=><li key={'p'+index}>{entry.sku} · {entry.description} · {entry.gtip}</li>)}
          </ul>
        </div>}
        <ul className="max-h-44 overflow-auto">{comparison.slice(0,100).map(row=><li key={row.key}>{row.key} · {row.change} · {JSON.stringify({rates:row.previous?.rates??{},fundRules:row.previous?.fundRules??[]})} → {JSON.stringify({rates:row.next?.rates??{},fundRules:row.next?.fundRules??[]})}</li>)}</ul>
        <button type="button" className={button} onClick={()=>downloadTextFile('cetvel-degisiklikleri.csv',
          [toCsvRow(['GTİP ve rejim','Değişiklik','Önceki oranlar','Yeni oranlar']),...comparison.map(row=>toCsvRow([row.key,row.change,JSON.stringify({rates:row.previous?.rates??{},fundRules:row.previous?.fundRules??[]}),JSON.stringify({rates:row.next?.rates??{},fundRules:row.next?.fundRules??[]})]))].join('\n'))}>Değişiklikleri indir</button>
        <label className="block">Onaylayan <input className={field} value={reviewer} maxLength={120} onChange={e=>setReviewer(e.target.value)}/></label>
        <button type="button" className={button} disabled={!reviewer.trim()||busy} onClick={()=>void approve()}>İncelenen cetveli onayla</button>
      </section>}
      {message&&<p role="status">{message}</p>}
    </div>
  </details>;
}
