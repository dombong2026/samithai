@extends('layouts.panel')
@section('title',__('site.manager_'.$kind).' · '.($item->exists?__('site.edit'):__('site.create')))
@section('width','panel-wide')
@section('content')
<a href="{{ route('dashboard.content.index',$kind) }}">{{ __('site.all_'.$kind) }}</a>
@if($kind==='policies')<p class="panel-hint">{{ __('site.policy_notice') }}</p>@endif
<section class="panel-card">
<form method="post" enctype="multipart/form-data" class="panel-form site-content-form" action="{{ $item->exists ? route('dashboard.content.update',[$kind,$item->id]) : route('dashboard.content.store',$kind) }}">
    @csrf @if($item->exists) @method('PUT') @endif
    <input type="hidden" name="revision" value="{{ $item->revision??0 }}">
    <label for="site-title">{{ __('site.title') }}</label>
    <input id="site-title" name="title" required maxlength="200" value="{{ old('title',$item->title) }}">
    <label for="site-slug">{{ __('site.slug') }}</label>
    <input id="site-slug" name="slug" required maxlength="120" pattern="[a-z0-9]+(-[a-z0-9]+)*" value="{{ old('slug',$item->slug) }}" placeholder="privacy-policy">
    <label for="site-locale">{{ __('ui.language') }}</label>
    <select id="site-locale" name="locale">@foreach(config('samith.locales') as $code=>$label)<option value="{{ $code }}" @selected(old('locale',$item->locale)===$code)>{{ $label }}</option>@endforeach</select>
    @if($kind==='policies')
        <label for="policy-category">{{ __('site.category') }}</label>
        <select id="policy-category" name="category" required>@foreach(\App\Models\SiteContent::CATEGORIES as $category)<option value="{{ $category }}" @selected(old('category',$item->category)===$category)>{{ __('site.category_'.$category) }}</option>@endforeach</select>
        <label for="policy-jurisdiction">{{ __('site.jurisdiction') }}</label>
        <input id="policy-jurisdiction" name="jurisdiction" maxlength="120" value="{{ old('jurisdiction',$item->jurisdiction) }}">
        <label for="policy-effective">{{ __('site.effective_date') }}</label>
        <input id="policy-effective" name="effective_date" type="date" value="{{ old('effective_date',$item->effective_date?->format('Y-m-d')) }}">
    @endif
    @if($kind==='posts')
    <label for="post-category">{{ __('platform.post_category') }}</label><input id="post-category" name="post_category" maxlength="100" value="{{ old('post_category',$item->post_category) }}">
    <label for="author-name">{{ __('platform.author_name') }}</label><input id="author-name" name="author_name" maxlength="100" value="{{ old('author_name',$item->author_name) }}">
    <label for="featured-image">{{ __('platform.featured_image') }}</label><input id="featured-image" name="featured_image" type="file" accept="image/png,image/jpeg,image/webp"><p class="panel-hint">{{ __('platform.featured_hint') }} @if($item->featured_media) · {{ __('site.configured') }} @endif</p>
    @endif
    <label for="site-summary">{{ __('site.summary') }}</label>
    <textarea id="site-summary" name="summary" rows="3" maxlength="500">{{ old('summary',$item->summary) }}</textarea>
    <label for="site-body">{{ __('site.body') }}</label>
    <div class="content-editor" data-editor data-preview-url="{{ route('dashboard.content.preview') }}" data-error="{{ __('console.preview_empty') }}">
        <div class="editor-tabs"><button type="button" class="ai-secondary" data-editor-source aria-pressed="true">{{ __('console.source') }}</button><button type="button" class="ai-secondary" data-editor-preview aria-pressed="false">{{ __('console.preview') }}</button><span data-editor-count></span></div>
        <div class="editor-toolbar" role="group" aria-label="{{ __('console.editor') }}">
            @foreach(['heading'=>'H2','subheading'=>'H3','bold'=>'B','italic'=>'I','bullet'=>'•','numbered'=>'1.','quote'=>'“','code'=>'</>','table'=>'▦','divider'=>'—','link'=>'↗','undo'=>'↶','redo'=>'↷'] as $action=>$symbol)
            <button type="button" data-editor-action="{{ $action }}" title="{{ __('console.'.$action) }}" aria-label="{{ __('console.'.$action) }}">{{ $symbol }}</button>
            @endforeach
        </div>
        <div class="editor-link" hidden><input type="url" data-link-url placeholder="https://" aria-label="{{ __('console.link_url') }}"><input type="text" data-link-text aria-label="{{ __('console.link_text') }}" placeholder="{{ __('console.link_text') }}"><button type="button" class="ai-secondary" data-link-insert>{{ __('console.insert') }}</button></div>
        <textarea id="site-body" name="body" rows="18" required maxlength="100000">{{ old('body',$item->body) }}</textarea>
        <div class="editor-preview" data-preview-output hidden></div>
    </div>
    <p class="panel-hint">{{ __('console.editor_note') }}</p>
    <div class="panel-form-row">
        <button class="ai-send" name="action" value="publish" type="submit">{{ __('site.publish') }}</button>
        <button class="ai-secondary" name="action" value="draft" type="submit">{{ $item->status==='published'?__('site.unpublish_draft'):__('site.save_draft') }}</button>
        @if($item->status==='published') <a href="{{ $item->publicUrl() }}">{{ __('site.view_live') }}</a> @endif
    </div>
</form>
</section>
@if($item->exists && $kind==='posts')
<section class="panel-card"><h2>{{ __('platform.feedback') }}</h2>
@forelse(DB::table('site_post_feedback')->where('content_id',$item->id)->latest('updated_at')->limit(100)->get() as $entry)
<p><strong>{{ $entry->helpful?__('platform.yes'):__('platform.no') }}</strong> · {{ $entry->updated_at }} · {{ __('platform.feedback_user') }} {{ $entry->user_id }}</p><p>{{ $entry->note }}</p>
@empty<p>{{ __('site.empty') }}</p>@endforelse
</section>
@endif
@if($item->exists)
<section class="panel-card">
    <h2>{{ __('site.versions') }}</h2>
    @forelse($versions as $version)
        <p><a href="{{ route('dashboard.content.version',[$kind,$item->id,$version->revision]) }}">{{ __('site.revision') }} {{ $version->revision }}</a> · {{ $version->created_at }}</p>
    @empty<p>{{ __('site.empty_versions') }}</p>@endforelse
    {{ $versions->links('pagination::simple-bootstrap-5') }}
    @if($item->status!=='archived')
        <form method="post" action="{{ route('dashboard.content.archive',[$kind,$item->id]) }}" data-confirm="{{ __('console.archive_confirm') }}">@csrf @method('DELETE')
            <button class="ai-secondary ai-danger" type="submit">{{ __('site.archive') }}</button>
        </form>
    @endif
</section>
@endif
@endsection
