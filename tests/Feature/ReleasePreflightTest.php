<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\ReleasePreflight;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ReleasePreflightTest extends TestCase
{
    use RefreshDatabase;

    public function test_effective_configuration_checks_do_not_expose_secret_or_contact_ollama(): void
    {
        Http::preventStrayRequests();
        config([
            'app.env'=>'production', 'app.debug'=>false, 'app.url'=>'https://samithai.com',
            'app.key'=>'base64:'.base64_encode(str_repeat('k', 32)), 'app.cipher'=>'AES-256-CBC',
            'session.secure'=>true,
            'ai_workspace.enabled'=>false, 'ai_workspace.semantic_enabled'=>false,
            'ai_workspace.index_enabled'=>false,
            'samith.email_delivery_enabled'=>false, 'samith.smtp_probe_enabled'=>false,
        ]);
        $preflight = app(ReleasePreflight::class);
        $checks = $preflight->configuration('https://samithai.com');
        $this->assertNotContains(false, $checks);
        $this->assertFalse($preflight->configuration('http://samithai.com')['effective HTTPS application URL matches expected site']);
        $this->assertFalse($preflight->configuration('https://samithai.com/?key=secret')['effective HTTPS application URL matches expected site']);
        config(['app.key'=>'invalid-secret-value','ai_workspace.enabled'=>true]);
        $checks = $preflight->configuration('https://samithai.com');
        $this->assertFalse($checks['effective application key has valid cipher length (not identity)']);
        $this->assertFalse($checks['hosted AI and embedding/index gates are disabled']);
        $this->assertStringNotContainsString('invalid-secret-value', json_encode($checks));
        Http::assertNothingSent();
    }

    public function test_schema_check_is_opt_in_read_only_and_preserves_existing_records(): void
    {
        $user = User::factory()->create();
        $queries = [];
        DB::listen(function ($query) use (&$queries) { $queries[] = $query->sql; });
        $preflight = app(ReleasePreflight::class);
        $this->assertSame(['restored clone schema and migration ledger (opt-in)'=>null], $preflight->schema(false));
        $this->assertSame([], $queries);
        $checks = $preflight->schema(true);
        $this->assertNotContains(false, $checks);
        $this->assertTrue($checks['clone required columns: ai_knowledge_indexes']);
        $this->assertTrue($checks['clone migration ledger contains all candidate migrations']);
        $this->assertNotEmpty($queries);
        foreach ($queries as $query) {
            $this->assertMatchesRegularExpression('/^\s*(select|pragma|show)\b/i', $query);
        }
        $this->assertDatabaseHas('users', ['id'=>$user->id, 'email'=>$user->email]);
    }

    public function test_missing_ledger_is_reported_without_migrations_or_leaked_values(): void
    {
        // Only this disposable test transaction is altered; no DDL is run.
        DB::table('migrations')->where('migration', '2026_12_28_000300_create_ai_knowledge_indexes')->delete();
        $preflight = app(ReleasePreflight::class);
        $checks = $preflight->schema(true);
        $this->assertTrue($checks['clone required columns: ai_knowledge_indexes']);
        $this->assertFalse($checks['clone migration ledger contains all candidate migrations']);
        $this->assertTrue(Schema::hasTable('ai_knowledge_indexes'));
        config(['database.connections.'.config('database.default').'.url'=>'sqlite:///private-secret-value']);
        $this->assertSame(['restored clone database configuration'=>false], $preflight->schema(true));
    }

    public function test_cli_reports_incomplete_and_rejects_wrong_root_and_source(): void
    {
        // No schema requested; the command must not try to migrate or contact an engine.
        Http::preventStrayRequests();
        $this->artisan('samith:preflight', [
            '--document-root'=>base_path(),
            '--expected-sha'=>str_repeat('f', 40),
        ])->expectsOutputToContain('supplied vhost root equals this release public directory')
            ->expectsOutputToContain('Preflight incomplete')
            ->assertExitCode(1);
        Http::assertNothingSent();
    }
}
