@props(['menuKey','vertical'=>false])
@foreach(app(\App\Services\AppearanceSettings::class)->links($menuKey) as $link)
    <a @if($vertical) class="ai-account appearance-vertical-link" @endif href="{{ $link['url'] }}" @if($link['lang']) lang="{{ $link['lang'] }}" @endif @if(url()->current()===$link['url'] || request()->getPathInfo()===$link['url']) aria-current="page" @endif>@if($vertical)<x-nav-icon :name="$link['icon']"/> <span>{{ $link['label'] }}</span>@else{{ $link['label'] }}@endif</a>
@endforeach
