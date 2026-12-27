{{-- The interface rollout is independent of enabling inference. No model claims or demo answers. --}}
<section class="webui-portal" aria-labelledby="webui-heading" id="ai-tools">
    <div class="container webui-portal-inner">
        <div class="webui-intro">
            <span class="webui-mark"><x-nav-icon name="spark"/></span>
            <h1 id="webui-heading">{{ __('webui.heading') }}</h1>
            <p>{{ __('webui.intro') }}</p>
            @if(!config('ai_workspace.enabled'))
                <div class="webui-status" role="status"><x-nav-icon name="clock"/><div><strong>{{ __('webui.engine_pending') }}</strong><span>{{ __('webui.pending_detail') }}</span></div></div>
            @endif
            <div class="webui-actions">
                @if(config('ai_workspace.enabled'))
                    <a class="webui-primary" href="{{ route('ai.workspace') }}">{{ __('ai.open_workspace') }} <x-nav-icon name="arrow-up-right"/></a>
                @else
                    @auth
                        <a class="webui-primary" href="{{ route('account') }}">{{ __('ui.account') }} <x-nav-icon name="arrow-up-right"/></a>
                    @else
                        <a class="webui-primary" href="{{ route('login') }}">{{ __('ui.login') }} <x-nav-icon name="arrow-up-right"/></a>
                        @if(\App\Support\FrontendPageAvailability::enabled('register'))
                            <a class="webui-secondary" href="{{ route('register') }}">{{ __('ui.register') }}</a>
                        @endif
                    @endauth
                @endif
                @if(\App\Support\FrontendPageAvailability::enabled('catalog'))
                    <a class="webui-secondary" href="{{ route('prompts.index') }}">{{ __('ai.marketplace') }}</a>
                @endif
            </div>
            <div class="webui-languages" aria-label="{{ __('ui.language') }}">
                <a href="{{ route('language.switch','en') }}" lang="en" @if(app()->getLocale()==='en') aria-current="true" @endif>English</a>
                <a href="{{ route('language.switch','km') }}" lang="km" @if(app()->getLocale()==='km') aria-current="true" @endif>ខ្មែរ</a>
            </div>
        </div>
        <div class="webui-tool-panel">
            <h2>{{ __('webui.ai_tools') }}</h2>
            @foreach(['assistant'=>'spark','writer'=>'edit','developer'=>'pages','translator'=>'language'] as $tool => $icon)
                <div class="webui-tool">
                    <span class="webui-tool-icon"><x-nav-icon :name="$icon"/></span>
                    <div><h3>{{ __('ai.tasks.'.($tool === 'assistant' ? $tool : $tool.'.label')) }}</h3><p>{{ __('webui.tools.'.$tool) }}</p></div>
                </div>
            @endforeach
            <p class="webui-privacy"><x-nav-icon name="policies"/> {{ __('webui.privacy') }}</p>
        </div>
    </div>
</section>
