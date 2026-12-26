import {articles,type Law} from './law31'
export const topics=['KDV','gümrük','vergi','fon','stopaj','muaf','izin','yasak','kısıt','kullanılmış','ikinci el','menşe','ithalat','ihracat','transit','antrepo','yürürlükten kaldır','değişiklik']
export const norm=(v:string)=>v.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i')
export function signals(text:string){
 const t=norm(text)
 const codes=new Set<string>()
 for(const m of t.matchAll(/\b(?:\d{4}(?:\.\d{2}){1,4}|\d{12})\b(?!\.\d)/g)){if(!/^(?:19|20)\d{2}\.\d{2}\.\d{2}$/.test(m[0]))codes.add(m[0].replaceAll('.',''))}
 for(const m of t.matchAll(/(?:gtip|g\.?t\.?i\.?p\.?|pozisyon|fasil)\s*[:.-]?\s*(\d{2}(?:\d{2}){0,5})\b(?!\.\d)/g))codes.add(m[1])
 for(const m of t.matchAll(/\b(\d{2})\.?\s*fas[iı]l/g))codes.add(m[1])
 const kind=['Tüzük','Emirname','Genelge','Karar','Yasa'].find(k=>t.slice(0,1400).includes(norm(k).replace(/k$/,'').replace(/g$/,'')))||'Diğer'
 const refs=[...new Set(text.match(/\b\d{1,4}\/\d{4}\b/g)||[])]
 return {codes:[...codes],kind,refs,tags:topics.filter(k=>t.includes(norm(k)))}
}
export function indexLaw(d:Law){
 let article='Giriş',clause=''
 return d.pages.flatMap((page,i)=>[...articles(page)].flatMap(([key,value])=>{
 if(key!=='Giriş'){article=key;clause=''}
 return value.split(/(?=\(\d+\)\s)/).filter(Boolean).map(text=>{
 const m=text.match(/^\(\d+\)/)
 if(m)clause=m[0]
 return {article,clause,page:i+1,text}
 })
 }))
}
export const status=(d:Law,date:string)=>d.pending?'Taslak':d.from>date?'Yaklaşıyor':d.until&&d.until<date?'Sona erdi':'Tarih aralığında'
export function overlap(a:Law,b:Law){
 return a.id!==b.id&&!a.pending&&!b.pending&&a.from<=(b.until||'9999')&&b.from<=(a.until||'9999')&&a.codes.some(x=>b.codes.some(y=>x.startsWith(y)||y.startsWith(x)))
}
export function consolidate(a:string,b:string){
 const map=articles(a)
 for(const [key,value] of articles(b))if(key!=='Giriş')map.set(key,value)
 return [...map.values()].join('\n')
}
