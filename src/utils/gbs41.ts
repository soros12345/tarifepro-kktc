import type {DeclarationHeaderData as H,DeclarationLineItem as L} from '../types/tariff'
import {mapUnitToGbsCode,mapDeclarationTransportToGbsCode} from '../data/gbsCodes'
export function fields41(h:H,lines:L[]){
 const rows:{group:string,key:string,label:string,value:string}[]=[]
 function add(group:string,obj:Record<string,[string,unknown]>){
 for(const [key,[label,v]] of Object.entries(obj))rows.push({group,key,label,value:typeof v==='number'&&!Number.isFinite(v)?'':String(v??'').trim()})
 }
 add('Başlık',{customsOffice:['Gümrük',h.portOfEntry],exporterName:['İhracatçı',h.exporterName],exporterCountry:['İhracatçı ülkesi',h.exporterCountry],importerTaxNo:['Vergi no',h.importerTaxNo],importerName:['İthalatçı',h.importerName],transportMode:['Taşıma kodu',h.transportMode&&mapDeclarationTransportToGbsCode(h.transportMode)],transportDocNo:['Taşıma belgesi',h.transportDocNo],invoiceNumber:['Fatura',h.invoiceNumber],invoiceDate:['Fatura tarihi',h.invoiceDate],deliveryTerms:['Teslim',h.incoterm],currency:['Döviz',h.currency],exchangeRate:['Kur',h.currency==='TRY'?1:h.exchangeRate]})
 for(const l of [...lines].sort((a,b)=>a.lineNo-b.lineNo)){
 const code=l.gtip.replace(/[. ]/g,'')
 add('Kalem '+l.lineNo,{commercialDescription:['31 · Eşya',l.rawDescription||l.matchedDescription],itemNumber:['32 · Sıra',l.lineNo],gtip:['33 · GTİP',/^\d{12}$/.test(code)?code:''],originCountry:['34 · Menşe',l.originCountryOverride||h.originCountry],grossWeightKg:['35 · Brüt kg',l.grossWeightKg],netWeightKg:['38 · Net kg',l.netWeightKg],salesQuantity:['41 · Miktar',l.quantity],supplementaryUnitCode:['41 · Birim',mapUnitToGbsCode(l.unit)],invoiceAmount:['42 · FOB',l.totalFob],freightAmount:['Navlun',l.allocatedFreight],insuranceAmount:['Sigorta',l.allocatedInsurance],totalTaxesTry:['47 · Vergi TL',l.calcResult.totalTaxesTry]})
 }
 return rows
}
export function sheet41(rows:ReturnType<typeof fields41>,excel:boolean){
 const table=[['Grup','Alan','Etiket','Değer'],...rows.map(r=>[r.group,r.key,r.label,r.value])]
 if(!excel)return table.map(row=>row.map(v=>'"'+(/^[\s]*[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"').join(';')).join('\r\n')
 return '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="GBS"><Table>'+table.map(row=>'<Row>'+row.map(v=>'<Cell><Data ss:Type="String">'+v.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</Data></Cell>').join('')+'</Row>').join('')+'</Table></Worksheet></Workbook>'
}
