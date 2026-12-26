import {useState,useEffect} from 'react'
import type {DeclarationDocumentFile as Doc,TariffItem,DeclarationLineItem} from './types/tariff'
import {fingerprint,taxCheck} from './utils/check27'
export function useProof(docs:Doc[]){
 const [state,set]=useState<{docs:Doc[],ids:string[],error?:boolean}>()
 useEffect(()=>{let live=true
 Promise.all(docs.map(d=>fingerprint(d.base64Data))).then(ids=>{if(live)set({docs,ids})}).catch(()=>{if(live)set({docs,ids:[],error:true})})
 return ()=>{live=false}},[docs])
 const ids=state?.docs===docs?state.ids:[]
 const errors=docs.length!==ids.length?[state?.error?'Belge doğrulanamadı. Yeniden yükleyin.':'Belge bütünlüğü denetleniyor.']:ids.flatMap((id,i)=>ids.indexOf(id)<i?[docs[i].name+' ile '+docs[ids.indexOf(id)].name+' aynı içerikte. Tekrarı kaldırın.']:[])
 return {ids,errors}
}
export function audit27(lines:DeclarationLineItem[],total:number){
 const problems:string[]=[]
 for(const {calcResult:c,lineNo} of lines){
 if(!taxCheck([c.gvTry,c.fifTry,c.gtsfTry,c.bandrolTry,c.rihtimTry,c.stopajTry,c.kdvTry,c.stampDutyTry,c.funds671?.totalTry??0],c.totalTaxesTry)||!taxCheck([c.cifTry,c.totalTaxesTry,c.domesticExpensesTry],c.totalCostTry))problems.push('Kalem '+lineNo+' · Vergi veya maliyet toplamı tutarsız.')
 }
 if(!taxCheck(lines.map(l=>l.calcResult.totalTaxesTry),total))problems.push('Vergi toplamı kalemlerle uyuşmuyor.')
 return problems
}
export function conflicts(docs:Doc[]){
 return [['Konteyner',/\b[A-Z]{4}\d{7}\b/g],['Fatura',/(?:invoice|fatura)\s*(?:no\.?|number|#)\s*[:#]?\s*([A-Z0-9./-]+)/gi]] .flatMap(pair=>{
 const sets=docs.map(d=>Array.from((d.rows||[]).map(r=>r.text).join(' ').toUpperCase().matchAll(pair[1] as RegExp),m=>m[1]||m[0])).filter(a=>a.length)
 return sets.length>1&&sets.some(a=>!a.some(x=>sets[0].includes(x)))?[pair[0]+' numaraları belgelerde farklı. Kaynakları kontrol edin.']:[]
 })
}
export function Guide({items}:{items:TariffItem[]}){
 const [answers,set]=useState(['','','',''])
 const terms=answers.join(' ').toLocaleLowerCase('tr').split(/\s+/).filter(Boolean)
 const hits=terms.length?items.filter(i=>terms.every(t=>i.description.toLocaleLowerCase('tr').includes(t))):[]
 return <details className="my-3 rounded-xl border p-4 text-sm"><summary className="cursor-pointer font-bold">GTİP soru rehberi</summary>
 <p className="my-2">Cetvel açıklamasında aranacak sözcükleri yazın. Sonuçları kalem ekranında doğrulayın.</p>
 <div className="grid gap-2 md:grid-cols-2">{['Ürün nedir?','Hangi maddeden yapılmış?','Hangi işlevi görüyor?',/anahtar/i.test(answers[0])?'Elektronik mi, mekanik mi?':'Parça mı, tamamlanmış eşya mı?'].map((q,i)=><label key={i}>{q}<input className="block w-full rounded border bg-transparent p-2" value={answers[i]} onChange={e=>set(answers.map((v,j)=>i===j?e.target.value:v))}/></label>)}</div>
 {!!terms.length&&<p>{hits.length} eşleşme · {hits.length?'İlk 8 kayıt gösterilir':'Daha az sözcük deneyin'}</p>}{hits.slice(0,8).map(i=><p key={i.rawCode}>{i.rawCode} · {i.description}</p>)}</details>
}
export function ReferenceTax({total}:{total:number}){
 const [expected,change]=useState('')
 const valid=/^\d+([.,]\d{1,2})?$/.test(expected)
 const delta=Math.round(total*100)-Math.round(Number(expected.replace(',','.'))*100)
 return <label className="my-3 block">Referans beyannamedeki toplam vergi (TL)
 <input className="mx-2 rounded border bg-transparent p-2" inputMode="decimal" placeholder="Örn. 1250,50" value={expected} onChange={e=>change(e.target.value.trim())}/>
 <span role="status">{expected&&(valid?(delta?'Hesaplanan − referans = '+(delta/100).toFixed(2)+' TL':'Tutarlar eşit'):'Binlik ayırıcı kullanmayın.')}</span></label>
}
