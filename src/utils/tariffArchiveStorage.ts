import {role,prefix,demo,entries,writeSlot,readSlot} from './cloud'
import type {Edition,Replay} from './tariffEdition';
import type {TariffPlan} from './tariffPlan';
type Stores={editions:Edition;replays:Replay;plans:TariffPlan};
function openArchive(){
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open(role==='admin'?'tarifepro-tariff-history':prefix+'tariff-history',2);
    request.onupgradeneeded=()=>{
      for(const name of ['editions','replays','plans'])if(!request.result.objectStoreNames.contains(name))
        request.result.createObjectStore(name,{keyPath:'id'});
    };
    request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();resolve(request.result);};
    request.onblocked=()=>reject(new Error('Arşiv güncellemesi için TarifePro’nun diğer sekmelerini kapatın.'));
    request.onerror=()=>reject(request.error);
  });
}
async function transact<K extends keyof Stores,T>(table:K, mode:IDBTransactionMode,operation:(store:IDBObjectStore)=>IDBRequest<T>){
  const db=await openArchive();
  try{
    return await new Promise<T>((resolve,reject)=>{
      const tx=db.transaction(table,mode);
      const request=operation(tx.objectStore(table));
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error??request.error);
      tx.onerror=()=>reject(tx.error??request.error);
    });
  }finally{db.close();}
}
export async function readArchive<K extends keyof Stores>(table:K){
  const all=await transact<K,Stores[K][]>(table,'readonly',store=>store.getAll())
  for(const row of entries.filter(e=>e.slot.startsWith('state-tariff-'+table+'-'))){
    if(all.some(v=>row.slot==='state-tariff-'+table+'-'+v.id))continue
    const value=await readSlot(row.slot);all.push(value);await transact(table,'readwrite',store=>store.put(value))
  }
  return all
}
export async function addArchive<K extends keyof Stores>(table:K,row:Stores[K]){
  await transact(table,'readwrite',store=>store.add(row));
  void writeSlot('state-tariff-'+table+'-'+row.id,table,row).catch(()=>{})
}
