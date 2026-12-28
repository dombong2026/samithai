<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SecurityHeadersTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_responses_have_safe_baseline_headers(): void
    {
        $this->get(route('home'))->assertOk()
            ->assertHeader('X-Content-Type-Options','nosniff')
            ->assertHeader('X-Frame-Options','SAMEORIGIN')
            ->assertHeader('Referrer-Policy','strict-origin-when-cross-origin');
    }

    public function test_account_and_login_pages_are_not_cached_by_shared_proxies(): void
    {
        $this->get(route('login'))->assertOk()->assertHeader('Cache-Control','no-store, private');
        $this->actingAs(User::factory()->create())->get(route('account'))->assertOk()
            ->assertHeader('Cache-Control','no-store, private');
    }

    public function test_secure_requests_receive_hsts_header(): void
    {
        $this->withServerVariables(['HTTPS'=>'on'])->get('https://localhost/')->assertOk()
            ->assertHeader('Strict-Transport-Security','max-age=31536000');
    }
    public function test_ocr_worker_has_isolated_policy_and_no_network_permission(): void
    {
        $worker = $this->get(route('ocr.worker'));
        $worker->assertOk()->assertHeader('Content-Type','text/javascript; charset=utf-8')
            ->assertHeader('X-Content-Type-Options','nosniff');
        $policy = $worker->headers->get('Content-Security-Policy');
        $this->assertStringContainsString("script-src 'self' 'wasm-unsafe-eval'", $policy);
        $this->assertStringContainsString("connect-src 'none'", $policy);
        $this->assertStringContainsString("worker-src 'none'", $policy);
        $this->assertStringNotContainsString('wasm-unsafe-eval', (string) $this->get(route('home'))->headers->get('Content-Security-Policy'));
        $this->assertFileDoesNotExist(public_path('assets/ocr-worker.js'));
    }

    public function test_scan_worker_has_no_network_or_wasm_permission(): void
    {
        $worker = $this->get(route('scan.worker'));
        $worker->assertOk()->assertHeader('Content-Type','text/javascript; charset=utf-8')
            ->assertHeader('X-Content-Type-Options','nosniff');
        $policy = $worker->headers->get('Content-Security-Policy');
        $this->assertStringContainsString("script-src 'self'", $policy);
        $this->assertStringContainsString("worker-src 'self'", $policy);
        $this->assertStringContainsString("connect-src 'none'", $policy);
        $this->assertStringNotContainsString('wasm-unsafe-eval', $policy);
        $this->assertFileDoesNotExist(public_path('assets/scan-worker.js'));
    }
}
