@extends('layouts.workspace')
@section('title','Administration')
@section('breadcrumb','Administration / Overview')
@section('heading','Samith AI administration')
@section('subtitle','Manage accounts, support, content and system health.')
@section('toolbar')
<a class="btn" href="{{ route('dashboard.system') }}">System health</a>
<a class="btn primary" href="{{ route('dashboard.users') }}">Manage users</a>
@endsection
@section('content')
<div class="admin-dashboard">
<section class="admin-hero-panel"><div><h2>Manage Samith AI</h2><p>{{ config('ai_workspace.enabled') ? 'AI workspace access is enabled. Check system health before release.' : __('webui.engine_pending') }}</p></div><div class="admin-hero-actions"><a class="btn primary" href="{{ route('dashboard.support') }}">Support inbox</a><a class="btn admin-hero-secondary" href="{{ route('home') }}">View website</a></div></section>
@include('partials.workspace-launchpad', ['context' => 'admin'])
@include('partials.workspace-task-summary', ['taskSectionId' => 'admin-tasks-heading'])
<div class="admin-section-heading"><h2>Platform overview</h2></div>
<div class="admin-metrics">
<a class="admin-metric" href="{{ route('dashboard.users') }}"><span>Registered accounts</span><strong>{{ number_format($usersCount) }}</strong></a>
<a class="admin-metric" href="{{ route('dashboard.support') }}"><span>Open support tickets</span><strong>{{ number_format($supportOpenCount) }}</strong></a>
<a class="admin-metric" href="{{ route('dashboard.content','posts') }}"><span>Published content</span><strong>{{ number_format($publishedContentCount) }}</strong></a>
</div>
@include('partials.workspace-activity', ['activityHeadingId'=>'admin-activity-heading','activityTitle'=>'Recent administrative activity','activityDescription'=>'Recorded platform and workspace changes.'])
</div>
@endsection
