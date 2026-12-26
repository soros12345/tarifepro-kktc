// Local-only supervised GBS form assistant. No credential handling or submission.
import {readFile} from 'node:fs/promises'
import {createInterface} from 'node:readline/promises'
import {stdin,stdout} from 'node:process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
export function checkedGroup(plan,group){
 if(plan?.schema!=='TarifePro-V54-transfer'||plan.submit!==false||plan.requiresHumanReview!==true||!Array.isArray(plan.fields))throw Error('V54 onaylı alan planı gerekli.')
 const fields=plan.fields.filter(f=>f.group===group)
 if(!fields.length||fields.length>100)throw Error('Başlık veya tek kalem grubunu seçin.')
 if(fields.some(f=>f.verified!==true||typeof f.selector!=='string'||!f.selector.trim()||f.selector.length>300||typeof f.value!=='string'||!f.value.trim()))throw Error('Seçilen tüm alanlar için doğrulanmış seçici gerekli. Eksik eşlemede işlem başlamaz.')
 if(new Set(fields.map(f=>f.selector)).size!==fields.length)throw Error('Tekrarlı seçici.')
 return fields
}
export function targetURL(value){
 const url=new URL(value)
 if(url.protocol!=='https:'||url.username||url.password||url.hash||url.search)throw Error('HTTPS GBS form adresini sorgu, kullanıcı bilgisi veya parça olmadan girin.')
 return url
}
const same=(page,url)=>{const u=new URL(page.url());return u.origin===url.origin&&u.pathname===url.pathname}
async function main(){
 const [, ,file,address,group]=process.argv
 if(!file||!address||!group)throw Error('Kullanım: node gbs-v54-local.mjs ALAN_PLANI.json "https://yetkili-gbs-adresi/form" "Başlık"')
 const url=targetURL(address),fields=checkedGroup(JSON.parse(await readFile(file,'utf8')),group)
 const {chromium}=await import('playwright')
 const browser=await chromium.launch({headless:false})
 const prompt=createInterface({input:stdin,output:stdout})
 try{
  const page=await browser.newPage()
  await page.goto(url.href)
  console.log('GBS oturumunuzu doğrudan açın. Parola ve doğrulama kodu bu araç tarafından okunmaz veya kaydedilmez.')
  await prompt.question('Yetkili GBS formuna gidip doğru beyanı açtıktan sonra ENTER: ')
  if(!same(page,url))throw Error('Form adresi doğrulanamadı. İşlem yok.')
  // Verify every mapping before changing any field. Only plain editable form inputs.
  for(const f of fields){
   const loc=page.locator(f.selector)
   if(await loc.count()!==1||!await loc.isVisible()||!await loc.isEditable())throw Error('Benzersiz, görünür ve düzenlenebilir alan doğrulanamadı: '+f.key)
   const safe=await loc.evaluate(e=>e.tagName==='TEXTAREA'||e.tagName==='INPUT'&&['text','number','date','tel','search','email','url'].includes(e.type))
   if(!safe)throw Error('Güvenli metin/sayı/tarih alanı değil: '+f.key)
  }
  if((await prompt.question(fields.length+' alan doldurulacak. Site otomatik kayıt davranışı gösterebilir. Yetki ve eşlemeleri kontrol ettiyseniz AKTAR yazın: ')).trim()!=='AKTAR')return
  for(const f of fields){
   if(!same(page,url))throw Error('Form adresi değişti, aktarım durdu.')
   const loc=page.locator(f.selector)
   if(await loc.count()!==1||!await loc.isVisible()||!await loc.isEditable()||!await loc.evaluate(e=>e.tagName==='TEXTAREA'||e.tagName==='INPUT'&&['text','number','date','tel','search','email','url'].includes(e.type)))throw Error('Alan değişti, aktarım durdu: '+f.key)
   await loc.fill(f.value,{timeout:5000})
   if(await loc.inputValue()!==f.value)throw Error('Alan değeri farklı biçime dönüştü; GBS ekranında kontrol edin: '+f.key)
   console.log('Alan dolduruldu, gözle teyit gerekli: '+f.key)
  }
  console.log('Otomatik tescil/gönderim yapılmadı. GBS ekranında tüm alanları kendiniz kontrol edin.')
  await prompt.question('İncelemeniz bitince tarayıcıyı kapatmak için ENTER: ')
 }catch(e){console.error('İşlem durdu. Kısmen doldurulmuş alanlar olabilir; GBS ekranını kontrol edin.'); /* Don't print raw Playwright errors: they can include field content. */ console.error('Ayrıntı güvenli tarafta tutuldu.');await prompt.question('İnceleme bitince ENTER: ').catch(()=>{})}
 finally{prompt.close();await browser.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(()=>{console.error('Başlatılamadı. Dosya, eşleme, HTTPS adresi ve Playwright kurulumunu kontrol edin.');process.exitCode=1})
