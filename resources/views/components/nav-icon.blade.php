@props(['name' => 'circle'])
<svg class="ui-symbol" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
@switch($name)
@case('dashboard')
<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>@break
@case('users')
<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M17 15a5 5 0 0 1 4 5"/>@break
@case('pages')
<path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v6h5M8 14h8M8 18h6"/>@break
@case('policies')
<path d="M12 2 4 6v6c0 5 3 8 8 10 5-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/>@break
@case('language')
<path d="M4 6h11M9 3v3M8 6c0 5-2 8-5 10M6 10c1 2 3 4 7 6M14 21l4-10 4 10M15.5 17h5"/>@break
@case('support')
<path d="M4 12a8 8 0 0 1 16 0v6a2 2 0 0 1-2 2h-2v-7h4M4 13h4v7H6a2 2 0 0 1-2-2zM12 20h3"/>@break
@case('system')
<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>@break
@case('account')
<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>@break
@case('clock')
<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>@break
@case('arrow-up-right')
<path d="M7 17 17 7M8 7h9v9"/>@break
@case('chevron')
<path d="m7 10 5 5 5-5"/>@break
@case('menu')
<path d="M4 6h16M4 12h16M4 18h16"/>@break
@case('sidebar')
<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M5.5 8h1M5.5 12h1"/>@break
@case('knowledge')
<path d="M4 4h6a2 2 0 0 1 2 2v15a4 4 0 0 0-4-4H4zM20 4h-6a2 2 0 0 0-2 2v15a4 4 0 0 1 4-4h4z"/>@break
@case('search')
<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>@break
@case('moon')
<path d="M20.4 15.5A8.5 8.5 0 0 1 8.5 3.6 8.5 8.5 0 1 0 20.4 15.5z"/>@break
@case('sun')
<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>@break
@case('logout')
<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M14 8l4 4-4 4M8 12h10"/>@break
@case('check')
<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>@break
@case('more-vertical')
<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>@break
@case('plus')
<path d="M12 5v14M5 12h14"/>@break
@case('edit')
<path d="M4 20h5L20 9l-5-5L4 15v5zM13 6l5 5"/>@break
@case('send')
<path d="M3.5 4.5 21 12 3.5 19.5 7 12zM7 12h14"/>@break
@case('copy')
<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/>@break
@case('stop')
<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>@break
@case('refresh')
<path d="M20 10a8 8 0 1 0-2 7M20 4v6h-6"/>@break
@case('arrow-down')
<path d="M12 4v15m-6-6 6 6 6-6"/>@break
@case('cloud')
<path d="M7 18a5 5 0 0 1-.7-9.9A6 6 0 0 1 18 10a4 4 0 0 1 0 8H7z"/>@break
@case('gear')
<path d="m9.5 3-.6 2.4-2 .9-2.2-1.2-2 3.5 1.9 1.7v2.4L2.7 14.4l2 3.5 2.2-1.2 2 .9.6 2.4h5l.6-2.4 2-.9 2.2 1.2 2-3.5-1.9-1.7v-2.4l1.9-1.7-2-3.5-2.2 1.2-2-.9-.6-2.4z"/><circle cx="12" cy="11.5" r="3"/>@break
@case('close')
<path d="m6 6 12 12M18 6 6 18"/>@break
@case('mail')
<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>@break
@case('lock')
<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>@break
@case('key')
<circle cx="8" cy="10" r="5"/><path d="m12 13 8 8m-4-4 3-3m-6 0 3-3"/>@break
@case('spark')
<path d="m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3z"/>@break
@default
<circle cx="12" cy="12" r="8"/>
@endswitch
</svg>
