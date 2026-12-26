import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createInitialDeclarationHeader} from '../src/utils/declarationEngine'
import {blockerGuide66,docGuide66,headerGuide66,lineGuide66,guideStages} from '../src/utils/guide66'
import type {DeclarationDocumentFile as D,DeclarationLineItem as L} from '../src/types/tariff'
const h=createInitialDeclarationHeader()
assert.equal(guideStages.length,5)
assert.equal(docGuide66([]).filter(d=>d.present).length,0)
const d={id:'x',category:'invoice',categoryUnconfirmed:true,rows:[{text:'test'}]} as unknown as D
assert.equal(docGuide66([d])[0].present,false)
assert.equal(docGuide66([{...d,categoryUnconfirmed:false}])[0].read,true)
assert.equal(docGuide66([{...d,categoryUnconfirmed:false,rows:[]}])[0].read,false)
assert.equal(headerGuide66(h,[]).filter(x=>x.ready).length,0)
assert.equal(headerGuide66({...h,currency:'TRY',exchangeRate:1},[]).find(x=>x.label.includes('Kur'))?.ready,true)
const line={id:'l1',lineNo:1,rawDescription:'Kurgusal ürün',gtip:'123456789012',confirmedGtip:'123456789012',isCatalogMatched:true,quantity:1,unit:'adet',totalFob:1} as L
assert.equal(lineGuide66([line])[0].confirmed,false)
assert.equal(lineGuide66([{...line,decision:{code:line.gtip,rationale:'inceleme',source:'dayanak'} as L['decision']}])[0].confirmed,true)
const issues=[{id:'l1-gtip',lineId:'l1',label:'Kalem 1 · Kod teyidi',severity:'block' as const,module:'gtip'},{id:'l1-permit',lineId:'l1',label:'Kalem 1 · İzin gerekli',severity:'block' as const,module:'permit'}]
const checks=blockerGuide66(['V52 · Kalem 1 · Kod teyidi','V52 · Kalem 1 · İzin gerekli','Fatura yükleyin.','İthalatçı eksik.','Bilinmeyen kontrol','Fatura yükleyin.'],issues,[line])
assert.deepEqual(checks.map(x=>x.target),['declaration-line-l1','preflight52','beyan-evrak-klasoru','trade-header','approval'])
const src=readFileSync('src/components/DeclarationModule.tsx','utf8')
assert(src.includes('const [guided,setGuided]=useState(demo)'))
assert(src.includes('if(guided)moveStage(\'header\')'))
assert(src.includes('if(!demo||'))
assert(src.includes('gbsReady52=approved&&!specialWork&&!gbs52.length'))
assert(src.includes('id="consistency66"'))
assert(src.includes('onClick={approveReview}'))
console.log('V66 OK · belge türü/metin ayrımı, eksik alanlar, GTİP gerekçesi, bulgu yönlendirmeleri, örnek ortam ve mevcut onay kapısı')
