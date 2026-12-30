<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale() === 'ar' ? 'rtl' : 'ltr' }}" data-theme="light">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <link rel="icon" href="{{ \App\Services\SiteMedia::brandUrl('favicon') }}">
    <title>{{ __('ai.workspace') }} — Samith AI</title>
    <link rel="stylesheet" href="{{ asset('assets/ai-v2.css') }}?v={{ filemtime(public_path('assets/ai-v2.css')) }}">
    <script defer src="{{ asset('assets/pdf-text.js') }}?v={{ filemtime(public_path('assets/pdf-text.js')) }}"></script>
    <script defer src="{{ asset('assets/office-text.js') }}?v={{ filemtime(public_path('assets/office-text.js')) }}"></script>
    <script defer src="{{ asset('assets/conversation-export.js') }}?v={{ filemtime(public_path('assets/conversation-export.js')) }}"></script>
    <link rel="stylesheet" href="{{ asset('assets/knowledge-library.css') }}?v={{ filemtime(public_path('assets/knowledge-library.css')) }}">
    <script defer src="{{ asset('assets/image-review.js') }}?v={{ filemtime(public_path('assets/image-review.js')) }}"></script>
    <script defer src="{{ asset('assets/ocr.js') }}?v={{ filemtime(public_path('assets/ocr.js')) }}"></script>
    <script defer src="{{ asset('assets/scan-pdf.js') }}?v={{ filemtime(public_path('assets/scan-pdf.js')) }}"></script>
    <script defer src="{{ asset('assets/knowledge-library.js') }}?v={{ filemtime(public_path('assets/knowledge-library.js')) }}"></script>
    <script defer src="{{ asset('assets/ai-v2.js') }}?v={{ filemtime(public_path('assets/ai-v2.js')) }}"></script>
<link rel="stylesheet" href="{{ asset('assets/platform-toasts.css') }}?v={{ filemtime(public_path('assets/platform-toasts.css')) }}">
<script defer src="{{ asset('assets/platform-toasts.js') }}?v={{ filemtime(public_path('assets/platform-toasts.js')) }}"></script>
</head>
<body class="ai-body" data-ai-workspace
    data-workspace-url="{{ route('locale.home', app()->getLocale()) }}" data-initial-conversation="{{ $initialConversationId ?? '' }}"
    data-auto-model="{{ __('ai.auto_model') }}" data-new-chat="{{ __('ai.new_chat') }}"
    data-models-url="{{ route('ai.models') }}"
    data-providers-url="{{ app(\App\Services\FreeAiRouter::class)->enabled() ? route('ai.providers') : '' }}" data-mixed-auto="{{ __('providers.mixed_auto') }}" data-paid-consent="{{ __('providers.paid_consent') }}" data-paid-label="{{ __('providers.paid') }}" data-free-label="{{ __('providers.free') }}" data-free-exhausted="{{ __('ai.free_exhausted') }}" data-free-auto="{{ __('ai.free_auto') }}"
    data-free-provider-consent="{{ __('ai.free_provider_consent') }}" data-provider-cooldown="{{ __('ai.provider_cooldown') }}" data-history-url="{{ route('ai.conversations.index') }}"
    data-knowledge-index-enabled="{{ config('ai_workspace.semantic_enabled') === true && config('ai_workspace.index_enabled') === true ? 'true' : 'false' }}"
    data-knowledge-semantic-enabled="{{ config('ai_workspace.semantic_enabled') === true ? 'true' : 'false' }}"
    data-knowledge-url="{{ route('ai.knowledge.index') }}"
    data-search-url="{{ route('ai.conversations.search') }}"
    data-searching="{{ __('ai.searching') }}" data-search-results="{{ __('ai.search_results') }}"
    data-search-invalid="{{ __('ai.search_invalid') }}" data-search-draft="{{ __('ai.search_draft') }}"
    data-report-coverage="{{ __('ai.report_coverage') }}" data-report-uncited="{{ __('ai.report_uncited') }}"
    data-report-inspect-uncited="{{ __('ai.report_inspect_uncited') }}"
    data-report-sources="{{ __('ai.report_sources') }}" data-report-warning="{{ __('ai.report_warning') }}"
    data-reuse="{{ __('ai.reuse') }}" data-reused="{{ __('ai.reused') }}"
    data-loading="{{ __('ai.loading_models') }}" data-ready="{{ __('ai.ready') }}"
    data-empty="{{ __('ai.no_models') }}" data-unavailable="{{ __('ai.unavailable') }}"
    data-invalid="{{ __('ai.invalid') }}" data-busy="{{ __('ai.busy') }}" data-quality="{{ __('ai.quality') }}" data-khmer-unavailable="{{ __('ai.khmer_unavailable') }}"
    data-working="{{ __('ai.working') }}" data-user="{{ __('ai.you') }}"
    data-assistant="{{ __('ai.reply') }}" data-error="{{ __('ai.error') }}"
    data-expired="{{ __('ai.session_expired') }}" data-model-unavailable="{{ __('ai.model_unavailable') }}"
    data-conflict="{{ __('ai.conflict') }}" data-limit="{{ __('ai.limit') }}" data-cancelled="{{ __('ai.cancelled') }}"
    data-cancelling="{{ __('ai.cancelling') }}" data-history-empty="{{ __('ai.history_empty') }}"
    data-response-limit="{{ __('ai.response_limit') }}" data-continue-reply="{{ __('ai.continue_reply') }}" data-continue-prompt="{{ __('ai.continue_prompt') }}"
    data-no-results="{{ __('ai.no_results') }}" data-copy="{{ __('ai.copy') }}"
    data-task-labels="{{ json_encode(__('ai.tasks'), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR) }}"
    data-copied="{{ __('ai.copied') }}" data-interrupted="{{ __('ai.interrupted') }}">
    <template id="ai-copy-icon"><x-nav-icon name="copy"/></template>
    <template id="ai-draft-icon"><x-nav-icon name="edit"/></template>
    <template id="ai-copied-icon"><x-nav-icon name="check"/></template>
    <div class="ai-shell" data-shell>
        <aside id="ai-sidebar" class="ai-sidebar" aria-label="{{ __('ai.navigation') }}">
            <a href="{{ route('home') }}" class="ai-brand">
                <span class="ai-mark"><img src="{{ \App\Services\SiteMedia::brandUrl('logo') }}" width="40" height="40" alt=""></span>
                <span>Samith AI</span>
            </a>
            <button type="button" class="ai-new-chat" id="ai-new-chat">
                <x-nav-icon name="plus"/> {{ __('ai.new_chat') }}
            </button>
            <nav class="ai-nav" aria-label="{{ __('ai.nav_knowledge') }}">
                <h2 class="ai-nav-heading">{{ __('ai.nav_knowledge') }}</h2>
                <button type="button" class="ai-tool-link" id="knowledge-open"><x-nav-icon name="knowledge"/> <span data-knowledge-label="open">Knowledge library</span></button>
            </nav>
            <section class="ai-history" aria-labelledby="ai-history-heading">
                <div class="ai-history-heading"><h2 id="ai-history-heading">{{ __('ai.history') }}</h2>
                    <button type="button" class="ai-history-refresh" id="ai-history-refresh" aria-label="{{ __('ai.refresh_history') }}">{{ __('ai.refresh_history') }}</button></div>
                <label class="ai-sr-only" for="ai-history-search">{{ __('ai.search_history') }}</label>
                <input id="ai-history-search" type="search" maxlength="100" placeholder="{{ __('ai.search_history') }}" autocomplete="off">
                <button type="button" class="ai-secondary ai-search-open" id="ai-search-open">{{ __('ai.search_messages') }}</button>
                <div id="ai-history-status" class="ai-history-status" role="status"></div>
                <div id="ai-history-list" class="ai-history-list"></div>
            </section>
            <div class="ai-sidebar-bottom">
                <details class="ai-dropdown ai-profile-menu" id="ai-profile-menu">
                    <summary class="ai-profile-trigger" aria-label="{{ __('ai.profile_menu') }}" title="{{ __('ai.profile_menu') }}">
                        <span class="ai-profile-avatar"><x-nav-icon name="account"/></span>
                        <span class="ai-profile-name">{{ auth()->user()->name }}</span><x-nav-icon name="chevron"/>
                    </summary>
                    <div class="ai-popup ai-profile-popup">
                        <nav class="ai-nav ai-account-nav" aria-label="{{ __('ai.nav_account') }}">
                            <h2 class="ai-nav-heading">{{ __('ai.nav_account') }}</h2>
                            <a href="{{ route('account.settings') }}"><x-nav-icon name="account"/> {{ __('ai.account') }}</a>
                            @if(auth()->user()->isAdmin())
                                <a href="{{ route('dashboard') }}"><x-nav-icon name="dashboard"/> {{ __('ai.admin') }}</a>
                            @endif
                            @if(\Illuminate\Support\Facades\Route::has('developer'))
                                <a href="{{ route('developer') }}"><x-nav-icon name="key"/> {{ __('developer.title') }}</a>
                            @endif
                        </nav>
                        <h2 class="ai-nav-heading">{{ __('ai.nav_help') }}</h2>
                        <a class="ai-account" href="{{ route('support.center') }}"><x-nav-icon name="support"/> {{ __('ui.support') }}</a>
                        <a class="ai-account" href="{{ route('privacy') }}"><x-nav-icon name="policies"/> {{ __('ui.privacy') }}</a>
                        @foreach(['policies','pages','posts'] as $kind)
                        <a class="ai-account" href="{{ route($kind.'.index') }}"><x-nav-icon name="pages"/><span>{{ __('site.public_'.$kind) }}</span></a>
                        @endforeach
                        <form method="post" action="{{ route('logout') }}">
                            @csrf
                            <button type="submit" class="ai-logout"><x-nav-icon name="logout"/> {{ __('ai.sign_out') }}</button>
                        </form>
                    </div>
                </details>
            </div>
        </aside>
        <main class="ai-main">
            <header class="ai-header">
                <button class="ai-icon-button" id="ai-menu" aria-label="{{ __('ai.toggle_sidebar') }}" aria-controls="ai-sidebar" aria-expanded="true"><x-nav-icon name="sidebar"/></button>
                <h1 class="ai-header-title" id="ai-conversation-title">{{ __('ai.new_chat') }}</h1>
                <details class="ai-dropdown ai-conversation-menu" id="ai-conversation-bar" hidden>
                    <summary id="ai-conversation-actions" class="ai-icon-button" aria-label="{{ __('ai.conversation_actions') }}" title="{{ __('ai.conversation_actions') }}"><x-nav-icon name="more-vertical"/></summary>
                    <div class="ai-popup ai-conversation-popup">
                        <button type="button" class="ai-secondary" id="ai-rename">{{ __('ai.rename') }}</button>
                        <label class="ai-sr-only" for="ai-export-format">{{ __('ai.export_format') }}</label>
                        <select id="ai-export-format" class="ai-export-format">
                            <option value="txt">{{ __('ai.export_txt') }}</option>
                            <option value="md">{{ __('ai.export_md') }}</option>
                            <option value="json">{{ __('ai.export_json') }}</option>
                            <option value="report-md" disabled>{{ __('ai.export_report_md') }}</option>
                            <option value="report-json" disabled>{{ __('ai.export_report_json') }}</option>
                        </select>
                        <button type="button" class="ai-secondary" id="ai-export">{{ __('ai.export_file') }}</button>
                        <button type="button" class="ai-secondary ai-danger" id="ai-delete">{{ __('ai.delete') }}</button>
                    </div>
                </details>

                <div class="ai-header-end">
                    <div class="ai-languages" aria-label="{{ __('ui.language') }}">
                        <a href="{{ route('language.switch','en') }}" lang="en" @if(app()->getLocale()==='en') aria-current="true" @endif>EN</a>
                        <a href="{{ route('language.switch','km') }}" lang="km" @if(app()->getLocale()==='km') aria-current="true" @endif>ខ្មែរ</a>
                    </div>
                    <button type="button" class="ai-icon-button" id="ai-theme" aria-label="{{ __('ai.toggle_theme') }}" aria-pressed="false"><span class="ai-moon"><x-nav-icon name="moon"/></span><span class="ai-sun"><x-nav-icon name="sun"/></span></button>
                </div>
            </header>
            <section id="ai-tools" class="ai-chat" aria-label="{{ __('ai.assistant') }}">
                <div class="ai-transcript-region">
                <div class="ai-content" id="ai-transcript" tabindex="0" aria-label="{{ __('ai.transcript') }}">
                    <section id="ai-welcome" class="ai-welcome">
                        <div class="ai-hero-mark"><img src="{{ \App\Services\SiteMedia::brandUrl('logo') }}" width="64" height="64" alt=""></div>
                        <h1>{{ __('ai.greeting') }}</h1>
                        <p>{{ __('ai.intro') }}</p>
                        <div class="ai-starters">
                            @foreach(['write'=>'edit','code'=>'pages','translate'=>'language','learn'=>'knowledge'] as $action => $icon)
                                <button class="ai-starter" type="button" data-prompt="{{ __('ai.'.$action.'_prompt') }}"><x-nav-icon :name="$icon"/><span>{{ __('ai.'.$action) }}</span><x-nav-icon name="arrow-up-right"/></button>
                            @endforeach
                        </div>
                    </section>
                    <section id="ai-messages" class="ai-messages" hidden aria-label="{{ __('ai.assistant') }}" aria-live="off"></section>
                </div>
                <button type="button" id="ai-jump-latest" class="ai-jump-latest" hidden aria-label="{{ __('ai.jump_latest') }}" title="{{ __('ai.jump_latest') }}"><x-nav-icon name="arrow-down"/></button>
                </div>
                <div class="ai-composer-wrap">
                    <div id="ai-chat-status" class="ai-chat-status" role="status"></div>
                    <span id="ai-model-status" class="ai-status ai-model-status" role="status">{{ __('ai.loading_models') }}</span>
                    <form class="ai-composer" id="ai-form" method="post">
                        <div id="ai-task-options" class="ai-task-options" hidden>
                            <label><span id="ai-task-primary-label"></span><select id="ai-task-primary"></select></label>
                            <label><span id="ai-task-secondary-label"></span><select id="ai-task-secondary"></select></label>
                            <p id="ai-task-hint">{{ __('ai.tasks.help') }}</p>
                        </div>
                        <div id="ai-document-panel" class="ai-document-panel" hidden>
                            <label for="ai-document-file">{{ __('ai.tasks.document.file') }}</label>
                            <input id="ai-document-file" type="file" multiple accept=".txt,.md,.markdown,.csv,.json,.docx,.xlsx,.pptx,.pdf" aria-describedby="ai-document-status ai-document-privacy">
                            <div class="ai-document-question" id="ai-document-question-wrap" hidden>
                                <label for="ai-document-question">{{ __('ai.tasks.document.questionLabel') }}</label>
                                <input id="ai-document-question" type="text" maxlength="300" placeholder="{{ __('ai.tasks.document.questionPlaceholder') }}" autocomplete="off" aria-describedby="ai-task-hint">
                            </div>
                            <div class="ai-document-review" id="ai-document-review" hidden>
                                <p id="ai-document-count"></p>
                                <button class="ai-secondary" id="ai-document-clear" type="button">{{ __('ai.tasks.document.clear') }}</button>
                            </div>
                            <p id="ai-document-status" role="status"></p>
                            <p id="ai-document-privacy">{{ __('ai.tasks.document.webPrivacy') }}</p>
                        </div>
                        <select id="ai-task-mode" hidden aria-hidden="true" tabindex="-1">
                            @foreach(['assistant','writer','developer','translator','document'] as $tool)
                                <option value="{{ $tool }}">{{ __('ai.tasks.'.($tool === 'assistant' ? $tool : $tool.'.label')) }}</option>
                            @endforeach
                        </select>
                        <div class="ai-composer-row">
                            <details class="ai-dropdown ai-tool-menu" id="ai-tool-menu">
                                <summary id="ai-tool-toggle" class="ai-icon-button ai-plus" aria-label="{{ __('ai.nav_tools') }}" title="{{ __('ai.nav_tools') }}"><x-nav-icon name="plus"/></summary>
                                <nav class="ai-popup ai-tool-popup" aria-label="{{ __('ai.nav_tools') }}">
                                    <h2 class="ai-nav-heading">{{ __('ai.nav_tools') }}</h2>
                                    <button type="button" class="ai-tool-link" data-ai-tool="assistant" aria-pressed="true"><x-nav-icon name="spark"/> {{ __('ai.assistant') }}</button>
                                    @foreach(['writer'=>'edit','developer'=>'pages','translator'=>'language','document'=>'pages'] as $tool => $icon)
                                        <button type="button" class="ai-tool-link" data-ai-tool="{{ $tool }}" aria-pressed="false"><x-nav-icon :name="$icon"/> {{ __('ai.tasks.'.$tool.'.label') }}</button>
                                    @endforeach
                                </nav>
                            </details>
                            <label class="ai-sr-only" for="ai-prompt">{{ __('ai.prompt_label') }}</label>
                            <textarea id="ai-prompt" name="prompt" rows="1" maxlength="4000" required placeholder="{{ __('ai.prompt_placeholder') }}"></textarea>
                            <div class="ai-composer-actions">
                                <button id="ai-refresh" class="ai-composer-refresh ai-icon-button" type="button" aria-label="{{ __('ai.retry') }}" title="{{ __('ai.retry') }}"><x-nav-icon name="refresh"/></button>
                                <label class="ai-sr-only" for="ai-model">{{ __('ai.model') }}</label>
                                <select class="ai-model-select" id="ai-model" disabled aria-label="{{ __('ai.model') }}"><option value="">{{ __('ai.choose_model') }}</option></select>
                                <button id="ai-stop" class="ai-send ai-send-icon ai-stop-icon" type="button" hidden aria-label="{{ __('ai.stop') }}" title="{{ __('ai.stop') }}"><x-nav-icon name="stop"/></button>
                                <button id="ai-send" class="ai-send ai-send-icon" type="submit" disabled aria-label="{{ __('ai.send') }}" title="{{ __('ai.send') }}"><span class="ai-sr-only" id="ai-send-label">{{ __('ai.send') }}</span><x-nav-icon name="send"/></button>
                            </div>
                        </div>
                    </form>
                    <p class="ai-privacy">{{ __('ai.privacy') }}</p>
                    <noscript><p>{{ __('ai.javascript') }}</p></noscript>
                </div>
            </section>
        </main>
    </div>
<dialog id="knowledge-dialog" class="knowledge-dialog" aria-labelledby="knowledge-heading">
    <header class="knowledge-heading"><h2 id="knowledge-heading" data-knowledge-label="heading">Private knowledge library</h2><button type="button" id="knowledge-close" class="knowledge-button" data-knowledge-label="close">Close</button></header>
    <p data-knowledge-label="description">Save reviewed text excerpts for later document analysis. AI processing requires an explicit action.</p>
    <div class="knowledge-grid">
        <section class="knowledge-panel" aria-label="Saved sources">
            <button type="button" id="knowledge-new" class="knowledge-button" data-knowledge-label="new">New source</button>
            <form id="knowledge-search-form" class="knowledge-panel-search">
                <label for="knowledge-search" data-knowledge-label="search">Search saved excerpts</label>
                <div class="knowledge-search-row">
                    <input id="knowledge-search" type="search" maxlength="200" autocomplete="off">
                    <button type="submit" id="knowledge-find" class="knowledge-button" data-knowledge-label="find">Search</button>
                </div>
                <button type="button" id="knowledge-semantic" class="knowledge-button" data-knowledge-label="semantic" disabled>Search by meaning</button>
                <p id="knowledge-semantic-help" class="knowledge-caption"></p>
                <p id="knowledge-semantic-status" class="knowledge-caption" role="status"></p>
                <button type="button" id="knowledge-index-search" class="knowledge-button" data-knowledge-label="indexSearch" disabled>Search indexed sources</button>
                <p id="knowledge-index-count" class="knowledge-caption"></p>
            </form>
            <p id="knowledge-list-status" class="knowledge-caption" role="status"></p>
            <div id="knowledge-list" class="knowledge-list"></div>
            <div id="knowledge-basket" class="knowledge-basket" hidden>
                <h3 data-knowledge-label="selected">Selected sources</h3>
                <p id="knowledge-selection-count" class="knowledge-caption" role="status"></p>
                <ol id="knowledge-selection-list" class="knowledge-selection-list"></ol>
                <p class="knowledge-caption" data-knowledge-label="selectionHelp">Choose up to three saved sources. Titles and excerpts share the document limit.</p>
                <p id="knowledge-semantic-question" class="knowledge-caption" hidden></p>
                <div class="knowledge-actions">
                    <button type="button" id="knowledge-use-selection" class="knowledge-button knowledge-primary" data-knowledge-label="useSelected">Use selected sources</button>
                    <button type="button" id="knowledge-use-qa" class="knowledge-button knowledge-primary" data-knowledge-label="qa" hidden>Prepare Q&amp;A draft</button>
                    <button type="button" id="knowledge-report" class="knowledge-button" data-knowledge-label="reportDraft">Prepare research report</button>
                    <button type="button" id="knowledge-summary" class="knowledge-button" data-knowledge-label="summaryDraft">Prepare summary draft</button>
                    <button type="button" id="knowledge-clear-selection" class="knowledge-button" data-knowledge-label="clearSelected">Clear selection</button>
                </div>
                <div class="knowledge-actions">
                    <label for="knowledge-export-format" data-knowledge-label="exportFormat">Evidence format</label>
                    <select id="knowledge-export-format" class="knowledge-button"><option value="md">Markdown</option><option value="json">JSON</option></select>
                    <button type="button" id="knowledge-export" class="knowledge-button" data-knowledge-label="exportEvidence">Export evidence</button>
                </div>
                <p class="knowledge-caption" data-knowledge-label="exportHelp">Evidence files contain private excerpts and are not encrypted.</p>
                <p id="knowledge-selection-notice" class="knowledge-caption" role="status"></p>
            </div>
        </section>
        <form id="knowledge-editor" class="knowledge-panel">
            <button type="button" id="knowledge-copy" class="knowledge-button" data-knowledge-label="copy">Copy current document excerpt</button>
            <details id="knowledge-file-review" class="knowledge-file-review">
                <summary data-knowledge-label="fileImport">Review larger text and PDF files</summary>
                <div class="knowledge-file-content">
                    <p class="knowledge-caption" data-knowledge-label="fileHelp">Review local text and selectable-text PDF files, one section at a time.</p>
                    <label class="knowledge-button knowledge-file-picker" for="knowledge-file-input">
                        <span data-knowledge-label="chooseFile">Choose text or PDF file</span>
                        <input id="knowledge-file-input" type="file" accept=".txt,.md,.csv,.json,.pdf" aria-describedby="knowledge-file-status">
                    </label>
                    <p id="knowledge-file-status" class="knowledge-caption" role="status"></p>
                    <button type="button" id="knowledge-file-clear" class="knowledge-button" data-knowledge-label="fileClear" disabled>Clear file</button>
                    <div id="knowledge-file-controls" class="knowledge-file-content" hidden>
                        <p id="knowledge-file-position" class="knowledge-caption" role="status"></p>
                        <pre id="knowledge-file-preview" class="knowledge-preview" tabindex="0"></pre>
                        <div class="knowledge-actions">
                            <button type="button" id="knowledge-file-prev" class="knowledge-button" data-knowledge-label="previous">Previous</button>
                            <button type="button" id="knowledge-file-next" class="knowledge-button" data-knowledge-label="next">Next</button>
                            <button type="button" id="knowledge-file-load" class="knowledge-button knowledge-primary" data-knowledge-label="fileLoad">Load section as new source</button>
                        </div>
                    </div>
                </div>
            </details>
            <details id="knowledge-image-review" class="knowledge-file-review">
                <summary data-knowledge-label="imageReview">Review image or scanned PDF</summary>
                <div class="knowledge-file-content">
                    <p class="knowledge-caption" data-knowledge-label="imageHelp">Local PNG, JPEG or simple scanned PDF. Review one page at a time, then verify and correct the recognized text.</p>
                    <label class="knowledge-button knowledge-file-picker" for="knowledge-image-input">
                        <span data-knowledge-label="imageChoose">Choose image or PDF</span>
                        <input id="knowledge-image-input" type="file" accept=".png,.jpg,.jpeg,.pdf" aria-describedby="knowledge-image-status">
                    </label>
                    <p id="knowledge-image-status" class="knowledge-caption" role="status"></p>
                    <button type="button" id="knowledge-image-clear" class="knowledge-button" data-knowledge-label="imageClear" disabled>Clear preview</button>
                    <div id="knowledge-scan-controls" hidden>
                        <p id="knowledge-scan-position" class="knowledge-caption" role="status"></p>
                        <div class="knowledge-actions">
                            <button type="button" id="knowledge-scan-prev" class="knowledge-button" data-knowledge-label="scanPrev">Previous page</button>
                            <button type="button" id="knowledge-scan-next" class="knowledge-button" data-knowledge-label="scanNext">Next page</button>
                        </div>
                    </div>
                    <div id="knowledge-image-controls" class="knowledge-file-content" hidden>
                        <p id="knowledge-image-size" class="knowledge-caption"></p>
                        <div id="knowledge-image-viewport" class="knowledge-image-viewport" tabindex="0">
                            <div id="knowledge-image-stage" class="knowledge-image-stage">
                                <canvas id="knowledge-image-canvas" width="1" height="1" role="img" aria-label="Local image preview"></canvas>
                                <svg id="knowledge-region-overlay" class="knowledge-region-overlay" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" focusable="false" hidden>
                                    <rect id="knowledge-region-box" class="knowledge-region-box" x="0" y="0" width="0" height="0"></rect>
                                </svg>
                            </div>
                        </div>
                        <div class="knowledge-actions">
                            <button type="button" id="knowledge-image-rotate" class="knowledge-button" data-knowledge-label="imageRotate">Rotate 90°</button>
                            <button type="button" id="knowledge-image-contrast" class="knowledge-button" data-knowledge-label="imageContrast" aria-pressed="false">High contrast</button>
                            <button type="button" id="knowledge-image-invert" class="knowledge-button" data-knowledge-label="imageInvert" aria-pressed="false">Invert colors</button>
                            <button type="button" id="knowledge-image-zoom" class="knowledge-button" data-knowledge-label="imageZoom" aria-pressed="false">Actual size</button>
                            <button type="button" id="knowledge-image-draft" class="knowledge-button" data-knowledge-label="imageDraft">Start transcription</button>
                        </div>
                        <div class="knowledge-actions">
                            <button type="button" id="knowledge-region-select" class="knowledge-button" data-knowledge-label="regionSelect" aria-expanded="false" aria-controls="knowledge-region-editor">Select area</button>
                            <button type="button" id="knowledge-region-clear" class="knowledge-button" data-knowledge-label="regionClear" hidden>Full image</button>
                        </div>
                        <p id="knowledge-region-status" class="knowledge-caption" role="status" hidden></p>
                        <div id="knowledge-region-editor" class="knowledge-file-content knowledge-region-editor" hidden>
                            <p class="knowledge-caption" data-knowledge-label="regionHelp">Drag on the preview or enter pixel coordinates.</p>
                            <div class="knowledge-region-fields">
                                <label><span data-knowledge-label="regionX">Left (px)</span><input id="knowledge-region-x" type="text" inputmode="numeric" maxlength="4" autocomplete="off"></label>
                                <label><span data-knowledge-label="regionY">Top (px)</span><input id="knowledge-region-y" type="text" inputmode="numeric" maxlength="4" autocomplete="off"></label>
                                <label><span data-knowledge-label="regionW">Width (px)</span><input id="knowledge-region-width" type="text" inputmode="numeric" maxlength="4" autocomplete="off"></label>
                                <label><span data-knowledge-label="regionH">Height (px)</span><input id="knowledge-region-height" type="text" inputmode="numeric" maxlength="4" autocomplete="off"></label>
                            </div>
                            <p id="knowledge-region-error" class="knowledge-caption" data-error="true" role="status" hidden data-knowledge-label="regionInvalid">Choose at least 16 × 16 px inside the image.</p>
                            <div class="knowledge-actions">
                                <button type="button" id="knowledge-region-apply" class="knowledge-button knowledge-primary" data-knowledge-label="regionApply">Use area</button>
                                <button type="button" id="knowledge-region-cancel" class="knowledge-button" data-knowledge-label="regionCancel">Cancel selection</button>
                            </div>
                        </div>
                        <button type="button" id="knowledge-quality-check" class="knowledge-button" data-knowledge-label="qualityCheck">Check image quality</button>
                        <p id="knowledge-quality-status" class="knowledge-caption" role="status" data-error="true"></p>
                        <section id="knowledge-quality-panel" class="knowledge-quality-panel" aria-labelledby="knowledge-quality-heading" hidden>
                            <h3 id="knowledge-quality-heading" data-knowledge-label="qualityHeading">Image quality indicators</h3>
                            <p class="knowledge-caption" data-knowledge-label="qualityHelp">Sampled luminance, not a text-detection or OCR accuracy score. Values range from 0 (dark) to 255 (light).</p>
                            <p id="knowledge-quality-scope" class="knowledge-caption" role="status"></p>
                            <table class="knowledge-quality-table">
                                <thead><tr><th scope="col"></th><th scope="col" data-knowledge-label="qualityOriginal">Original</th><th scope="col" data-knowledge-label="qualityAdjusted">With adjustments</th></tr></thead>
                                <tbody>
                                    <tr><th scope="row" data-knowledge-label="qualityRange">Contrast span</th><td id="knowledge-quality-original-range"></td><td id="knowledge-quality-adjusted-range"></td></tr>
                                    <tr><th scope="row" data-knowledge-label="qualityMedian">Median brightness</th><td id="knowledge-quality-original-median"></td><td id="knowledge-quality-adjusted-median"></td></tr>
                                </tbody>
                            </table>
                            <ul id="knowledge-quality-hints"></ul>
                        </section>
                        <div class="knowledge-ocr-panel">
                            <label for="knowledge-ocr-language" data-knowledge-label="ocrLanguage">OCR language</label>
                            <select id="knowledge-ocr-language" class="knowledge-button">
                                <option value="eng" data-knowledge-label="ocrEnglish">English</option>
                                <option value="khm" data-knowledge-label="ocrKhmer">Khmer</option>
                            </select>
                            <label for="knowledge-ocr-profile" data-knowledge-label="ocrProfile">Text layout</label>
                            <select id="knowledge-ocr-profile" class="knowledge-button">
                                <option value="block" data-knowledge-label="ocrBlock">Uniform text block</option>
                                <option value="page" data-knowledge-label="ocrPage">Automatic page layout (experimental)</option>
                                <option value="line" data-knowledge-label="ocrLine">Single line</option>
                            </select>
                            <p class="knowledge-caption" data-knowledge-label="ocrHelp">Choose a layout and adjust the preview if needed. OCR runs locally; verify every line before saving.</p>
                            <div class="knowledge-actions">
                                <button type="button" id="knowledge-ocr-start" class="knowledge-button knowledge-primary" data-knowledge-label="ocrStart">Recognize text</button>
                                <button type="button" id="knowledge-ocr-cancel" class="knowledge-button" data-knowledge-label="ocrCancel" hidden>Cancel OCR</button>
                            </div>
                            <p id="knowledge-ocr-status" class="knowledge-caption" role="status"></p>
                            <p id="knowledge-ocr-duration" class="knowledge-caption"></p>
                            <div id="knowledge-ocr-result" class="knowledge-file-content" hidden>
                                <p id="knowledge-ocr-position" class="knowledge-caption" role="status"></p>
                                <pre id="knowledge-ocr-preview" class="knowledge-preview" tabindex="0"></pre>
                                <div class="knowledge-actions">
                                    <button type="button" id="knowledge-ocr-prev" class="knowledge-button" data-knowledge-label="previous">Previous</button>
                                    <button type="button" id="knowledge-ocr-next" class="knowledge-button" data-knowledge-label="next">Next</button>
                                    <button type="button" id="knowledge-ocr-stage" class="knowledge-button" data-knowledge-label="stageAdd">Stage section</button>
                                    <button type="button" id="knowledge-ocr-load" class="knowledge-button knowledge-primary" data-knowledge-label="ocrLoad">Load text for review</button>
                                </div>
                                <p id="knowledge-stage-add-status" class="knowledge-caption" role="status"></p>
                            </div>
                        </div>
                    </div>
                    <section id="knowledge-stage-panel" class="knowledge-stage-panel" aria-labelledby="knowledge-stage-heading" hidden>
                        <h3 id="knowledge-stage-heading" tabindex="-1" data-knowledge-label="stageHeading">Staged OCR sections</h3>
                        <p class="knowledge-caption" data-knowledge-label="stageHelp">Arrange sections in reading order, then load them into one editable draft. Temporary: changing the file, clearing the preview or closing the library discards staged sections.</p>
                        <p id="knowledge-stage-count" class="knowledge-caption" role="status"></p>
                        <ol id="knowledge-stage-list"></ol>
                        <div class="knowledge-actions">
                            <button type="button" id="knowledge-stage-load" class="knowledge-button knowledge-primary" data-knowledge-label="stageLoad">Load combined draft</button>
                            <button type="button" id="knowledge-stage-clear" class="knowledge-button" data-knowledge-label="stageClear">Clear staged sections</button>
                        </div>
                    </section>
                </div>
            </details>
            <label for="knowledge-title" data-knowledge-label="title">Source title</label>
            <input id="knowledge-title" type="text" maxlength="200" autocomplete="off" required>
            <label for="knowledge-body" data-knowledge-label="body">Reviewed text</label>
            <textarea id="knowledge-body" rows="7" maxlength="5000" required aria-describedby="knowledge-count knowledge-privacy"></textarea>
            <p id="knowledge-count" class="knowledge-caption"></p>
            <details id="knowledge-correction" class="knowledge-file-review knowledge-correction" hidden>
                <summary data-knowledge-label="correctionHeading">Find and correct text</summary>
                <div class="knowledge-file-content">
                    <p class="knowledge-caption" data-knowledge-label="correctionHelp">Exact, case-sensitive matching in this draft. No automatic spelling changes; verify each correction against the document.</p>
                    <label for="knowledge-correction-find" data-knowledge-label="correctionFind">Find exact text</label>
                    <input id="knowledge-correction-find" type="text" maxlength="320" autocomplete="off" spellcheck="false">
                    <label for="knowledge-correction-replace" data-knowledge-label="correctionReplace">Replace with (blank removes text)</label>
                    <input id="knowledge-correction-replace" type="text" maxlength="320" autocomplete="off" spellcheck="false">
                    <p id="knowledge-correction-position" class="knowledge-caption" role="status"></p>
                    <pre id="knowledge-correction-preview" class="knowledge-preview" tabindex="0" hidden></pre>
                    <div class="knowledge-actions">
                        <button type="button" id="knowledge-correction-prev" class="knowledge-button" data-knowledge-label="previous">Previous</button>
                        <button type="button" id="knowledge-correction-next" class="knowledge-button" data-knowledge-label="next">Next</button>
                        <button type="button" id="knowledge-correction-one" class="knowledge-button" data-knowledge-label="correctionOne">Replace selected</button>
                        <button type="button" id="knowledge-correction-all" class="knowledge-button" data-knowledge-label="correctionAll">Replace all</button>
                        <button type="button" id="knowledge-correction-undo" class="knowledge-button" data-knowledge-label="correctionUndo">Undo last correction</button>
                    </div>
                    <p id="knowledge-correction-status" class="knowledge-caption" role="status"></p>
                </div>
            </details>
            <details id="knowledge-reference" class="knowledge-file-review knowledge-reference" hidden>
                <summary data-knowledge-label="referenceHeading">Compare with verified text</summary>
                <div class="knowledge-file-content">
                    <p class="knowledge-caption" data-knowledge-label="referenceHelp">Enter a human-verified transcription of the same excerpt. Optionally capture the current draft before correcting it. Comparison is temporary, runs on this device, and never saves or sends the reference.</p>
                    <button type="button" id="knowledge-reference-capture" class="knowledge-button" data-knowledge-label="referenceBaseline">Capture draft before edits</button>
                    <section id="knowledge-reference-baseline" hidden>
                        <h3 data-knowledge-label="referenceBaselineCaptured">Captured draft before edits</h3>
                        <pre id="knowledge-reference-baseline-preview" class="knowledge-preview" tabindex="0"></pre>
                    </section>
                    <label for="knowledge-reference-input" data-knowledge-label="referenceLabel">Human-verified reference</label>
                    <textarea id="knowledge-reference-input" rows="4" maxlength="5000" autocomplete="off" spellcheck="false"></textarea>
                    <div class="knowledge-actions">
                        <button type="button" id="knowledge-reference-run" class="knowledge-button knowledge-primary" data-knowledge-label="referenceRun">Compare text</button>
                        <button type="button" id="knowledge-reference-clear" class="knowledge-button" data-knowledge-label="referenceClear">Clear comparison</button>
                    </div>
                    <p id="knowledge-reference-status" class="knowledge-caption" role="status"></p>
                    <div id="knowledge-reference-result" hidden aria-live="polite">
                        <table class="knowledge-quality-table knowledge-reference-table">
                            <caption data-knowledge-label="referenceMetric">Edit count / reference units</caption>
                            <thead><tr><td></td><th scope="col" data-knowledge-label="referenceBefore">Before edits</th><th scope="col" data-knowledge-label="referenceNow">Current draft</th></tr></thead>
                            <tbody>
                                <tr><th scope="row" data-knowledge-label="referenceCodePoints">Unicode code points</th><td id="knowledge-reference-before-codePoints"></td><td id="knowledge-reference-now-codePoints"></td></tr>
                                <tr><th scope="row" data-knowledge-label="referenceTokens">Whitespace tokens</th><td id="knowledge-reference-before-whitespaceTokens"></td><td id="knowledge-reference-now-whitespaceTokens"></td></tr>
                                <tr><th scope="row" data-knowledge-label="referenceLines">Line sequence</th><td id="knowledge-reference-before-lineSequence"></td><td id="knowledge-reference-now-lineSequence"></td></tr>
                                <tr><th scope="row" data-knowledge-label="referenceMatch">Match</th><td id="knowledge-reference-before-exact"></td><td id="knowledge-reference-now-exact"></td></tr>
                            </tbody>
                        </table>
                        <p class="knowledge-caption" data-knowledge-label="referenceNote">Minimum insertions, deletions or substitutions after NFC normalization, LF line endings and trimming outer whitespace. Whitespace tokens are not Khmer words. This is not an OCR confidence or factual accuracy score.</p>
                    </div>
                </div>
            </details>
            <div class="knowledge-actions">
                <button type="submit" id="knowledge-save" class="knowledge-button knowledge-primary" data-knowledge-label="save">Save source</button>
                <button type="button" id="knowledge-use" class="knowledge-button" data-knowledge-label="use">Use as document draft</button>
                <button type="button" id="knowledge-add" class="knowledge-button" data-knowledge-label="add">Select for comparison</button>
                <button type="button" id="knowledge-delete" class="knowledge-button knowledge-danger" data-knowledge-label="remove">Delete source</button>
            </div>
            <div class="knowledge-basket" id="knowledge-passage-controls" hidden>
                <h3 data-knowledge-label="passages">Review saved passages</h3>
                <p class="knowledge-caption" data-knowledge-label="passageHelp">Overlapping passages may split lines.</p>
                <p id="knowledge-passage-position" class="knowledge-caption" role="status"></p>
                <pre id="knowledge-passage-preview" class="knowledge-preview" tabindex="0"></pre>
                <div class="knowledge-actions">
                    <button type="button" id="knowledge-passage-prev" class="knowledge-button" data-knowledge-label="previous">Previous</button>
                    <button type="button" id="knowledge-passage-next" class="knowledge-button" data-knowledge-label="next">Next</button>
                    <button type="button" id="knowledge-add-passage" class="knowledge-button" data-knowledge-label="selectPassage">Select passage</button>
                </div>
            </div>
            <div class="knowledge-basket" id="knowledge-index-controls" hidden>
                <h3 data-knowledge-label="indexHeading">Persistent search index</h3>
                <p id="knowledge-index-help" class="knowledge-caption"></p>
                <p id="knowledge-index-part" class="knowledge-caption" hidden></p>
                <div class="knowledge-actions">
                    <button type="button" id="knowledge-index-build" class="knowledge-button" disabled>Build index</button>
                    <button type="button" id="knowledge-index-remove" class="knowledge-button knowledge-danger" data-knowledge-label="indexRemove" disabled>Remove index</button>
                </div>
            </div>
            <p id="knowledge-status" class="knowledge-caption" role="status"></p>
            <p id="knowledge-privacy" class="knowledge-caption"></p>
        </form>
    </div>

</dialog>
    <dialog id="ai-search-dialog" aria-labelledby="ai-search-heading" class="ai-search-dialog">
        <h2 id="ai-search-heading">{{ __('ai.search_messages') }}</h2>
        <p>{{ __('ai.search_help') }}</p>
        <form id="ai-search-form" class="ai-search-form">
            <label class="ai-sr-only" for="ai-search-query">{{ __('ai.search_query') }}</label>
            <input id="ai-search-query" type="search" maxlength="100" required autocomplete="off" placeholder="{{ __('ai.search_query') }}">
            <button type="submit" class="ai-send" id="ai-search-submit">{{ __('ai.search_submit') }}</button>
        </form>
        <p id="ai-search-status" class="ai-history-status" role="status"></p>
        <div id="ai-search-results" class="ai-search-results"></div>
        <div class="ai-dialog-actions"><button type="button" class="ai-secondary" id="ai-search-close">{{ __('ai.close') }}</button></div>
    </dialog>
    <dialog id="ai-rename-dialog" aria-labelledby="ai-rename-heading">
        <form id="ai-rename-form">
            <h2 id="ai-rename-heading">{{ __('ai.rename') }}</h2>
            <label for="ai-rename-input">{{ __('ai.chat_title') }}</label>
            <input id="ai-rename-input" type="text" maxlength="100" required autocomplete="off">
            <div class="ai-dialog-actions"><button type="button" class="ai-secondary" data-close-dialog>{{ __('ai.close') }}</button><button type="submit" class="ai-send">{{ __('ai.save') }}</button></div>
        </form>
    </dialog>
    <dialog id="ai-delete-dialog" aria-labelledby="ai-delete-heading">
        <form id="ai-delete-form">
            <h2 id="ai-delete-heading">{{ __('ai.delete') }}</h2>
            <p>{{ __('ai.delete_confirm') }}</p>
            <div class="ai-dialog-actions"><button type="button" class="ai-secondary" data-close-dialog>{{ __('ai.close') }}</button><button type="submit" class="ai-secondary ai-danger">{{ __('ai.delete') }}</button></div>
        </form>
    </dialog>
@include('components.platform-toasts')
</body>
</html>
