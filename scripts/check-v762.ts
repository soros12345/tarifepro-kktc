import assert from 'node:assert/strict'
import {appliedMatches762,summarizeLaw762,queryLaw762,coverage762,rateMatrix762,fieldEvidence762,declarationAudit762} from '../src/utils/law762'
import {historic,covers,type Law} from '../src/utils/law31'
import {createInitialDeclarationHeader,buildDeclarationLine,recalculateDeclaration} from '../src/utils/declarationEngine'
import type {TariffItem,DeclarationDocumentFile} from '../src/types/tariff'
import type {Edition} from '../src/utils/tariffEdition'
const source='https://mevzuat.gov.ct.tr/test-fixture.pdf' // synthetic only
const ev={article:'Madde 1',page:1,quote:'Bu sadece sentetik test metnidir.',effect:'Test matrahı',oldValue:'A',newValue:'B',scope:'Test kapsamı',from:'2026-01-01',until:'2026-12-31',codes:['84'],reviewedAt:'2026-01-01T00:00:00Z'}
const base:Law={id:'base',title:'Sentetik test',kind:'Tüzük',url:source,reference:'TEST',from:ev.from,until:ev.until,codes:['84'],pages:[ev.quote],reviewed:'2026-01-01',pending:false,digest:'a'.repeat(64),evidence672:[ev]}
const linked:Law={...base,id:'linked',related:'base',evidence672:[{...ev,from:'2026-06-01',oldValue:'C',newValue:'D'}]}
const chain=summarizeLaw762([base,linked])
assert.equal(queryLaw762(chain,'2026-12-26','840100000000').active.length,2)
assert.equal(queryLaw762(chain,'2026-12-26','840100000000').conflicts,1)
assert.equal(queryLaw762(chain,'2025-12-26','84').active.length,0)
assert.equal(queryLaw762(chain,'2027-01-01','84').active.length,0)
assert.equal(queryLaw762(chain,'','84').active.length,0)
assert(!covers(base,'84',''))
assert.equal(queryLaw762(chain,'2026-12-26','85').active.length,0)
assert.equal(queryLaw762(chain,'2026-12-26','84','test matrAhi').active.length,2)
assert.equal(queryLaw762(chain,'2026-12-26','84','irrelevant').active.length,0)
for(const d of [{...base,pending:true},{...base,digest:undefined},{...base,evidence672:[{...ev,quote:'does not appear in source document'}]},{...base,evidence672:[{...ev,codes:['85']}]},{...base,related:'missing'},{...base,related:'base'}])assert.equal(queryLaw762(summarizeLaw762([d]),'2026-12-26').active.length,0)
assert.equal(queryLaw762(summarizeLaw762([base,{...linked,evidence672:[{...ev,from:'2026-06-01',oldValue:'B',newValue:'C'}]}]),'2026-12-26','84').conflicts,0)
const items=[{rawCode:'840100000000'},{rawCode:'850100000000'}] as TariffItem[]
assert.deepEqual(coverage762(chain,'2026-12-26',items),{total:2,linked:1,unlinked:1})
const h={...createInitialDeclarationHeader(),currency:'TRY' as const,exchangeRate:1,declarationRegistrationDate:'2026-12-26',invoiceNumber:'QA-123',originCountry:'TR'}
const doc={id:'x',name:'test.pdf',category:'invoice',rows:[{page:2,text:'Invoice QA-123',x:0,y:0,w:1,h:1}]} as DeclarationDocumentFile
assert.equal(fieldEvidence762(h,[doc])[0].hits[0].page,2)
assert.equal(fieldEvidence762(h,[{...doc,categoryUnconfirmed:true}])[0].hits.length,0)
const l={...buildDeclarationLine({header:h,items:[],id:'x',lineNo:1,rawDescription:'Test',hsFromInvoice:'',suggestedGtip:'',quantity:1,unit:'kg',totalFob:100,grossWeightKg:1,netWeightKg:1,packageCount:1}),gtip:'840100000000'}
const row={code:l.gtip,regime:h.originRegime,description:'Test fixture',notes:[],keywords:[],exceptions:'',rules:[],rates:{gv:10,fif:0,gtsf:0,rihtim:0,bandrol:0,stopaj:0,kdv:0}}
const edition={id:'e',name:'Test fixture',source,from:base.from,until:base.until,approvedAt:base.from,approvedBy:'test',rows:[row]} as Edition
const matrix=rateMatrix762([edition],h.declarationRegistrationDate,l.gtip,h.originRegime)
assert.equal(matrix.taxes.length,7);assert.equal(matrix.funds.length,3);assert(matrix.issues.some(x=>x.includes('fon')))
assert(!historic(h,[l],[edition],h.declarationRegistrationDate,1).result)
const rec=recalculateDeclaration(h,[l])
const audit=declarationAudit762(h,rec.lines,[doc],chain,[edition])
assert.equal(audit.lines[0].applied,false);assert.equal(audit.lines[0].arithmetic.issues.length,0)
assert(audit.lines[0].questions.some(s=>s.includes('çelişki')))
assert(audit.gbs.length>0);assert(audit.lines[0].amounts.every(a=>!a.source))
const applied={...row,edition:'e',date:h.declarationRegistrationDate,source,code:l.gtip}
const rec2=recalculateDeclaration(h,[{...l,tariffApplied:applied}])
assert.equal(declarationAudit762(h,rec2.lines,[doc],chain,[edition]).lines[0].applied,true)
assert(!appliedMatches762(h,{...rec2.lines[0],tariffApplied:{...applied,source:'https://mevzuat.gov.ct.tr/other.pdf'}},{edition,row}))
assert.equal(queryLaw762(chain,'2026-12-26','84','Hangi test matrahı nedir').active.length,2)
console.log('V76.11–20 OK · document chain, date & scope, relation/conflict, evidence, coverage, rate/fund matrix, draft decision, GBS blockers')
