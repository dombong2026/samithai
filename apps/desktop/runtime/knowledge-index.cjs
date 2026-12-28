'use strict';
const semantic=require('./semantic-rank.cjs');
const ALGORITHM=1,MAX_CHUNKS=4,MAX_DIMENSIONS=1024;
const bad=()=>{throw Object.assign(new Error('Invalid knowledge index'),{code:'unavailable'})};
const digest=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
function chunks(source){
 const input=semantic.inputs('index',[source])[1];
 const chars=[...input.slice(source.title.length+1)],out=[];
 for(let i=0;i<chars.length;i+=720){
  out.push(source.title+'\n'+chars.slice(i,i+800).join(''));
  if(i+800>=chars.length)break;
 }
 if(out.length<1||out.length>MAX_CHUNKS)bad();
 return out;
}
function validate(vectors,count){
 if(!Number.isInteger(count)||count<1||count>MAX_CHUNKS||!Array.isArray(vectors)||vectors.length!==count||!Array.isArray(vectors[0])||vectors[0].length>MAX_DIMENSIONS)bad();
 semantic.order([vectors[0],...vectors],count);return vectors;
}
function rank(query,entries){
 validate([query],1);
 if(!Array.isArray(entries)||entries.length>50)bad();
 const norm=v=>Math.sqrt(v.reduce((sum,x)=>sum+x*x,0)),qn=norm(query);
 return entries.map((entry,index)=>{
  const vs=validate(entry.vectors,entry.vectors.length);
  let score=-2,part=0;
  for(let j=0;j<vs.length;j++){
   const v=vs[j];if(v.length!==query.length)bad();
   const vn=norm(v),sim=v.reduce((dot,x,k)=>dot+(x/vn)*(query[k]/qn),0);
   if(sim>score){score=sim;part=j+1;}
  }
  return {index,part,parts:vs.length,score};
 }).sort((a,b)=>b.score-a.score||a.index-b.index).map(({score,...r})=>r);
}
module.exports={ALGORITHM,MAX_CHUNKS,MAX_DIMENSIONS,digest,chunks,validate,rank};
