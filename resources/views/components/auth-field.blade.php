@props(['id','label','type'=>'text','icon'=>'account','name'=>null,'value'=>null,'autocomplete'=>null,'maxlength'=>null,'minlength'=>null,'describedby'=>null])
<div class="auth-field">
    <input id="{{ $id }}" name="{{ $name ?? $id }}" type="{{ $type }}" placeholder=" "
        @if($type!=='password' && $value!==null) value="{{ $value }}" @endif
        @if($autocomplete) autocomplete="{{ $autocomplete }}" @endif
        @if($maxlength) maxlength="{{ $maxlength }}" @endif
        @if($minlength) minlength="{{ $minlength }}" @endif
        @if($describedby) aria-describedby="{{ $describedby }}" @endif
        @error($name ?? $id) aria-invalid="true" @enderror
        {{ $attributes }}>
    <label for="{{ $id }}">{{ $label }}</label>
    <span class="auth-field-icon" aria-hidden="true"><x-nav-icon :name="$icon"/></span>
</div>
