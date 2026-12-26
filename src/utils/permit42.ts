export function within42(range:string,input:string){
 const code=input.replace(/[.\s]/g,'')
 if(!/^\d{2,12}$/.test(code))return false
 return range.split('·').some(part=>{
 const m=part.replace(/\([^)]*\)/g,'').replace(/\./g,'').match(/(\d+)(?:\s*[–-]\s*(\d+))?/)
 if(!m)return false
 const [,a,b=a]=m
 const prefix=code.slice(0,a.length)
 return prefix.length===a.length&&prefix>=a&&prefix<=b
 })
}
export function expiry42(end:string,date:string){
 if(!end)return 'Geçerlilik tarihi girilmedi'
 const days=Math.round((Date.parse(end)-Date.parse(date))/86400000)
 return days<0?'Süresi doldu':days===0?'Son gün':days<=30?days+' gün kaldı':'30 günden fazla'
}
