(() => {
    'use strict';
    const app = document.querySelector('[data-ai-workspace]');
    if (!app) return;
    const root = document.documentElement, copy = app.dataset;
    const MAX_REPLY_CHARS = 24576, MAX_PROMPT_CHARS = 4000;
    const byId = id => document.getElementById(id);
    const theme = byId('ai-theme'), shell = document.querySelector('[data-shell]'), menu = byId('ai-menu');
    const mobile = matchMedia('(max-width: 767px)');
    const model = byId('ai-model'), refresh = byId('ai-refresh'), status = byId('ai-model-status');
    const form = byId('ai-form'), prompt = byId('ai-prompt'), send = byId('ai-send'), fresh = byId('ai-new-chat'), stop = byId('ai-stop');
    const welcome = byId('ai-welcome'), log = byId('ai-messages'), chatStatus = byId('ai-chat-status');
    const transcript = byId('ai-transcript'), jumpLatest = byId('ai-jump-latest');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let followTail = true, followFrame = 0, lastUserScroll = -Infinity;
    const distanceFromLatest = () => Math.max(0, transcript.scrollHeight - transcript.clientHeight - transcript.scrollTop);
    const updateJump = () => { jumpLatest.hidden = log.hidden || distanceFromLatest() < 80; };
    function followLatest(force = false) {
        if (force) { followTail = true; lastUserScroll = -Infinity; }
        if (followFrame) cancelAnimationFrame(followFrame);
        followFrame = requestAnimationFrame(() => {
            followFrame = 0;
            if (followTail || force) transcript.scrollTop = transcript.scrollHeight;
            updateJump();
        });
    }
    // Layout/font changes can emit scroll events during a growing reply.
    // Only actual navigation input may disengage auto-follow.
    const noteNavigation = (up = false) => {
        lastUserScroll = performance.now();
        if (up) {
            followTail = false;
            if (followFrame) { cancelAnimationFrame(followFrame); followFrame = 0; }
        }
    };
    transcript.addEventListener('wheel', event => noteNavigation(event.deltaY < 0), { passive: true });
    transcript.addEventListener('pointerdown', () => noteNavigation(), { passive: true });
    transcript.addEventListener('pointermove', event => { if (event.buttons) noteNavigation(); }, { passive: true });
    let touchY = 0;
    transcript.addEventListener('touchstart', event => { touchY = event.touches[0]?.clientY ?? 0; noteNavigation(); }, { passive: true });
    transcript.addEventListener('touchmove', event => {
        const y = event.touches[0]?.clientY ?? touchY;
        noteNavigation(y > touchY); touchY = y;
    }, { passive: true });
    transcript.addEventListener('keydown', event => {
        if (event.target !== transcript) return;
        if (['ArrowUp','PageUp','Home','ArrowDown','PageDown','End',' '].includes(event.key)) {
            noteNavigation(['ArrowUp','PageUp','Home'].includes(event.key) || (event.key === ' ' && event.shiftKey));
        }
    });
    transcript.addEventListener('scroll', () => {
        if (distanceFromLatest() < 80) followTail = true;
        else if (performance.now() - lastUserScroll < 1200) followTail = false;
        updateJump();
    }, { passive: true });
    jumpLatest.addEventListener('click', () => {
        followTail = true;
        lastUserScroll = -Infinity;
        transcript.scrollTo({ top: transcript.scrollHeight, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
    if (typeof ResizeObserver === 'function') {
        const observer = new ResizeObserver(() => followLatest());
        observer.observe(transcript);
        observer.observe(log);
    }
    document.fonts?.ready.then(() => followLatest());
    const toolMenu=byId('ai-tool-menu'),profileMenu=byId('ai-profile-menu'),conversationMenu=byId('ai-conversation-bar');
    const menus=[toolMenu,profileMenu,conversationMenu];
    for(const dropdown of menus) dropdown.addEventListener('toggle',()=>{
        if(dropdown.open) for(const other of menus) if(other!==dropdown)other.open=false;
    });
    document.addEventListener('pointerdown',event=>{
        for(const dropdown of menus)if(dropdown.open&&!dropdown.contains(event.target))dropdown.open=false;
    });
    document.addEventListener('keydown',event=>{
        if(event.key!=='Escape')return;
        const opened=menus.find(dropdown=>dropdown.open);
        if(opened){opened.open=false;opened.querySelector('summary').focus();event.preventDefault();event.stopImmediatePropagation();}
    });
    function sizePrompt() {
        prompt.style.height = 'auto';
        prompt.style.height = Math.min(prompt.scrollHeight, 180) + 'px';
    }
    addEventListener('resize', sizePrompt, { passive: true });
    const history = byId('ai-history-list'), historyStatus = byId('ai-history-status'), search = byId('ai-history-search');
    const historyRefresh = byId('ai-history-refresh'), bar = byId('ai-conversation-bar');
    const rename = byId('ai-rename'), remove = byId('ai-delete'), exportChat = byId('ai-export'), exportFormat=byId('ai-export-format');
    const searchDialog=byId('ai-search-dialog'),searchOpen=byId('ai-search-open'),searchQuery=byId('ai-search-query'),searchSubmit=byId('ai-search-submit'),searchStatus=byId('ai-search-status'),searchResults=byId('ai-search-results');
    let searchPending=false,searchVersion=0;
    let approvedModels=[],providers=[],preferredModel="@auto";
    const providerChoice=()=>model.value.startsWith('@provider:')?model.value.slice(10):null;
    const isPaidChoice=choice=>choice==='auto_mixed'||(choice||'').endsWith('_paid');
    const hasProvider=()=>providerChoice()==='private_server'?providers.some(p=>p.provider==='private_server'&&p.available):providers.some(p=>p.available&&(p.tier!=='paid'||isPaidChoice(providerChoice()))&&(p.provider!=='private_server'||p.automatic_fallback===true));
    const hasEngine=()=>providerChoice()?hasProvider():!!resolvedModel();
    const defaultEngine=()=>providers.some(p=>p.tier==='free')?'@provider:auto':approvedModels.length?'@auto':(providers.some(p=>p.tier==='local'&&p.available)?'@provider:private_server':'');
    const automaticModel=()=>approvedModels.includes(active?.last_model)?active.last_model:(approvedModels[0]??'');
    const resolvedModel=()=>model.value==='@auto'?automaticModel():approvedModels.includes(model.value)?model.value:'';
    const taskMode=byId('ai-task-mode'), taskPrimary=byId('ai-task-primary'), taskSecondary=byId('ai-task-secondary');
    const taskLabels=JSON.parse(copy.taskLabels);
    const taskFields=byId('ai-task-options'), taskHint=byId('ai-task-hint');
    const sendLabel=byId('ai-send-label'), assistantPlaceholder=prompt.placeholder, assistantSend=sendLabel.textContent;
    const welcomeTitle=welcome.querySelector('h1'),welcomeIntro=welcome.querySelector('p'),starters=welcome.querySelector('.ai-starters');
    const defaultTitle=welcomeTitle.textContent,defaultIntro=welcomeIntro.textContent;
    const documentPanel=byId('ai-document-panel'),documentFile=byId('ai-document-file'),documentStatus=byId('ai-document-status');
    const documentQuestion=byId('ai-document-question'),questionWrap=byId('ai-document-question-wrap');
    let documentReadId=0,readingDocument=false;
    const docMode=()=>taskMode.value==='document';
    const docText=value=>value.replace(/\r\n?/g,'\n').trim();
    const docValid=value=>{const text=docText(value);return !!text&&[...text].length<=2500&&text.split('\n').length<=80&&!/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(text)&&!/[\uD800-\uDFFF]/u.test(text);};
    function resetDocumentRead(){
        documentReadId++;readingDocument=false;documentFile.value='';documentStatus.textContent='';documentStatus.dataset.error='false';
    }
    const asksQuestion=()=>docMode()&&taskPrimary.value==='ask';
    const questionValid=()=>{const value=documentQuestion.value;return !!value.trim()&&[...value].length<=300&&!/[\x00-\x1F\x7F]/.test(value)&&!/[\uD800-\uDFFF]/u.test(value);};
    const selectedTask=()=>taskMode.value==='assistant'?null:{kind:taskMode.value,primary:taskPrimary.value,secondary:taskSecondary.value,...(asksQuestion()?{question:documentQuestion.value.trim()}:{})};
    const sameLanguages=()=>taskMode.value==='translator'&&taskPrimary.value===taskSecondary.value;
    function renderTask(reset=false){
        const mode=taskMode.value, options=taskLabels[mode];
        document.querySelectorAll('[data-ai-tool]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.aiTool===mode)));
        taskFields.hidden=mode==='assistant';
        // Leaving the document workflow must not send its sensitive draft as another tool.
        if(!documentPanel.hidden&&mode!=='document'){prompt.value='';documentQuestion.value='';}
        documentPanel.hidden=mode!=='document';
        resetDocumentRead();
        welcomeTitle.textContent=mode==='assistant'?defaultTitle:options.label;
        welcomeIntro.textContent=mode==='assistant'?defaultIntro:options.placeholder;
        starters.hidden=mode!=='assistant';
        prompt.maxLength=mode==='assistant'?4000:mode==='document'?5000:3600;
        prompt.placeholder=mode==='assistant'?assistantPlaceholder:options.placeholder;
        sendLabel.textContent=mode==='assistant'?assistantSend:taskLabels.run;
        send.setAttribute('aria-label',sendLabel.textContent);
        send.title=sendLabel.textContent;
        if(mode!=='assistant'){
            const previousPrimary=reset?'':taskPrimary.value, previousSecondary=reset?'':taskSecondary.value;
            byId('ai-task-primary-label').textContent=options.primaryLabel;
            byId('ai-task-secondary-label').textContent=options.secondaryLabel;
            taskPrimary.replaceChildren(...Object.entries(options.primary).map(([v,label])=>new Option(label,v)));
            taskSecondary.replaceChildren(...Object.entries(options.secondary).map(([v,label])=>new Option(label,v)));
            if(Object.hasOwn(options.primary,previousPrimary))taskPrimary.value=previousPrimary;
            if(Object.hasOwn(options.secondary,previousSecondary))taskSecondary.value=previousSecondary;
            else if(mode==='translator')taskSecondary.value='km';
        }
        sync();
    }
    function resetTask(){taskMode.value='assistant';renderTask();}
    const csrf = document.querySelector('meta[name="csrf-token"]').content;
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    let chats = [], active = null, generating = false, checking = false, historyLoading = false, mutating = false;
    let operation = null, cancelling = false;
    const locked = () => generating || mutating;
    const hasDraft=()=>!!prompt.value.trim()||!!documentQuestion.value.trim()||readingDocument;
    const setTheme = value => { root.dataset.theme = value; theme.setAttribute('aria-pressed', String(value === 'dark')); };
    let preferred;
    try { preferred = localStorage.getItem('samith-theme') || localStorage.getItem('samith-ai-v2-theme'); } catch {}
    setTheme(preferred === 'dark' || preferred === 'light' ? preferred : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    theme.addEventListener('click', () => {
        const value = root.dataset.theme === 'dark' ? 'light' : 'dark';
        setTheme(value);
        try { localStorage.setItem('samith-theme', value); localStorage.setItem('samith-ai-v2-theme', value); } catch {}
    });
    const collapse = value => { if(value)profileMenu.open=false; shell.dataset.collapsed = String(value); menu.setAttribute('aria-expanded', String(!value)); };
    collapse(mobile.matches);
    mobile.addEventListener('change', event => collapse(event.matches));
    menu.addEventListener('click', () => collapse(shell.dataset.collapsed !== 'true'));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && mobile.matches && shell.dataset.collapsed !== 'true' && !document.querySelector('dialog[open]')) {
            collapse(true); menu.focus();
        }
    });
    const notice = (element, value, error = false) => {
        element.textContent = value;
        element.dataset.error = String(error);
        if(error&&value)document.dispatchEvent(new CustomEvent('platform:notice',{detail:{message:value,error:true}}));
        if (element === status) element.dataset.ready = String(value === copy.ready && !error);
    };
    const sync = () => {
        const busy = locked();
        sizePrompt();
        const questionMissing=asksQuestion()&&!questionValid();
        questionWrap.hidden=!asksQuestion();
        if(questionWrap.hidden)documentQuestion.value='';
        documentQuestion.disabled=busy;
        const excerpt=docText(prompt.value), labels=taskLabels.document;
        byId('ai-document-review').hidden=!docMode()||(!excerpt&&!readingDocument&&!documentQuestion.value);
        byId('ai-document-count').textContent=[...excerpt].length+'/2500 '+labels.characters+' · '+(excerpt?excerpt.split('\n').length:0)+'/80 '+labels.lines;
        byId('ai-document-clear').disabled=busy;
        const task=selectedTask(), invalidTask=task&&(sameLanguages()||(docMode()?(!!prompt.value.trim()&&!docValid(prompt.value))||questionMissing:[...prompt.value.trim()].length>3600));
        const auto=model.querySelector('option[value="@auto"]');
        if(auto)auto.textContent=copy.autoModel+' · '+automaticModel();
        model.title=providerChoice()?(model.selectedOptions[0]?.textContent??''):resolvedModel();
        const selectedTool=document.querySelector('[data-ai-tool][aria-pressed="true"]');
        const toggle=toolMenu.querySelector('summary');
        toggle.title=selectedTool?.textContent.trim()??'';
        toggle.classList.toggle('ai-tool-selected',taskMode.value!=='assistant');
        send.hidden=generating&&!!operation;
        send.disabled = readingDocument || busy || checking || historyLoading || !hasEngine() || !prompt.value.trim() || !!invalidTask;
        taskMode.disabled=busy;taskPrimary.disabled=busy;taskSecondary.disabled=busy;documentFile.disabled=busy||readingDocument;
        taskHint.textContent=docMode()?(questionMissing?taskLabels.document.questionInvalid:invalidTask?taskLabels.document.invalid:taskLabels.document.help):sameLanguages()?taskLabels.same:invalidTask?taskLabels.invalid:taskLabels.help;
        taskHint.dataset.error=String(!!invalidTask);
        model.disabled = busy || checking || approvedModels.length===0&&providers.length===0;
        refresh.hidden=approvedModels.length>0;
        fresh.disabled = busy || historyLoading; refresh.disabled = busy || checking || historyLoading;
        historyRefresh.disabled = busy || historyLoading || checking; search.disabled = busy;
        prompt.readOnly = busy;
        stop.hidden = !generating || !operation;
        stop.disabled = cancelling;
        for (const button of document.querySelectorAll('[data-ai-tool]')) button.disabled = busy || historyLoading;
        for (const button of history.querySelectorAll('button')) button.disabled = busy || historyLoading || checking;
        searchOpen.disabled=busy||historyLoading||checking;
        byId('knowledge-open').disabled=busy||historyLoading||checking||readingDocument;
        searchSubmit.disabled=searchPending||busy||!searchQuery.value.trim();
        for(const button of log.querySelectorAll('[data-reuse]'))button.disabled=busy||hasDraft()||button.dataset.tooLong==='true';
        for (const button of [rename, remove, exportChat, exportFormat]) button.disabled = busy || historyLoading || checking || !active;
    };
    const headers = {'Accept':'application/json','X-CSRF-TOKEN':csrf};
    const codeFor = code => ({conflict:copy.conflict,limit:copy.limit,cancelled:copy.cancelled,model:copy.modelUnavailable,
        busy:copy.busy,unavailable:copy.unavailable,quality:copy.quality,free_exhausted:copy.freeExhausted,khmer_unavailable:copy.khmerUnavailable})[code] || copy.error;
    const errorFor = statusCode => {
        if (statusCode === 401 || statusCode === 419 || statusCode === 403) return copy.expired;
        if (statusCode === 429) return copy.busy;
        if (statusCode === 422) return copy.invalid;
        if (statusCode === 409) return copy.conflict;
        if (statusCode === 503) return copy.unavailable;
        return copy.error;
    };
    const endpoint = id => {
        if (typeof id !== 'string' || !uuid.test(id)) throw new Error('Invalid conversation');
        return copy.historyUrl + '/' + encodeURIComponent(id);
    };
    async function request(url, method='GET', body) {
        return fetch(url, {method,headers:{...headers,...(body===undefined?{}:{'Content-Type':'application/json'})},
            credentials:'same-origin',cache:'no-store',redirect:'error',...(body===undefined?{}:{body:JSON.stringify(body)})});
    }
    async function json(url,method='GET',body) {
        const response = await request(url,method,body);
        const data = await response.json().catch(()=>null);
        if (!response.ok) {
            const error=new Error(data?.code?codeFor(data.code):errorFor(response.status));
            error.code=data?.code;error.status=response.status;throw error;
        }
        if (!data || typeof data !== 'object') throw new Error(copy.error);
        return data;
    }
    const validSummary = chat => chat && typeof chat.id==='string' && uuid.test(chat.id) &&
        typeof chat.title==='string' && Number.isInteger(chat.revision) && chat.revision>=0;
    const validChat = chat => validSummary(chat) && Array.isArray(chat.messages) && chat.messages.length<=80 &&
        chat.messages.length%2===0 && chat.messages.every((message,i)=>message?.role===(i%2?'assistant':'user') &&
            typeof message.content==='string' && [...message.content].length<=(i%2?MAX_REPLY_CHARS:MAX_PROMPT_CHARS) &&
            (message.truncated===undefined||(i%2===1&&typeof message.truncated==='boolean')));
    const displayTitle = () => {
        bar.hidden = !active;
        if(!active)bar.open=false;
        const title=byId('ai-conversation-title');
        title.textContent=active?.title??copy.newChat;title.title=title.textContent;
    };
    const remember = () => {
        // Only an opaque conversation UUID, not conversation text. Verify against
        // the authenticated list on every reload; never load another account's ID.
        try { if(active) sessionStorage.setItem('samith-ai-v2-active',active.id);
              else sessionStorage.removeItem('samith-ai-v2-active'); } catch {}
        const path = new URL(copy.workspaceUrl, location.origin).pathname.replace(/\/$/, '');
        const suffix = active ? '/c/' + encodeURIComponent(active.id) : '';
        window.history.replaceState(null, '', path + suffix);
        document.querySelectorAll('.ai-languages a[lang]').forEach(link => {
            const locale = link.getAttribute('lang');
            if (/^[a-z]{2}$/.test(locale)) link.href = '/' + locale + suffix;
        });
    };
    // Render a deliberately bounded Markdown subset using only DOM nodes.
    // Original message content remains unchanged for persistence/copy/export.
    function inlineText(target, value, streaming=false) {
        // Code and escaped punctuation take precedence over emphasis.
        const pattern = /(\\[\\*_`#]|\x60[^\x60\n]+\x60|\*\*\*[^*\n]+\*\*\*|\*\*[^*\n]+\*\*|__[^_\n]+__|(?<!\*)\*[^*\n]+\*(?!\*)|(?<![\p{L}\p{N}_])_[^_\n]+_(?![\p{L}\p{N}_]))/gu;
        let from=0;
        for(const match of value.matchAll(pattern)){
            target.append(document.createTextNode(value.slice(from,match.index)));
            const token=match[0];
            if(token.startsWith('\\'))target.append(document.createTextNode(token.slice(1)));
            else{
                const length=token.startsWith('***')?3:token.startsWith('**')||token.startsWith('__')?2:1;
                const el=document.createElement(token.startsWith('\x60')?'code':length>=2?'strong':'em');
                if(length===3){const em=document.createElement('em');em.textContent=token.slice(3,-3);el.append(em);}
                else el.textContent=token.slice(length,-length);target.append(el);
            }
            from=match.index+token.length;
        }
        let tail=value.slice(from);
        // A streaming chunk may stop halfway through a heading/emphasis marker.
        // Only provisionally format an unfinished marker at a word boundary.
        if(streaming){
            const pending=/(^|\s)(\*{1,3}|__|_)([^*_\n]*)(?:[*_])?$/.exec(tail);
            if(pending){
                target.append(document.createTextNode(tail.slice(0,pending.index)+pending[1]));
                const el=document.createElement(pending[2].length>=2?'strong':'em');
                el.textContent=pending[3];target.append(el);return;
            }
        }
        target.append(document.createTextNode(tail));
    }
    function appendMessageBody(article,value,formatted,streaming=false){
        const paragraph=text=>{
            const node=document.createElement('p');node.className='ai-message-text';
            if(formatted)inlineText(node,text,streaming);else node.textContent=text;
            article.append(node);
        };
        if(!formatted){paragraph(value);return;}
        const lines=value.replace(/\r\n?/g,'\n').split('\n');
        let buffer=[],index=0;
        const flush=()=>{if(buffer.length){paragraph(buffer.join('\n'));buffer=[];}};
        const marker=line=>/^(\s*)(?:(\d{1,3})[.)]|([-*+]))\s+(.+)$/.exec(line);
        // Nested lists use explicit indentation and bounded recursion.
        function listBlock(indent){
            const first=marker(lines[index]),ordered=!!first[2],list=document.createElement(ordered?'ol':'ul');
            if(ordered)list.start=Number(first[2]);
            while(index<lines.length){
                const item=marker(lines[index]);
                if(!item||item[1].length!==indent||!!item[2]!==ordered)break;
                const li=document.createElement('li');if(ordered)li.value=Number(item[2]);
                inlineText(li,item[4],streaming&&index===lines.length-1);list.append(li);index++;
                while(index<lines.length){
                    const child=marker(lines[index]);
                    if(!child||child[1].length<=indent||child[1].length>32)break;
                    li.append(listBlock(child[1].length));
                }
            }
            return list;
        }
        const cells=line=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(cell=>cell.trim().replace(/\\\|/g,'|'));
        const tableRule=line=>line?.includes('|')&&cells(line).length>=2&&cells(line).every(cell=>/^:?-{3,}:?$/.test(cell));
        while(index<lines.length){
            const line=lines[index];
            if(/^\s*\x60{3}/.test(line)){
                flush();const codeLines=[];index++;
                while(index<lines.length&&!/^\s*\x60{3}\s*$/.test(lines[index]))codeLines.push(lines[index++]);
                if(index<lines.length)index++;
                const pre=document.createElement('pre'),code=document.createElement('code');
                code.textContent=codeLines.join('\n');pre.append(code);article.append(pre);continue;
            }
            if(!line.trim()){flush();index++;continue;}
            const heading=/^\s*(#{1,6})\s+(.+?)\s*$/.exec(line);
            if(heading){flush();const node=document.createElement('h'+Math.min(6,heading[1].length+1));inlineText(node,heading[2].replace(/\s+#+$/,''),streaming&&index===lines.length-1);article.append(node);index++;continue;}
            if(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)){flush();article.append(document.createElement('hr'));index++;continue;}
            if(/^\s*>\s?/.test(line)){
                flush();const quote=document.createElement('blockquote'),parts=[];
                while(index<lines.length&&/^\s*>\s?/.test(lines[index]))parts.push(lines[index++].replace(/^\s*>\s?/,''));
                inlineText(quote,parts.join('\n'),streaming);article.append(quote);continue;
            }
            if(line.includes('|')&&tableRule(lines[index+1])&&cells(line).length===cells(lines[index+1]).length){
                flush();const wrap=document.createElement('div'),table=document.createElement('table'),head=document.createElement('thead'),body=document.createElement('tbody');
                wrap.className='ai-message-table';wrap.tabIndex=0;wrap.append(table);table.append(head,body);
                const headers=cells(line),width=headers.length;
                const row=(target,values,tag)=>{
                    const tr=document.createElement('tr');
                    for(const value of values){const cell=document.createElement(tag);if(tag==='th')cell.scope='col';inlineText(cell,value,streaming);tr.append(cell);}
                    target.append(tr);
                };
                row(head,headers,'th');index+=2;
                while(index<lines.length&&lines[index].includes('|')&&cells(lines[index]).length===width)row(body,cells(lines[index++]),'td');
                article.append(wrap);continue;
            }
            const item=marker(line);
            if(item){flush();article.append(listBlock(item[1].length));continue;}
            buffer.push(line);index++;
        }
        flush();
    }
    function iconAction(button,label,template){
        button.setAttribute('aria-label',label);button.title=label;
        button.replaceChildren(byId(template).content.cloneNode(true));
    }
    function render(list, pending = false, forceLatest = false) {
        const previousTop = transcript.scrollTop;
        if (forceLatest) followTail = true;
        globalThis.SamithConversationExport.updateReportFormats(exportFormat,active?.messages??[]);
        welcome.hidden = list.length > 0;
        log.hidden = list.length === 0;
        log.replaceChildren();
        for (const [index,message] of list.entries()) {
            const article = document.createElement('article');
            article.className = 'ai-message'; article.dataset.role = message.role;
            const label = document.createElement('strong');
            label.className = 'ai-message-author';
            label.textContent = message.role === 'user' ? copy.user : copy.assistant;
            const partial = pending && index >= (active?.messages.length ?? 0);
            article.dataset.khmer = String(/\p{Script=Khmer}/u.test(message.content));
            if (partial) article.dataset.pending = 'true';
            article.append(label);
            // Document evidence remains literal so line references and export
            // semantics stay intact. Never interpret model or user HTML.
            const documentReply = message.role === 'assistant' && /BEGIN (?:NUMBERED|SOURCE)/.test(list[index - 1]?.content ?? '');
            appendMessageBody(article,message.content,message.role==='assistant'&&!documentReply&&!(partial&&docMode()),partial);
            if (!partial) {
                const evidence=globalThis.SamithConversationExport.evidenceDetails(document,active?.messages??[],index,copy);
                if(evidence)article.append(evidence);
                const tools=document.createElement('div'),button=document.createElement('button');
                tools.className='ai-message-tools';button.className='ai-copy';button.type='button';iconAction(button,copy.copy,'ai-copy-icon');
                button.addEventListener('click',async()=>{
                    try { await navigator.clipboard.writeText(message.content);iconAction(button,copy.copied,'ai-copied-icon'); }
                    catch { notice(chatStatus,copy.error,true); }
                });
                const reuse=document.createElement('button');
                reuse.type='button';reuse.className='ai-copy';reuse.dataset.reuse='true';iconAction(reuse,copy.reuse,'ai-draft-icon');
                reuse.dataset.tooLong=String([...message.content].length>MAX_PROMPT_CHARS);
                reuse.disabled=locked()||hasDraft()||reuse.dataset.tooLong==='true';
                reuse.addEventListener('click',()=>{
                    if(locked()||hasDraft()||reuse.dataset.tooLong==='true')return;
                    resetTask();prompt.value=message.content;notice(chatStatus,copy.reused);sync();prompt.focus();
                });
                tools.append(button,reuse);article.append(tools);
                if(message.truncated){
                    const limitNote=document.createElement('p');
                    limitNote.className='ai-response-limit';
                    limitNote.textContent=copy.responseLimit;
                    article.append(limitNote);
                    if(index===list.length-1){
                        const next=document.createElement('button');
                        next.type='button';next.className='ai-copy ai-continue-reply';next.dataset.reuse='true';
                        next.textContent=copy.continueReply;next.disabled=locked()||hasDraft();
                        next.addEventListener('click',()=>{
                            if(locked()||hasDraft())return;
                            resetTask();prompt.value=copy.continuePrompt;sync();prompt.focus();
                        });
                        article.append(next);
                    }
                }
            }
            log.append(article);
        }
        if (!followTail && !forceLatest) transcript.scrollTop = previousTop;
        if (list.length) followLatest(forceLatest);
        else { followTail = true; transcript.scrollTop = 0; updateJump(); }
    }
    function renderHistory() {
        history.replaceChildren();
        const query=search.value.trim().toLocaleLowerCase();
        const found=chats.filter(chat=>chat.title.toLocaleLowerCase().includes(query));
        for (const chat of found) {
            const button=document.createElement('button');
            button.type='button';button.className='ai-history-item';button.textContent=chat.title;button.title=chat.title;
            if (active?.id===chat.id)button.setAttribute('aria-current','true');
            button.addEventListener('click',()=>selectChat(chat.id));
            history.append(button);
        }
        if(!historyLoading && historyStatus.dataset.error!=='true')notice(historyStatus,found.length?'':query?copy.noResults:copy.historyEmpty);
        sync();
    }
    function adopt(chat, forceLatest = false) {
        if(!validChat(chat))throw new Error(copy.error);
        const changed = active?.id !== chat.id;
        active=chat;
        const {messages,...summary}=chat;
        chats=[summary,...chats.filter(item=>item.id!==chat.id)];
        displayTitle();render(active.messages, false, forceLatest || changed);renderHistory();remember();
    }
    let requestedConversation = copy.initialConversation || null;
    async function loadHistory(restore=false) {
        if (historyLoading || checking || locked()) return;
        historyLoading=true;notice(historyStatus,copy.loading);sync();
        try {
            const data=await json(copy.historyUrl);
            if(!Array.isArray(data.conversations)||data.conversations.length>100||!data.conversations.every(validSummary))throw new Error(copy.error);
            chats=data.conversations;
            notice(historyStatus,'');
            if(restore){
                let id = requestedConversation;
                if (!id) try{id=sessionStorage.getItem('samith-ai-v2-active');}catch{}
                if (requestedConversation || chats.some(chat=>chat.id===id)) {
                    adopt((await json(endpoint(id))).conversation); requestedConversation = null;
                }
                else remember();
            }
        }catch(error){notice(historyStatus,error.message===copy.expired?copy.expired:copy.error,true);}
        finally{historyLoading=false;renderHistory();sync();}
    }
    async function selectChat(id) {
        if(locked()||historyLoading||checking)return;
        mutating=true;sync();notice(chatStatus,'');
        try {
            const data=await json(endpoint(id));adopt(data.conversation, true);
            prompt.value='';resetTask();
            model.value=preferredModel=defaultEngine();
            if(mobile.matches)collapse(true);
        }catch(error){notice(chatStatus,error.message,true);}
        finally{mutating=false;sync();}
    }
    async function reconcile() {
        if(!active)return;
        try{adopt((await json(endpoint(active.id))).conversation);}
        catch(error){if(error.status===404){chats=chats.filter(c=>c.id!==active.id);active=null;displayTitle();render([]);renderHistory();remember();}}
    }
    async function loadModels() {
        if (checking || historyLoading || locked()) return;
        checking = true;
        const previous = model.value;
        approvedModels=[];providers=[];
        while (model.options.length > 1) model.remove(1);
        model.value = '';notice(status, copy.loading);sync();
        try {
            const [local, remote]=await Promise.allSettled([json(copy.modelsUrl),copy.providersUrl?json(copy.providersUrl):Promise.resolve({enabled:false})]);
            if(local.status==='fulfilled'&&Array.isArray(local.value.models))
                approvedModels=[...new Set(local.value.models.filter(name=>typeof name==='string'&&name))];
            if(remote.status==='fulfilled'&&remote.value.enabled===true&&Array.isArray(remote.value.providers))
                providers=remote.value.providers.map(p=>p&&({...p,tier:p.tier??(p.provider==='private_server'?'local':(p.provider||'').endsWith('_paid')?'paid':'free')})).filter(p=>['google_ai_studio','groq','openrouter','cloudflare','private_server','google_ai_studio_paid','groq_paid','openrouter_paid','cloudflare_paid','openai_paid'].includes(p?.provider)&&['free','local','paid'].includes(p.tier)&&typeof p.label==='string'&&typeof p.model==='string'&&typeof p.available==='boolean');
            if(approvedModels.length){
                model.add(new Option(copy.autoModel+' · '+automaticModel(),'@auto'));
                for(const name of approvedModels)model.add(new Option(name,name));
            }
            if(providers.some(p=>p.tier==='free'))model.add(new Option(copy.freeAuto,'@provider:auto'));
            if(providers.some(p=>p.tier==='paid'))model.add(new Option(copy.mixedAuto,'@provider:auto_mixed'));
            for(const p of providers){
                const option=new Option(p.label+' · '+p.model+(p.tier==='paid'?' · '+copy.paidLabel:p.tier==='free'?' · '+copy.freeLabel:'')+(p.available?'':' · '+copy.providerCooldown),'@provider:'+p.provider);
                option.disabled=p.provider==='private_server'&&!p.available;model.add(option);
            }
            if(approvedModels.length||providers.length){
                model.add(new Option(refresh.title,'@refresh'));
                model.value=preferredModel=previous&&Array.from(model.options).some(o=>o.value===previous&&!o.disabled&&o.value!=='@refresh')?previous:defaultEngine();
                notice(status,hasEngine()?copy.ready:copy.empty);
            }else notice(status,local.status==='rejected'&&local.reason?.message===copy.expired?copy.expired:local.status==='rejected'?copy.unavailable:copy.empty,local.status==='rejected');
        } catch(error) { notice(status,error.message===copy.expired?copy.expired:copy.unavailable,true); }
        finally { checking = false; sync(); }
    }
    fresh.addEventListener('click', () => {
        if (locked() || historyLoading) return;
        requestedConversation=null;active=null;prompt.value='';resetTask();displayTitle();render([]);renderHistory();remember();notice(chatStatus,'');sync();
        if (mobile.matches) collapse(true);
        prompt.focus();
    });
    search.addEventListener('input',renderHistory);
    historyRefresh.addEventListener('click',()=>loadHistory(!active));
    // Full-text search is an explicit, owner-scoped POST, independent of Ollama.
    // Invalidate prior results on edit or close, including in-flight responses.
    function clearSearch(){
        searchVersion++;searchResults.replaceChildren();notice(searchStatus,'');
    }
    searchOpen.addEventListener('click',()=>{
        if(locked()||historyLoading||checking)return;
        searchQuery.value=search.value;clearSearch();searchDialog.showModal();sync();searchQuery.focus();
    });
    byId('ai-search-close').addEventListener('click',()=>searchDialog.close());
    searchDialog.addEventListener('close',()=>{clearSearch();searchQuery.value='';sync();});
    searchQuery.addEventListener('input',()=>{clearSearch();sync();});
    byId('ai-search-form').addEventListener('submit',async event=>{
        event.preventDefault();
        if(searchPending||locked()||!searchDialog.open)return;
        const query=searchQuery.value.trim();
        clearSearch();
        if(!query||[...query].length>100||/[\x00-\x1F\x7F]/.test(query)){notice(searchStatus,copy.searchInvalid,true);return;}
        const version=searchVersion;searchPending=true;notice(searchStatus,copy.searching);sync();
        try{
            const data=await json(copy.searchUrl,'POST',{query});
            if(version!==searchVersion||!searchDialog.open)return;
            if(!Array.isArray(data.conversations)||data.conversations.length>100||!data.conversations.every(validSummary))throw new Error(copy.error);
            notice(searchStatus,data.conversations.length?copy.searchResults+': '+data.conversations.length:copy.noResults);
            for(const result of data.conversations){
                const button=document.createElement('button');button.type='button';button.className='ai-history-item';button.textContent=result.title;
                button.addEventListener('click',()=>{
                    if(locked()||historyLoading||checking)return;
                    if(hasDraft()&&!window.confirm(copy.searchDraft))return;
                    searchDialog.close();void selectChat(result.id);
                });
                searchResults.append(button);
            }
        }catch(error){if(version===searchVersion&&searchDialog.open)notice(searchStatus,error.message||copy.error,true);}
        finally{searchPending=false;sync();}
    });

    document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => {
        if (locked()) return;
        resetTask();prompt.value = button.dataset.prompt; sync(); prompt.focus();
    }));
    taskMode.addEventListener('change',()=>renderTask(true));
    document.querySelectorAll('[data-ai-tool]').forEach(button => button.addEventListener('click', () => {
        if (locked() || historyLoading) return;
        taskMode.value = button.dataset.aiTool;
        renderTask(true);
        toolMenu.open=false;
        if (mobile.matches) collapse(true);
        prompt.focus({preventScroll:true});
    }));
    documentQuestion.addEventListener('input',sync);
    byId('ai-document-clear').addEventListener('click',()=>{
        if(!docMode()||locked())return;
        prompt.value='';documentQuestion.value='';resetDocumentRead();sync();prompt.focus();
    });
    taskPrimary.addEventListener('change',sync);taskSecondary.addEventListener('change',sync);
    prompt.addEventListener('input',()=>{if(docMode())resetDocumentRead();sync();}); model.addEventListener('change',()=>{
        if(model.value==='@refresh'){model.value=preferredModel;void loadModels();}
        else{preferredModel=model.value;sync();}
    });
    prompt.addEventListener('keydown', event => {
        // Respect Khmer/other input method composition, and preserve multiline
        // writing/documents. Shift+Enter inserts a newline.
        if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229 || event.shiftKey) return;
        if (event.ctrlKey || event.metaKey || (!mobile.matches && taskMode.value === 'assistant' && !event.altKey)) {
            event.preventDefault();
            if (!send.disabled) form.requestSubmit(send);
        }
    });
    documentFile.addEventListener('change',async()=>{
        const files=Array.from(documentFile.files||[]);
        if(!files.length||!docMode()||locked())return;
        const id=++documentReadId;
        readingDocument=true;prompt.value='';notice(documentStatus,taskLabels.document.reading);sync();
        try{
            const text=await globalThis.SamithOfficeText.readSelection(files,()=>id===documentReadId&&docMode());
            if(id!==documentReadId||!docMode()||!docValid(text))return;
            prompt.value=text;notice(documentStatus,taskLabels.document.loaded);
        }catch(error){
            if(id===documentReadId&&docMode()){const labels=taskLabels.document;notice(documentStatus,Object.hasOwn(labels,error?.code)?labels[error.code]:labels.fileError,true);}
        }finally{
            if(id===documentReadId){readingDocument=false;documentFile.value='';sync();}
        }
    });
    refresh.addEventListener('click',loadModels);
    const renameDialog=byId('ai-rename-dialog'),deleteDialog=byId('ai-delete-dialog');
    document.querySelectorAll('[data-close-dialog]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
    rename.addEventListener('click',()=>{if(!active||locked())return;bar.open=false;byId('ai-rename-input').value=active.title;renameDialog.showModal();byId('ai-rename-input').select();});
    remove.addEventListener('click',()=>{if(active&&!locked()){bar.open=false;deleteDialog.showModal();}});
    async function mutation(run) {
        if(!active||locked()||checking||historyLoading)return;
        mutating=true;sync();notice(chatStatus,'');
        try{await run();}
        catch(error){if(error.status===409)await reconcile();notice(chatStatus,error.message||copy.error,true);}
        finally{mutating=false;sync();}
    }
    byId('ai-rename-form').addEventListener('submit',event=>{
        event.preventDefault();const title=byId('ai-rename-input').value.trim();
        if(!title)return;renameDialog.close();
        mutation(async()=>adopt((await json(endpoint(active.id),'PATCH',{title,revision:active.revision})).conversation));
    });
    byId('ai-delete-form').addEventListener('submit',event=>{
        event.preventDefault();deleteDialog.close();
        mutation(async()=>{
            const id=active.id;await json(endpoint(id),'DELETE',{revision:active.revision});
            chats=chats.filter(chat=>chat.id!==id);active=null;prompt.value='';resetTask();displayTitle();render([]);renderHistory();remember();
        });
    });
    exportChat.addEventListener('click',()=>{
        if(!active||locked())return;
        bar.open=false;
        let exported;
        try{exported=globalThis.SamithConversationExport.serialize(active,exportFormat.value,{user:copy.user,assistant:copy.assistant});}
        catch{notice(chatStatus,copy.error,true);return;}
        const url=URL.createObjectURL(new Blob([exported.content],{type:exported.mime}));
        const link=document.createElement('a');link.href=url;link.download=exported.filename;document.body.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    async function readStream(response,onEvent) {
        if(!response.body || !response.headers.get('content-type')?.includes('application/x-ndjson'))throw new Error(copy.error);
        const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
        let buffer='',bytes=0,terminal=false,started=false,frames=0;
        const line=raw=>{
            if(!raw.trim())return;
            if(terminal||++frames>4098)throw new Error(copy.error);
            const event=JSON.parse(raw);
            if(event?.type==='start'){if(started)throw new Error(copy.error);started=true;}
            else if(event?.type==='delta'){if(!started||typeof event.content!=='string')throw new Error(copy.error);}
            else if(event?.type==='done'){if(!started||!validChat(event.conversation))throw new Error(copy.error);terminal=true;}
            else if(event?.type==='error'){if(typeof event.code!=='string')throw new Error(copy.error);terminal=true;}
            else throw new Error(copy.error);
            onEvent(event);
        };
        try{
            while(true){
                const {done,value}=await reader.read();
                if(done)break;
                bytes+=value.byteLength;if(bytes>8*1024*1024)throw new Error(copy.error);
                buffer+=decoder.decode(value,{stream:true});
                let end;while((end=buffer.indexOf('\n'))!==-1){line(buffer.slice(0,end));buffer=buffer.slice(end+1);}
                if(buffer.length>8*1024*1024)throw new Error(copy.error);
            }
            buffer+=decoder.decode();if(buffer.length)line(buffer);
            if(!terminal)throw new Error(copy.error);
        }finally{try{await reader.cancel();}catch{}reader.releaseLock();}
    }
    stop.addEventListener('click',async()=>{
        if(!generating||!operation||cancelling||!active)return;
        const token=operation, id=active.id;
        cancelling=true;sync();notice(chatStatus,copy.cancelling);
        try{await json(endpoint(id)+'/cancel','POST',{operation:token});}
        catch(error){if(operation===token){cancelling=false;notice(chatStatus,error.message,true);sync();}}
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const text=prompt.value.trim(),chosen=resolvedModel(),task=selectedTask(),provider=providerChoice();
        if (readingDocument || locked() || checking || historyLoading || !hasEngine() || !text) return;
        if(task&&(sameLanguages()||(docMode()?(!docValid(text)||(asksQuestion()&&!questionValid())):[...text].length>3600))){notice(chatStatus,docMode()?taskLabels.document.invalid:taskLabels.invalid,true);return;}
        if([...text].length>4000||(!task&&((active?.messages.length??0)+2)>80)){notice(chatStatus,copy.limit,true);return;}
        // Every external turn explicitly includes recent history/excerpts; no
        // implicit consent persists across chats, tabs or reloads.
        const external=provider!==null&&provider!=='private_server';
        const paid=external&&isPaidChoice(provider);
        if(external&&!window.confirm(paid?copy.paidConsent:copy.freeProviderConsent))return;
        generating=true;sync();notice(chatStatus,copy.working);
        let completed=false,serverError=null,partial='',paintFrame=0,engineLabel='';
        try {
            if(!active||(task&&active.messages.length>0)){
                const baseTitle=docMode()?taskLabels.document.label:task?taskLabels[task.kind].label+': '+text:text;
                const title=Array.from(baseTitle.replace(/\s+/gu,' ')).slice(0,80).join('');
                adopt((await json(copy.historyUrl,'POST',{title})).conversation);
            }
            const id=active.id, revision=active.revision;
            operation=crypto.randomUUID();cancelling=false;sync();
            const pending=[...active.messages,{role:'user',content:text}];
            render(pending,true,true);
            const response=await request(endpoint(id)+'/turn','POST',{...(provider?{provider,allow_external:external,allow_paid:paid,use_private_engine:provider==='private_server'}:{model:chosen}),prompt:text,revision,operation,...(task?{task}:{})});
            if(!response.ok){
                const data=await response.json().catch(()=>null);
                if(response.status===409)await reconcile();
                notice(chatStatus,data?.code?codeFor(data.code):errorFor(response.status),true);
                return;
            }
            await readStream(response,event=>{
                if(event.type==='delta'){
                    partial+=event.content;if([...partial].length>MAX_REPLY_CHARS)throw new Error(copy.error);
                    // Coalesce formatting work per animation frame, never parse HTML.
                    if(log.lastElementChild?.dataset.role!=='assistant'||log.lastElementChild?.dataset.pending!=='true')render([...pending,{role:'assistant',content:partial}],true);
                    else if(!paintFrame){
                        const latest=log.lastElementChild;
                        paintFrame=requestAnimationFrame(()=>{
                            paintFrame=0;
                            if(log.lastElementChild!==latest||latest.dataset.pending!=='true')return;
                            latest.replaceChildren(latest.firstElementChild);
                            appendMessageBody(latest,partial,task?.kind!=='document',true);
                            latest.dataset.khmer=String(/\p{Script=Khmer}/u.test(partial));
                            followLatest();
                        });
                    }
                }else if(event.type==='done'){
                    if(event.conversation.id!==id||event.conversation.revision!==revision+1)throw new Error(copy.error);
                    adopt(event.conversation);engineLabel=typeof event.label==='string'?event.label+(event.tier==='paid'?' · '+copy.paidLabel:''):'';completed=true;
                }else if(event.type==='error')serverError=event.code;
            });
            if(completed){prompt.value='';documentQuestion.value='';resetDocumentRead();notice(chatStatus,engineLabel);}
            else if(serverError){if(serverError==='conflict')await reconcile();notice(chatStatus,codeFor(serverError),serverError!=='cancelled');}
            else throw new Error(copy.error);
        }catch(error){
            await reconcile();notice(chatStatus,operation?copy.interrupted:(error.message||copy.error),true);
        }finally{
            if(paintFrame)cancelAnimationFrame(paintFrame);
            generating=false;operation=null;cancelling=false;
            if (!completed) render(active?.messages??[]);
            sync();prompt.focus({preventScroll:true});
        }
    });
    const knowledgeEndpoint=id=>{
        if(typeof id!=='string'||!uuid.test(id))throw Error('Invalid source');
        return copy.knowledgeUrl+'/'+encodeURIComponent(id);
    };
    globalThis.SamithKnowledgeLibrary.mount({
        platform:'web',indexEnabled:copy.knowledgeIndexEnabled==='true',semanticEnabled:copy.knowledgeSemanticEnabled==='true',canOpen:()=>!locked()&&!checking&&!historyLoading&&!readingDocument,
        readDraft:()=>docMode()&&!readingDocument&&docValid(prompt.value)?docText(prompt.value):null,
        useDraft:(body,confirmation,compare=false,question=null,action=null)=>{
            if(locked()||readingDocument||checking||historyLoading||!docValid(body))return false;
            if(hasDraft()&&!window.confirm(confirmation))return false;
            taskMode.value='document';renderTask(true);if(question!==null)taskPrimary.value='ask';else if(action==='summarize'||action==='report')taskPrimary.value=action;else if(compare)taskPrimary.value='compare';documentQuestion.value=question??'';prompt.value=body;
            notice(documentStatus,taskLabels.document.loaded);sync();if(mobile.matches)collapse(true);return true;
        },focusDraft:()=>prompt.focus({preventScroll:true}),
        transport:{
            list:q=>q?json(copy.knowledgeUrl+'/search','POST',{query:q}):json(copy.knowledgeUrl),
            show:id=>json(knowledgeEndpoint(id)),
            selection:picks=>json(copy.knowledgeUrl+'/selection','POST',{sources:picks}),
            exportEvidence:async(_picks,_format,_question,exported)=>{
                const url=URL.createObjectURL(new Blob([exported.content],{type:exported.mime}));
                const a=document.createElement('a');a.href=url;a.download=exported.filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
            },
            semantic:q=>json(copy.knowledgeUrl+'/semantic','POST',{query:q}),
            indexState:()=>json(copy.knowledgeUrl+'/index-state'),
            indexBuild:(id,revision)=>json(knowledgeEndpoint(id)+'/index','POST',{revision}),
            indexRemove:(id,revision)=>json(knowledgeEndpoint(id)+'/index','DELETE',{revision}),
            indexSearch:q=>json(copy.knowledgeUrl+'/index-search','POST',{query:q}),
            create:(title,body)=>json(copy.knowledgeUrl,'POST',{title,body}),
            update:(id,revision,title,body)=>json(knowledgeEndpoint(id),'PATCH',{revision,title,body}),
            remove:(id,revision)=>json(knowledgeEndpoint(id),'DELETE',{revision})
        }
    });
    renderTask();
    // Sequential bootstrap avoids competing same-session/cache writes on
    // multi-worker hosts (especially SQLite). Model and history refreshes
    // are mutually exclusive; streaming cancellation remains concurrent.
    loadHistory(true).then(loadModels);
})();
