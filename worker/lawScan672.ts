import {sources672,officialPDF672,relevant672,type Scan672} from '../src/utils/law672'
export function discover672(html:string,base:string,all=false){
 const links=new Map<string,string>()
 for(const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
  const url=officialPDF672(m[1],base);if(!url)continue
  const label=m[2].replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().slice(0,240)
  let path=url;try{path=decodeURIComponent(new URL(url).pathname)}catch{}
  if(all||relevant672(label+' '+path))links.set(url,label||path.split('/').pop()||url)
  if(links.size>=150)break
 }
 return links
}
async function limitedText(r:Response){
 const reader=r.body?.getReader();if(!reader)throw Error('Boş yanıt')
 const decoder=new TextDecoder();let size=0,text=''
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2*1024*1024){await reader.cancel();throw Error('Sayfa boyutu sınırı')}text+=decoder.decode(value,{stream:true})}
 return text+decoder.decode()
}
export async function scan672(prior:Scan672={},now=new Date().toISOString()){
 const states:Scan672={},found=new Map<string,string>()
 for(let i=0;i<sources672.length;i+=3)await Promise.all(sources672.slice(i,i+3).map(async s=>{
  const old=prior[s.id]
  try{
   const r=await fetch(s.url,{redirect:'error',signal:AbortSignal.timeout(8500)})
   if(!r.ok)throw Error('HTTP '+r.status)
   const links=discover672(await limitedText(r),s.url,'all' in s&&s.all)
   const urls=[...links.keys()].sort(),previous=old?.urls||[]
   const added=urls.filter(x=>!previous.includes(x)).length,removed=previous.filter(x=>!urls.includes(x)).length
   for(const [u,t] of links)found.set(u,t)
   // Empty responses are not proof that documents were deleted.
   states[s.id]={checked:now,state:urls.length?'ok':'empty',count:urls.length,added:urls.length?added:0,removed:urls.length?removed:0,urls:urls.length?urls:previous,detail:urls.length?'PDF bağlantıları bulundu':'İlgili PDF bulunamadı; kapsam teyidi gerekli',lastSuccess:now,changeAt:urls.length&&old?.lastSuccess&&(added||removed)?now:old?.changeAt}
  }catch(e){states[s.id]={checked:now,state:'error',count:0,added:0,removed:0,urls:old?.urls||[],lastSuccess:old?.lastSuccess,changeAt:old?.changeAt,detail:e instanceof Error&&/^HTTP \d{3}$/.test(e.message)?e.message:'Erişim veya içerik doğrulanamadı'}}
 }))
 return {states,found}
}
