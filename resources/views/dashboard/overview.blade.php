@extends('layouts.panel')
@section('title',__('console.overview'))
@section('width','panel-wide')
@section('content')
<section class="overview" data-overview data-endpoint="{{ route('dashboard.overview.data') }}" data-failure="{{ __('console.refresh_failed') }}">
    <div class="overview-toolbar"><span class="overview-live"><span></span>{{ __('console.live') }}</span><span>{{ __('console.updated') }}: <time data-updated datetime="{{ $stats['updated'] }}">{{ $stats['updated'] }}</time></span><button type="button" class="ai-secondary" data-refresh><x-nav-icon name="refresh"/> {{ __('console.refresh') }}</button></div>
    <p class="panel-hint">{{ __('console.period') }}</p><p hidden role="status" data-refresh-error></p>
    <div class="overview-metrics">
    @foreach($stats['metrics'] as $key=>$value)
        <div class="panel-card overview-stat"><span>{{ __('console.'.$key) }}</span><strong data-metric="{{ $key }}">{{ number_format($value) }}</strong></div>
    @endforeach
    </div>
    <div class="overview-charts">
    @foreach(['roles'=>'account_roles','content'=>'content_status'] as $group=>$heading)
        <section class="panel-card"><h2>{{ __('console.'.$heading) }}</h2>
            <div class="overview-chart" data-chart="{{ $group }}">
                <svg viewBox="0 0 120 120" role="img" aria-label="{{ __('console.'.$heading) }}"><circle class="donut-base" cx="60" cy="60" r="46" fill="none" stroke-width="16"/>
                @foreach($stats[$group] as $key=>$value)<circle class="donut-segment donut-{{ $loop->index }}" data-segment="{{ $key }}" cx="60" cy="60" r="46" fill="none" stroke-width="16" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 60 60)"/>@endforeach
                <text x="60" y="64" text-anchor="middle" data-chart-total>{{ array_sum($stats[$group]) }}</text></svg>
                <ul class="overview-legend">@foreach($stats[$group] as $key=>$value)<li><span class="legend-dot donut-{{ $loop->index }}"></span><span>{{ __('console.'.$key) }}</span><strong data-count="{{ $key }}">{{ $value }}</strong></li>@endforeach</ul>
            </div>
        </section>
    @endforeach
    </div>
    <section class="panel-card"><h2>{{ __('console.activity') }}</h2><div class="overview-activity">
    @foreach($stats['days'] as $day)<div class="overview-day"><strong data-day-count>{{ $day['count'] }}</strong><div class="overview-bar"><svg viewBox="0 0 30 100" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="100" width="30" height="0" rx="3" data-day-bar/></svg></div><time data-day-date datetime="{{ $day['date'] }}">{{ substr($day['date'],5) }}</time></div>@endforeach
    </div></section>
</section>
@endsection
