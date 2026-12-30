@extends('layouts.panel')
@section('title', __('developer.admin'))
@section('width','panel-wide')
@section('content')
<p><a href="{{ route('dashboard') }}">{{ __('ai.admin') }}</a> · <a href="{{ route('developer') }}">{{ __('developer.title') }}</a></p>
@if(!$enabled)<p class="panel-notice">{{ __('developer.disabled_service') }}</p>@endif
<section class="panel-card">
    <h2>{{ __('developer.access') }} · {{ $accounts->total() }}</h2>
    <p>{{ __('developer.admin_note') }}</p>
    <div class="panel-table"><table>
        <thead><tr><th>{{ __('ui.name') }}</th><th>{{ __('ui.email') }}</th><th>{{ __('developer.status') }}</th><th>{{ __('developer.requests') }}</th><th>{{ __('console.actions') }}</th></tr></thead>
        <tbody>
        @forelse($accounts as $account)
        <tr>
            <td>{{ $account->name }}</td><td>{{ $account->email }}</td>
            <td>{{ __('developer.state_'.$account->status) }}</td>
            <td>{{ $account->requests }}</td>
            <td><x-row-actions>
                <form method="post" class="panel-form-row" data-confirm="{{ __('console.status_confirm') }}" action="{{ route('dashboard.developers.status', ['user'=>$account->user_id]) }}">
                    @csrf @method('PUT')
                    <select name="status" aria-label="{{ __('developer.status') }}: {{ $account->name }}">
                        <option value="approved" @selected($account->status === 'approved')>{{ __('developer.state_approved') }}</option>
                        <option value="disabled" @selected($account->status === 'disabled')>{{ __('developer.state_disabled') }}</option>
                    </select>
                    <button type="submit" class="ai-secondary">{{ __('ui.save') }}</button>
                </form></x-row-actions>
            </td>
        </tr>
        @empty
        <tr><td colspan="5">{{ __('developer.no_accounts') }}</td></tr>
        @endforelse
        </tbody>
    </table></div>
    {{ $accounts->links('pagination.ai') }}
</section>
@endsection
