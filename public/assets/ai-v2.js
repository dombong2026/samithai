(() => {
    'use strict';
    const app = document.querySelector('[data-ai-workspace]');
    if (!app) return;
    const root = document.documentElement;
    const copy = app.dataset;
    const byId = id => document.getElementById(id);
    const theme = byId('ai-theme'), shell = document.querySelector('[data-shell]'), menu = byId('ai-menu');
    const mobile = matchMedia('(max-width: 767px)');
    const model = byId('ai-model'), refresh = byId('ai-refresh'), status = byId('ai-model-status');
    const form = byId('ai-form'), prompt = byId('ai-prompt'), send = byId('ai-send'), fresh = byId('ai-new-chat');
    const welcome = byId('ai-welcome'), log = byId('ai-messages'), chatStatus = byId('ai-chat-status');
    const csrf = document.querySelector('meta[name="csrf-token"]').content;
    let messages = [], generating = false, checking = false;
    const setTheme = value => {
        root.dataset.theme = value;
        theme.setAttribute('aria-pressed', String(value === 'dark'));
    };
    let preferred;
    try { preferred = localStorage.getItem('samith-ai-v2-theme'); } catch {}
    setTheme(preferred === 'dark' || preferred === 'light' ? preferred : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    theme.addEventListener('click', () => {
        const value = root.dataset.theme === 'dark' ? 'light' : 'dark';
        setTheme(value);
        try { localStorage.setItem('samith-ai-v2-theme', value); } catch {}
    });
    const collapse = value => {
        shell.dataset.collapsed = String(value);
        menu.setAttribute('aria-expanded', String(!value));
    };
    collapse(mobile.matches);
    mobile.addEventListener('change', event => collapse(event.matches));
    menu.addEventListener('click', () => collapse(shell.dataset.collapsed !== 'true'));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && mobile.matches && shell.dataset.collapsed !== 'true') {
            collapse(true); menu.focus();
        }
    });
    const notice = (element, value, error = false) => {
        element.textContent = value;
        element.dataset.error = String(error);
    };
    const sync = () => {
        send.disabled = generating || checking || !model.value || !prompt.value.trim();
        model.disabled = generating || checking || model.options.length < 2;
        fresh.disabled = generating;
        refresh.disabled = generating || checking;
        prompt.readOnly = generating;
    };
    const headers = {'Accept':'application/json','X-CSRF-TOKEN':csrf};
    const errorFor = statusCode => {
        if (statusCode === 401 || statusCode === 419 || statusCode === 403) return copy.expired;
        if (statusCode === 429) return copy.busy;
        if (statusCode === 422) return copy.invalid;
        if (statusCode === 503) return copy.unavailable;
        return copy.error;
    };
    async function loadModels() {
        if (checking || generating) return;
        checking = true;
        const previous = model.value;
        while (model.options.length > 1) model.remove(1);
        model.value = '';
        notice(status, copy.loading);
        sync();
        try {
            const response = await fetch(copy.modelsUrl, {headers, credentials:'same-origin',cache:'no-store',redirect:'error'});
            if (!response.ok) { notice(status,errorFor(response.status),true);return; }
            const data = await response.json();
            if (!Array.isArray(data.models)) throw new Error('Invalid response');
            for (const name of data.models) if (typeof name === 'string') model.add(new Option(name,name));
            if (model.options.length > 1) {
                model.value = data.models.includes(previous) ? previous : data.models[0];
                notice(status,copy.ready);
            } else notice(status,copy.empty);
        } catch { notice(status,copy.unavailable,true); }
        finally { checking = false; sync(); }
    }
    function render(list) {
        welcome.hidden = list.length > 0;
        log.hidden = list.length === 0;
        log.replaceChildren();
        for (const message of list) {
            const article = document.createElement('article');
            article.className = 'ai-message';
            article.dataset.role = message.role;
            const label = document.createElement('strong'), content = document.createElement('p');
            label.textContent = message.role === 'user' ? copy.user : copy.assistant;
            // Model text is untrusted. No HTML or Markdown execution.
            content.textContent = message.content;
            article.append(label,content); log.append(article);
        }
        if (list.length) log.lastElementChild?.scrollIntoView({block:'nearest'});
    }
    fresh.addEventListener('click', () => {
        if (generating) return;
        messages = []; prompt.value = ''; render(messages); notice(chatStatus,''); sync();
        if (mobile.matches) collapse(true);
        prompt.focus();
    });
    document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => {
        if (generating) return;
        prompt.value = button.dataset.prompt; sync(); prompt.focus();
    }));
    prompt.addEventListener('input',sync); model.addEventListener('change',sync);
    refresh.addEventListener('click',loadModels);
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (generating || checking || !model.value || !prompt.value.trim()) return;
        const next = [...messages,{role:'user',content:prompt.value.trim()}];
        if (next.length > 11 || next.some(item => item.content.length > 4000) || next.reduce((n,item) => n+item.content.length,0)>16000) {
            notice(chatStatus,copy.invalid,true); return;
        }
        generating = true; sync(); render(next); notice(chatStatus,copy.working);
        try {
            const response = await fetch(copy.chatUrl, {
                method:'POST',headers:{...headers,'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',redirect:'error',
                body:JSON.stringify({model:model.value,messages:next})
            });
            if (!response.ok) {
                if (response.status === 422) {
                    const error = await response.json().catch(() => null);
                    notice(chatStatus,error?.message === copy.modelUnavailable ? copy.modelUnavailable : copy.invalid,true);
                } else notice(chatStatus,errorFor(response.status),true);
                render(messages); return;
            }
            const data = await response.json();
            if (data.message?.role !== 'assistant' || typeof data.message.content !== 'string') throw new Error('Invalid response');
            messages = [...next,{role:'assistant',content:data.message.content}];
            prompt.value = ''; render(messages); notice(chatStatus,'');
        } catch { render(messages); notice(chatStatus,copy.error,true); }
        finally { generating = false; sync(); prompt.focus(); }
    });
    loadModels();
})();
