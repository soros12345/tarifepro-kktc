// Local-only supervised transfer. No password access, no submission, no automatic retry.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash,randomUUID} from 'node:crypto'
import {createInterface} from 'node:readline/promises'
import {stdin,stdout} from 'node:process'
import {fileURLToPath} from 'node:url'
import {resolve,basename} from 'node:path'
export const MAX=17*1024*1024
const MIME=new Set(['application/pdf','image/jpeg','image/png','image/webp'])
const kinds=new Set(['header','line','document','permit'])
const actions=new Set(['fill','select','check','compare','upload','skip'])
const validSelector=s=>typeof s==='string'&&s.trim().length>0&&s.length<=300&&!s.includes('>>')&&!s.includes('\n')&&!s.includes('\r')
const digest=b=>createHash('sha256').update(b).digest('hex')
export function exactURL(s){
 const u=new URL(s)
 if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('HTTPS form adresi gerekli; sorgu, parça ve giriş bilgisi kabul edilmez.')
 return u
}
export function validatePackage(p){
 if(p?.schema!=='TarifePro-V64-package'||p.version!==64||p.mode!=='draft'||p.submit!==false||p.requiresHumanReview!==true||!Array.isArray(p.groups)||!p.groups.length||p.groups.length>1600||!Array.isArray(p.documents)||typeof p.includesFiles!=='boolean'||typeof p.transferId!=='string'||p.transferId.length>100)throw Error('Geçerli V64 taslak paketi gerekli.')
 const gs=new Set(),ds=new Set(),buffers=new Map()
 let size=0
 for(const d of p.documents){
  if(typeof d.id!=='string'||!d.id||ds.has(d.id)||typeof d.name!=='string'||!d.name||!MIME.has(d.mimeType)||!Number.isSafeInteger(d.sizeBytes)||d.sizeBytes<1||!/^[0-9a-f]{64}$/i.test(d.sha256))throw Error('Belge bildirimi geçersiz.')
  ds.add(d.id);size+=d.sizeBytes
  if(size>MAX)throw Error('Belge boyut sınırı aşıldı.')
  if(p.includesFiles){
   if(typeof d.base64Data!=='string'||d.base64Data.length>Math.ceil(MAX/3)*4+4||!(/^[A-Za-z0-9+/]+={0,2}$/).test(d.base64Data))throw Error('Belge verisi geçersiz.')
   const b=Buffer.from(d.base64Data,'base64')
   if(b.toString('base64')!==d.base64Data||b.length!==d.sizeBytes||digest(b)!==d.sha256.toLowerCase())throw Error('Belge SHA-256 veya boyut uyuşmuyor.')
   // Keep safe filename only; never write document content to disk.
   const ext={'application/pdf':'.pdf','image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'}[d.mimeType]
   const stem=basename(d.name.replaceAll('\\','/')).replace(/[\x00-\x1f<>:"|?*]/g,'_').replace(/\.[^.]*$/,'').slice(0,150)||'belge'
   const name=stem+ext
   buffers.set(d.id,{name,mimeType:d.mimeType,buffer:b})
  }else if(Object.hasOwn(d,'base64Data'))throw Error('Dosyasız pakette belge içeriği olmamalı.')
 }
 for(const g of p.groups){
  if(typeof g.id!=='string'||gs.has(g.id)||!kinds.has(g.kind)||!Array.isArray(g.fields)||g.fields.length>100||g.fields.length===0||g.kind==='document'&&(!g.id.startsWith('doc:')||!ds.has(g.id.slice(4))))throw Error('Grup geçersiz.')
  gs.add(g.id);const keys=new Set()
  for(const f of g.fields){
   if(typeof f.key!=='string'||keys.has(f.key)||typeof f.value!=='string'||f.value.length>20000||!['write','compare'].includes(f.mode)||f.file===true&&(g.kind!=='document'||f.key!=='file'))throw Error('Alan bildirimi geçersiz.')
   keys.add(f.key)
  }
 }
 if(p.groups.filter(g=>g.kind==='header').length!==1)throw Error('Tek başlık grubu gerekli.')
 return buffers
}
function bindingValue(f,b,g){
 if(b.codeByGroup&&typeof b.codeByGroup==='object'&&!Array.isArray(b.codeByGroup)&&Object.hasOwn(b.codeByGroup,g.id)){
  const v=b.codeByGroup[g.id];return f.coded&&typeof v==='string'&&v.length<=200?v:null
 }
 if(!b.codeMap||typeof b.codeMap!=='object'||Array.isArray(b.codeMap)||!Object.hasOwn(b.codeMap,f.value))return f.requiresMapping||f.key==='documentCode'?null:f.value
 if(!f.coded||typeof b.codeMap[f.value]!=='string'||b.codeMap[f.value].length>200)return null
 return b.codeMap[f.value]
}
export function prepare(p,m,target){
 const buffers=validatePackage(p)
 if(m?.schema!=='TarifePro-V64-mapping'||m.version!==64||!Array.isArray(m.groups)||!Array.isArray(m.templates))throw Error('Geçerli V64 eşleme dosyası gerekli.')
 const direct=p.groups.find(g=>g.id===target)
 const groups=direct?[direct]:p.groups.filter(g=>g.kind===target)
 if(!groups.length)throw Error('Paket içinde aktarım grubu bulunamadı.')
 const template=direct?m.groups.find(g=>g.groupId===target)||m.templates.find(t=>t.kind===direct.kind):m.templates.find(t=>t.kind===target)
 if(!template||!Array.isArray(template.bindings)||template.bindings.length>100)throw Error('Eşleme yok.')
 const rowMode=Object.hasOwn(template,'kind')
 if(rowMode&&!validSelector(template.rowSelector))throw Error('Satır kapsayıcı seçicisini doğrulayın.')
 if(rowMode&&direct)throw Error('Satır şablonu için grup türünü seçin: line, document veya permit.')
 if(rowMode&&template.addRowSelector!=null&&!validSelector(template.addRowSelector))throw Error('Satır ekleme seçicisi geçersiz.')
 const entries=[]
 const bindingKeys=new Set(),selectors=new Set()
 for(const b of template.bindings){
  if(typeof b.key!=='string'||bindingKeys.has(b.key)||!actions.has(b.action)||!groups.some(g=>g.fields.some(f=>f.key===b.key)))throw Error('Eşleme alanı geçersiz.')
  bindingKeys.add(b.key)
  if(b.action==='skip')continue
  if(b.verified!==true||!validSelector(b.selector)||selectors.has(b.selector))throw Error('Benzersiz ve doğrulanmış seçiciler gerekli.')
  selectors.add(b.selector)
 }
 for(const [index,g] of groups.entries()){
  const fields=[]
  for(const f of g.fields){
   const b=template.bindings.find(b=>b.key===f.key)
   if(!b||b.action==='skip'){fields.push({key:f.key,action:'skip'});continue}
   if(f.file===true?b.action!=='upload':b.action==='upload')throw Error('Dosya eylemi yalnız belge alanında olabilir.')
   if(f.mode==='compare'&&!['compare','skip'].includes(b.action))throw Error('Hesaplanan/tarih/sıra alanı yazılamaz.')
   const value=bindingValue(f,b,g)
   if(b.action==='upload'){
    if(!buffers.has(g.id.slice(4)))throw Error('Dosya içeren paket gerekli.')
   }else if(typeof value!=='string'||!value.trim())throw Error('Boş veya doğrulanmamış kod/değer: '+f.key)
   if(b.action==='check'&&!['true','false'].includes(value))throw Error('Onay kutusu değeri true veya false olmalı.')
   fields.push({key:f.key,action:b.action,selector:b.selector,value,...(b.action==='upload'?{file:buffers.get(g.id.slice(4))}:{})})
  }
  entries.push({groupId:g.id,index,fields})
 }
 if(!entries.some(e=>e.fields.some(f=>f.action!=='skip')))throw Error('En az bir alanı eşleyin.')
 return {transferId:p.transferId,entries,rowMode,rowSelector:template.rowSelector,addRowSelector:template.addRowSelector}
}
const match=(page,url)=>{const u=new URL(page.url());return u.origin===url.origin&&u.pathname===url.pathname&&u.search===url.search&&u.hash===url.hash}
const requirePage=(page,url)=>{if(!match(page,url))throw Error('GBS form adresi değişti; işlem durdu.')}
const getLocator=(page,plan,e,f)=>plan.rowMode?page.locator('css='+plan.rowSelector).nth(e.index).locator('css='+f.selector):page.locator('css='+f.selector)
async function inspect(loc,action,value){
 if(await loc.count()!==1||action!=='upload'&&!await loc.isVisible())throw Error('Alan benzersiz veya görünür değil.')
 const meta=await loc.evaluate(e=>({tag:e.tagName,type:e.type,disabled:!!e.disabled,readOnly:!!e.readOnly,options:e.tagName==='SELECT'?Array.from(e.options,o=>({v:o.value,disabled:o.disabled||o.parentElement?.tagName==='OPTGROUP'&&o.parentElement.disabled})):[],multiple:!!e.multiple,files:e.type==='file'?e.files.length:0}))
 if(action==='compare'){
  if(meta.tag==='INPUT'&&['password','file','hidden'].includes(meta.type)||['SCRIPT','STYLE','IFRAME','BODY','HTML'].includes(meta.tag))throw Error('Karşılaştırma alanı uygun değil.')
  return
 }
 if(meta.disabled||meta.readOnly)throw Error('Alan düzenlenebilir değil.')
 if(action==='fill'&&!(meta.tag==='TEXTAREA'||meta.tag==='INPUT'&&['text','number','date','tel','search','email','url','datetime-local','month','time'].includes(meta.type)))throw Error('Metin/sayı/tarih alanı değil.')
 if(action==='select'&&(meta.tag!=='SELECT'||meta.multiple||!meta.options.some(o=>o.v===value&&!o.disabled)))throw Error('Seçenek bulunamadı veya izinli değil.')
 if(action==='check'&&!(meta.tag==='INPUT'&&meta.type==='checkbox'))throw Error('Onay kutusu değil.')
 if(action==='upload'&&!(meta.tag==='INPUT'&&meta.type==='file'&&meta.files===0))throw Error('Boş dosya alanı değil.')
}
export async function ensureRows(page,url,plan,authorize){
 requirePage(page,url)
 if(!plan.rowMode)return
 const rows=page.locator('css='+plan.rowSelector),needed=plan.entries.length
 let count=await rows.count()
 if(count>needed)throw Error('GBS satır sayısı paketten fazla; elle düzeltin.')
 if(count===needed)return
 if(!plan.addRowSelector||!(await authorize(needed-count)))throw Error('Satır sayısı eksik. GBS’de elle ekleyin veya teyitli ekleme düğmesini kullanın.')
 while(count<needed){
  requirePage(page,url)
  const add=page.locator('css='+plan.addRowSelector)
  if(await add.count()!==1||!await add.isVisible()||!await add.isEnabled()||!await add.evaluate(e=>e.tagName==='BUTTON'&&e.type==='button'&&!e.disabled&&/ekle|add|yeni kalem|new row|new item/i.test((e.textContent||'')+' '+(e.getAttribute('aria-label')||'')+' '+(e.getAttribute('title')||''))&&!e.formAction?.includes('submit')&&!/tescil|gönder|submit|onay|register|approve|save|kaydet/i.test((e.textContent||'')+' '+(e.getAttribute('aria-label')||'')+' '+(e.id||''))))throw Error('Satır ekleme için güvenli türde teyitli düğme bulunamadı.')
  await add.click({timeout:5000})
  await rows.nth(count).waitFor({state:'visible',timeout:5000})
  requirePage(page,url)
  if(await rows.count()!==count+1)throw Error('Satır sayısı beklenenden farklı, aktarım durdu.')
  count++
 }
}
export async function preflight(page,url,plan){
 requirePage(page,url)
 if(plan.rowMode&&await page.locator('css='+plan.rowSelector).count()!==plan.entries.length)throw Error('Satır sayısı uyuşmuyor.')
 // Check all bindings before first data entry.
 for(const e of plan.entries)for(const f of e.fields)if(f.action!=='skip'){
  requirePage(page,url)
  await inspect(getLocator(page,plan,e,f),f.action,f.value)
 }
}
export async function execute(page,url,plan,report){
 await preflight(page,url,plan)
 for(const e of plan.entries)for(const f of e.fields){
  requirePage(page,url)
  if(plan.rowMode&&await page.locator('css='+plan.rowSelector).count()!==plan.entries.length)throw Error('Satır sayısı işlem sırasında değişti.')
  const entry={groupId:e.groupId,key:f.key,action:f.action,status:'bekliyor'}
  report.push(entry)
  if(f.action==='skip'){entry.status='atlandı';continue}
  const loc=getLocator(page,plan,e,f)
  try{
   await inspect(loc,f.action,f.value)
   if(f.action==='compare'){
    const actual=await loc.evaluate(e=>['INPUT','SELECT','TEXTAREA'].includes(e.tagName)?e.value:(e.textContent||'').trim())
    entry.status=actual.trim()===f.value.trim()?'eşleşti':'fark var'
    if(entry.status==='fark var')throw Error('Ekran değeri uyuşmadı.')
    continue
   }
   if(f.action==='fill')await loc.fill(f.value,{timeout:5000})
   if(f.action==='select')await loc.selectOption({value:f.value},{timeout:5000})
   if(f.action==='check')await loc.setChecked(f.value==='true',{timeout:5000})
   if(f.action==='upload'){
    await loc.setInputFiles(f.file,{timeout:5000})
    entry.status='dosya alanına verildi; kabulü elle teyit'
   }else{
    const actual=f.action==='check'?String(await loc.isChecked()):await loc.inputValue()
    if(actual!==f.value)throw Error('Girilen değer değişti.')
    entry.status='alan değeri eşleşti'
   }
   requirePage(page,url)
  }catch(e){if(entry.status==='bekliyor')entry.status='durduruldu; elle kontrol';throw e}
 }
}
// V74: static preflight only, no browser, network or document export.
export function dryRun76(p,m){
 validatePackage(p)
 if(m?.schema!=='TarifePro-V64-mapping'||m.version!==64||!Array.isArray(m.groups)||!Array.isArray(m.templates))throw Error('Geçerli eşleme dosyası gerekli.')
 const sections=[]
 for(const kind of ['header','line','document','permit']){
  const groups=p.groups.filter(g=>g.kind===kind);if(!groups.length)continue
  const fields=groups.flatMap(g=>g.fields),total=fields.length
  try{const plan=prepare(p,m,kind),planned=plan.entries.flatMap(e=>e.fields).filter(f=>f.action!=='skip').length;sections.push({kind,total,planned,skipped:total-planned,status:'yerel biçim geçerli; gerçek seçiciler teyit edilmedi'})}
  catch{sections.push({kind,total,planned:0,skipped:total,status:'eşleme eksik/geçersiz'})}
 }
 return {schema:'TarifePro-V76-dry-run',transferId:p.transferId,submitted:false,network:false,sections,notice:'Yalnız yerel paket ve eşleme kontrolü; GBS ekranı ve veri kabulü doğrulanmadı.'}
}

async function main(){
 const [,,pkg,map]=process.argv
 if(!pkg||!map)throw Error('Kullanım: node gbs-v64-local.mjs paket.json esleme.json')
 const p=JSON.parse(await readFile(pkg,'utf8')),m=JSON.parse(await readFile(map,'utf8'));validatePackage(p)
 if(process.argv.includes('--dry-run')){const result=dryRun76(p,m);console.log(JSON.stringify(result,null,2));return}
 const prompt=createInterface({input:stdin,output:stdout})
 let browser
 const report=[]
 try{
  const url=exactURL((await prompt.question('Yetkili GBS form HTTPS adresi: ')).trim())
  const {chromium}=await import('playwright')
  browser=await chromium.launch({headless:false});const page=await browser.newPage()
  await page.goto(url.href)
  await prompt.question('GBS oturumunuzu kendiniz açın; doğru taslağı seçin. ENTER: ')
  for(;;){
   const target=(await prompt.question('Aktarım: header / line / document / permit / alanlar / çıkış: ')).trim()
   if(target==='çıkış'||target==='')break
   if(target==='alanlar'){
    requirePage(page,url)
    if((await prompt.question('Yalnız form alanı kimliklerini yerel listeye almak için ALAN yazın: ')).trim()!=='ALAN')continue
    const fields=await page.locator('input:not([type=password]):not([type=hidden]),select,textarea').evaluateAll(es=>es.filter(e=>!['submit','button','reset','image','password','hidden'].includes(e.type)).map(e=>({tag:e.tagName.toLowerCase(),type:e.type||'',selector:e.id?'#'+CSS.escape(e.id):e.name?'[name="'+CSS.escape(e.name)+'"]':null,disabled:!!e.disabled})).filter(e=>e.selector).slice(0,2000))
    const out='GBS-V64-alanlar-'+randomUUID()+'.json';await writeFile(out,JSON.stringify({fields,notice:'Yalnız form alanı kimlikleri. Değerler veya giriş bilgileri alınmadı. Seçicileri elle teyit edin.'},null,2),{flag:'wx'});console.log('Yerel alan listesi: '+out);continue
   }
   if(!['header','line','document','permit'].includes(target))continue
   try{
    const plan=prepare(p,m,target==='header'?'header':target)
    await ensureRows(page,url,plan,async(n)=>(await prompt.question(n+' yeni boş satır eklenecek. Doğru taslak ve düğmeyi kontrol edin; EKLE yazın: ')).trim()==='EKLE')
    await preflight(page,url,plan)
    const count=plan.entries.flatMap(e=>e.fields).filter(f=>f.action!=='skip').length
    const uploads=plan.entries.flatMap(e=>e.fields).filter(f=>f.action==='upload').length
    console.log(count+' eşlenmiş alan, '+uploads+' dosya. GBS otomatik kayıt/yükleme yapabilir. Atlanan alanlar elle tamamlanır.')
    if((await prompt.question('Doğru kayıt ve alanların üzerine yazma işlemini onaylıyorsanız AKTAR yazın: ')).trim()!=='AKTAR')continue
    if(uploads&&(await prompt.question('Dosyalar GBS’ye iletilebilir. Yetkiniz varsa BELGE yazın: ')).trim()!=='BELGE')continue
    await execute(page,url,plan,report)
    console.log('Grup işlendi; GBS ekranını elle inceleyin. Tescil yapılmadı.')
   }catch{console.error('Grup durdu. Kısmi veri veya belge aktarımı olabilir; mevcut GBS kaydını elle inceleyin. Otomatik tekrar yapılmaz.')}
  }
  await prompt.question('GBS ekranındaki bilgileri kontrol edin. Araç tescil düğmesine basmaz. Kapatmak için ENTER: ')
 }finally{
  prompt.close();if(browser)await browser.close()
  if(report.length){const file='GBS-V64-rapor-'+randomUUID()+'.json';await writeFile(file,JSON.stringify({schema:'TarifePro-V64-report',transferId:p.transferId,submit:false,report},null,2),{flag:'wx'});console.log('Yerel alan durum raporu kaydedildi: '+file)}
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(()=>{console.error('Başlatılamadı. Paket, eşleme, yetkili form adresi ve Playwright kurulumunu kontrol edin.');process.exitCode=1})
