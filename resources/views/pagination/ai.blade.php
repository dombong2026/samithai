@if ($paginator->hasPages())
<nav class="panel-form-row" aria-label="{{ __('ui.pages') }}">
@if ($paginator->onFirstPage())<span aria-disabled="true">{{ __('ui.previous') }}</span>@else<a class="ai-secondary" href="{{ $paginator->previousPageUrl() }}" rel="prev">{{ __('ui.previous') }}</a>@endif
<span>{{ $paginator->currentPage() }} / {{ $paginator->lastPage() }}</span>
@if($paginator->hasMorePages())<a class="ai-secondary" href="{{ $paginator->nextPageUrl() }}" rel="next">{{ __('ui.next') }}</a>@else<span aria-disabled="true">{{ __('ui.next') }}</span>@endif
</nav>
@endif
