@extends('site.layout')
@section('title',__('ui.support'))
@section('content')
<h1>@yield('title')</h1>
<p>{{ __('ui.support_intro') }}</p>
@auth<a class="ai-send panel-link" href="{{ route('account.support') }}">{{ __('ui.tickets') }}</a>
@else<a class="ai-send panel-link" href="{{ route('login') }}">{{ __('ui.login') }}</a>@endauth
@endsection
