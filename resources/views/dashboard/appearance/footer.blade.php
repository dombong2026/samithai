@extends('layouts.panel')
@section('title',__('appearance.title').' — '.__('appearance.footer'))
@section('width','panel-wide')
@section('content')
<p class="panel-hint">{{ __('appearance.footer_help') }}</p>
@include('dashboard.appearance.form',['slot'=>'footer','heading'=>__('appearance.footer_menu')])
@endsection
