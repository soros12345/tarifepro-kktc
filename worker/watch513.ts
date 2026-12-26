import {sites,law,org} from '../src/data/directory51'
import {contacts} from '../src/data/bank513'
export async function watch513(previous:Record<string,string>={},offset=0,limit=Infinity){
 const urls=new Map<string,string>()
 for(const [label,url] of [...Object.entries(sites),...Object.entries(contacts).map(([k,v])=>[k,v[2]]),['İthalat ve ihracat tüzüğü',law],['Teşkilat tüzüğü',org]])urls.set(url,label)
 const tags={...previous},states:string[]=[]
 let failed=0,changed=0,untracked=0
 const ordered=[...urls],start=offset>=0&&offset<ordered.length?offset:0,batch=ordered.slice(start,start+limit)
 await Promise.all(batch.map(async ([url,label])=>{
 try{
 const response=await fetch(url,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(7000)})
 if(response.status!==200){failed++;states.push(label+' · HTTP '+response.status+' · Teyit edilemedi');return}
 const value=response.headers.get('etag')||response.headers.get('last-modified')
 if(!value){untracked++;states.push(label+' · Erişildi, sürüm bilgisi yok');return}
 if(previous[url]&&previous[url]!==value){changed++;states.push(label+' · Sunucu sürüm bilgisi değişti, inceleyin')}
 tags[url]=value
 }catch{failed++;states.push(label+' · Erişim doğrulanamadı')}
 }))
 states.unshift('V51.3 · '+batch.length+'/'+urls.size+' bağlantı · '+failed+' erişim belirsiz · '+untracked+' sürüm bilgisi yok · '+changed+' değişiklik işareti')
 return {states,tags,failed,next:(start+batch.length)%ordered.length}
}
