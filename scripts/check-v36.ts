import assert from 'node:assert/strict'
import {differences,decisionState} from '../src/utils/review36'
import type {EditionRow} from '../src/utils/tariffEdition'
const d={status:'Kontrol edildi',date:'2026-01-01',until:'2026-12-25'}
assert.equal(decisionState(d,d.until),d.status)
assert.equal(decisionState(d,'2026-12-26'),'Süresi doldu')
assert.equal(decisionState(d,'2025-12-26'),'İleri tarihli')
assert.equal(decisionState({...d,status:'İptal'},d.date),'İptal')
const list=differences({rates:{gv:0,kdv:1}} as EditionRow,{gv:0,kdv:2})
assert.equal(list.length,6)
assert(list.some(x=>x.includes('KDV')&&x.includes('%2')))
console.log('V36 OK')
