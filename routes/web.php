<?php

use App\Http\Controllers\{AccountController, AiConversationController, AiKnowledgeController, AiKnowledgeIndexController, AiTurnController, AiWorkspaceController, AuthController, AuthSecurityController, LanguageController, SupportController};
use App\Http\Controllers\Dashboard\UsersController;
use App\Http\Controllers\DeveloperController;
use Illuminate\Support\Facades\Route;

// Only this fixed worker response permits compilation of the bounded WASM core.
// It is not a static public file; the page's policy and network access are unchanged.
Route::get('/assets/ocr-worker.js', static fn () => response()->file(
    resource_path('js/ocr-worker.js'),
    ['Content-Type' => 'text/javascript; charset=utf-8',
     'Content-Security-Policy' => "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
     'Cache-Control' => 'no-cache', 'X-Content-Type-Options' => 'nosniff']
))->name('ocr.worker');

// Dedicated raster-only scan worker: no WASM, network or arbitrary worker URLs.
Route::get('/assets/scan-worker.js', static fn () => response()->file(
    resource_path('js/scan-worker.js'),
    ['Content-Type' => 'text/javascript; charset=utf-8',
     'Content-Security-Policy' => "default-src 'none'; script-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
     'Cache-Control' => 'no-cache', 'X-Content-Type-Options' => 'nosniff']
))->name('scan.worker');

Route::get('/', [AiWorkspaceController::class, 'home'])->name('home');
Route::get('/language/{locale}', [LanguageController::class, 'switch'])->name('language.switch');
Route::get('/{locale}', [AiWorkspaceController::class, 'home'])->where('locale','en|km|zh|ko|ja|de|vi|th|id|ms|ar|fr|es')->name('locale.home');
Route::get('/support-center', [SupportController::class, 'center'])->name('support.center');
Route::get('/privacy', [\App\Http\Controllers\PublicContentController::class, 'privacy'])->name('privacy');
Route::get('/{locale}/c/{conversation}', [AiWorkspaceController::class, 'conversation'])
    ->where('locale','en|km|zh|ko|ja|de|vi|th|id|ms|ar|fr|es')->whereUuid('conversation')
    ->middleware(['auth', \App\Http\Middleware\RequireVerifiedEmailWhenEnabled::class])->name('locale.conversation');
Route::get('/{locale}/{kind}', [\App\Http\Controllers\PublicContentController::class,'index'])
    ->where(['locale'=>'en|km|zh|ko|ja|de|vi|th|id|ms|ar|fr|es','kind'=>'policies|pages|posts'])->name('site.index');
Route::get('/{locale}/{kind}/{slug}', [\App\Http\Controllers\PublicContentController::class,'show'])
    ->where(['locale'=>'en|km|zh|ko|ja|de|vi|th|id|ms|ar|fr|es','kind'=>'policies|pages|posts','slug'=>'[a-z0-9-]+'])->name('site.show');

// Canonical public URLs; language-prefixed legacy URLs remain supported.
Route::get('/policies', [\App\Http\Controllers\PublicContentController::class,'publicIndex'])->defaults('kind','policies')->name('policies.index');
Route::get('/pages', [\App\Http\Controllers\PublicContentController::class,'publicIndex'])->defaults('kind','pages')->name('pages.index');
Route::get('/posts', [\App\Http\Controllers\PublicContentController::class,'publicIndex'])->defaults('kind','posts')->name('posts.index');
Route::get('/contact', [\App\Http\Controllers\ContactController::class,'show'])->name('contact.show');
Route::post('/contact', [\App\Http\Controllers\ContactController::class,'store'])
    ->middleware(['throttle:5,60,public-contact', \App\Http\Middleware\VerifySiteCaptcha::class.':contact'])->name('contact.store');
Route::get('/policies/{policyId}/{slug?}', [\App\Http\Controllers\PublicContentController::class,'policy'])->whereNumber('policyId')->where('slug','[a-z0-9-]+')->name('policy.show');
Route::get('/site-media/{content}', [\App\Http\Controllers\PublicContentController::class,'image'])->whereNumber('content')->name('site.media');
Route::get('/brand-assets/{asset}', [\App\Http\Controllers\PublicContentController::class,'brand'])->whereIn('asset',['logo','favicon'])->name('brand.asset');
Route::post('/posts/{content}/feedback', [\App\Http\Controllers\PublicContentController::class,'feedback'])->whereNumber('content')->middleware(['auth','throttle:10,1'])->name('post.feedback');
Route::get('/auth/social/{provider}/callback', [\App\Http\Controllers\SocialAuthController::class,'callback'])->whereIn('provider',['google','github'])->middleware('throttle:15,1')->name('social.callback');

Route::prefix('dashboard')->name('dashboard.')->middleware(['auth', \App\Http\Middleware\RequireAdministrator::class])->group(function (): void {
    Route::get('/appearance/menu', [\App\Http\Controllers\Dashboard\AppearanceController::class,'menu'])->name('appearance.menu');
    Route::get('/appearance/footer', [\App\Http\Controllers\Dashboard\AppearanceController::class,'footer'])->name('appearance.footer');
    Route::put('/appearance/{slot}', [\App\Http\Controllers\Dashboard\AppearanceController::class,'save'])->whereIn('slot',\App\Services\AppearanceSettings::MENUS)->middleware('throttle:20,1,appearance')->name('appearance.save');
    Route::get('/overview', [\App\Http\Controllers\Dashboard\OverviewController::class,'index'])->name('overview');
    Route::get('/overview/data', [\App\Http\Controllers\Dashboard\OverviewController::class,'data'])->middleware('throttle:10,1')->name('overview.data');
    Route::post('/content-preview', [\App\Http\Controllers\Dashboard\SiteContentController::class,'preview'])->middleware('throttle:30,1')->name('content.preview');
    Route::get('/settings/{section}', [\App\Http\Controllers\Dashboard\PlatformSettingsController::class,'show'])->whereIn('section',['basic','security','auth','social-auth'])->name('settings.platform');
    Route::put('/settings/basic/{asset}', [\App\Http\Controllers\Dashboard\PlatformSettingsController::class,'brand'])->whereIn('asset',['logo','favicon'])->middleware('throttle:10,1')->name('settings.brand.save');
    Route::put('/settings/auth', [\App\Http\Controllers\Dashboard\PlatformSettingsController::class,'auth'])->middleware('throttle:10,1')->name('settings.auth.save');
    Route::put('/settings/security', [\App\Http\Controllers\Dashboard\PlatformSettingsController::class,'security'])->middleware('throttle:10,1')->name('settings.security.save');
    Route::put('/settings/social-auth/{provider}', [\App\Http\Controllers\Dashboard\PlatformSettingsController::class,'social'])->whereIn('provider',['google','github'])->middleware('throttle:10,1')->name('settings.social.save');
    Route::get('/contact-inbox', [\App\Http\Controllers\ContactController::class,'inbox'])->name('contact.index');
    Route::get('/contact-inbox/{message}', [\App\Http\Controllers\ContactController::class,'message'])->whereNumber('message')->name('contact.show');
    Route::put('/contact-inbox/{message}', [\App\Http\Controllers\ContactController::class,'status'])->whereNumber('message')->middleware('throttle:20,1,contact-status')->name('contact.status');
    Route::post('/policies/templates', [\App\Http\Controllers\Dashboard\SiteContentController::class,'templates'])->middleware('throttle:3,1')->name('content.templates');
    Route::prefix('settings/storage/files')->name('settings.files.')->controller(\App\Http\Controllers\Dashboard\CloudFilesController::class)->group(function (): void {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'store')->middleware('throttle:6,1,storage-files')->name('store');
        Route::put('/policy','policy')->middleware('throttle:6,1,storage-files')->name('policy');
        Route::get('/{file}/download','download')->whereUuid('file')->middleware('throttle:10,1,storage-download')->name('download');
        Route::delete('/{file}','destroy')->whereUuid('file')->middleware('throttle:6,1,storage-files')->name('destroy');
    });
    Route::get('/settings/smtp-email', [\App\Http\Controllers\Dashboard\SmtpSettingsController::class,'show'])->name('settings.smtp');
    Route::put('/settings/smtp-email', [\App\Http\Controllers\Dashboard\SmtpSettingsController::class,'save'])->middleware('throttle:10,1,smtp-settings')->name('settings.smtp.save');
    Route::post('/settings/smtp-email/test', [\App\Http\Controllers\Dashboard\SmtpSettingsController::class,'test'])->middleware('throttle:3,1,smtp-test')->name('settings.smtp.test');
    Route::put('/settings/smtp-email/activate', [\App\Http\Controllers\Dashboard\SmtpSettingsController::class,'activate'])->middleware('throttle:5,1,smtp-activation')->name('settings.smtp.activate');
    Route::put('/settings/smtp-email/disable', [\App\Http\Controllers\Dashboard\SmtpSettingsController::class,'disable'])->middleware('throttle:5,1,smtp-activation')->name('settings.smtp.disable');
    Route::delete('/settings/smtp-email', [\App\Http\Controllers\Dashboard\SmtpSettingsController::class,'clear'])->middleware('throttle:5,1,smtp-settings')->name('settings.smtp.clear');
    Route::get('/settings/storage', [\App\Http\Controllers\Dashboard\SiteSettingsController::class,'storage'])->name('settings.storage');
    Route::put('/settings/storage/{slot}', [\App\Http\Controllers\Dashboard\SiteSettingsController::class,'saveStorage'])->whereIn('slot',['r2','s3','gcs'])->middleware('throttle:10,1,site-settings')->name('settings.storage.save');
    Route::post('/settings/storage/{slot}/test', [\App\Http\Controllers\Dashboard\SiteSettingsController::class,'testStorage'])->whereIn('slot',['r2','s3','gcs'])->middleware('throttle:3,1,storage-probe')->name('settings.storage.test');
    Route::get('/settings/captcha', [\App\Http\Controllers\Dashboard\SiteSettingsController::class,'captcha'])->name('settings.captcha');
    Route::get('/settings/captcha/{slot}/activate', [\App\Http\Controllers\Dashboard\SiteSettingsController::class,'activateCaptcha'])->whereIn('slot',['turnstile','recaptcha'])->name('settings.captcha.activate');
    Route::put('/settings/captcha/policy', [\App\Http\Controllers\Dashboard\SiteSettingsController::class,'captchaPolicy'])->middleware('throttle:10,1,site-settings')->name('settings.captcha.policy');
    Route::put('/settings/captcha/{slot}', [\App\Http\Controllers\Dashboard\SiteSettingsController::class,'saveCaptcha'])->whereIn('slot',['turnstile','recaptcha'])->middleware('throttle:10,1,site-settings')->name('settings.captcha.save');

    Route::prefix('{kind}')->where(['kind'=>'policies|pages|posts'])->name('content.')->controller(\App\Http\Controllers\Dashboard\SiteContentController::class)->group(function (): void {
        Route::get('/', 'index')->name('index');
        Route::get('/create','create')->name('create');
        Route::post('/','store')->middleware('throttle:30,1,site-content')->name('store');
        Route::get('/{content}/edit','edit')->whereNumber('content')->name('edit');
        Route::put('/{content}','update')->whereNumber('content')->middleware('throttle:30,1,site-content')->name('update');
        Route::get('/{content}/versions/{revision}','version')->whereNumber(['content','revision'])->name('version');
        Route::delete('/{content}','archive')->whereNumber('content')->middleware('throttle:30,1,site-content')->name('archive');
    });
});

Route::middleware('guest')->group(function (): void {
    Route::post('/auth/social/start', [\App\Http\Controllers\SocialAuthController::class,'start'])->middleware(['throttle:8,1', \App\Http\Middleware\VerifySiteCaptcha::class])->name('social.start');
    Route::get('/forgot-password', [AuthSecurityController::class, 'forgot'])->name('password.request');
    Route::post('/forgot-password', [AuthSecurityController::class, 'sendReset'])->middleware(['throttle:3,1', \App\Http\Middleware\VerifySiteCaptcha::class])->name('password.email');
    Route::get('/reset-password/{token}', [AuthSecurityController::class, 'resetForm'])->name('password.reset');
    Route::post('/reset-password', [AuthSecurityController::class, 'reset'])->middleware(['throttle:5,1', \App\Http\Middleware\VerifySiteCaptcha::class])->name('password.update');
    Route::get('/login', [AuthController::class, 'loginForm'])->name('login');
    Route::get('/register', [AuthController::class, 'registerForm'])->name('register');
    Route::post('/login', [AuthController::class, 'login'])->middleware(['throttle:8,1', \App\Http\Middleware\VerifySiteCaptcha::class])->name('login.submit');
    Route::post('/register', [AuthController::class, 'register'])->middleware(['throttle:5,1', \App\Http\Middleware\VerifySiteCaptcha::class])->name('register.submit');
});

Route::middleware('auth')->group(function (): void {
    Route::post('/account/confirm-settings', [\App\Http\Controllers\SettingsAuthorizationController::class,'confirm'])->middleware('throttle:5,1,settings-confirm')->name('account.confirm.settings');
    Route::post('/account/social/link', [\App\Http\Controllers\SocialAuthController::class,'link'])->middleware('throttle:5,1')->name('social.link');
    Route::delete('/account/social/{provider}', [\App\Http\Controllers\SocialAuthController::class,'unlink'])->whereIn('provider',['google','github'])->middleware('throttle:5,1')->name('social.unlink');
    Route::get('/email/verify', [AuthSecurityController::class, 'notice'])->name('verification.notice');
    Route::get('/email/verify/{id}/{hash}', [AuthSecurityController::class, 'verify'])
        ->middleware(['signed','throttle:6,1'])->name('verification.verify');
    Route::post('/email/verification-notification', [AuthSecurityController::class, 'resend'])
        ->middleware('throttle:3,1')->name('verification.send');
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::get('/developer', [DeveloperController::class, 'index'])->name('developer');
    Route::post('/developer/access', [DeveloperController::class, 'requestAccess'])
        ->middleware([\App\Http\Middleware\RequireVerifiedEmailWhenEnabled::class, 'throttle:5,60,developer-access'])->name('developer.access');
    Route::post('/developer/tokens', [DeveloperController::class, 'createToken'])
        ->middleware([\App\Http\Middleware\RequireVerifiedEmailWhenEnabled::class, 'throttle:5,60,developer-token'])->name('developer.tokens.create');
    Route::delete('/developer/tokens/{token}', [DeveloperController::class, 'revokeToken'])
        ->whereNumber('token')->middleware('throttle:20,1,developer-revoke')->name('developer.tokens.revoke');
    Route::get('/dashboard/ai-providers', [\App\Http\Controllers\Dashboard\AiProvidersController::class, 'index'])->name('dashboard.ai-providers');
    Route::put('/dashboard/ai-providers/policy', [\App\Http\Controllers\Dashboard\AiProvidersController::class, 'policy'])
        ->middleware('throttle:10,1,ai-provider-admin')->name('dashboard.ai-providers.policy');
    Route::put('/dashboard/ai-providers/{slot}', [\App\Http\Controllers\Dashboard\AiProvidersController::class, 'provider'])
        ->where('slot', '[a-z_]+')->middleware('throttle:10,1,ai-provider-admin')->name('dashboard.ai-providers.update');
    Route::get('/dashboard/developers', [DeveloperController::class, 'adminIndex'])->name('dashboard.developers');
    Route::put('/dashboard/developers/{user}', [DeveloperController::class, 'adminStatus'])
        ->middleware('throttle:10,1,developer-admin')->name('dashboard.developers.status');
    Route::get('/account', [AccountController::class, 'settings'])->name('account');
    Route::get('/account/settings', [AccountController::class, 'settings'])->name('account.settings');
    Route::put('/account/settings', [AccountController::class, 'saveSettings'])->middleware('throttle:8,1')->name('account.settings.update');
    Route::put('/account/password', [AccountController::class, 'changePassword'])->middleware('throttle:5,1')->name('account.password.update');
    Route::get('/dashboard', [\App\Http\Controllers\Dashboard\OverviewController::class, 'index'])->middleware(\App\Http\Middleware\RequireAdministrator::class)->name('dashboard');
    Route::get('/dashboard/users', [UsersController::class, 'index'])->name('dashboard.users');
    Route::put('/dashboard/users/{user}/role', [UsersController::class, 'role'])->middleware('throttle:10,1')->name('dashboard.users.role');
    Route::prefix('account/ai')->name('ai.')->middleware(\App\Http\Middleware\RequireVerifiedEmailWhenEnabled::class)->group(function (): void {
        Route::get('/', [AiWorkspaceController::class, 'index'])->name('workspace');
        Route::get('/models', [AiWorkspaceController::class, 'models'])->middleware('throttle:20,1,ai-models')->name('models');
        Route::get('/providers', [AiWorkspaceController::class, 'providers'])->middleware('throttle:20,1,ai-models')->name('providers');
        Route::post('/chat', [AiWorkspaceController::class, 'chat'])->middleware('throttle:5,1,ai-inference')->name('chat');
        Route::get('/conversations', [AiConversationController::class, 'index'])->middleware('throttle:60,1,ai-history-read')->name('conversations.index');
        Route::get('/knowledge', [AiKnowledgeController::class, 'index'])->middleware('throttle:30,1,ai-knowledge-read')->name('knowledge.index');
        Route::post('/knowledge/search', [AiKnowledgeController::class, 'search'])->middleware('throttle:12,1,ai-knowledge-search')->name('knowledge.search');
        Route::get('/knowledge/index-state', [AiKnowledgeIndexController::class, 'state'])->middleware('throttle:60,1,ai-index-read')->name('knowledge.index-state');
        Route::post('/knowledge/index-search', [AiKnowledgeIndexController::class, 'search'])->middleware('throttle:3,1,ai-index-search')->name('knowledge.index-search');
        Route::post('/knowledge/{source}/index', [AiKnowledgeIndexController::class, 'build'])->whereUuid('source')->middleware('throttle:5,1,ai-index-build')->name('knowledge.index-build');
        Route::delete('/knowledge/{source}/index', [AiKnowledgeIndexController::class, 'remove'])->whereUuid('source')->middleware('throttle:30,1,ai-index-remove')->name('knowledge.index-remove');
        Route::post('/knowledge/semantic', [AiKnowledgeController::class, 'semantic'])->middleware('throttle:3,1,ai-knowledge-semantic')->name('knowledge.semantic');
        Route::post('/knowledge/selection', [AiKnowledgeController::class, 'selection'])->middleware('throttle:12,1,ai-knowledge-selection')->name('knowledge.selection');
        Route::post('/knowledge', [AiKnowledgeController::class, 'create'])->middleware('throttle:20,1,ai-knowledge-write')->name('knowledge.create');
        Route::get('/knowledge/{source}', [AiKnowledgeController::class, 'show'])->whereUuid('source')->middleware('throttle:30,1,ai-knowledge-read')->name('knowledge.show');
        Route::patch('/knowledge/{source}', [AiKnowledgeController::class, 'update'])->whereUuid('source')->middleware('throttle:20,1,ai-knowledge-write')->name('knowledge.update');
        Route::delete('/knowledge/{source}', [AiKnowledgeController::class, 'destroy'])->whereUuid('source')->middleware('throttle:20,1,ai-knowledge-write')->name('knowledge.destroy');
        Route::post('/conversations/search', [AiConversationController::class, 'search'])->middleware('throttle:8,1,ai-history-search')->name('conversations.search');
        Route::post('/conversations', [AiConversationController::class, 'create'])->middleware('throttle:20,1,ai-history-write')->name('conversations.create');
        Route::get('/conversations/{conversation}', [AiConversationController::class, 'show'])->whereUuid('conversation')->middleware('throttle:60,1,ai-history-read')->name('conversations.show');
        Route::patch('/conversations/{conversation}', [AiConversationController::class, 'rename'])->whereUuid('conversation')->middleware('throttle:20,1,ai-history-write')->name('conversations.rename');
        Route::delete('/conversations/{conversation}', [AiConversationController::class, 'destroy'])->whereUuid('conversation')->middleware('throttle:20,1,ai-history-write')->name('conversations.destroy');
        Route::post('/conversations/{conversation}/turn', [AiTurnController::class, 'stream'])->whereUuid('conversation')->middleware('throttle:5,1,ai-inference')->name('conversations.turn');
        Route::post('/conversations/{conversation}/cancel', [AiTurnController::class, 'cancel'])->whereUuid('conversation')->middleware('throttle:20,1,ai-cancel')->name('conversations.cancel');
    });
    Route::get('/account/support', [SupportController::class, 'tickets'])->name('account.support');
    Route::get('/dashboard/support', [SupportController::class, 'tickets'])->name('dashboard.support');
    Route::post('/support/tickets', [SupportController::class, 'store'])->middleware('throttle:8,60')->name('support.store');
    Route::get('/support/tickets/{ticket}', [SupportController::class, 'show'])->name('support.show');
    Route::post('/support/tickets/{ticket}/replies', [SupportController::class, 'reply'])->middleware('throttle:30,1')->name('support.reply');
    Route::post('/support/tickets/{ticket}/status', [SupportController::class, 'status'])->name('support.status');

});

// Keep this catch-all last: it cannot capture defined application routes.
Route::get('/{slug}', [\App\Http\Controllers\PublicContentController::class,'flat'])->where('slug','[a-z0-9]+(?:-[a-z0-9]+)*')->name('site.flat');
