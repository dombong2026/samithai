'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const listen=(channel,callback)=>{
    if(typeof callback!=='function')return ()=>{};
    const handler=(_event,payload)=>callback(payload);
    ipcRenderer.on(channel,handler);
    return ()=>ipcRenderer.removeListener(channel,handler);
};
contextBridge.exposeInMainWorld('samithLocal',Object.freeze({
    state:()=>ipcRenderer.invoke('samith:state'),
    knowledgeList:query=>ipcRenderer.invoke('samith:knowledge-list',query),
    knowledgeShow:id=>ipcRenderer.invoke('samith:knowledge-show',id),
    knowledgeExport:(picks,format,question)=>ipcRenderer.invoke('samith:knowledge-export',picks,format,question),
    knowledgeSelection:picks=>ipcRenderer.invoke('samith:knowledge-selection',picks),
    knowledgeSemantic:query=>ipcRenderer.invoke('samith:knowledge-semantic',query),
    knowledgeIndexState:()=>ipcRenderer.invoke('samith:knowledge-index-state'),
    knowledgeIndexBuild:(id,revision)=>ipcRenderer.invoke('samith:knowledge-index-build',id,revision),
    knowledgeIndexRemove:(id,revision)=>ipcRenderer.invoke('samith:knowledge-index-remove',id,revision),
    knowledgeIndexSearch:query=>ipcRenderer.invoke('samith:knowledge-index-search',query),
    knowledgeCreate:(title,body)=>ipcRenderer.invoke('samith:knowledge-create',title,body),
    knowledgeUpdate:(id,revision,title,body)=>ipcRenderer.invoke('samith:knowledge-update',id,revision,title,body),
    knowledgeDelete:(id,revision)=>ipcRenderer.invoke('samith:knowledge-delete',id,revision),
    newChat:()=>ipcRenderer.invoke('samith:new-chat'),
    selectChat:id=>ipcRenderer.invoke('samith:select-chat',id),
    renameChat:(id,title)=>ipcRenderer.invoke('samith:rename-chat',id,title),
    deleteChat:id=>ipcRenderer.invoke('samith:delete-chat',id),
    models:()=>ipcRenderer.invoke('samith:models'),
    send:(id,model,prompt,task)=>ipcRenderer.invoke('samith:send',id,model,prompt,task),
    copyMessage:(id,index)=>ipcRenderer.invoke('samith:copy-message',id,index),
    exportChat:(id,format)=>ipcRenderer.invoke('samith:export-chat',id,format),
    catalog:()=>ipcRenderer.invoke('samith:catalog'),
    pull:model=>ipcRenderer.invoke('samith:pull',model),
    cancel:kind=>ipcRenderer.invoke('samith:cancel',kind),
    openInstaller:()=>ipcRenderer.invoke('samith:installer'),
    onChatProgress:callback=>listen('samith:chat-progress',callback),
    onPullProgress:callback=>listen('samith:pull-progress',callback),
    system:()=>ipcRenderer.invoke('samith:system'),
}));
