export function num(value=''){
 const s=value.trim().replace(/\s/g,'')
 if(/^\d+$/.test(s))return Number(s)
 if(/^[1-9]\d{0,2}([.,])\d{3}$/.test(s))return 0
 if(/^\d+[.,]\d+$/.test(s))return Number(s.replace(',','.'))
 if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s))return Number(s.replaceAll(',',''))
 if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))return Number(s.replaceAll('.','').replace(',','.'))
 return 0
}
export async function fingerprint(data:string){
 if(!data)throw Error()
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(atob(data),x=>x.charCodeAt(0)))),v=>v.toString(16).padStart(2,'0')).join('')
}
export function taxCheck(parts:number[],total:number){
 return parts.every(n=>Number.isFinite(n)&&n>=0)&&Math.abs(parts.reduce((a,b)=>a+b,0)-total)<.011
}
