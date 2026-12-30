@extends('layouts.panel')
@section('title',__('site.manager_'.$kind))
@section('width','panel-wide')
@section('content')
<div class="panel-form-row">
    <h2>{{ __('site.all_'.$kind) }}</h2>
    <a class="ai-send panel-link" href="{{ route('dashboard.content.create',$kind) }}">{{ __('site.create') }}</a>
    <a class="ai-secondary panel-link" href="{{ route('site.index',[app()->getLocale(),$kind]) }}">{{ __('site.view_live') }}</a>
</div>
@if($kind==='policies')
<section class="panel-card"><h2>{{ __('platform.policy_templates') }}</h2><p>{{ __('console.templates_notice') }}</p><form method="post" action="{{ route('dashboard.content.templates') }}">@csrf<button class="ai-secondary" type="submit">{{ __('console.templates_upgrade') }}</button></form></section>
@endif
<div class="panel-card panel-table"><table><thead><tr><th>{{ __('site.title') }}</th><th>{{ __('ui.language') }}</th><th>{{ __('site.status') }}</th><th>{{ __('site.updated') }}</th><th>{{ __('site.actions') }}</th></tr></thead>
<tbody>@forelse($items as $item)
<tr><td>{{ $item->title }}</td><td>{{ config('samith.locales.'.$item->locale,$item->locale) }}</td><td>{{ __('site.'.$item->status) }}</td><td>{{ $item->updated_at->format('Y-m-d H:i') }}</td>
<td><x-row-actions><a href="{{ route('dashboard.content.edit',[$kind,$item->id]) }}">{{ __('site.edit') }}</a>
@if($item->status==='published')<a href="{{ $item->publicUrl() }}">{{ __('site.view_live') }}</a>@endif
@if($item->status!=='archived')<form method="post" action="{{ route('dashboard.content.archive',[$kind,$item->id]) }}" data-confirm="{{ __('console.archive_confirm') }}">@csrf @method('DELETE')<button class="ai-secondary ai-danger" type="submit">{{ __('site.archive') }}</button></form>@endif
</x-row-actions></td></tr>
@empty<tr><td colspan="5">{{ __('site.empty') }}</td></tr>@endforelse</tbody></table></div>
{{ $items->links('pagination::simple-bootstrap-5') }}
@endsection
