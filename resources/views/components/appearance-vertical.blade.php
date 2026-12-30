@php($slot=app(\App\Services\AppearanceSettings::class)->audience('vertical'))
<nav class="appearance-vertical" aria-label="{{ __('appearance.menu') }}"><x-appearance-links :menu-key="$slot" :vertical="true"/></nav>
