@extends('layouts.panel')
@section('title',__('ai.admin'))
@section('width','panel-wide')
@section('content')
<div class="panel-metrics">
    <div class="panel-card"><span>{{ __('ui.matching_users') }}</span><strong>{{ $users->total() }}</strong></div>
    <div class="panel-card"><span>{{ __('ui.administrators') }}</span><strong>{{ $adminCount }}</strong></div>
</div>
<section class="panel-card panel-directory"><h2>{{ __('ui.users') }}</h2>
<form class="panel-form-row panel-directory-filter" method="get" action="{{ route('dashboard.users') }}"><input name="q" aria-label="{{ __('ui.search') }}" placeholder="{{ __('ui.search') }}" value="{{ request('q') }}"><select name="role" aria-label="{{ __('ui.role') }}">
<option value="">{{ __('ui.all_roles') }}</option>
<option value="customer" @selected(request('role')==='customer')>{{ __('ui.member') }}</option>
<option value="admin" @selected(request('role')==='admin')>{{ __('ui.admin') }}</option>
</select><button class="ai-send">{{ __('ui.search') }}</button></form>
<div class="panel-table"><table role="table"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">{{ __('ui.name') }}</th><th role="columnheader" scope="col">{{ __('ui.email') }}</th><th role="columnheader" scope="col">{{ __('ui.role') }}</th><th>{{ __('console.actions') }}</th></tr></thead><tbody role="rowgroup">
@foreach($users as $user)<tr role="row"><td role="cell" class="panel-user-name"><span class="panel-mobile-label" aria-hidden="true">{{ __('ui.name') }}</span>{{ $user->name }}</td><td role="cell"><span class="panel-mobile-label" aria-hidden="true">{{ __('ui.email') }}</span>{{ $user->email }}</td><td role="cell"><span class="panel-mobile-label" aria-hidden="true">{{ __('ui.role') }}</span>{{ $user->isAdmin()?__('ui.admin'):__('ui.member') }}</td><td role="cell"><x-row-actions><form class="panel-form-row" method="post" action="{{ route('dashboard.users.role',$user) }}" data-confirm="{{ __('console.role_confirm') }}">@csrf @method('PUT')
<select name="role" aria-label="{{ __('ui.role') }}: {{ $user->name }}" @if($user->id===auth()->id()) disabled @endif>
<option value="customer" @selected(!$user->isAdmin())>{{ __('ui.member') }}</option><option value="admin" @selected($user->isAdmin())>{{ __('ui.admin') }}</option></select>
<button class="ai-secondary" type="submit" @if($user->id===auth()->id()) disabled @endif>{{ __('ui.save') }}</button></form></x-row-actions></td></tr>@endforeach
</tbody></table></div>{{ $users->links('pagination.ai') }}</section>
@endsection
