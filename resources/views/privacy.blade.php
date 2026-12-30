@extends('site.layout')
@section('title',__('ui.privacy'))
@section('content')
<h1>@yield('title')</h1>
<p>{{ __('ui.privacy_intro') }}</p><p>{{ __('ui.privacy_sub') }}</p>
@endsection
