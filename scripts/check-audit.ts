import assert from 'node:assert/strict'
import {buildDeclarationLine,createInitialDeclarationHeader,recalculateDeclaration,scaleLineWeightsToTarget,buildConsistencyReport} from '../src/utils/declarationEngine'
const header=createInitialDeclarationHeader()
const l=buildDeclarationLine({id:'a',lineNo:1,unit:'kg',items:[],rawDescription:'Test',header,hsFromInvoice:'',suggestedGtip:'',grossWeightKg:.25,netWeightKg:.125,quantity:.125,packageCount:1,totalFob:25})
const {totals}=recalculateDeclaration(header,[l,l])
assert.equal(totals.totalNetWeightKg,.25)
assert.equal(totals.totalQuantity,.25)
assert.equal(scaleLineWeightsToTarget([l,l,l,l],.002).reduce((s,l)=>s+l.grossWeightKg,0),.002)
const checks=buildConsistencyReport({...header,docSourceMetrics:{packingGrossWeightKg:.25,blGrossWeightKg:.125}},[l],totals)
assert.equal(checks.rows[0].status,'kritik')
console.log('Gram hassasiyeti, dağıtım ve ağırlık uyuşmazlığı geçti')
