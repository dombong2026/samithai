@php
    $settings=$appearance->settings($slot);
    $isOld=old('appearance_slot')===$slot;
    $items=$isOld ? old('items',[]) : $appearance->editable($slot);
@endphp
<section class="panel-card appearance-editor" id="appearance-{{ $slot }}">
    <div class="appearance-editor-heading"><h2>{{ $heading }}</h2><span class="panel-hint">{{ !empty($settings['custom']) ? __('appearance.custom') : __('appearance.default') }}</span></div>
    <form method="post" action="{{ route('dashboard.appearance.save',$slot) }}" class="panel-form appearance-form" data-appearance-form data-max="{{ \App\Services\AppearanceSettings::MAX_ITEMS }}">
        @csrf @method('PUT')
        <input type="hidden" name="appearance_slot" value="{{ $slot }}">
        <div data-appearance-rows>
            @foreach($items as $i=>$item)
                @include('dashboard.appearance.row',['i'=>$i,'item'=>$item])
            @endforeach
        </div>
        <p class="panel-hint appearance-empty" data-appearance-empty @if(count($items)) hidden @endif>{{ __('appearance.empty') }}</p>
        <template data-appearance-template>@include('dashboard.appearance.row',['i'=>'__INDEX__','item'=>[]])</template>
        <button class="ai-secondary appearance-add" type="button" data-appearance-add><x-nav-icon name="plus"/> {{ __('appearance.add') }}</button>
        @if($slot==='footer')
            <div class="appearance-footer-fields">
                <label>{{ __('appearance.copyright') }}<input name="copyright" maxlength="180" required value="{{ $isOld?old('copyright'):($settings['copyright']??__('public_site.copyright',[],'en')) }}"></label>
                <label>{{ __('appearance.copyright_km') }}<input name="copyright_km" maxlength="180" value="{{ $isOld?old('copyright_km'):($settings['copyright_km']??__('public_site.copyright',[],'km')) }}"></label>
            </div>
            <h3>{{ __('appearance.social') }}</h3>
            <div class="appearance-footer-fields">
                @foreach($appearance->social() as $network=>$social)
                    <label><span class="appearance-social-label"><x-public-social-icon :name="$network"/> {{ $social['name'] }}</span><input type="url" name="social[{{ $network }}]" placeholder="https://" maxlength="2048" value="{{ $isOld?old('social.'.$network):$social['url'] }}"></label>
                @endforeach
            </div>
        @endif
        <div class="appearance-save-actions"><button type="submit" class="ai-send">{{ __('appearance.save') }}</button><button type="submit" name="reset" value="1" formnovalidate class="ai-secondary">{{ __('appearance.reset') }}</button></div>
    </form>
</section>
