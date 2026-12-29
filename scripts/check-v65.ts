import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NAV_ITEMS,searchModules} from '../src/components/TopBar'
assert.equal(NAV_ITEMS.length,64)
assert.equal(searchModules('').length,64)
for(const [query,id] of [['fatura evrak','declaration'],['İZİN','permits'],['gtip','gtip360'],['gümrük vergisi','calculator'],['yedekleme','system50'],['gbs','gbs_portal'],['antrepo','warehouse']])assert(searchModules(query).some(x=>x.id===id),query)
assert.equal(searchModules('ZZZxx987').length,0)
const decl=readFileSync('src/components/DeclarationModule.tsx','utf8')
for(const [component,stage] of [['DocumentParserPanel','docs'],['Preflight52','review'],['Gbs64','approval'],['Operations63','expert'],['DeclarationReviewPanel','lines']]){
 const idx=decl.indexOf('<'+component);assert(idx>0,component)
 const wrapper=decl.lastIndexOf('data-decl-stage=',idx)
 assert(decl.slice(wrapper,idx).includes('data-decl-stage="'+stage+'"'),component)
}
assert(decl.indexOf('id="approval"')<decl.indexOf('<Gbs64'))
for(const stage of ['docs','header','lines','review','approval','expert'])assert(decl.includes('data-decl-stage="'+stage+'"'))
assert(decl.includes('if(routeRequest)jump(routeRequest.id)'))
console.log('V65 OK · 64 modül, Türkçe arama, 6 beyan adımı ve GBS onay sırası')
