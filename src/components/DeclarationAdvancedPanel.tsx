import {useEffect,useMemo,useState} from 'react';
import type {DeclarationHeaderData,DeclarationLineItem,TariffItem} from '../types/tariff';
import {coverageIssue,resolvedEditionRows,levyKeys,missingLevyMeasurement,officialSource,type Edition,type OriginCoverage,type Replay,type TariffApplied,type TariffNote} from '../utils/tariffEdition';
import {readArchive} from '../utils/tariffArchiveStorage';
import {assessmentImpact,replayTotals,supplierMatch} from '../utils/declarationReplay';
import {normalizeTr,stripGtipDots} from '../utils/searchEngine';
import {buildTaxInputForLine,recalculateDeclaration} from '../utils/declarationEngine';
import {formatTry} from '../utils/taxCalculator';
import {taxNames} from '../utils/declarationReview';
import {downloadTextFile} from '../utils/csvHelper';

const field='w-full rounded border bg-transparent px-2 py-1.5';
const button='rounded border px-3 py-2 disabled:opacity-50';
const questions={
  textile:{label:'Tekstil',prompt:'Lif türü ve oranı, örme veya dokuma yapısı, ürünün kullanım amacı',prefix:/^(5[0-9]|6[0-3])/},
  machine:{label:'Makine ve parça',prompt:'Hangi makineyle kullanılır, parça hangi işi yapar, model veya güç nedir?',prefix:/^(84|85)/},
  food:{label:'Gıda',prompt:'Ana bileşen, işleme, sunum ve ambalaj biçimi nedir?',prefix:/^(0[1-9]|1[0-9]|2[0-4])/},
  other:{label:'Diğer eşya',prompt:'Ana malzeme, işlev, kullanım ve ayırt edici teknik özellik nedir?',prefix:/^/},
} as const;
type Tab='classification'|'origin'|'checks'|'assessment'|'archive';
const tabs:Record<Tab,string>={classification:'GTİP ve dayanak',origin:'Menşe ve ölçü',checks:'Toplu son kontrol',assessment:'Tahakkuk farkı',archive:'Onay arşivi'};
type Props={header:DeclarationHeaderData;lines:DeclarationLineItem[];items:TariffItem[];editions:Edition[];archiveVersion:number;
  onLine:(id:string,patch:Partial<DeclarationLineItem>)=>void;onBatch:(ids:string[],patch:Partial<DeclarationLineItem>)=>void;
  onApply:(id:string,applied:TariffApplied,notes:TariffNote[])=>void;onJump:(id:string)=>void};
const blankCoverage:OriginCoverage={dispatch:'',reference:'',quantity:0,unit:'',until:''};
export function DeclarationAdvancedPanel({header,lines,items,editions,archiveVersion,onLine,onBatch,onApply,onJump}:Props){
  const [tab,setTab]=useState<Tab>('classification');
  const [selected,setSelected]=useState('');
  const [question,setQuestion]=useState<keyof typeof questions>('other');
  const [material,setMaterial]=useState('');
  const [purpose,setPurpose]=useState('');
  const [model,setModel]=useState('');
  const [memo,setMemo]=useState('');
  const [alternate,setAlternate]=useState('');
  const [noteReference,setNoteReference]=useState('');
  const [noteLevel,setNoteLevel]=useState<TariffNote['level']>('Pozisyon');
  const [note,setNote]=useState('');
  const [marked,setMarked]=useState<string[]>([]);
  const [bulkValue,setBulkValue]=useState('');
  const [bulkField,setBulkField]=useState<'originCountryOverride'|'unit'>('originCountryOverride');
  const [archives,setArchives]=useState<Replay[]>([]);
  const [archiveId,setArchiveId]=useState('');
  const [message,setMessage]=useState('');
  const line=lines.find(entry=>entry.id===selected)??lines[0];
  const date=header.declarationRegistrationDate??'';
  const regime=line?.originRegimeOverride??header.originRegime;
  const applicable=useMemo(()=>resolvedEditionRows(editions,date),[editions,date]);
  const selectedTariff=line&&applicable.get(stripGtipDots(line.gtip)+'|'+regime);
  const row=selectedTariff?.row;
  const edition=selectedTariff?.edition;
  const coverage=line?.originCoverage??{...blankCoverage,unit:line?.unit??''};
  const term=normalizeTr([material,purpose,model].join(' ')).split(/\s+/).filter(word=>word.length>2);
  const candidates=useMemo(()=>{
    if(!term.length)return [];
    const searchRows=(applicable.size?[...applicable.values()].map(({row})=>row).filter(candidate=>candidate.regime===regime).map(candidate=>
      ({code:candidate.code,description:candidate.description,keywords:candidate.keywords})):
      items.map(item=>({code:item.rawCode,description:item.description,keywords:[item.headingTitle]})));
    return searchRows.filter(candidate=>questions[question].prefix.test(candidate.code)).map(candidate=>{
      const corpus=normalizeTr([candidate.description,...candidate.keywords].join(' '));
      return {...candidate,score:term.filter(word=>corpus.includes(word)).length};
    }).filter(candidate=>candidate.score).sort((a,b)=>b.score-a.score).slice(0,12);
  },[material,purpose,model,applicable,regime,items,question]);
  useEffect(()=>{
    if(tab!=='archive'&&tab!=='classification')return;
    let active=true;
    readArchive('replays').then(data=>{if(active)setArchives(data.sort((a,b)=>b.approvedAt.localeCompare(a.approvedAt)));})
      .catch(()=>{if(active)setMessage('Yerel onay arşivine erişilemedi.');});
    return ()=>{active=false;};
  },[tab,archiveVersion]);
  const archive=archives.find(entry=>entry.id===archiveId);
  const replay=archive?replayTotals(archive):undefined;
  const findings=lines.flatMap(item=>{
    const input=buildTaxInputForLine(header,item);
    const origin=coverageIssue(item,header);
    const referenceKey=[item.id,item.gtip,input.originRegime,header.importerStatus].join('|');
    const sources=header.taxReferences?.[referenceKey];
    const missingSource=levyKeys.filter(tax=>{
      const activeRate=({gv:input.gvRate,fif:input.fifRate+input.fifPerUnitTry,gtsf:input.gtsfRate,bandrol:input.bandrolRate,rihtim:input.rihtimRate,stopaj:input.stopajRate,kdv:input.kdvRate})[tax];
      return activeRate>0&&item.tariffApplied?.rates[tax]===undefined&&!input.levyRules?.some(rule=>rule.tax===tax)&&!(sources?.[tax]?.source&&sources?.[tax]?.effectiveDate);
    });
    const chosen=applicable.get(stripGtipDots(item.gtip)+'|'+input.originRegime);
    const historicalMissing=Boolean(chosen&&item.tariffApplied?.edition!==chosen.edition.id);
    return [
      ...(!item.confirmedGtip||item.confirmedGtip!==item.gtip?[{item,level:'Kritik',label:'GTİP teyidi eksik'}]:[]),
      ...(!item.decision?.rationale?[{item,level:'Kritik',label:'Sınıflandırma gerekçesi eksik'}]:[]),
      ...(!item.unit.trim()||item.quantity<=0?[{item,level:'Kritik',label:'Miktar veya birim eksik'}]:[]),
      ...(item.netWeightKg>item.grossWeightKg?[{item,level:'Kritik',label:'Net ağırlık brüt ağırlığı aşıyor'}]:[]),
      ...(!item.evidence?.length?[{item,level:'Uyarı',label:'Kaleme belge kaynağı bağlanmamış'}]:[]),
      ...(missingSource.length?[{item,level:'Uyarı',label:'Oran kaynağı eksik · '+missingSource.join(', ').toUpperCase()}]:[]),
      ...(historicalMissing?[{item,level:'Uyarı',label:chosen?'Tarihli tarife kaleme uygulanmamış':'Onaylı cetvelde seçili kod ve rejim yok'}]:[]),
      ...(item.permitTasks?.some(task=>task.state!=='verified'||!!(date&&task.validUntil&&task.validUntil<date))?[{item,level:'Kritik',label:'Açık veya süresi geçmiş izin'}]:[]),
      ...(origin?[{item,level:'Kritik',label:origin}]:[]),
      ...(input.levyRules?.some(rule=>missingLevyMeasurement(rule,input))?[{item,level:'Kritik',label:'Maktu kural için gerekli ölçü eksik'}]:[]),
    ];
  }).sort((a,b)=>a.level.localeCompare(b.level,'tr'));
  const supplier=line?supplierMatch(archives,header,line):[];
  const comparison=useMemo(()=>{
    if(!line||regime==='third_country')return;
    const generalEntry=applicable.get(stripGtipDots(line.gtip)+'|third_country');
    const general=generalEntry?.row;
    if(!general||!row||levyKeys.some(key=>general.rates[key]===undefined&&!general.rules.some(rule=>rule.tax===key)||
      row.rates[key]===undefined&&!row.rules.some(rule=>rule.tax===key)))return;
    const variants=[generalEntry!,selectedTariff!].map(({row:entry,edition:owner})=>recalculateDeclaration(header,lines.map(item=>item.id===line.id?{...item,originRegimeOverride:entry.regime,
      tariffApplied:{edition:owner.id,date,source:entry.source??owner.source,regime:entry.regime,code:entry.code,rates:entry.rates,rules:entry.rules,fundRules:entry.fundRules}}:item))
      .lines.find(item=>item.id===line.id)?.calcResult.totalTaxesTry??0);
    return variants[0]-variants[1];
  },[line,regime,applicable,row,header,lines,date,selectedTariff]);
  function selectLine(id:string){
    setSelected(id);setMaterial('');setPurpose('');setModel('');setMemo('');setAlternate('');setNote('');setNoteReference('');setMessage('');
  }
  return <details className="rounded-lg border p-4">
    <summary className="cursor-pointer font-semibold">İleri tarife ve beyan kontrolleri</summary>
    <div className="mt-3 space-y-3">
      <nav className="flex flex-wrap gap-2" aria-label="İleri beyan kontrolleri">{Object.entries(tabs).map(([key,label])=>
        <button type="button" className={button+' aria-pressed:border-blue-700'} aria-pressed={tab===key} key={key}
          onClick={()=>{setTab(key as Tab);setMessage('');}}>{label}</button>)}</nav>
      {(tab==='classification'||tab==='origin')&&<label className="block">Kalem<select className={field} value={line?.id??''} onChange={e=>selectLine(e.target.value)}>
        {lines.map(item=><option value={item.id} key={item.id}>{item.lineNo} · {item.gtip||'GTİP bekliyor'} · {item.rawDescription}</option>)}</select></label>}
      {tab==='classification'&&line&&<>
        <p>{date?('Tescil '+date+' · '+(edition?.name??'Tarihli cetvel kaydı bulunamadı')):'Tarihli cetvel seçimi için tescil tarihi girin.'}</p>
        {row&&edition&&<p>{row.description} · {row.exceptions||'Özel istisna kaydedilmemiş'} · {row.sourceRow?'Excel satırı '+row.sourceRow+' · ':''}<a className="underline" href={row.source??edition.source} target="_blank" rel="noreferrer">Cetvel dayanağı</a>
          {' '}<button className={button} type="button" onClick={()=>onApply(line.id,{edition:edition.id,editionName:edition.name,date,source:row.source??edition.source,sourceRow:row.sourceRow,sourceFile:row.sourceFile,code:row.code,
            regime:row.regime,rates:row.rates,rules:row.rules,fundRules:row.fundRules},row.notes)}>Tarihli oranları kaleme uygula</button></p>}
        {line.tariffApplied&&<button type="button" className={button} onClick={()=>onLine(line.id,{tariffApplied:undefined})}>Tarihli oran bağlantısını kaldır</button>}
        <p>Yönlendirmeli sınıflandırma · {questions[question].prompt}</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label>Ürün grubu<select className={field} value={question} onChange={e=>setQuestion(e.target.value as keyof typeof questions)}>
            {Object.entries(questions).map(([key,value])=><option key={key} value={key}>{value.label}</option>)}</select></label>
          <label>Malzeme / bileşim<input className={field} value={material} maxLength={120} onChange={e=>setMaterial(e.target.value)}/></label>
          <label>İşlev ve kullanım<input className={field} value={purpose} maxLength={160} onChange={e=>setPurpose(e.target.value)}/></label>
          <label>Model / teknik özellik<input className={field} value={model} maxLength={120} onChange={e=>setModel(e.target.value)}/></label>
        </div>
        <ul>{candidates.map(candidate=><li key={candidate.code}>{candidate.code} · {candidate.description}{' '}
          <button type="button" className="underline" onClick={()=>{onLine(line.id,{suggestedGtip:candidate.code});setAlternate(candidate.code);}}>GTİP adayı olarak kaydet</button></li>)}</ul>
        <label className="block">Değerlendirilen alternatif GTİP<input className={field} maxLength={22} value={alternate} onChange={e=>setAlternate(e.target.value)}/></label>
        <label className="block">Karar gerekçesi<input className={field} maxLength={300} value={memo} onChange={e=>setMemo(e.target.value)}/></label>
        <button className={button} type="button" disabled={!memo.trim()||line.gtip!==line.confirmedGtip||!line.gtip} onClick={()=>{
          if(alternate.trim()&&!/^\d{12}$/.test(stripGtipDots(alternate))){setMessage('Alternatif GTİP 12 hane olmalı.');return;}
          onLine(line.id,{decision:{code:line.gtip,rationale:[memo.trim(),alternate.trim()&&'Alternatif '+alternate.trim(),purpose.trim()&&'İşlev '+purpose.trim()].filter(Boolean).join(' · '),
            material,model,source:line.tariffApplied?.source??line.decision?.source??'Tarife incelemesi',recordedAt:new Date().toISOString()}});
          setMessage('Karar kaydedildi.');
        }}>Kararı kaydet</button>
        <h3 className="font-semibold">Bölüm, fasıl ve pozisyon notları</h3>
        <ul>{[...(line.tariffNotes??[]),...(line.tariffApplied?[]:row?.notes??[])].map((entry,index)=>
          <li key={index}>{entry.level} · {entry.reference} · {entry.text}</li>)}</ul>
        <div className="grid gap-2 sm:grid-cols-4">
          <label>Düzey<select className={field} value={noteLevel} onChange={e=>setNoteLevel(e.target.value as TariffNote['level'])}>
            <option>Bölüm</option><option>Fasıl</option><option>Pozisyon</option></select></label>
          <label>Madde / referans<input className={field} value={noteReference} maxLength={80} onChange={e=>setNoteReference(e.target.value)}/></label>
          <label>Not<input className={field} value={note} maxLength={1200} onChange={e=>setNote(e.target.value)}/></label>
          <button type="button" className={button} disabled={!note.trim()||!noteReference.trim()||(line.tariffNotes?.length??0)>=24} onClick={()=>{
            onLine(line.id,{tariffNotes:[...(line.tariffNotes??[]),{level:noteLevel,reference:noteReference.trim(),text:note.trim()}]});
            setNoteReference('');setNote('');
          }}>Notu kaleme bağla</button>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {([['productCode','Tedarikçi ürün kodu'],['productModel','Ürün modeli'],['productMaterial','Ürün malzemesi']] as const).map(([key,label])=>
            <label key={key}>{label}<input className={field} value={line[key]??''} maxLength={80}
              onChange={e=>onLine(line.id,{[key]:e.target.value})}/></label>)}
        </div>
        <h3 className="font-semibold">Aynı tedarikçiden onaylı ürünler</h3>
        {supplier.length?<ul>{supplier.map((known,index)=><li key={index}>{known.reference} · {known.date.slice(0,10)} · {known.code}{' '}
          <button type="button" className="underline" onClick={()=>onLine(line.id,{suggestedGtip:known.code})}>Aday olarak aktar</button></li>)}</ul>:
          <p>Vergi numarası, tedarikçi, ürün kodu, model, malzeme, birim ve menşei tam eşleşen onaylı arşiv kaydı aranır.</p>}
      </>}
      {tab==='origin'&&line&&<>
        <p>Üretim menşei {line.originCountryOverride||header.originCountry||'—'} · Uygulanan rejim {regime}</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <label>Üretim / menşe ülkesi<input className={field} value={line.originCountryOverride??''} placeholder={header.originCountry} maxLength={80}
            onChange={e=>onLine(line.id,{originCountryOverride:e.target.value})}/></label>
          <label>Sevk ülkesi<input className={field} value={coverage.dispatch} maxLength={80}
            onChange={e=>onLine(line.id,{originCoverage:{...coverage,dispatch:e.target.value}})}/></label>
          <label>Belge referansı<input className={field} value={coverage.reference} maxLength={120}
            onChange={e=>onLine(line.id,{originCoverage:{...coverage,reference:e.target.value},originProof:e.target.value})}/></label>
          <label>Belgenin kapsadığı miktar<input type="number" step="any" min="0" className={field} value={coverage.quantity}
            onChange={e=>onLine(line.id,{originCoverage:{...coverage,quantity:Number(e.target.value)}})}/></label>
          <label>Belge birimi<input className={field} maxLength={32} value={coverage.unit}
            onChange={e=>onLine(line.id,{originCoverage:{...coverage,unit:e.target.value}})}/></label>
          <label>Belge geçerlilik sonu<input type="date" className={field} value={coverage.until}
            onChange={e=>onLine(line.id,{originCoverage:{...coverage,until:e.target.value}})}/></label>
          <label>Net ağırlık (kg)<input type="number" step="any" min="0" className={field} value={line.netWeightKg}
            onChange={e=>onLine(line.id,{netWeightKg:Number(e.target.value)})}/></label>
          <label>Brüt ağırlık (kg)<input type="number" step="any" min="0" className={field} value={line.grossWeightKg}
            onChange={e=>onLine(line.id,{grossWeightKg:Number(e.target.value)})}/></label>
        </div>
        {coverageIssue(line,header)&&<p>{coverageIssue(line,header)}</p>}
        {comparison!==undefined&&<p>Genel rejim ile tercihli rejim arasındaki kalem vergi farkı {formatTry(comparison)}. Bu ön hesap belge kapsamının teyidine bağlıdır.</p>}
        {(buildTaxInputForLine(header,line).levyRules??[]).map(rule=><p key={rule.tax}>{taxNames[rule.tax]} · %{rule.percent} + {formatTry(rule.fixed)} / {rule.unit}
          {' · '}Asgari {formatTry(rule.minimum)} · Eşik {rule.threshold} {rule.unit}
          {' · '}{officialSource(rule.source)&&<a href={rule.source} className="underline" target="_blank" rel="noreferrer">Kural dayanağı</a>}</p>)}
      </>}
      {tab==='checks'&&<>
        <p>{findings.filter(item=>item.level==='Kritik').length} kritik bulgu · {findings.filter(item=>item.level==='Uyarı').length} uyarı</p>
        <ul className="max-h-64 overflow-auto">{findings.map(({item,level,label},index)=><li className="border-b py-1" key={index}>{level} · Kalem {item.lineNo} · {label}{' '}
          <button type="button" className="underline" onClick={()=>onJump(item.id)}>Kalemi aç</button></li>)}</ul>
        {!!lines.length&&<fieldset className="space-y-2 rounded border p-3">
          <legend>Ortak alan düzeltmesi</legend>
          <div className="max-h-32 overflow-auto">{lines.map(item=><label key={item.id} className="block">
            <input type="checkbox" checked={marked.includes(item.id)} onChange={e=>setMarked(value=>e.target.checked?[...value,item.id]:value.filter(id=>id!==item.id))}/>
            {' '}Kalem {item.lineNo} · {item.rawDescription}</label>)}</div>
          <button type="button" className={button} onClick={()=>setMarked(lines.map(item=>item.id))}>Tüm kalemleri seç</button>
          <label className="block">Alan<select className={field} value={bulkField} onChange={e=>setBulkField(e.target.value as typeof bulkField)}>
            <option value="originCountryOverride">Üretim menşei</option><option value="unit">Beyan birimi</option></select></label>
          <label className="block">Yeni değer<input className={field} maxLength={bulkField==='unit'?32:80} value={bulkValue} onChange={e=>setBulkValue(e.target.value)}/></label>
          <button type="button" className={button} disabled={!bulkValue.trim()||!marked.some(id=>lines.some(item=>item.id===id))} onClick={()=>{
            if(!window.confirm('Seçili kalemlerin ortak alanı değişecek ve değişen kalemlerin GTİP gerekçesi yeniden incelenecek. Uygulansın mı?'))return;
            onBatch(marked,{[bulkField]:bulkValue.trim()});setMarked([]);setMessage('Seçili kalemler güncellendi.');
          }}>Seçilenlere uygula</button>
        </fieldset>}
      </>}
      {tab==='assessment'&&<>
        <p>Kalem İnceleme bölümüne yüklenen tahakkuklar burada ayrıştırılır. CSV’de isteğe bağlı kur ve döviz cinsinden kıymet girilebilir. Ayrıştırma, kur → kıymet → matrah → oran sırasını izler.</p>
        {!(header.assessmentRows?.length)&&<p>Karşılaştırmak için tahakkuk dosyası yükleyin.</p>}
        <div className="overflow-auto"><table className="w-full text-left text-sm">
          <thead><tr>{['Kalem','Vergi','Beyan','Tahakkuk','Kur','Kıymet','Matrah','Oran','Açıklanamayan fark','Not'].map(cell=><th key={cell}>{cell}</th>)}</tr></thead>
          <tbody>{assessmentImpact(header.assessmentRows??[],header,lines).map((entry,index)=><tr className="border-t" key={index}>
            <td>{entry.line?.lineNo??entry.row.lineNo??entry.row.gtip??'—'}</td><td>{taxNames[entry.row.tax]}</td>
            {'problem' in entry?<td colSpan={8}>{entry.problem}</td>:<>
              {[entry.original,entry.row.amount,entry.exchange,entry.value,entry.base,entry.rate,entry.residual].map((value,i)=><td key={i}>{formatTry(value??0)}</td>)}
              <td>{entry.complex?'Maktu veya karma kuralı inceleyin.':''}</td>
            </>}
          </tr>)}</tbody>
        </table></div>
      </>}
      {tab==='archive'&&<>
        <p>İç onayda kaydedilen girdiler, tarife dayanakları, belge referansları ve vergi sonuçları bu tarayıcının arşivinde saklanır.</p>
        <label className="block">Onay kaydı<select className={field} value={archiveId} onChange={e=>setArchiveId(e.target.value)}>
          <option value="">Kayıt seçin</option>{archives.map(entry=><option key={entry.id} value={entry.id}>{entry.reference||'Dosya'} · {entry.approvedAt.slice(0,16)} · {entry.reviewer}</option>)}</select></label>
        {archive&&replay&&<>
          <p>Tescil {archive.registrationDate||'—'} · Kur {archive.exchangeRate} {archive.currency} · {archive.exchangeRateSource||'—'}</p>
          <p>Arşivdeki vergi {formatTry(replay.original)} · Yeniden hesap {formatTry(replay.replayed)} · Fark bulunan kalem {replay.lineDifferences}</p>
          <p>{archive.documents.map(item=>item.name).join(', ')}</p>
          <button type="button" className={button} onClick={()=>downloadTextFile('onayli-beyan-'+archive.id+'.json',JSON.stringify(archive,null,2),'application/json')}>Onaylı hesabı indir</button>
        </>}
      </>}
      {message&&<p role="status">{message}</p>}
    </div>
  </details>;
}
