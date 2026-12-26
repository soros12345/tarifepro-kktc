import { TradeRevenuePanel } from './TradeRevenuePanel';
import {useEffect,useState,type FormEvent} from 'react';
import {cleanGrowthRecord,enums,recordFields,type GrowthRecord,type RecordKind} from '../../tradeGrowth';
import type {DeclarationHeaderData,DeclarationLineItem} from '../types/tariff';
import {lawChanges,matchLawChange} from '../data/customsLaw';
import {copyTextToClipboard,downloadTextFile,toCsvRow} from '../utils/csvHelper';
import {parseReviewCsv,parseReviewNumber} from '../utils/declarationReview';
import {calculateScenario,campaignLink,embedSnippet,exportedComparison,guideDocument,guideTopics,scenarioFromDeclaration,tryMoney,widgetDocument,type Scenario} from '../utils/tradeGrowthTools';

const field='block w-full rounded-md border border-slate-300 bg-transparent px-2 py-1.5 dark:border-slate-700';
const button='rounded-md border border-slate-300 px-3 py-2 font-medium disabled:opacity-50 dark:border-slate-700';
const grid='grid gap-3 sm:grid-cols-2 lg:grid-cols-3';
const tabs={revenue:'KKTC satış araçları',guides:'Ticaret rehberleri',scenario:'Maliyet karşılaştırma',quote:'Teklif talepleri',watch:'Takip listesi',
  widget:'Site hesaplayıcısı',review:'Ücretli ön inceleme',partner:'Hizmet sağlayıcılar',campaign:'Trafik ve dönüşüm'} as const;
type Tab=keyof typeof tabs;
type EditableKind=Exclude<Extract<RecordKind,Tab>,'scenario'>;
type Choice={key:string;label:string;options?:readonly string[];type?:'number'|'checkbox'|'email'|'url';optional?:boolean};
const formFields:Record<EditableKind,Choice[]>={
  quote:[{key:'reference',label:'Beyan / dosya referansı',optional:true},{key:'title',label:'Talep başlığı'},{key:'route',label:'Yükleme ve varış'},
    {key:'service',label:'Hizmet',options:enums.service},{key:'partner',label:'Seçilen sağlayıcı',optional:true},
    {key:'load',label:'Yük, miktar ve teslim koşulları'},{key:'source',label:'Talep kaynağı',options:enums.channel},
    {key:'status',label:'Durum',options:enums.stage},{key:'consent',label:'Müşteri paylaşım onayı',type:'checkbox'},
    {key:'offer',label:'Alınan teklif (TL)',type:'number'},{key:'won',label:'Gerçekleşen hizmet geliri (TL)',type:'number'}],
  watch:[{key:'title',label:'Takip başlığı'},{key:'gtip',label:'GTİP öneki',optional:true},{key:'route',label:'Ülke veya rota'},
    {key:'source',label:'İzlenecek konu'}],
  partner:[{key:'title',label:'Firma adı'},{key:'service',label:'Hizmet',options:enums.service},{key:'route',label:'Bölge ve rota'},
    {key:'website',label:'Web adresi',type:'url',optional:true},{key:'email',label:'İletişim e-postası',type:'email',optional:true},
    {key:'featured',label:'Sponsorlu profil',type:'checkbox'}],
  review:[{key:'reference',label:'Beyan / dosya referansı',optional:true},{key:'title',label:'İnceleme başlığı'},
    {key:'tier',label:'İnceleme hizmeti',options:enums.review},{key:'checklist',label:'Eksik / istenen belgeler',optional:true},
    {key:'status',label:'Durum',options:enums.reviewStage},{key:'price',label:'Sabit ücret (TL)',type:'number'},
    {key:'paid',label:'Tahsil edilen tutar (TL)',type:'number'}],
  campaign:[{key:'title',label:'Kampanya'},{key:'source',label:'Trafik kanalı',options:enums.channel},
    {key:'visits',label:'Ziyaret',type:'number'},{key:'calculations',label:'Tamamlanan hesap',type:'number'},
    {key:'quotes',label:'Teklif talebi',type:'number'},{key:'customers',label:'Ücretli müşteri',type:'number'},{key:'revenue',label:'Kampanya geliri (TL)',type:'number'}],
};
function filename(value:string){return value.replace(/[^a-z0-9_-]+/gi,'-').replace(/^-|-$/g,'').slice(0,60)||'tarifepro';}
const downloadHtml=(name:string,html:string)=>downloadTextFile(name+'.html',html,'text/html;charset=utf-8');
const ratio=(part:number,total:number)=>total?new Intl.NumberFormat('tr-TR',{style:'percent',maximumFractionDigits:1}).format(part/total):'—';
const dateNow=()=>new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeZone:'Asia/Nicosia'}).format(new Date());
const isFormTab=(tab:Tab):tab is EditableKind=>Object.hasOwn(formFields,tab);

function ScenarioFields({scenario,onChange}:{scenario:Scenario;onChange:(scenario:Scenario)=>void}){
  return <fieldset className="space-y-3 rounded-lg border border-slate-300 p-3 dark:border-slate-700">
    <legend className="px-1 font-semibold">{scenario.title||'Tedarik senaryosu'}</legend>
    <div className={grid}>
      <label>Senaryo adı<input className={field} maxLength={100} value={scenario.title} onChange={e=>onChange({...scenario,title:e.target.value})}/></label>
      <label>Döviz<select className={field} value={scenario.currency} onChange={e=>onChange({...scenario,currency:e.target.value as Scenario['currency'],
        rate:e.target.value==='TRY'?1:0})}>{enums.currency.map(code=><option key={code}>{code}</option>)}</select></label>
      {([['incoterm','Teslim şekli',enums.incoterm],['transport','Taşıma',enums.transport]] as const).map(([key,label,values])=>
        <label key={key}>{label}<select className={field} value={scenario[key]} onChange={e=>onChange({...scenario,[key]:e.target.value})}>
          {values.map(value=><option key={value}>{value}</option>)}</select></label>)}
      {([['rate','Kur (1 birim için TL)'],['goods','Mal bedeli'],['freight','Navlun'],['insurance','Sigorta'],['local','Yerel gider (TL)']] as const)
        .map(([key,label])=><label key={key}>{label}<input className={field} type="number" min="0" step="any" value={scenario[key]||''}
          disabled={key==='rate'&&scenario.currency==='TRY'} onChange={e=>onChange({...scenario,[key]:Number(e.target.value)})}/></label>)}
    </div>
  </fieldset>;
}

export function DeclarationGrowthPanel({header,lines}:{header:DeclarationHeaderData;lines:DeclarationLineItem[]}){
  const initialShare=()=>new URLSearchParams(window.location.hash.slice(1)).get('senaryolar')??'';
  const [active,setActive]=useState<Tab>(()=>initialShare()?'scenario':'revenue');
  const [first,setFirst]=useState(()=>scenarioFromDeclaration('Tedarikçi A',header,lines));
  const [second,setSecond]=useState(()=>scenarioFromDeclaration('Tedarikçi B',header,lines));
  const [records,setRecords]=useState<GrowthRecord[]>([]);
  const [recordsReady,setRecordsReady]=useState(false);
  const [editing,setEditing]=useState<GrowthRecord>();
  const [query,setQuery]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [brand,setBrand]=useState('');
  const [widgetUrl,setWidgetUrl]=useState('');
  const [snippet,setSnippet]=useState('');
  const [shared,setShared]=useState(initialShare);
  const [seed,setSeed]=useState('');
  const [bulletinFrom,setBulletinFrom]=useState(()=>{
    const date=new Date(Date.now()-6*86400000);
    return new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeZone:'Asia/Nicosia'}).format(date);
  });
  const reference=(header.invoiceNumber||'').slice(0,120);
  const [a,b]=[first,second].map(scenario=>calculateScenario(scenario,header,lines));
  const scenarios=[{scenario:first,result:a},{scenario:second,result:b}].flatMap(row=>row.result?[{scenario:row.scenario,result:row.result}]:[]);
  const getRecords=(kind:RecordKind)=>records.filter(row=>row.kind===kind);
  const partners=getRecords('partner');
  const savedScenarios=getRecords('scenario');
  const sharedRows=shared.split(',').flatMap(id=>savedScenarios.filter(row=>row.id===id));
  const lawMatches=getRecords('watch').flatMap(row=>lawChanges.filter(change=>row.data.gtip&&
    change.published>=bulletinFrom&&change.published<=dateNow()&&change.prefixes.some(prefix=>{
      const digits=String(row.data.gtip);
      return digits.startsWith(prefix)||prefix.startsWith(digits);
    })).map(change=>({row,change})));
  const currentLaw=lawChanges.filter(change=>lines.some(line=>matchLawChange(change,line.gtip,
    header.regimeRecord?.type==='warehouse'?'antrepo':'ithalat',header.declarationRegistrationDate||dateNow())));
  async function api(body?:object){
    const response=await fetch('/api/declaration-growth',{method:body?'POST':'GET',cache:'no-store',
      headers:body?{'Content-Type':'application/json'}:undefined,body:body&&JSON.stringify(body)});
    const json=await response.json();
    if(!response.ok)throw new Error(json.error||'Kayıt işlemi tamamlanamadı.');
    return json;
  }
  useEffect(()=>{
    let active=true;
    api().then(value=>{if(active){setRecords(value);setRecordsReady(true);}}).catch(error=>{if(active){setMessage(error.message);setRecordsReady(true);}});
    return ()=>{active=false;};
  },[]);
  async function run(action:()=>Promise<void>){
    setBusy(true);setMessage('');
    try{await action();}catch(error){setMessage((error as Error).message);}finally{setBusy(false);}
  }
  async function save(kind:RecordKind,data:object,current?:GrowthRecord){
    const clean=cleanGrowthRecord(kind,data);
    const result=await api({kind,id:current?.id??crypto.randomUUID(),revision:current?.revision??0,data:clean}) as GrowthRecord;
    setRecords(rows=>[result,...rows.filter(row=>row.id!==result.id)]);
    return result;
  }
  const open=(next:Tab)=>{setActive(next);setEditing(undefined);setQuery('');setSeed('');setMessage('');};
  function saveForm(event:FormEvent<HTMLFormElement>,kind:EditableKind){
    event.preventDefault();
    const form=event.currentTarget;
    const data=new FormData(form);
    const values=Object.fromEntries(formFields[kind].map(({key,type})=>[key,type==='checkbox'?data.has(key):type==='number'?Number(data.get(key)):String(data.get(key)??'')]));
    void run(async()=>{await save(kind,values,editing);form.reset();setEditing(undefined);setSeed('');setMessage('Kayıt kaydedildi.');});
  }
  async function bulkFile(file:File){
    if(file.size>2*1024*1024||!/\.(csv|xlsx)$/i.test(file.name))throw new Error('En fazla 2 MB boyutunda XLSX veya CSV seçin.');
    const table=/\.xlsx$/i.test(file.name)?await (await import('read-excel-file')).default(file):parseReviewCsv(await file.text());
    const keys=['senaryo','doviz','incoterm','tasima','kur','mal','navlun','sigorta','yerel_tl'];
    const headers=(table[0]??[]).map(value=>String(value??'').replace(/^\uFEFF/,'').trim().toLowerCase());
    if(keys.some(key=>!headers.includes(key)))throw new Error('Toplu hesap şablonundaki sütunları kullanın.');
    const rows=table.slice(1).filter(row=>row.some(cell=>String(cell??'').trim()));
    if(!rows.length||rows.length>100)throw new Error('1–100 senaryo girin.');
    const output=rows.map((row,index)=>{
      const [title,currency,incoterm,transport,...values]=keys.map(key=>row[headers.indexOf(key)]);
      const [rate,goods,freight,insurance,local]=values.map(parseReviewNumber);
      const scenario={title:String(title??''),currency:String(currency).trim().toUpperCase() as Scenario['currency'],incoterm:String(incoterm).trim().toUpperCase(),transport:String(transport).trim(),
        rate:String(currency).trim().toUpperCase()==='TRY'?1:rate??NaN,goods:goods??NaN,freight:freight??NaN,insurance:insurance??NaN,local:local??NaN};
      const result=calculateScenario(scenario,header,lines);
      try{cleanGrowthRecord('scenario',{...scenario,...result,reference});}catch(error){throw new Error('Satır '+(index+2)+' · '+(error as Error).message);}
      return {...scenario,...result!};
    });
    const safe=(value:string)=>/^[\s]*[=+\-@]/.test(value)?"'"+value.replace(/[\t\r\n]/g,' '):value.replace(/[\t\r\n]/g,' ');
    downloadTextFile('tarifepro-toplu-maliyet.csv',[toCsvRow([...keys,'cif_tl','vergi_tl','toplam_tl']),...output.map(row=>
      toCsvRow([safe(row.title),row.currency,row.incoterm,row.transport,row.rate,row.goods,row.freight,row.insurance,row.local,row.cif,row.tax,row.total]))].join('\n'));
    setMessage(output.length+' senaryo hesaplandı ve CSV hazırlandı.');
  }
  async function remove(row:GrowthRecord){
    if(!window.confirm('Bu kaydı silmek istiyor musunuz?'))return;
    await api({kind:row.kind,id:row.id,revision:row.revision,remove:true});
    setRecords(current=>current.filter(item=>item.id!==row.id));
    if(editing?.id===row.id)setEditing(undefined);
    setMessage('Kayıt silindi.');
  }
  return <details className="rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900" open={shared?true:undefined}>
    <summary className="cursor-pointer text-lg font-semibold">Ticari büyüme ve hizmetler</summary>
    <div className="mt-4 space-y-4">
      <nav aria-label="Ticari büyüme" className="flex flex-wrap gap-2">{Object.entries(tabs).map(([key,label])=>
        <button key={key} className={button+' aria-pressed:border-blue-700 aria-pressed:text-blue-700 dark:aria-pressed:text-blue-300'} type="button" aria-pressed={active===key} onClick={()=>open(key as Tab)}>{label}</button>)}</nav>

      {active==='revenue'&&<TradeRevenuePanel header={header} lines={lines} records={records} busy={busy}
        onSave={async(kind,value,current)=>{
          setBusy(true);
          try{await save(kind,value,current);}finally{setBusy(false);}
        }} onDelete={row=>void run(()=>remove(row))} />}

      {active==='guides'&&<>
        <label>Rehber ara<input className={field} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Gıda, tekstil, yedek parça, ihracat"/></label>
        <div className={grid}>{guideTopics.filter(topic=>(topic.title+' '+topic.description).toLocaleLowerCase('tr').includes(query.trim().toLocaleLowerCase('tr'))).map(topic=>
          <details key={topic.id} className="rounded-lg border p-3"><summary className="cursor-pointer font-semibold">{topic.title}</summary>
            <p className="my-2">{topic.description}</p><ol className="my-2 list-decimal pl-5">{topic.steps.map(step=><li key={step}>{step}</li>)}</ol>
            <p><a className="underline" href="https://gumruk.gov.ct.tr/" target="_blank" rel="noreferrer">Gümrük ve Rüsumat Dairesi</a>{' · '}
              <a className="underline" href="https://ticaret.gov.ct.tr/MEVZUAT" target="_blank" rel="noreferrer">Ticaret Dairesi</a></p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={button} onClick={()=>open('scenario')}>Maliyet karşılaştır</button>
              <button type="button" className={button} onClick={()=>{open('quote');setSeed(topic.title);}}>Teklif taslağı aç</button>
              <button type="button" className={button} onClick={()=>downloadHtml(topic.id,guideDocument(topic))}>Rehber HTML indir</button>
            </div>
          </details>)}</div>
        <p>HTML rehberleri arama motorlarına açık bir adreste yayımlamak için kullanabilirsin.</p>
      </>}

      {active==='scenario'&&<>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={button} onClick={()=>{setFirst(scenarioFromDeclaration('Tedarikçi A',header,lines));setSecond(scenarioFromDeclaration('Tedarikçi B',header,lines));}}>Açık beyandan değerleri al</button>
          <button type="button" className={button} onClick={()=>downloadTextFile('senaryo-sablonu.csv','senaryo;doviz;incoterm;tasima;kur;mal;navlun;sigorta;yerel_tl\nTedarikçi A;GBP;FOB;Deniz;55;1000;50;20;250')}>Toplu hesap şablonu</button>
          <label className="block">XLSX / CSV toplu hesap<input type="file" className={field} accept=".xlsx,.csv" disabled={busy} onChange={e=>{
            const file=e.target.files?.[0];e.target.value='';if(file)void run(()=>bulkFile(file));
          }}/></label>
        </div>
        <p>Senaryolar açık beyandaki kalemlerin miktarlarını ve vergi oranlarını kullanır. Mal bedelini seçilen teslim şekline göre gir.</p>
        {[first,second].some(row=>row.incoterm==='DDP')&&<p>DDP senaryosunda, aynı vergilerin iki kez sayılmaması için mal bedelinden ithalat vergilerini ayır.</p>}
        <div className="grid gap-3 xl:grid-cols-2"><ScenarioFields scenario={first} onChange={setFirst}/><ScenarioFields scenario={second} onChange={setSecond}/></div>
        <div className="overflow-auto"><table className="w-full text-left"><thead><tr><th>Senaryo</th><th>CIF</th><th>Vergi</th><th>Toplam</th></tr></thead>
          <tbody>{[first,second].map((row,index)=>{const result=index?b:a;
            return <tr className="border-t" key={index}><th>{row.title}</th><td>{result?tryMoney(result.cif):'—'}</td><td>{result?tryMoney(result.tax):'—'}</td><td>{result?tryMoney(result.total):'—'}</td></tr>;
          })}</tbody></table></div>
        {a&&b&&<p>İkinci senaryonun birinciye göre maliyet farkı <strong>{tryMoney(b.total-a.total)}</strong></p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy||!a||!b} className={button} onClick={()=>void run(async()=>{
            const clean=scenarios.map(row=>({...row.scenario,reference,...row.result}));
            clean.forEach(row=>cleanGrowthRecord('scenario',row));
            const saved=await api({kind:'comparison',scenarios:clean}) as GrowthRecord[];
            setRecords(rows=>[...saved,...rows]);
            setShared(saved.map(row=>row.id).join(','));setMessage('Karşılaştırma kaydedildi.');
          })}>İki senaryoyu kaydet</button>
          <label>Rapor marka adı<input className={field} value={brand} maxLength={100} onChange={e=>setBrand(e.target.value)}/></label>
          <button type="button" className={button} disabled={!scenarios.length} onClick={()=>downloadHtml('ithalat-maliyet-raporu',exportedComparison(brand,scenarios))}>Markalı raporu indir</button>
        </div>
        {shared&&recordsReady&&!sharedRows.length&&<p>Bu hesaba ait bağlantılı kayıt bulunamadı.</p>}
        {!!sharedRows.length&&<div className="rounded border p-3">
          <h3 className="font-semibold">Kaydedilen karşılaştırma</h3>
          {sharedRows.map(row=><p key={row.id}>{row.data.title} · {row.data.currency} · {row.data.incoterm} · {tryMoney(Number(row.data.total))}</p>)}
          <button className={button} type="button" onClick={()=>void run(async()=>{
            const url=new URL('/',window.location.origin);url.hash=new URLSearchParams({senaryolar:shared}).toString();
            if(!await copyTextToClipboard(url.href))throw new Error('Bağlantı panoya kopyalanamadı.');
            setMessage('Özel hesap bağlantısı kopyalandı. Kayıtları yalnızca hesabın açabilir.');
          })}>Özel bağlantıyı kopyala</button>
        </div>}
        {!!savedScenarios.length&&<details><summary>Kayıtlı senaryolar ({savedScenarios.length})</summary><ul>{savedScenarios.map(row=>
          <li key={row.id} className="border-b py-2">{row.data.title} · {row.data.currency} · {row.data.incoterm} · {row.data.reference||'Referans yok'} · {tryMoney(Number(row.data.total))}
            {' '}<button type="button" className="underline" onClick={()=>{const {title,currency,incoterm,transport,rate,goods,freight,insurance,local}=row.data as unknown as Scenario;
              setFirst({title,currency,incoterm,transport,rate,goods,freight,insurance,local});}}>A’ya yükle</button>
            {' '}<button type="button" className="underline" onClick={()=>void run(()=>remove(row))}>Sil</button></li>)}</ul></details>}
      </>}

      {active==='widget'&&<>
        <p>Firma markalı CIF hesaplayıcısını HTML olarak indir. Yayımladığın HTTPS adresi ile başka sayfalara eklenebilen kodu oluştur.</p>
        <div className={grid}>
          <label>Firma / hesaplayıcı adı<input className={field} maxLength={100} value={brand} onChange={e=>setBrand(e.target.value)}/></label>
          <div className="self-end"><button type="button" className={button} onClick={()=>downloadHtml('tarifepro-cif-hesaplayici',widgetDocument(brand))}>Hesaplayıcı HTML indir</button></div>
        </div>
        <form className="flex flex-wrap items-end gap-2" onSubmit={event=>{
          event.preventDefault();setSnippet('');
          try{setSnippet(embedSnippet(widgetUrl));setMessage('Yerleştirme kodu hazır.');}catch(error){setMessage((error as Error).message);}
        }}>
          <label>Yayımlanan widget adresi<input type="url" required className={field} maxLength={350} value={widgetUrl} onChange={e=>setWidgetUrl(e.target.value)}/></label>
          <button className={button}>Yerleştirme kodu oluştur</button>
        </form>
        {snippet&&<><label>Yerleştirme kodu<textarea className={field} rows={3} readOnly value={snippet}/></label>
          <button type="button" className={button} onClick={()=>void run(async()=>{
            if(!await copyTextToClipboard(snippet))throw new Error('Kod panoya kopyalanamadı.');
            setMessage('Yerleştirme kodu kopyalandı.');
          })}>Kodu kopyala</button></>}
      </>}

      {active==='watch'&&<>
        <p>GTİP öneki veya rota bazında izleme kaydı aç. Haftalık bültende kayıtlı resmî değişiklikler GTİP ile eşleştirilir.</p>
        <label>Bülten başlangıcı<input type="date" className={field} value={bulletinFrom} max={dateNow()} onChange={e=>setBulletinFrom(e.target.value)}/></label>
        <button type="button" className={button} onClick={()=>{
          const changes=lawMatches.map(({row,change})=>row.data.title+' · '+change.published+' · '+change.title+'\n'+change.url);
          downloadTextFile('tarifepro-ticaret-bulteni.txt','TarifePro ticaret bülteni\n'+bulletinFrom+' / '+dateNow()+'\n\n'+
            (changes.length?changes.join('\n\n'):'Seçilen dönemde kayıtlı kaynaklarda GTİP eşleşmesi bulunamadı.'),'text/plain;charset=utf-8');
        }}>Haftalık bülteni indir</button>
        {lawMatches.length>0?<ul>{lawMatches.map(({row,change})=><li key={row.id+change.id}>{row.data.title} · {change.published}
          {' · '}<a className="underline" href={change.url} target="_blank" rel="noreferrer">{change.title}</a></li>)}</ul>:<p>Seçilen dönemde kayıtlı kaynaklarda GTİP eşleşmesi bulunamadı.</p>}
        {!!currentLaw.length&&<div><h3 className="font-semibold">Açık beyanda resmî kaynakla eşleşenler</h3>
          <ul>{currentLaw.map(change=><li key={change.id}><a className="underline" href={change.url} target="_blank" rel="noreferrer">{change.title}</a></li>)}</ul></div>}
      </>}

      {active==='quote'&&<p>Aynı beyandan nakliye ve gümrükleme talebi hazırlayabilir, sağlayıcı ve alınan teklifleri kaydedebilirsin. Paylaşım onayı işaretlendiğinde talep metni indirilebilir.</p>}
      {active==='review'&&<p>İnceleme kapsamını, belge listesini, sabit ücreti ve tahsilatı kaydet. Evrak istemek için Ticari Dosya Yönetimi’ndeki müşteri portalı kullanılır.</p>}
      {active==='partner'&&<p>Sağlayıcıları hizmet, bölge veya rota ile ara. Sponsorlu kayıtlar görünür biçimde etiketlenir.</p>}
      {active==='campaign'&&(()=>{
        const totals=getRecords('campaign').reduce((sum,row)=>({
          visits:sum.visits+Number(row.data.visits),calculations:sum.calculations+Number(row.data.calculations),
          quotes:sum.quotes+Number(row.data.quotes),customers:sum.customers+Number(row.data.customers),revenue:sum.revenue+Number(row.data.revenue),
        }),{visits:0,calculations:0,quotes:0,customers:0,revenue:0});
        return <><p>Kampanya bağlantılarını kopyala. Ziyaret ve işlem sayılarını analitik raporlarından bu panele gir.</p>
          <div className={grid}>
            <p>Ziyaret <strong>{totals.visits}</strong></p><p>Hesaplama <strong>{totals.calculations}</strong> · {ratio(totals.calculations,totals.visits)}</p>
            <p>Teklif <strong>{totals.quotes}</strong> · {ratio(totals.quotes,totals.calculations)}</p>
            <p>Ücretli müşteri <strong>{totals.customers}</strong> · {ratio(totals.customers,totals.quotes)}</p>
            <p>Atfedilen gelir <strong>{tryMoney(totals.revenue)}</strong></p>
          </div></>;
      })()}

      {isFormTab(active)&&<>
        <form className={grid} key={active+':'+(editing?.id??'new')+':'+seed} onSubmit={event=>saveForm(event,active)}>
          {formFields[active].map(({key,label,type,options,optional})=>{
            const fallback=key==='reference'?reference:key==='title'?seed:key==='load'&&lines.length?
              lines.slice(0,5).map(line=>line.rawDescription+' · '+line.quantity+' '+line.unit).join(' / ').slice(0,400):
              key==='checklist'?'Ticari fatura, çeki listesi, taşıma belgesi, varsa menşe belgesi ve izinler':key==='gtip'?(lines.length===1?lines[0].gtip.replace(/[.\s]/g,''):''):'';
            const value=String(editing?.data[key]??fallback);
            if(options)return <label key={key}>{label}<select className={field} name={key} defaultValue={value}>{options.map(option=><option key={option}>{option}</option>)}</select></label>;
            if(type==='checkbox')return <label key={key} className="self-center"><input type="checkbox" name={key} defaultChecked={editing?.data[key]===true}/> {label}</label>;
            if(key==='partner')return <label key={key}>{label}<input className={field} name={key} list="tarifepro-growth-partners" defaultValue={value} maxLength={120}/>
              <datalist id="tarifepro-growth-partners">{partners.map(row=><option key={row.id} value={String(row.data.title)}>{row.data.service} · {row.data.route}</option>)}</datalist></label>;
            if(key==='load'||key==='checklist')return <label key={key}>{label}<textarea className={field} name={key} defaultValue={value} rows={2}
              maxLength={Number((recordFields[active] as Record<string,unknown>)[key])} required={!optional}/></label>;
            return <label key={key}>{label}<input className={field} name={key} type={type??'text'} defaultValue={value}
              min={type==='number'?0:undefined} step={type==='number'?(['visits','calculations','quotes','customers'].includes(key)?1:'.01'):undefined}
              maxLength={type!=='number'?Number((recordFields[active] as Record<string,unknown>)[key]):undefined}
              required={type!=='number'&&!optional}/></label>;
          })}
          <div className="flex items-end gap-2"><button className={button} disabled={busy}>{editing?'Değişiklikleri kaydet':'Kaydı oluştur'}</button>
            {editing&&<button type="button" className={button} onClick={()=>setEditing(undefined)}>Vazgeç</button>}</div>
        </form>
        <label>{active==='partner'?'Sağlayıcı filtrele':'Kayıtlarda ara'}<input className={field} value={query} onChange={e=>setQuery(e.target.value)}
          placeholder={active==='partner'?'Rota, hizmet veya firma':'Başlık veya referans'}/></label>
        <ul className="divide-y">{getRecords(active).filter(row=>Object.values(row.data).join(' ').toLocaleLowerCase('tr').includes(query.trim().toLocaleLowerCase('tr'))).map(row=>
          <li key={row.id} className="space-y-1 py-2"><p><strong>{row.data.title}</strong>{row.data.reference&&' · '+row.data.reference}{row.data.featured?' · Sponsorlu':''}</p>
            <p>{formFields[active].filter(({key})=>!['title','reference','featured','consent','website'].includes(key)&&row.data[key]!==''&&row.data[key]!==0)
              .map(({key,label})=>label+' '+row.data[key]).join(' · ')}</p>
            {active==='partner'&&row.data.website&&<a className="underline" href={String(row.data.website)} target="_blank" rel="noreferrer">Firma sitesi</a>}
            <div className="flex flex-wrap gap-3">
              <button type="button" className="underline" onClick={()=>setEditing(row)}>Düzenle</button>
              <button type="button" className="underline" disabled={busy} onClick={()=>void run(()=>remove(row))}>Sil</button>
              {active==='quote'&&row.data.consent&&<button type="button" className="underline" onClick={()=>downloadTextFile(
                'teklif-'+filename(String(row.data.title))+'.txt',formFields.quote.filter(({key})=>['title','reference','route','service','partner','load'].includes(key))
                  .map(({key,label})=>label+' '+row.data[key]).join('\n'),'text/plain;charset=utf-8')}>Talep dosyasını indir</button>}
              {active==='campaign'&&<button type="button" className="underline" onClick={()=>void run(async()=>{
                if(!await copyTextToClipboard(campaignLink(String(row.data.source),String(row.data.title))))throw new Error('Kampanya bağlantısı kopyalanamadı.');
                setMessage('Kampanya bağlantısı kopyalandı.');
              })}>Kampanya bağlantısını kopyala</button>}
            </div>
          </li>)}</ul>
      </>}
      {message&&<p className="rounded border bg-slate-50 p-2 dark:bg-slate-800" role="status">{message}</p>}
    </div>
  </details>;
}
