// Maintain the existing v1 save schema while discarding malformed or unknown
// achievement data. Old saves without dates remain valid.
export function emptyArchive(){return {found:[],routes:[],runs:0,last:'',details:{}};}
export function sanitizeArchive(value,names){
 const out=emptyArchive();
 if(!value||typeof value!=='object'||Array.isArray(value))return out;
 out.found=[...new Set((Array.isArray(value.found)?value.found:[]).filter(id=>typeof id==='string'&&Object.hasOwn(names,id)))];
 out.routes=[...new Set((Array.isArray(value.routes)?value.routes:[]).filter(route=>typeof route==='string'&&/^[01]{4}$/.test(route)))];
 out.runs=Number.isSafeInteger(value.runs)&&value.runs>=0?value.runs:0;
 out.last=out.routes.includes(value.last)?value.last:'';
 if(value.details&&typeof value.details==='object'&&!Array.isArray(value.details)){
  for(const id of out.found){
   if(!Object.hasOwn(value.details,id))continue;
   const detail=value.details[id];if(!detail||typeof detail!=='object'||Array.isArray(detail))continue;
   const entry={};
   if(typeof detail.date==='string'&&Number.isFinite(Date.parse(detail.date)))entry.date=detail.date;
   if(Number.isSafeInteger(detail.journey)&&detail.journey>0)entry.journey=detail.journey;
   if(Object.keys(entry).length)out.details[id]=entry;
  }
 }
 return out;
}
