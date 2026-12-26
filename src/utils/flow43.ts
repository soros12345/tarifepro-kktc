import type {DeclarationLineItem as Line} from '../types/tariff'
export function flow43(lines:Line[],origin:string,date:string,missing:number,unknown:number,checked:boolean,blocks:number,approved:boolean){
 const code=lines.filter(l=>!l.gtip||l.confirmedGtip!==l.gtip||l.decision?.code!==l.gtip)
 const country=lines.filter(l=>!(l.originCountryOverride||origin)?.trim())
 const tasks=lines.flatMap(l=>l.permitTasks||[]).filter(t=>t.state!=='verified'||!!(date&&t.validUntil&&t.validUntil<date))
 const next=missing||unknown?'docs':!lines.length?'read':code.length?'code':country.length?'origin':tasks.length?'permit':approved?'gbs':!checked?'draft':blocks?'audit':'approval'
 return {next,code,country,tasks}
}
