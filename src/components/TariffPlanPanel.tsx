import {useState,type FormEvent} from 'react';
import {addArchive} from '../utils/tariffArchiveStorage';
import {actionKinds,parseTariffPlan,referenceKinds,runTariffPlan,stages,type Facts,type PlanReference,type TariffPlan} from '../utils/tariffPlan';
import {downloadTextFile} from '../utils/csvHelper';

const field='w-full rounded border bg-transparent px-2 py-1.5';
const button='rounded border px-3 py-2 disabled:opacity-50';
const grid='grid gap-3 sm:grid-cols-2 lg:grid-cols-3';
const example={name:'Örnek plan',author:'',source:'https://basimevi.gov.ct.tr/',from:'2026-01-01',until:'2026-12-31',scope:'Detaylı beyan',
  criteria:{ornek:{all:[{field:'gtip',op:'prefix',value:'8703'},{field:'regime',op:'eq',value:'import'}]}},
  references:[{id:'motor',name:'Motor gücü (kW)',kind:'Tamamlayıcı bilgi',type:'Sayı',source:'https://basimevi.gov.ct.tr/',prefix:'8703'}],
  rules:[{id:'rule1',stage:'Rejim',name:'Yalnızca deneme kuralı',source:'https://basimevi.gov.ct.tr/',
    when:{ref:'ornek'},actions:[{id:'engine',kind:'Soru',mode:'add',required:true,ref:'motor',text:'Motor gücünü girin.'}]}],
  order:['gv','fif','gtsf','bandrol','rihtim','stopaj','kdv']};
const pretty=(data:unknown)=>JSON.stringify(data,null,2);
const testFacts:Facts={gtip:'870321101000',origin:'JP',dispatch:'JP',regime:'import',quantity:1,unit:'adet',cif:10000,invoice:9000,
  freight:800,insurance:200,domestic:0,netKg:950,grossKg:1000,'fx.TRY':1};
type Props={plans:TariffPlan[];onSave:(plan:TariffPlan)=>void};
export function TariffPlanPanel({plans,onSave}:Props){
  const [editor,setEditor]=useState(pretty(example));
  const [facts,setFacts]=useState(pretty(testFacts));
  const [compare,setCompare]=useState('');
  const [reviewer,setReviewer]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [simulation,setSimulation]=useState<{current:ReturnType<typeof runTariffPlan>;previous?:ReturnType<typeof runTariffPlan>}>();
  const [filter,setFilter]=useState('');
  const [restoration,setRestoration]=useState('');
  const [testedEditor,setTestedEditor]=useState<string>();
  function check(){
    setSimulation(undefined);setTestedEditor(undefined);
    try{
      const plan=parseTariffPlan(JSON.parse(editor));
      const input=JSON.parse(facts) as Facts;
      if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length>200||Object.values(input).some(value=>
        !['string','number','boolean'].includes(typeof value)))throw new Error('Maket için alan ve değer içeren JSON nesnesi gerekli.');
      const prior=plans.find(row=>row.id===compare);
      const current=runTariffPlan(plan,input);
      setSimulation({current,previous:prior?runTariffPlan(prior,input):undefined});
      const matched=current.trace.some(step=>step.matched);
      if(!current.problems.length&&matched)setTestedEditor(editor);
      setMessage(current.problems.length?'Maket formül hatalarını gösteriyor.':matched?'Taslak makette çalıştırıldı.':'Bu örnekte hiçbir kural eşleşmedi. Onay için ilgili girdileri deneyin.');
    }catch(error){setMessage((error as Error).message);}
  }
  async function save(approve:boolean){
    setBusy(true);setMessage('');
    try{
      const draft=parseTariffPlan(JSON.parse(editor));
      if(approve&&(testedEditor!==editor||!reviewer.trim()))throw new Error('Önce aynı planı makette doğrulayın ve inceleyen kişiyi girin.');
      if(approve&&!window.confirm('Bu kural planı kapsadığı tarihlerde TarifePro hesaplarına uygulanacak. Onaylıyor musunuz?'))return;
      const plan=approve?{...draft,approvedAt:new Date().toISOString(),reviewer:reviewer.trim().slice(0,120)}:draft;
      await addArchive('plans',plan);onSave(plan);
      setMessage(approve?'Onaylı plan kullanıma alındı.':'Plan taslağı arşive kaydedildi.');
    }catch(error){setMessage((error as Error).message||'Plan kaydedilemedi.');}
    finally{setBusy(false);}
  }
  function editPlan(event:FormEvent<HTMLFormElement>,mode:'reference'|'rule'){
    event.preventDefault();const form=event.currentTarget;const data=new FormData(form);
    const get=(key:string)=>String(data.get(key)??'').trim();
    try{
      const draft=JSON.parse(editor) as TariffPlan;
      if(mode==='reference'){
        const item:PlanReference={id:get('id'),kind:get('kind') as PlanReference['kind'],name:get('name'),source:draft.source,
          prefix:get('prefix')||undefined,unit:get('unit')||undefined,type:get('type') as PlanReference['type']||undefined,
          choices:get('choices')?get('choices').split(',').map(part=>part.trim()).filter(Boolean):undefined,
          value:get('value')?Number.isFinite(Number(get('value')))?Number(get('value')):get('value'):undefined,
          limit:get('limit')?Number(get('limit')):undefined,used:get('used')?Number(get('used')):undefined,
          currency:(get('currency')||undefined) as PlanReference['currency']};
        draft.references=[...draft.references,item];
      }else{
        if(!/^\d{2,12}$/.test(get('prefix')))throw new Error('GTİP öneki 2–12 hane olmalı.');
        const id=get('id');
        draft.rules=[...draft.rules,{id,name:get('name'),source:draft.source,stage:get('stage') as TariffPlan['rules'][number]['stage'],
          when:{all:[{field:'gtip',op:'prefix',value:get('prefix')},...(get('regime')?[{field:'regime',op:'eq' as const,value:get('regime')}]:[])]},
          actions:[{id:get('actionId'),kind:get('kind') as 'Belge',mode:get('mode') as 'add',text:get('text'),
            required:data.has('required'),ref:get('ref')||undefined}]}];
      }
      // The editor may still be a draft without an author.
      parseTariffPlan({...draft,author:draft.author||'Taslak'});
      setEditor(pretty(draft));setMessage('Kayıt düzenleyiciye eklendi.');form.reset();
    }catch(error){setMessage((error as Error).message);}
  }
  const saved=plans.find(plan=>plan.id===restoration);
  const active=plans.filter(plan=>plan.approvedAt);
  const panelReference=simulation?.current.reference??[];
  return <details className="rounded-lg border p-4">
    <summary className="cursor-pointer font-semibold">Tarife Maketi ve Mevzuat İşletim Planı</summary>
    <div className="mt-3 space-y-4">
      <p>Planlar bu tarayıcıda saklanır. Kapsam, kaynak ve tarihler kontrol edilip maket çalıştırıldıktan sonra onaylanabilir.</p>
      <div className={grid}>
        <label>Kaydedilmiş plan<select className={field} value={restoration} onChange={e=>setRestoration(e.target.value)}>
          <option value="">Plan seçin</option>{plans.map(plan=><option key={plan.id} value={plan.id}>{plan.name} · {plan.from} · {plan.approvedAt?'Onaylı':'Taslak'}</option>)}</select></label>
        <button type="button" className={button} disabled={!saved} onClick={()=>{if(saved){setEditor(pretty(saved));setMessage('Düzenleyicide eski plan açıldı. Yeni sürüm için tarihleri ve adı düzenleyin.');}}}>Düzenleyicide aç</button>
        <button type="button" className={button} disabled={!saved} onClick={()=>downloadTextFile('tarife-plani.json',pretty(saved),'application/json')}>Planı indir</button>
      </div>
      <details className="rounded border p-3">
        <summary className="cursor-pointer font-medium">Referans kütüphanesine kayıt ekle</summary>
        <form className={grid} onSubmit={e=>editPlan(e,'reference')}>
          {([['id','Kod'],['name','Ad'],['prefix','GTİP öneki'],['unit','Ölçü birimi'],['choices','Seçenekler (virgülle)'],['value','Sabit değer'],['limit','Kota / gözetim eşiği'],['used','Bilinen kullanılmış kota']] as const).map(([key,label])=>
            <label key={key}>{label}<input className={field} name={key} maxLength={200} required={key==='id'||key==='name'} /></label>)}
          <label>Referans türü<select name="kind" className={field}>{referenceKinds.map(kind=><option key={kind}>{kind}</option>)}</select></label>
          <label>Veri türü<select name="type" className={field}><option value="">Seçin</option><option>Metin</option><option>Sayı</option><option>Tarih</option><option>Seçenek</option></select></label>
          <label>Döviz<select name="currency" className={field}><option value="">—</option><option>TRY</option><option>USD</option><option>EUR</option></select></label>
          <button className={button}>Referans ekle</button>
        </form>
      </details>
      <details className="rounded border p-3">
        <summary className="cursor-pointer font-medium">Kriter ve koşullu işlem ekle</summary>
        <form className={grid} onSubmit={e=>editPlan(e,'rule')}>
          {([['id','Kural kodu'],['name','Kural adı'],['prefix','GTİP öneki'],['regime','Rejim kodu'],['actionId','İşlem kodu'],['ref','Referans kodu'],['text','İşlem metni']] as const).map(([key,label])=>
            <label key={key}>{label}<input className={field} name={key} maxLength={160} required={['id','name','prefix','actionId'].includes(key)} /></label>)}
          <label>Aşama<select name="stage" className={field}>{stages.map(stage=><option key={stage}>{stage}</option>)}</select></label>
          <label>İşlem türü<select name="kind" className={field}>{actionKinds.filter(kind=>kind!=='Vergi').map(kind=><option key={kind}>{kind}</option>)}</select></label>
          <label>İşlem<select name="mode" className={field}><option value="add">Ekle</option><option value="remove">Çıkar</option><option value="clear">Tümünü çıkar</option></select></label>
          <label><input name="required" type="checkbox"/> Onay için gerekli</label><button className={button}>Kural ekle</button>
        </form>
      </details>
      <label className="block">Plan, kriterler ve formüller (JSON)
        <textarea className={field+' font-mono text-sm'} rows={14} maxLength={1_000_000} value={editor}
          onChange={e=>{setEditor(e.target.value);setTestedEditor(undefined);}}/>
      </label>
      <details><summary>Formül ve alan örnekleri</summary>
        <p>Vergi formülü TL tutarı üretir. Kullanılabilen alanlara örnek olarak cif, invoice, freight, insurance, domestic, quantity, netKg, grossKg ve rate.gv verilebilir.
          Önce hesaplanan plandaki vergi için tax.gv, standart ön hesap için baseTax.gv, sabit için ref.kod, dövizden TL’ye çevrilen sabit için tl.kod kullanılır.</p>
        <pre className="overflow-auto">{pretty({id:'g1',kind:'Vergi',mode:'add',tax:'gv',text:'Örnek',formula:{op:'*',args:['cif',0.05]},minimum:5,maximum:500})}</pre>
      </details>
      <div className={grid}>
        <label>Tarife Maketi girdileri<textarea rows={9} className={field+' font-mono text-sm'} value={facts}
          onChange={e=>{setFacts(e.target.value);setTestedEditor(undefined);}}/></label>
        <label>Karşılaştırılacak onaylı sürüm<select className={field} value={compare} onChange={e=>setCompare(e.target.value)}>
          <option value="">Seçin</option>{active.map(plan=><option key={plan.id} value={plan.id}>{plan.name} · {plan.from}</option>)}</select></label>
        <button type="button" className={button+' self-start'} onClick={check}>Maketi çalıştır</button>
      </div>
      {simulation&&<div className="space-y-2 rounded border p-3">
        <p>Yeni planın vergi tutarları (TL) {JSON.stringify(simulation.current.taxes)}</p>
        {simulation.previous&&<p>Önceki planın vergi tutarları (TL) {JSON.stringify(simulation.previous.taxes)}</p>}
        {simulation.previous&&<p>Önceki işlemler {simulation.previous.notices.map(row=>row.kind+' · '+row.id).join(', ')||'—'}</p>}
        <ul>{simulation.current.notices.map(row=><li key={row.kind+row.id}>{row.kind} · {row.detail}{row.pending?' · Bekliyor':''}</li>)}</ul>
        <ul>{simulation.current.problems.map(problem=><li key={problem}>{problem}</li>)}</ul>
        <label>Referans ara<input className={field} value={filter} onChange={e=>setFilter(e.target.value)}/></label>
        <ul>{panelReference.filter(row=>(row.id+' '+row.name+' '+row.kind).toLocaleLowerCase('tr').includes(filter.toLocaleLowerCase('tr'))).map(row=>
          <li key={row.id}>{row.kind} · {row.name} · {row.id} · <a href={row.source} className="underline" target="_blank" rel="noreferrer">Dayanak</a></li>)}</ul>
        <ul>{simulation.current.trace.map(row=><li key={row.id}>{row.stage} · {row.name} · {row.matched?'Eşleşti':'Eşleşme yok'}
          {row.actions.length?' · '+row.actions.join(', '):''}</li>)}</ul>
        <button type="button" className={button} onClick={()=>downloadTextFile('tarife-maketi-sonucu.json',pretty(simulation),'application/json')}>Karşılaştırma sonucunu indir</button>
      </div>}
      <div className="flex flex-wrap items-end gap-2">
        <button type="button" className={button} disabled={busy} onClick={()=>void save(false)}>Taslağı kaydet</button>
        <label>İnceleyen<input className={field} value={reviewer} maxLength={120} onChange={e=>setReviewer(e.target.value)}/></label>
        <button type="button" className={button} disabled={busy||testedEditor!==editor||!reviewer.trim()} onClick={()=>void save(true)}>Sürümü onayla</button>
      </div>
      {message&&<p role="status">{message}</p>}
    </div>
  </details>;
}
