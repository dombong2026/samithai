@php($appearance=app(\App\Services\AppearanceSettings::class))
<footer class="panel-footer site-footer">
    <div class="site-footer-inner">
        <p class="site-copyright">{{ $appearance->copyright() }}</p>
        <nav class="site-footer-links" aria-label="{{ __('public_site.footer_navigation') }}"><x-appearance-links menu-key="footer"/></nav>
        <nav class="site-social-links" aria-label="{{ __('public_site.social_links') }}">
            @foreach($appearance->social() as $network=>$social)
                @if($social['url'])
                    <a href="{{ $social['url'] }}" aria-label="{{ $social['name'] }}" title="{{ $social['name'] }}" target="_blank" rel="noopener noreferrer"><x-public-social-icon :name="$network"/></a>
                @endif
            @endforeach
        </nav>
    </div>
</footer>
