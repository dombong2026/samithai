@extends('layouts.panel')
@section('title',__('site.files'))
@section('width','panel-wide')
@section('content')
<a class="storage-back" href="{{ route('dashboard.settings.storage') }}">{{ __('site.all_storage') }}</a>
<p>{{ __('site.files_intro') }}</p>
<div class="panel-stack">
    <section class="panel-card">
        <h2>{{ __('site.files_upload') }}</h2>
        @if($providers)
        <form class="panel-form" method="post" enctype="multipart/form-data" action="{{ route('dashboard.settings.files.store') }}">@csrf
            <label for="file-provider">{{ __('site.files_provider') }}</label>
            <select name="provider" id="file-provider" required>@foreach($providers as $slot=>$label)<option value="{{ $slot }}">{{ $label }}</option>@endforeach</select>
            <label for="managed-file">{{ __('site.files_file') }}</label>
            <input type="file" name="file" id="managed-file" accept=".pdf,.txt,.md,.csv,.png,.jpg,.jpeg,.webp" required>
            <p class="panel-hint">{{ __('site.files_limits') }}</p>
            <button class="ai-send" type="submit">{{ __('site.files_upload') }}</button>
        </form>
        @else<p>{{ __('site.files_verify_first') }}</p>@endif
    </section>
    <section class="panel-card">
        <h2>{{ __('site.files_developer_policy') }}</h2>
        <p>{{ __('site.files_policy_hint') }}</p>
        <form class="panel-form" method="post" action="{{ route('dashboard.settings.files.policy') }}">@csrf @method('PUT')
            <label for="files-policy">{{ __('site.files_provider') }}</label>
            <select name="provider" id="files-policy">
                <option value="none" @selected($policy==='none')>{{ __('site.disabled') }}</option>
                @foreach($providers as $slot=>$label)<option value="{{ $slot }}" @selected($policy===$slot)>{{ $label }}</option>@endforeach
                @if($policy!=='none' && !isset($providers[$policy]))<option value="none" selected>{{ __('site.files_verify_first') }}</option>@endif
            </select>
            <button class="ai-send" type="submit">{{ __('site.save') }}</button>
        </form>
    </section>
</div>
<section class="panel-card">
    <h2>{{ __('site.files_inventory') }}</h2>
    @if($files->isEmpty())<p>{{ __('site.empty') }}</p>@else
        <div class="panel-table"><table>
            <thead><tr><th>{{ __('site.files_file') }}</th><th>{{ __('site.files_provider') }}</th><th>{{ __('site.files_size') }}</th><th>{{ __('site.files_owner') }}</th><th>{{ __('site.status') }}</th><th>{{ __('site.actions') }}</th></tr></thead>
            <tbody>
            @foreach($files as $file)
            <tr><td>{{ $file->name }}</td><td>{{ \App\Services\SiteIntegrations::STORAGE[$file->provider]??$file->provider }}</td><td>{{ number_format($file->bytes/1024,1) }} KiB</td><td>{{ $file->user_id }}</td><td>{{ __('site.files_state_'.$file->state) }}</td>
            <td><x-row-actions>
                @if($file->state==='ready')<a class="ai-secondary" href="{{ route('dashboard.settings.files.download',$file->id) }}">{{ __('site.files_download') }}</a>@endif
                <form method="post" action="{{ route('dashboard.settings.files.destroy',$file->id) }}" data-confirm="{{ __('console.delete_confirm') }}">@csrf @method('DELETE')
                    <label class="panel-check"><input type="checkbox" name="confirm_delete" value="1" required> {{ __('site.files_confirm_delete') }}</label>
                    <button class="ai-secondary" type="submit">{{ __('site.files_delete') }}</button>
                </form>
            </x-row-actions></td></tr>
            @endforeach
            </tbody>
        </table></div>
        {{ $files->links() }}
    @endif
</section>
@endsection
