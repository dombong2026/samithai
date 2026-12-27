'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('samithLocal',Object.freeze({
    state:()=>ipcRenderer.invoke('samith:state'),
    newChat:()=>ipcRenderer.invoke('samith:new-chat'),
    selectChat:id=>ipcRenderer.invoke('samith:select-chat',id),
    renameChat:(id,title)=>ipcRenderer.invoke('samith:rename-chat',id,title),
    deleteChat:id=>ipcRenderer.invoke('samith:delete-chat',id),
    models:()=>ipcRenderer.invoke('samith:models'),
    send:(id,model,prompt)=>ipcRenderer.invoke('samith:send',id,model,prompt),
    system:()=>ipcRenderer.invoke('samith:system'),
}));
