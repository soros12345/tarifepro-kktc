import {parseReviewNumber,reviewTable} from './declarationReview';
import {levyKeys,readEdition,type Edition,type EditionRow} from './tariffEdition';
export const chapterColumns=['gtip','esya','rejim',...levyKeys,'istisna'];
export function importTariffChapter(table:unknown[][],chapter:string,metadata:Pick<Edition,'name'|'source'|'from'|'until'>,before?:Edition){
  if(!/^\d{2}$/.test(chapter))throw new Error('İki haneli fasıl kodu gerekli.');
  const rows=reviewTable(table,['gtip','esya','rejim']);
  if(!rows.length||rows.length>15000)throw new Error('1–15.000 fasıl satırı gerekli.');
  const existing=new Map(before?.rows.map(row=>[row.code+'|'+row.regime,row]));
  const chapterRows=rows.map(({index,text,cell})=>{
    const raw=text('gtip');
    const code=typeof cell('gtip')==='number'&&/^\d{11}$/.test(raw)?'0'+raw:raw.replaceAll('.','');
    if(!/^\d{12}$/.test(code)||!code.startsWith(chapter))throw new Error('Satır '+index+' · GTİP seçilen fasılda olmalı.');
    const rates=Object.fromEntries(levyKeys.flatMap(tax=>{
      if(!text(tax))return [];
      const rate=parseReviewNumber(cell(tax));
      if(rate===undefined||rate<0||rate>10000)throw new Error('Satır '+index+' · '+tax.toUpperCase()+' oranı geçersiz.');
      return [[tax,rate]];
    }));
    const regime=text('rejim') as EditionRow['regime'];
    const previous=existing.get(code+'|'+regime);
    return {code,description:text('esya'),regime,rates,exceptions:text('istisna'),
      fundRules:previous?.fundRules,rules:previous?.rules??[],notes:previous?.notes??[],keywords:previous?.keywords??[]};
  });
  return readEdition({...metadata,rows:[...(before?.rows.filter(row=>!row.code.startsWith(chapter))??[]),...chapterRows]});
}
