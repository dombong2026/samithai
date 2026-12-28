@extends('layouts.panel')
@section('title',__('ai.admin'))
@section('width','panel-wide')
@section('content')
<div class="panel-metrics">
    <div class="panel-card"><span>{{ __('ui.matching_users') }}</span><strong>{{ $users->total() }}</strong></div>
    <div class="panel-card"><span>{{ __('ui.administrators') }}</span><strong>{{ $adminCount }}</strong></div>
</div>
<section class="panel-card panel-directory"><h2>{{ __('ui.users') }} <span class="panel-count">{{ $users->total() }}</span></h2>
<form class="panel-form-row" method="get" action="{{ route('dashboard.users') }}"><input name="q" aria-label="{{ __('ui.search') }}" placeholder="{{ __('ui.search') }}" value="{{ request('q') }}"><select name="role" aria-label="{{ __('ui.role') }}">
<option value="">{{ __('ui.all_roles') }}</option>
<option value="customer" @selected(request('role')==='customer')>{{ __('ui.member') }}</option>
<option value="admin" @selected(request('role')==='admin')>{{ __('ui.admin') }}</option>
</select><button class="ai-send">{{ __('ui.search') }}</button></form>
<div class="panel-table"><table><thead><tr><th>{{ __('ui.name') }}</th><th>{{ __('ui.email') }}</th><th>{{ __('ui.role') }}</th></tr></thead><tbody>
@foreach($users as $user)<tr><td>{{ $user->name }}</td><td>{{ $user->email }}</td><td><form class="panel-form-row" method="post" action="{{ route('dashboard.users.role',$user) }}">@csrf @method('PUT')
<select name="role" aria-label="{{ __('ui.role') }}: {{ $user->name }}" @if($user->id===auth()->id()) disabled @endif>
<option value="customer" @selected(!$user->isAdmin())>{{ __('ui.member') }}</option><option value="admin" @selected($user->isAdmin())>{{ __('ui.admin') }}</option></select>
<button class="ai-secondary" type="submit" @if($user->id===auth()->id()) disabled @endif>{{ __('ui.save') }}</button></form></td></tr>@endforeach
</tbody></table></div>{{ $users->links('pagination.ai') }}</section>
@endsection
