<link rel="icon" type="image/svg+xml" href="{{ asset('favicon.svg') }}">

@if((config('samith.webui_enabled') || !\App\Support\LegacyMarketplace::enabled()) && !request()->routeIs('installer.*', 'ai.*'))
<link rel="stylesheet" href="{{ asset('assets/webui.css') }}?v={{ filemtime(public_path('assets/webui.css')) }}">
@endif
