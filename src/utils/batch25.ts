import {shipment} from './desk28'
export const BATCH_LIMIT=25
export const BATCH_WORKERS=[1,2,3] as const
export const BATCH_DEFAULT_WORKERS=2
export const BATCH_BYTES=17*1024*1024
const supported=new Set(['application/pdf','image/png','image/jpeg','image/webp'])
export type BatchFile={name:string;type:string;size:number;webkitRelativePath:string}
export function groupBatch25<T extends BatchFile>(files:T[]){
 const groups=new Map<string,T[]>()
 for(const f of files){
  if(!supported.has(f.type))continue
  const key=shipment(f.webkitRelativePath,f.name)
  if(!key)throw Error('Her belgeyi SEVK01__fatura.pdf biçiminde adlandırın veya sevkiyat klasöründen seçin.')
  const group=groups.get(key)||[];group.push(f);groups.set(key,group)
  if(groups.size>BATCH_LIMIT)throw Error('Bir seferde en fazla '+BATCH_LIMIT+' sevkiyat hazırlanabilir. Hiçbir yeni kayıt başlatılmadı.')
 }
 if(!groups.size)throw Error('PDF veya görsel içeren 1–'+BATCH_LIMIT+' sevkiyat seçin.')
 return [...groups.entries()]
}
export function batchSize25(files:BatchFile[]){
 if(files.reduce((n,f)=>n+f.size,0)>BATCH_BYTES)throw Error('Sevkiyat 17 MB sınırını aşıyor.')
}
