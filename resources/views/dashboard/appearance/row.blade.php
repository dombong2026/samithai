<div class="appearance-row" data-appearance-row>
    <span class="appearance-row-order" aria-hidden="true" data-appearance-order></span>
    <label>{{ __('appearance.label') }}<input data-field="label" name="items[{{ $i }}][label]" value="{{ $item['label']??'' }}" maxlength="100" required></label>
    <label>{{ __('appearance.label_km') }}<input data-field="label_km" name="items[{{ $i }}][label_km]" value="{{ $item['label_km']??'' }}" maxlength="100"></label>
    <label>{{ __('appearance.url') }}<input data-field="url" name="items[{{ $i }}][url]" value="{{ $item['url']??'' }}" placeholder="/about" maxlength="2048" required></label>
    <div class="appearance-row-actions">
        <button type="button" class="ai-icon-button" data-appearance-action="up" aria-label="{{ __('appearance.up') }}" title="{{ __('appearance.up') }}">↑</button>
        <button type="button" class="ai-icon-button" data-appearance-action="down" aria-label="{{ __('appearance.down') }}" title="{{ __('appearance.down') }}">↓</button>
        <button type="button" class="ai-icon-button" data-appearance-action="remove" aria-label="{{ __('appearance.remove') }}" title="{{ __('appearance.remove') }}">×</button>
    </div>
</div>
