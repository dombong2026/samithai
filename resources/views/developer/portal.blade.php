@extends('layouts.panel')
@section('title', __('developer.title'))
@section('width', 'panel-wide developer-portal')
@section('content')
@if($issued !== null)
<section class="panel-card" role="status">
    <h2>{{ __('developer.issued') }}</h2>
    <p>{{ __('developer.once') }}</p>
    <div class="panel-form"><label for="issued-key">{{ __('developer.api_key') }}</label>
    <textarea id="issued-key" rows="2" readonly spellcheck="false" autocomplete="off">{{ $issued }}</textarea></div>
    <p><a href="{{ route('developer') }}">{{ __('developer.done') }}</a></p>
</section>
@endif
<div class="panel-stack">
    <section class="panel-card" id="developer-access">
        <h2>{{ __('developer.access') }}</h2>
        <p>{{ __('developer.status') }}: <strong>{{ __('developer.state_'.($account?->status ?? 'none')) }}</strong></p>
        @if(!$enabled)<p class="panel-notice">{{ __('developer.disabled_service') }}</p>@endif
        @if(!$account)
            <p>{{ __('developer.approval_note') }}</p>
            <form method="post" action="{{ route('developer.access') }}">
                @csrf
                <button class="ai-send" type="submit">{{ __('developer.request_access') }}</button>
            </form>
        @elseif($account->status === 'requested')
            <p>{{ __('developer.pending_note') }}</p>
        @elseif($account->status === 'disabled')
            <p>{{ __('developer.disabled_note') }}</p>
        @endif
    </section>
    <section class="panel-card" id="developer-create-key">
        <h2>{{ __('developer.create') }}</h2>
        <p>{{ __('developer.key_policy') }}</p>
        @if($enabled && $account?->status === 'approved' && $issued === null)
        <form class="panel-form" method="post" action="{{ route('developer.tokens.create') }}">
            @csrf
            <label for="key-label">{{ __('developer.label') }}</label>
            <input id="key-label" name="label" maxlength="80" required value="{{ old('label') }}" autocomplete="off">
            <label for="key-expiry">{{ __('developer.expiry') }}</label>
            <select id="key-expiry" name="expires">
                <option value="30">{{ __('developer.days30') }}</option>
                <option value="90">{{ __('developer.days90') }}</option>
            </select>
            <label for="key-password">{{ __('ui.current_password') }}</label>
            <input id="key-password" type="password" name="current_password" required autocomplete="current-password">
            <button class="ai-send" type="submit">{{ __('developer.create') }}</button>
        </form>
        @else
            <p>{{ __('developer.create_unavailable') }}</p>
        @endif
    </section>
</div>
<section class="panel-card" id="developer-usage">
    <h2>{{ __('developer.usage') }}</h2>
    <p><strong>{{ number_format((int) $tokens->sum('request_count')) }}</strong> {{ __('developer.requests') }}</p>
    <p>{{ __('developer.usage_note') }}</p>
</section>
<section class="panel-card" id="developer-keys">
    <h2>{{ __('developer.keys') }}</h2>
    @if($tokens->isEmpty())
        <p>{{ __('developer.no_keys') }}</p>
    @else
    <div class="panel-table"><table>
        <thead><tr><th>{{ __('developer.label') }}</th><th>{{ __('developer.api_key') }}</th><th>{{ __('developer.expiry') }}</th><th>{{ __('developer.requests') }}</th><th>{{ __('developer.last_used') }}</th><th>{{ __('developer.status') }}</th><th>{{ __('console.actions') }}</th></tr></thead>
        <tbody>
        @foreach($tokens as $token)
        @php($expired = \Illuminate\Support\Carbon::parse($token->expires_at)->isPast())
        <tr>
            <td>{{ $token->label }}</td>
            <td><code>{{ $token->prefix }}…</code></td>
            <td>{{ $token->expires_at }}</td>
            <td>{{ $token->request_count }}</td>
            <td>{{ $token->last_used_at ?? '—' }}</td>
            <td>{{ __($token->revoked_at ? 'developer.revoked' : ($expired ? 'developer.expired' : 'developer.active')) }}</td>
            <td>
                @if(!$token->revoked_at && !$expired)<x-row-actions>
                <form method="post" action="{{ route('developer.tokens.revoke', $token->id) }}" data-confirm="{{ __('console.revoke_confirm') }}">
                    @csrf @method('DELETE')
                    <button class="ai-secondary" type="submit" aria-label="{{ __('developer.revoke') }}: {{ $token->label }}">{{ __('developer.revoke') }}</button>
                </form></x-row-actions>
                @else — @endif
            </td>
        </tr>
        @endforeach
        </tbody>
    </table></div>
    @endif
</section>
<section class="panel-card" id="developer-quickstart">
    <h2>{{ __('developer.quickstart') }}</h2>
    <p>{{ __('developer.api_note') }}</p>
    <p><code>GET {{ url('/api/v1/models') }}</code></p>
    <p><code>GET {{ url('/api/v1/providers') }}</code></p>
    <p><code>GET {{ url('/api/v1/tasks') }}</code></p>
    <p><code>GET {{ url('/api/v1/usage') }}</code></p>
    <p><code>POST {{ url('/api/v1/chat') }}</code></p>
    <p><code>Authorization: Bearer YOUR_API_KEY</code></p>
    <p><code>Content-Type: application/json</code></p>
    <p>{{ __('developer.example') }}</p>
    <pre><code>{"model":"APPROVED_MODEL","messages":[{"role":"user","content":"Hello"}]}</code></pre>
    <h3>{{ __('developer.task_example_title') }}</h3>
    <p>{{ __('developer.task_example_note') }}</p>
    <pre><code>{"model":"APPROVED_MODEL","messages":[{"role":"user","content":"The library opens at 8 a.m."}],"task":{"kind":"translator","primary":"en","secondary":"km"}}</code></pre>
    <p>{{ __('developer.limits') }}</p>
    <h3>{{ __('site.files') }}</h3>
    <p>{{ __('site.files_api_hint') }}</p>
    <p><code>GET {{ url('/api/v1/capabilities') }}</code></p>
    <p><code>GET {{ url('/api/v1/files') }}</code></p>
    <p><code>POST {{ url('/api/v1/files') }}</code> · multipart/form-data (file)</p>
    <p><code>GET {{ url('/api/v1/files') }}/FILE_ID</code></p>
    <p><code>GET {{ url('/api/v1/files') }}/FILE_ID/download</code></p>
    <p><code>DELETE {{ url('/api/v1/files') }}/FILE_ID</code></p>
</section>
@endsection
