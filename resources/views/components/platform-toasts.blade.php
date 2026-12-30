<div class="panel-toasts" id="platform-toasts" aria-label="{{ __('console.actions') }}" data-dismiss-label="{{ __('site.dismiss') }}" data-confirm-label="{{ __('console.confirm') }}" data-cancel-label="{{ __('console.cancel') }}">
    @foreach(array_unique(array_filter([session('success'),session('contact_success'),session('status')],fn($message)=>is_string($message)&&$message!=='')) as $message)
        <div class="panel-notice panel-toast panel-toast-success" role="status">
            <x-nav-icon name="check"/><div>{{ $message }}</div><button type="button" class="panel-toast-close" data-panel-toast-close aria-label="{{ __('site.dismiss') }}"><x-nav-icon name="close"/></button>
        </div>
    @endforeach
    @if($errors->any())
        <div class="panel-notice panel-error panel-toast panel-toast-error" role="alert"><div><ul>@foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul></div><button type="button" class="panel-toast-close" data-panel-toast-close aria-label="{{ __('site.dismiss') }}"><x-nav-icon name="close"/></button></div>
    @endif
</div>
