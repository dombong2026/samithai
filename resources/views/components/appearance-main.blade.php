@php($slot=app(\App\Services\AppearanceSettings::class)->audience('main'))
@if(count(app(\App\Services\AppearanceSettings::class)->links($slot)))
<details class="appearance-main-menu ai-dropdown" data-appearance-dropdown>
    <summary class="ai-icon-button" aria-label="{{ __('appearance.menu') }}" title="{{ __('appearance.menu') }}"><x-nav-icon name="menu"/></summary>
    <nav class="ai-popup appearance-main-popup" aria-label="{{ __('appearance.menu') }}"><x-appearance-links :menu-key="$slot"/></nav>
</details>
@endif
