export function cleanAmount(value){
 let s=String(value??"").replace(/[\s\u00a0\u202f]/g,"").replace(/\u2212/g,"-").replace(/[^\d.,+-]/g,"");
 const sign=/^[+-]/.test(s)?s[0]:"";return sign+s.replace(/[+-]/g,"").slice(0,100);
}
export function parseAmount(value,locale="ru"){
 if(typeof value==="number")return Number.isFinite(value)?value:0;
 let s=cleanAmount(value);if(!s||s==="-"||s==="+")return 0;
 const negative=s[0]==="-";s=s.replace(/^[+-]/,"");if(!/\d/.test(s))return 0;
 const dot=s.lastIndexOf("."),comma=s.lastIndexOf(",");let dec=-1;
 if(dot>=0&&comma>=0)dec=Math.max(dot,comma);
 else if(dot>=0||comma>=0){
  const sep=dot>=0?".":",",parts=s.split(sep),tail=parts.at(-1);
  const groups=parts.length>1&&parts[0].length>=1&&parts[0].length<=3&&parts[0]!=="0"&&parts.slice(1).every(x=>x.length===3);
  if(!groups||((sep===",")===(locale==="ru")&&parts.length===2))dec=s.lastIndexOf(sep);
 }
 const raw=dec<0?s.replace(/[.,]/g,""):s.slice(0,dec).replace(/[.,]/g,"")+"."+s.slice(dec+1).replace(/[.,]/g,"");
 const n=Number(raw);return Number.isFinite(n)?(negative?-n:n):0;
}
export function formatSource(n,locale="ru"){
 return Number.isFinite(n)?new Intl.NumberFormat(locale==="ru"?"ru-RU":"en-US",{useGrouping:true,maximumFractionDigits:15}).format(n):"0";
}
