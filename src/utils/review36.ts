import {levyKeys,type EditionRow} from './tariffEdition'
export function differences(row:EditionRow|undefined,catalog:Record<string,number>){
 return levyKeys.flatMap(k=>{
 const rate=row?.rates[k]
 if(rate==null)return [k.toUpperCase()+' · Tarihli oran eksik']
 return rate===catalog[k]?[]:[k.toUpperCase()+' · Katalog %'+catalog[k]+' / tarihli %'+rate]
 })
}
export function decisionState(d:{status:string,date:string,until:string},date:string){
 if(d.status==='İptal')return 'İptal'
 if(!date||!d.date)return 'Tarih eksik'
 if(d.date>date)return 'İleri tarihli'
 if(d.until&&d.until<date)return 'Süresi doldu'
 return d.status
}
