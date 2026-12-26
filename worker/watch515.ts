import {watchUrls515,type Watch515} from '../src/data/review515'
export const batch515=12
export async function watch515(previous:Watch515={},now=new Date().toISOString()){
 const list=[...watchUrls515().keys()]
 const entries:Watch515={}
 for(const url of list)if(previous[url])entries[url]=previous[url]
 const batch=list.slice().sort((a,b)=>(entries[a]?.checked||'').localeCompare(entries[b]?.checked||'')).slice(0,batch515)
 let failed=0,changes=0
 await Promise.all(batch.map(async url=>{
  const old=entries[url]
  try{
   const r=await fetch(url,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(6500)})
   if(!r.ok)throw Error('HTTP '+r.status)
   const tag=r.headers.get('etag')||r.headers.get('last-modified')||undefined
   const changed=!!(tag&&old?.tag&&tag!==old.tag)
   if(changed)changes++
   const changeAt=changed?now:old?.changeAt
   entries[url]={checked:now,state:changeAt?'changed':'ok',tag:tag||old?.tag,changeAt,detail:tag?'Sunucu sürüm etiketi mevcut':'Erişildi; sürüm etiketi yok'}
  }catch(e){
   failed++
   entries[url]={checked:now,state:'unknown',tag:old?.tag,changeAt:old?.changeAt,detail:e instanceof Error&&/^HTTP \d{3}$/.test(e.message)?e.message:'Erişim doğrulanamadı'}
  }
 }))
 return {entries,failed,changes,total:list.length,checked:batch.length,covered:Object.keys(entries).length}
}
