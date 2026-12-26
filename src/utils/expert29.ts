import type {Edition} from './tariffEdition'
export function validGTIN(s:string){
 return /^(?:\d{8}|\d{12,14})$/.test(s)&&!/^0+$/.test(s)&&[...s].reverse().reduce((n,x,i)=>n+Number(x)*(i%2?3:1),0)%10===0
}
export function history29(editions:Edition[],code:string){
 return editions.flatMap(e=>e.rows.filter(r=>r.code.replace(/\D/g,'')===code).map(r=>({e,r}))).sort((a,b)=>b.e.from.localeCompare(a.e.from))
}
export function questions(product:string){
 if(/anahtar|kilit|key/i.test(product))return ['Mekanik anahtar','Elektronik kumanda','Plastik mahfaza','Kilit aksamı']
 if(/makine|motor|cihaz/i.test(product))return ['Komple makine','Elektrik motoru','Makine aksamı','Kontrol ünitesi']
 if(/ambalaj|torba|paket/i.test(product))return ['Kağıt','Plastik','Alüminyum','Tekstil']
 return ['Hammadde','Mamul eşya','Aksam','Aksesuar']
}
