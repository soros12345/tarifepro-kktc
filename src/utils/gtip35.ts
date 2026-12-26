export const dictionary:Record<string,string>={
 'car key':'araç anahtarı','remote control':'uzaktan kumanda','shopping trolley':'pazar arabası','coffee packaging':'kahve ambalajı','aluminium foil':'alüminyum folyo','ginger beer':'zencefilli içecek','sparkling water':'gazlı su','tonic water':'tonik','door handle':'kapı kolu','point of sale':'ödeme terminali','solar panel':'güneş paneli','stainless steel':'paslanmaz çelik','electric motor':'elektrik motoru','spare parts':'yedek parça','lithium ion':'lityum iyon',battery:'akümülatör',charger:'şarj cihazı',bolts:'cıvata',screw:'vida',paper:'kağıt',plastic:'plastik',rubber:'kauçuk',cotton:'pamuk',fabric:'kumaş',leather:'deri',bearing:'rulman',lock:'kilit',valve:'valf',pump:'pompa',cable:'kablo',transformer:'transformatör',switch:'anahtar',milk:'süt',coffee:'kahve',sugar:'şeker',flour:'un',cheese:'peynir',tires:'lastik',laptop:'taşınabilir bilgisayar',smartphone:'akıllı telefon',headphones:'kulaklık',steel:'çelik',glass:'cam',wood:'ahşap',machine:'makine',aluminum:'alüminyum',packaging:'ambalaj',cement:'çimento',copper:'bakır'}
export function technical(q:string){
 let result=q.toLowerCase()
 for(const [key,v] of Object.entries(dictionary))result=result.replace(new RegExp('\\b'+key+'\\b','g'),v)
 return result
}
export function casOk(v:string){
 if(!/^\d{2,7}-\d{2}-\d$/.test(v))return false
 const [last,...digits]=v.replaceAll('-','').split('').reverse()
 return digits.reduce((n,d,i)=>n+Number(d)*(i+1),0)%10===Number(last)
}
export const paths={
 'Komple eşya':['Ana işlev','Çalışma prensibi','Malzeme ve kapasite'],
 'Aksam ve parça':['Bağlı olduğu cihaz','Tek başına işlevi','Başka cihazlarda kullanımı'],
 'Demonte eşya':['Eksik parçalar','Sunulan bileşenler','Tamamlandığında işlevi'],
 'Set':['Set içeriği','Ortak kullanım amacı','Esas karakteri veren bileşen'],
 'Çok işlevli':['İşlevler','Baskın işlev','Değer veya kullanım dayanağı'],
 'Ambalaj':['Katmanlar ve oranlar','Baskın malzeme','Tekrar kullanım ve sunum'],
 'Karışım':['Bileşenler ve oranları','Esas karakter','Kullanım amacı'],
 'Kimyasal':['CAS numarası','Saflık ve bileşim','Sunum ve kullanım']
}
export const guide=['Pozisyon metnini, bölüm ve fasıl notlarını inceleyin.','Eksik, demonte veya karışım halinde sunulma durumunu değerlendirin.','Birden fazla pozisyonda özel tanım, esas karakter ve son sıradaki pozisyon sırasını inceleyin.','Önceki kurallar çözmüyorsa en benzer eşyayı araştırın.','Özel mahfaza ve ambalajların eşya ile sunum koşullarını kontrol edin.','Aynı düzeydeki alt pozisyonları ilgili notlarla karşılaştırın.']
export function codeRelation(first:string,second:string){
 const a=first.replace(/[. ]/g,''),b=second.replace(/[. ]/g,'')
 if(!/^\d{6,12}$/.test(a)||!/^\d{6,12}$/.test(b))return 'En az 6 rakam girin'
 const n=[6,4,2].find(k=>a.slice(0,k)===b.slice(0,k))
 return n?'Ortak '+(n===6?'HS alt pozisyonu':n===4?'pozisyon':'fasıl')+' · '+a.slice(0,n):'Farklı fasıllar'
}
