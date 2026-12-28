'use strict';
const MAX_CANDIDATES=12,MAX_DIMENSIONS=4096;
const bad=()=>{throw Object.assign(new Error('Invalid embeddings'),{code:'unavailable'})};
function inputs(query,sources){
 if(typeof query!=='string'||!query.trim()||[...query].length>100||/[\x00-\x1f\x7f]|[\uD800-\uDFFF]/u.test(query)||!Array.isArray(sources)||sources.length<1||sources.length>MAX_CANDIDATES)bad();
 return [query,...sources.map(({title,body})=>{
  if(typeof title!=='string'||!title.trim()||[...title].length>100||/[\x00-\x1f\x7f]|[\uD800-\uDFFF]/u.test(title)||typeof body!=='string'||!body.trim()||[...body].length>2500||body.split('\n').length>80||Buffer.byteLength(body)>12000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]|[\uD800-\uDFFF]/u.test(body))bad();
  return title+'\n'+body;
 })];
}
function order(vectors,count){
 if(!Number.isInteger(count)||count<1||count>MAX_CANDIDATES||!Array.isArray(vectors)||vectors.length!==count+1||!Array.isArray(vectors[0]))bad();
 const n=vectors[0].length;if(n<2||n>MAX_DIMENSIONS)bad();
 const norms=vectors.map(v=>{
  if(!Array.isArray(v)||v.length!==n)bad();
  let sum=0;for(const x of v){if(typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>1000000)bad();sum+=x*x}
  if(!Number.isFinite(sum)||sum<=1e-24)bad();return Math.sqrt(sum);
 });
 return vectors.slice(1).map((v,i)=>({index:i,score:vectors[0].reduce((dot,x,j)=>dot+(x/norms[0])*(v[j]/norms[i+1]),0)})).sort((a,b)=>b.score-a.score||a.index-b.index).map(s=>s.index);
}
module.exports={MAX_CANDIDATES,inputs,order};
