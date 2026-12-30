@extends('site.layout')
@section('title',__('public_site.contact'))
@section('content')
<h1>{{ __('public_site.contact') }}</h1>
@if(session('contact_success'))<p role="status" class="panel-notice site-contact-success">{{ session('contact_success') }}</p>@endif
@if($errors->any())<div role="alert" class="panel-notice panel-error"><ul>@foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul></div>@endif
<form class="panel-form site-contact-form" method="post" action="{{ route('contact.store') }}">
    @csrf
    <div class="site-contact-fields">
        <div><label for="contact-name">{{ __('ui.name') }}</label><input id="contact-name" name="contact_name" required maxlength="100" autocomplete="name"></div>
        <div><label for="contact-email">{{ __('ui.email') }}</label><input id="contact-email" name="contact_email" required type="email" maxlength="190" autocomplete="email"></div>
    </div>
    <label for="contact-subject">{{ __('ui.subject') }}</label><input id="contact-subject" name="contact_subject" required maxlength="160">
    <label for="contact-message">{{ __('ui.message') }}</label><textarea id="contact-message" name="contact_message" required minlength="10" maxlength="4000" rows="6"></textarea>
    @include('components.auth-captcha',['action'=>'contact'])
    <p class="panel-hint">{{ __('public_site.contact_private') }} <a href="{{ route('privacy') }}">{{ __('ui.privacy') }}</a></p>
    <button type="submit" class="ai-send">{{ __('public_site.contact_send') }}</button>
</form>
@if($item && ($item->summary || $html))
<section class="site-contact-content">
    @if($item->summary)<p class="site-lede">{{ $item->summary }}</p>@endif
    <article class="site-article">{!! $html !!}</article>
</section>
@endif
@endsection
