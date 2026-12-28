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
