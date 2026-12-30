@extends('layouts.panel')
@section('title',__('appearance.title').' — '.__('appearance.menu'))
@section('width','panel-wide')
@section('content')
<p class="panel-hint">{{ __('appearance.menu_help') }}</p>
<div class="appearance-editors">
@foreach(['main_guest','main_member','vertical_guest','vertical_member'] as $slot)
    @include('dashboard.appearance.form',['slot'=>$slot,'heading'=>__('appearance.'.$slot)])
@endforeach
</div>
@endsection
