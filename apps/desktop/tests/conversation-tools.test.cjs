'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {serialize,searchLocal}=require('../runtime/renderer/conversation-export.js');
const chat={id:'private-id',title:'Test title <img src="evil">',user_id:42,updatedAt:'2026-12-28',messages:[
 {role:'user',content:'hello 100%_match',other:'do not export'},
 {role:'assistant',content:'សួស្តី ខ្មែរ\n````\n<script>not rendered</script>'}
]};
test('portable export is exact and omits all internal identifiers',()=>{
 const text=serialize(chat,'txt');assert.equal(text.filename,'samith-ai-conversation.txt');
 assert.equal(text.content,[chat.title,'You\n'+chat.messages[0].content,'Samith AI\n'+chat.messages[1].content].join('\n\n'));
 const json=serialize(chat,'json');assert.equal(json.filename,'samith-ai-conversation.json');
 assert.deepEqual(JSON.parse(json.content),{format:'samith-ai-conversation',schema:1,title:chat.title,messages:chat.messages.map(({role,content})=>({role,content}))});
 assert.ok(!json.content.includes('private-id'));assert.ok(!json.content.includes('user_id'));assert.ok(!json.content.includes('do not export'));
 const md=serialize(chat,'md');assert.equal(md.filename,'samith-ai-conversation.md');assert.ok(md.content.includes('`````text\n'+chat.messages[1].content+'\n`````'));
 assert.ok(md.content.includes('```text\n'+chat.title+'\n```'));
 for(const format of ['exe','../json','__proto__','constructor',{},['txt'],null])assert.throws(()=>serialize(chat,format));
 assert.throws(()=>serialize({...chat,messages:[chat.messages[0]]},'json'));
});
test('literal local search finds title, prompt and Khmer reply without exposing message contents',()=>{
 const another={id:'other',title:'second',messages:[]};
 const chats=[chat,another];
 assert.deepEqual(searchLocal(chats,' TITLE '),[{id:chat.id,title:chat.title}]);
 assert.deepEqual(searchLocal(chats,'100%_MATCH'),[{id:chat.id,title:chat.title}]);
 assert.deepEqual(searchLocal(chats,'ខ្មែរ'),[{id:chat.id,title:chat.title}]);
 assert.deepEqual(searchLocal(chats,'100xxmatch'),[]);
 assert.deepEqual(searchLocal(chats,'[.*]'),[]);
 for(const query of ['', ' ', null,[], 'a\nb', 'x'.repeat(101)])assert.throws(()=>searchLocal(chats,query));
 assert.deepEqual(searchLocal([], 'test'),[]);
});
test('web and desktop independently bundle the same reviewed serializer',()=>{
 assert.equal(fs.readFileSync(require('node:path').resolve(__dirname,'../../../public/assets/conversation-export.js'),'utf8'),
  fs.readFileSync(require.resolve('../runtime/renderer/conversation-export.js'),'utf8'));
});

const {compileDocument,checkedReply}=require('../runtime/document-prompt.cjs');
const {reportAt,latestReport}=require('../runtime/renderer/conversation-export.js');
test('research report exports exact reviewed source, reply and unique syntax/range checks',()=>{
 const source='First <img src=x>\n\nអត្ថបទ ````\n--- END NUMBERED SOURCE ---';
 const prompt=compileDocument(source,'report','km');
 const reply=checkedReply(source,'Findings [L3] [L1] [L3] [L2] [L7] [L01] [L1-L3].','km');
 const item={...chat,messages:[...chat.messages,{role:'user',content:prompt},{role:'assistant',content:reply}]};
 assert.deepEqual(reportAt(item.messages,3),{language:'km',source:source.split('\n').map((text,i)=>({line:i+1,text})),reply,references:{status:'invalid',valid:[1,3],invalid:['[L2]','[L7]','[L01]','[L1-L3]']}});
 const json=serialize(item,'report-json');
 const parsed=JSON.parse(json.content);
 assert.equal(parsed.format,'samith-ai-research-report');assert.equal(parsed.reply,reply);
 assert.equal(parsed.source.map(x=>x.text).join('\n'),source);
 assert.equal(json.filename,'samith-ai-research-report.json');
 assert.ok(!json.content.includes('private-id'));assert.ok(!json.content.includes('hello 100%_match'));
 const md=serialize(item,'report-md');
 assert.equal(md.filename,'samith-ai-research-report.md');assert.ok(md.content.includes('`````text\nL1: First <img src=x>'));
 assert.ok(md.content.includes('Line-reference syntax and range only'));
 assert.equal(latestReport([...item.messages,...chat.messages]).reply,reply);
 for(const messages of [chat.messages,[{role:'user',content:prompt}], [{role:'user',content:prompt.replace('L3:','L8:')},{role:'assistant',content:reply}], [{role:'assistant',content:prompt},{role:'user',content:reply}]]){
   assert.equal(latestReport(messages),null);assert.throws(()=>serialize({...chat,messages},'report-json'));
 }
});
test('research reports retain document limits and honest missing references in both languages',()=>{
 const max=Array(80).fill('ខ'.repeat(30)).join('\n');
 for(const lang of ['en','km']){
  const user={role:'user',content:compileDocument(max,'report',lang)};
  assert.ok([...user.content].length<=4000);
  for(const [content,status] of [['Finding [L80]','valid'],['Finding','missing'],['Finding [L81]','invalid']]){
   assert.equal(latestReport([user,{role:'assistant',content:checkedReply(max,content,lang)}]).references.status,status);
  }
 }
 assert.throws(()=>compileDocument('x','report','en','Question'));
 assert.throws(()=>compileDocument('x'.repeat(2501),'report','en'));
});
