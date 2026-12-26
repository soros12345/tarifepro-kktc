import assert from 'node:assert/strict'
import {within42,expiry42} from '../src/utils/permit42'
assert(within42('0201 – 0207 · 0401 – 0409','0205.00.00.00.00'))
assert(!within42('0201 – 0207','02080000'))
assert(within42('Fasıl 49 · 61–64','620000'))
assert(!within42('8543.40','854341'))
assert(within42('8543.40','85434000'))
assert.equal(expiry42('2026-12-24','2026-12-25'),'Süresi doldu')
assert.equal(expiry42('2026-12-25','2026-12-25'),'Son gün')
assert.equal(expiry42('2027-01-24','2026-12-25'),'30 gün kaldı')
console.log('V42 OK')
