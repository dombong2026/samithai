@extends('layouts.workspace')
@section('title','My workspace')
@section('breadcrumb','Account / Overview')
@section('heading','My workspace')
@section('subtitle','Access your AI tools, tasks and account settings.')
@section('toolbar')
@if(config('ai_workspace.enabled'))<a class="btn primary" href="{{ route('ai.workspace') }}">{{ __('ai.open_workspace') }}</a>@endif
@endsection
@section('content')
<div class="account-dashboard-premium">
<div class="account-welcome"><div class="account-welcome-text">
<h2>{{ __('webui.heading') }}</h2><p>{{ __('webui.intro') }}</p>
@if(!config('ai_workspace.enabled'))<p role="status">{{ __('webui.engine_pending') }}</p>@endif
</div><div class="account-welcome-actions"><a class="btn primary" href="{{ config('ai_workspace.enabled') ? route('ai.workspace') : route('home').'#ai-tools' }}">{{ __('webui.ai_tools') }} <x-nav-icon name="arrow-up-right"/></a></div></div>
@include('partials.workspace-launchpad', ['context' => 'account'])
@include('partials.workspace-task-summary', ['taskSectionId' => 'account-tasks-heading'])
<section class="workspace-pulse-panel"><div class="workspace-pulse-header"><h2>Account & support</h2></div>
<div class="workspace-pulse-grid">
<a class="workspace-pulse-stat" href="{{ route('account.support') }}"><span>Open support tickets</span><strong>{{ number_format($openTicketsCount) }}</strong><small>Review requests</small></a>
<a class="workspace-pulse-stat" href="{{ route('account.settings') }}"><span>Email verification</span><strong class="workspace-pulse-word">{{ auth()->user()->hasVerifiedEmail() ? 'Verified' : 'Pending' }}</strong><small>Account security</small></a>
</div></section>
@include('partials.workspace-activity', ['activityHeadingId'=>'account-activity-heading','activityTitle'=>'Your recent account activity','activityDescription'=>'Only actions recorded for your signed-in account.'])
</div>
@endsection
