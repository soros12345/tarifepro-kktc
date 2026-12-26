import {useMemo,useState,type FormEvent} from 'react';
import type {TariffItem} from '../types/tariff';
import {addArchive} from '../utils/tariffArchiveStorage';
import {validDate,officialSource,type Edition} from '../utils/tariffEdition';
import {approvalIssues,columns,filterWorkbook,requireStandardReview,workbookEdition,workbookPath,workbookRows,type WorkbookSource} from '../utils/tariffWorkbook';
import {downloadTextFile,toCsvRow} from '../utils/csvHelper';
const button='rounded border px-3 py-2 disabled:opacity-50';
const field='block w-full rounded border bg-transparent px-2 py-1.5';
const limit=25;
const labels={blank:'Boş',percent:'Sayısal',specific:'Maktu',mixed:'Karma',footnote:'Dipnotlu',text:'İncelenecek metin'};
const saveCell=(value:string)=>/^[\s]*[=+@-]/.test(value)?"'"+value:value;
export function TariffWorkbookPanel({items,onApprove}:{items:TariffItem[];onApprove:(edition:Edition)=>void}){
  const [source,setSource]=useState<WorkbookSource>();
  const [query,setQuery]=useState('');
  const [mode,setMode]=useState('all');
  const [page,setPage]=useState(0);
  const [selected,setSelected]=useState<number[]>([]);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const catalog=useMemo(()=>new Set(items.map(item=>item.rawCode)),[items]);
  const data=useMemo(()=>source?workbookRows(source,catalog):undefined,[source,catalog]);
  const summary=useMemo(()=>data?{
    matched:[...data.codes.keys()].filter(code=>catalog.has(code)).length,
    catalogOnly:[...catalog].filter(code=>!data.codes.has(code)).length,
    complete:data.rows.filter(row=>row.rates.every(cell=>cell.kind==='percent')).length,
    blanks:data.rows.filter(row=>row.rates.every(cell=>cell.kind==='blank')).length,
    special:data.rows.filter(row=>row.rates.some(cell=>!['blank','percent'].includes(cell.kind))).length,
  }:undefined,[data,catalog]);
  const results=useMemo(()=>filterWorkbook(data?.rows??[],query,mode),[data,query,mode]);
  const selectedKeys=useMemo(()=>new Set(selected),[selected]);
  const chosen=useMemo(()=>data?.rows.filter(row=>selectedKeys.has(row.line))??[],[data,selectedKeys]);
  async function open(){
    setBusy(true);setMessage('');
    try{
      const response=await fetch(workbookPath);
      if(!response.ok)throw new Error('Ekli çalışma kitabı verileri açılamadı.');
      const workbook=await response.json() as WorkbookSource;
      if(!Array.isArray(workbook.rows)||typeof workbook.name!=='string'||typeof workbook.sheet!=='string')throw new Error('Çalışma kitabı biçimi geçersiz.');
      setSource(workbook);
    }catch(error){setMessage((error as Error).message);}
    finally{setBusy(false);}
  }
  function download(onlyIssues:boolean){
    const rows=(onlyIssues?data?.rows.filter(row=>requireStandardReview(row).length||approvalIssues(row).length):data?.rows)??[];
    const header=toCsvRow(['Excel satırı','GTİP','Eşya','Ölçü',...columns,'Özgün açıklama','İnceleme']);
    const body=rows.map(row=>toCsvRow([row.line,row.code,saveCell(row.description),saveCell(row.unit),...row.rates.map(cell=>saveCell(cell.raw)),
      saveCell(row.notes.join(' · ')),[...new Set([...requireStandardReview(row),...approvalIssues(row)])].join(' · ')]));
    downloadTextFile(onlyIssues?'excel-tarife-inceleme.csv':'excel-tarife-tum-gtip.csv',[header,...body].join('\n'));
  }
  async function approve(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!source||!chosen.length)return;
    const form=new FormData(event.currentTarget);
    const get=(key:string)=>String(form.get(key)??'').trim();
    const from=get('from'),until=get('until'),link=get('source'),reviewer=get('reviewer');
    if(!officialSource(link)||!validDate(from)||!validDate(until)||until<from||!reviewer||form.get('verified')!=='on'){
      setMessage('Resmî bağlantı, yürürlük tarihleri, inceleyen ve kapsam teyidi gerekli.');return;
    }
    setBusy(true);
    try{
      const edition=workbookEdition(chosen,{name:get('name'),source:link,from,until},source.name);
      const approved={...edition,approvedAt:new Date().toISOString(),approvedBy:reviewer};
      await addArchive('editions',approved);
      onApprove(approved);
      setSelected([]);setMessage(chosen.length+' seçili satır Genel menşe rejimi için cetvele eklendi.');
    }catch(error){setMessage((error as Error).message||'Cetvel kaydedilemedi.');}
    finally{setBusy(false);}
  }
  return <details className="rounded-lg border p-4">
    <summary className="cursor-pointer font-semibold">Excel vergi cetveli ve satır incelemesi</summary>
    <div className="mt-3 space-y-3">
      {!source&&<><p>Yüklenen tüm fasıl ve vergi verilerini özgün Excel satır numaralarıyla aç.</p>
        <button type="button" className={button} onClick={()=>void open()} disabled={busy}>Ekli vergi dosyasını aç</button></>}
      {source&&data&&summary&&<>
        <p>{source.name} · {source.sheet} · Dosya değişiklik tarihi {source.modified||'—'}</p>
        <p><strong>{data.codes.size.toLocaleString('tr-TR')} GTİP</strong> · {data.rows.length.toLocaleString('tr-TR')} kod satırı ·
          {' '}{summary.matched.toLocaleString('tr-TR')} katalog eşleşmesi · {(data.codes.size-summary.matched).toLocaleString('tr-TR')} yalnızca Excel’de · {summary.catalogOnly.toLocaleString('tr-TR')} yalnızca mevcut katalogda</p>
        <p>{summary.complete.toLocaleString('tr-TR')} tüm vergileri sayısal · {summary.blanks.toLocaleString('tr-TR')} tüm vergileri boş · {summary.special.toLocaleString('tr-TR')} özel ifadeli vergi satırı</p>
        <p>Dosyada yürürlük ve Resmî Gazete dayanağı bulunamadı. AB-EFTA, TC/AB-EFTA ve Genel sütunları ayrı gösteriliyor. FİF sütun başlığı çalışma kitabındaki birleşik başlığa göre okunuyor.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <label>GTİP veya eşya<input className={field} value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} /></label>
          <label>Satır grubu<select className={field} value={mode} onChange={e=>{setMode(e.target.value);setPage(0);}}>
            <option value="all">Tüm GTİP satırları</option><option value="existing">Katalogda bulunan</option><option value="new">Yalnızca Excel’de</option>
            <option value="issues">İnceleme gereken</option><option value="duplicate">Çift kayıtlar</option><option value="eligible">Genel oran aktarımına uygun yapıda</option>
          </select></label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={button} type="button" onClick={()=>download(false)}>Tüm GTİP kayıtlarını indir</button>
          <button className={button} type="button" onClick={()=>download(true)}>İnceleme listesini indir</button>
          <a className={button} href={workbookPath} download="excel-vergi-cetveli-ozgun-veriler.json">Başlıklar dahil ham veriyi indir</a>
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead><tr>{['Seç','Excel satırı','GTİP','Eşya / birim',...columns,'İnceleme'].map(name=><th className="p-2" key={name}>{name}</th>)}</tr></thead>
            <tbody>{results.slice(page*limit,(page+1)*limit).map(row=>{
              const blocked=approvalIssues(row);
              return <tr className="border-t align-top" key={row.line}>
                <td className="p-2"><input aria-label={'Satır '+row.line+' seç'} type="checkbox" disabled={blocked.length>0}
                  checked={selectedKeys.has(row.line)} onChange={e=>setSelected(value=>e.target.checked?[...value,row.line]:value.filter(key=>key!==row.line))}/></td>
                <td className="p-2">{row.line}</td><td className="p-2"><div>{row.code}</div><small>{row.existing?'Katalogda var':'Yalnızca Excel’de'}</small></td>
                <td className="p-2">{row.description} <div>{row.unit||'Birim kaydı yok'}</div></td>
                {row.rates.map((cell,index)=><td key={index} className="p-2"><div>{cell.raw||'—'}</div>
                  {cell.kind!=='percent'&&<small>{labels[cell.kind]}{cell.currency?' · '+cell.currency:''}{cell.unit?' · '+cell.unit:''}</small>}</td>)}
                <td className="p-2">{[...new Set([...requireStandardReview(row),...blocked]),...row.notes].join(' · ')||'—'}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={button} disabled={!page} onClick={()=>setPage(n=>n-1)}>Önceki</button>
          <span>{results.length? page+1:0} / {Math.ceil(results.length/limit)} · {results.length.toLocaleString('tr-TR')} satır · Seçili {selected.length}</span>
          <button type="button" className={button} disabled={(page+1)*limit>=results.length} onClick={()=>setPage(n=>n+1)}>Sonraki</button>
          <button type="button" className={button} disabled={!results.length} onClick={()=>setSelected(value=>[...new Set([...value,...results.slice(page*limit,(page+1)*limit).filter(row=>!approvalIssues(row).length).map(row=>row.line)])])}>Bu sayfadaki uygun satırları seç</button>
          <button type="button" className={button} disabled={mode!=='eligible'||!results.length}
            onClick={()=>{if(window.confirm(results.length+' uygun satır seçilsin mi?'))setSelected(value=>[...new Set([...value,...results.map(row=>row.line)])]);}}>Filtredeki uygun satırları seç</button>
          <button type="button" className={button} disabled={!selected.length} onClick={()=>setSelected([])}>Seçimi temizle</button>
        </div>
        {!!chosen.length&&<form className="grid gap-2 rounded border p-3 sm:grid-cols-2" onSubmit={event=>void approve(event)}>
          <h3 className="font-semibold sm:col-span-2">Seçili Genel oranları tarihli cetvele ekle</h3>
          <p className="sm:col-span-2">Aktarım, eşlenen altı sayısal vergi alanını kapsar. AB-EFTA ve TC oranları, özel ifadeler ve dipnotlar inceleme ekranında kalır.</p>
          <label>Cetvel adı<input name="name" className={field} maxLength={120} required defaultValue="Excel doğrulanmış Genel oranlar"/></label>
          <label>Resmî mevzuat bağlantısı<input name="source" className={field} type="url" maxLength={500} required/></label>
          <label>Yürürlük başlangıcı<input name="from" className={field} type="date" required/></label><label>Geçerlilik sonu<input name="until" className={field} type="date" required/></label>
          <label>İnceleyen<input name="reviewer" className={field} maxLength={120} required /></label>
          <label><input name="verified" type="checkbox" required /> Seçili {chosen.length} satırın kapsamını, oranlarını ve yürürlük tarihlerini resmî kaynakta doğruladım.</label>
          <button type="submit" className={button} disabled={busy}>Onayla ve ek cetvele al</button>
        </form>}
      </>}
      {message&&<p role="status">{message}</p>}
    </div>
  </details>;
}
