(() => {
    'use strict';
    const showcase = document.querySelector('[data-ai-showcase]');
    if (!showcase) return;
    const root = document.documentElement;
    const theme = showcase.querySelector('#showcase-theme');
    const controls = Array.from(showcase.querySelectorAll('[data-example]'));
    const panels = Array.from(showcase.querySelectorAll('[data-example-panel]'));
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    function setTheme(value) {
        root.dataset.theme = value;
        theme.setAttribute('aria-pressed', String(value === 'dark'));
    }
    let saved;
    try { saved = localStorage.getItem('samith-theme') || localStorage.getItem('samith-ai-v2-theme'); } catch {}
    setTheme(saved === 'light' || saved === 'dark' ? saved : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    theme.addEventListener('click', () => {
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        setTheme(next);
        try { localStorage.setItem('samith-theme', next); localStorage.setItem('samith-ai-v2-theme', next); } catch {}
    });
    function selectExample(key) {
        if (!panels.some(panel => panel.dataset.examplePanel === key)) return;
        controls.forEach(control => control.setAttribute('aria-pressed', String(control.dataset.example === key)));
        panels.forEach(panel => { panel.hidden = panel.dataset.examplePanel !== key; });
    }
    controls.forEach(control => control.addEventListener('click', () => {
        const key = control.dataset.example;
        selectExample(key);
        if (control.classList.contains('cap')) {
            const target = showcase.querySelector('#showcase-workflows');
            target.scrollIntoView({behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start'});
            // Move keyboard focus to the corresponding example choice, not the whole document.
            const next = controls.find(item => item.classList.contains('stage-option') && item.dataset.example === key);
            next?.focus({preventScroll: true});
        }
    }));
})();
