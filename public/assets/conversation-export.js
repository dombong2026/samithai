/* Samith AI: portable, text-only conversation export; no account or device identifiers. */
(function(root){
    'use strict';
    const formats=Object.freeze({
        txt:Object.freeze({extension:'txt',mime:'text/plain;charset=utf-8',label:'Plain text'}),
        md:Object.freeze({extension:'md',mime:'text/markdown;charset=utf-8',label:'Markdown'}),
        json:Object.freeze({extension:'json',mime:'application/json;charset=utf-8',label:'JSON'})
    });
    // Fence literal content rather than making arbitrary model HTML, links, or
    // Markdown executable/renderable. One more backtick than any run in text.
    function literal(text){
        const size=(text.match(/`+/g)||[]).reduce((max,run)=>Math.max(max,run.length+1),3);
        const fence='`'.repeat(size);
        return fence+'text\n'+text+'\n'+fence;
    }
    function serialize(chat,format='txt',labels={user:'You',assistant:'Samith AI'}){
        if(typeof format!=='string'||!Object.hasOwn(formats,format)||typeof chat?.title!=='string'||[...chat.title].length>100||!Array.isArray(chat.messages)||chat.messages.length>80||
            chat.messages.length%2||chat.messages.some((m,i)=>m?.role!==(i%2?'assistant':'user')||typeof m.content!=='string'||[...m.content].length>4000))throw Error('Invalid conversation export');
        const messages=chat.messages.map(({role,content})=>({role,content}));
        let content;
        if(format==='json')content=JSON.stringify({format:'samith-ai-conversation',schema:1,title:chat.title,messages},null,2)+'\n';
        else if(format==='md')content=['# Samith AI conversation',literal(chat.title),...messages.map(m=>'## '+(m.role==='user'?'You':'Samith AI')+'\n\n'+literal(m.content))].join('\n\n')+'\n';
        else content=[chat.title||'Samith AI',...messages.map(m=>(m.role==='user'?labels.user:labels.assistant)+'\n'+m.content)].join('\n\n');
        return {content,filename:'samith-ai-conversation.'+formats[format].extension,mime:formats[format].mime,label:formats[format].label,extension:formats[format].extension};
    }
    // Native callers already have a bounded local state snapshot. Web calls
    // the owner-scoped endpoint instead; it does not download all history.
    function searchLocal(chats,query){
        if(!Array.isArray(chats)||chats.length>100||typeof query!=='string'||!query.trim()||
           [...query].length>100||/[\x00-\x1f\x7f]/.test(query))throw Error('Invalid search');
        const needle=query.trim().toLowerCase();
        return chats.filter(chat=>chat.title.toLowerCase().includes(needle)||
            chat.messages.some(m=>m.content.toLowerCase().includes(needle)))
            .map(({id,title})=>({id,title}));
    }
    const api=Object.freeze({serialize,searchLocal});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.SamithConversationExport=api;
})(globalThis);
