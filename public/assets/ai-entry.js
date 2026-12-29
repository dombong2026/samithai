(() => {
    'use strict';
    const entry = document.querySelector('[data-ai-entry]');
    if (!entry) return;
    const root = document.documentElement;
    const menu = document.getElementById('ai-menu');
    const theme = document.getElementById('ai-theme');
    const shell = entry.querySelector('[data-shell]');
    const mobile = matchMedia('(max-width: 767px)');
    const toolMenu=document.getElementById('entry-tool-menu');
    document.addEventListener('pointerdown',event=>{if(toolMenu.open&&!toolMenu.contains(event.target))toolMenu.open=false;});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&toolMenu.open){toolMenu.open=false;toolMenu.querySelector('summary').focus();event.stopImmediatePropagation();}});
    const toolButtons = Array.from(entry.querySelectorAll('[data-entry-tool]'));
    const cards = Array.from(entry.querySelectorAll('[data-entry-card]'));
    const setTheme = value => {
        root.dataset.theme = value;
        theme.setAttribute('aria-pressed', String(value === 'dark'));
    };
    let saved;
    try { saved = localStorage.getItem('samith-theme') || localStorage.getItem('samith-ai-v2-theme'); } catch {}
    setTheme(saved === 'light' || saved === 'dark' ? saved : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    theme.addEventListener('click', () => {
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        setTheme(next);
        try { localStorage.setItem('samith-theme', next); localStorage.setItem('samith-ai-v2-theme', next); } catch {}
    });
    function collapse(value) {
        shell.dataset.collapsed = String(value);
        menu.setAttribute('aria-expanded', String(!value));
    }
    collapse(mobile.matches);
    mobile.addEventListener('change', event => collapse(event.matches));
    menu.addEventListener('click', () => collapse(shell.dataset.collapsed !== 'true'));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && mobile.matches && shell.dataset.collapsed !== 'true') {
            collapse(true); menu.focus();
        }
    });
    function choose(mode) {
        const button = toolButtons.find(item => item.dataset.entryTool === mode);
        if (!button) return;
        document.getElementById('entry-heading').textContent = button.dataset.title;
        document.getElementById('entry-description').textContent = button.dataset.description;
        document.getElementById('ai-prompt').placeholder = button.dataset.placeholder;
        toolButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        cards.forEach(item => item.setAttribute('aria-pressed', String(item.dataset.entryCard === mode)));
    }
    toolButtons.forEach(button => button.addEventListener('click', () => {
        choose(button.dataset.entryTool);
        toolMenu.open=false;
        if (mobile.matches) { collapse(true); menu.focus(); }
    }));
    cards.forEach(button => button.addEventListener('click', () => choose(button.dataset.entryCard)));
    document.getElementById('ai-new-chat').addEventListener('click', () => {
        choose('assistant');
        if (mobile.matches) { collapse(true); menu.focus(); }
    });
})();
