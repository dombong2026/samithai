<?php

namespace App\Support;

use Illuminate\Encryption\Encrypter;
use Illuminate\Support\Facades\DB;

/**
 * CLI-only inspection of effective config, installed assets and an explicitly
 * designated disposable/restored clone. Never writes records or migrates.
 */
final class ReleasePreflight
{
    private const TABLES = [
        'users' => ['id','name','email','email_verified_at','password','remember_token','role','created_at','updated_at'],
        'password_reset_tokens' => ['email','token','created_at'],
        'sessions' => ['id','user_id','ip_address','user_agent','payload','last_activity'],
        'cache' => ['key','value','expiration'],
        'cache_locks' => ['key','owner','expiration'],
        'jobs' => ['id','queue','payload','attempts','reserved_at','available_at','created_at'],
        'job_batches' => ['id','name','total_jobs','pending_jobs','failed_jobs','failed_job_ids','options','cancelled_at','created_at','finished_at'],
        'failed_jobs' => ['id','uuid','connection','queue','payload','exception','failed_at'],
        'ai_conversations' => ['id','user_id','title','messages','last_model','revision','created_at','updated_at'],
        'support_tickets' => ['id','user_id','subject','status','created_at','updated_at'],
        'support_messages' => ['id','support_ticket_id','user_id','body','created_at','updated_at'],
        'audit_events' => ['id','user_id','action','subject_type','subject_id','ip_hash','details','created_at'],
        'ai_knowledge_sources' => ['id','user_id','title','body','revision','created_at','updated_at'],
        'ai_knowledge_indexes' => ['source_id','revision','generation','digest','algorithm','vectors'],
    ];

    private const MIGRATIONS = [
        '0001_01_01_000000_create_users_table',
        '0001_01_01_000001_create_cache_table',
        '0001_01_01_000002_create_jobs_table',
        '2026_11_07_000100_add_role_to_users_table',
        '2026_11_12_000100_create_ai_conversations',
        '2026_12_28_000100_create_account_support_tables',
        '2026_12_28_000200_create_ai_knowledge_sources',
        '2026_12_28_000300_create_ai_knowledge_indexes',
    ];

    private const PDF_FILES = ['pdf.module.js','pdf.worker.js','LICENSE.txt'];
    private const OCR_FILES = [
        'core.js','core-binary.js','eng.js','khm.js','LICENSE-core.txt',
        'notices/GIFLIB.txt','notices/Leptonica.txt','notices/Libjpeg.txt','notices/Libpng.txt',
        'notices/Libtiff.txt','notices/Libwebp-PATENTS.txt','notices/Libwebp.txt',
        'notices/Openlibm.txt','notices/SOURCES.md','notices/Tessdata-fast.txt',
        'notices/Tesseract.txt','notices/Zlib.txt',
    ];

    /** @return array<string, bool|null> null means not checked */
    public function inspect(?string $root, string $expectedUrl, ?string $sourceSha, bool $restoredClone): array
    {
        $checks = $this->configuration($expectedUrl);
        $checks['supplied vhost root equals this release public directory'] = $root === null
            ? null : $this->publicRootMatches($root);
        $checks['release source matches expected SHA'] = $sourceSha === null
            ? null : $this->sourceMatches($sourceSha);
        $checks['required Web release files readable'] = $this->requiredFiles();
        $checks['Vite assets present'] = $this->viteAssets();
        $checks['PDF asset manifest and hashes'] = $this->manifestMatches(
            public_path('assets/pdfjs'), ['version'=>'6.5.438'], self::PDF_FILES
        );
        $checks['OCR asset manifest and hashes'] = $this->manifestMatches(
            public_path('assets/ocr'), [
                'core'=>'7.0.0','dataCommit'=>'65727574dfcd264acbb0c3e07860e4e9e9b22185',
                'maxLinearMemoryBytes'=>268435456,
            ], self::OCR_FILES
        );
        $checks['storage and bootstrap cache writable by CLI user'] = $this->writableDirectories();
        return $checks + $this->schema($restoredClone);
    }

    /** @return array<string, bool> */
    public function configuration(string $expectedUrl): array
    {
        $key = config('app.key');
        if (is_string($key) && str_starts_with($key, 'base64:')) {
            $key = base64_decode(substr($key, 7), true);
        }
        $url = parse_url($expectedUrl);
        $safeUrl = is_array($url) && ($url['scheme'] ?? null) === 'https'
            && !empty($url['host'])
            && !isset($url['query']) && !isset($url['fragment'])
            && !isset($url['user']) && !isset($url['pass'])
            && in_array($url['path'] ?? '', ['', '/'], true);
        return [
            'PHP 8.3 or later in PHP 8.x' => PHP_VERSION_ID >= 80300 && PHP_VERSION_ID < 90000,
            'required PHP extensions' => empty(array_filter(
                ['mbstring','dom','fileinfo','pdo','xml','openssl','ctype','filter','hash','session','tokenizer'],
                static fn (string $ext): bool => !extension_loaded($ext)
            )),
            'supported database driver and PDO extension' => $this->databaseConfigured(),
            'effective environment is production' => config('app.env') === 'production',
            'effective debug is disabled' => config('app.debug') === false,
            'effective HTTPS application URL matches expected site' => $safeUrl
                && is_string(config('app.url')) && rtrim(config('app.url'), '/') === rtrim($expectedUrl, '/'),
            'effective application key has valid cipher length (not identity)' => is_string($key)
                && is_string(config('app.cipher')) && Encrypter::supported($key, config('app.cipher')),
            'effective secure session cookie is enabled' => config('session.secure') === true,
            'hosted AI and embedding/index gates are disabled' => config('ai_workspace.enabled') === false
                && config('ai_workspace.semantic_enabled') === false && config('ai_workspace.index_enabled') === false,
            'outbound mail and SMTP probe gates are disabled' => config('samith.email_delivery_enabled') === false
                && config('samith.smtp_probe_enabled') === false,
        ];
    }

    private function databaseConfigured(): bool
    {
        $connection = config('database.default');
        if (!is_string($connection) || !in_array($connection, ['mysql','mariadb','sqlite'], true)) {
            return false;
        }
        $settings = config('database.connections.'.$connection);
        if (!is_array($settings) || !empty($settings['url']) || ($settings['driver'] ?? null) !== $connection) {
            // URL-overridden connections require separate manual review. Never
            // display the URL or open a possibly unexpected database.
            return false;
        }
        if ($connection === 'sqlite') {
            $path = $settings['database'] ?? null;
            return extension_loaded('pdo_sqlite') && is_string($path)
                && ($path === ':memory:' || is_file($path));
        }
        return extension_loaded('pdo_mysql') && is_string($settings['database'] ?? null)
            && $settings['database'] !== '';
    }

    /** @return array<string, bool|null> */
    public function schema(bool $restoredClone): array
    {
        if (!$restoredClone) {
            return ['restored clone schema and migration ledger (opt-in)' => null];
        }
        if (!$this->databaseConfigured()) {
            return ['restored clone database configuration' => false];
        }
        try {
            $db = DB::connection();
            $builder = $db->getSchemaBuilder();
            $checks = [];
            foreach (self::TABLES as $table => $columns) {
                $checks['clone required columns: '.$table] = $builder->hasColumns($table, $columns);
            }
            $checks['clone migration ledger contains all candidate migrations'] =
                $builder->hasColumns('migrations', ['migration','batch'])
                && $db->table('migrations')->whereIn('migration', self::MIGRATIONS)
                    ->distinct()->count('migration') === count(self::MIGRATIONS);
            return $checks;
        } catch (\Throwable) {
            // Do not expose exceptions, database names, DSNs, credentials or rows.
            return ['restored clone schema access (details deliberately withheld)' => false];
        }
    }

    private function publicRootMatches(string $root): bool
    {
        $base = realpath(base_path());
        $public = realpath(public_path());
        return $base !== false && $public === $base.DIRECTORY_SEPARATOR.'public'
            && realpath($root) === $public && is_dir($public);
    }

    private function sourceMatches(string $sha): bool
    {
        if (!preg_match('/\A[0-9a-f]{40}\z/D', $sha)) {
            return false;
        }
        $status = $this->smallFile(base_path('RELEASE_STATUS.txt'), 4096);
        return $status !== null
            && preg_match('/^Source: ([0-9a-f]{40})\r?$/m', $status, $match) === 1
            && hash_equals($sha, $match[1]);
    }

    private function requiredFiles(): bool
    {
        foreach ([
            'vendor/autoload.php','composer.lock','public/index.php',
            'public/assets/ai-entry.js','public/assets/ai-v2.js','public/assets/knowledge-library.js',
            'public/assets/image-review.js','public/assets/scan-pdf.js',
            'resources/js/ocr-worker.js','resources/js/scan-worker.js',
        ] as $relative) {
            if (!is_file(base_path($relative)) || !is_readable(base_path($relative))) {
                return false;
            }
        }
        // These workers must be served by Laravel, never as public static files.
        return !file_exists(public_path('assets/ocr-worker.js')) && !is_link(public_path('assets/ocr-worker.js'))
            && !file_exists(public_path('assets/scan-worker.js')) && !is_link(public_path('assets/scan-worker.js'));
    }

    private function writableDirectories(): bool
    {
        foreach (['bootstrap/cache','storage/app/private','storage/logs',
            'storage/framework/cache/data','storage/framework/sessions','storage/framework/views'] as $dir) {
            if (!is_dir(base_path($dir)) || !is_writable(base_path($dir))) {
                return false;
            }
        }
        return true;
    }

    private function smallFile(string $file, int $limit): ?string
    {
        if (!is_file($file) || !is_readable($file) || is_link($file)) {
            return null;
        }
        $size = filesize($file);
        if ($size === false || $size > $limit) {
            return null;
        }
        $value = @file_get_contents($file, false, null, 0, $limit+1);
        return is_string($value) && strlen($value) <= $limit ? $value : null;
    }

    private function jsonFile(string $file): ?array
    {
        $value = $this->smallFile($file, 16384);
        if ($value === null) {
            return null;
        }
        $parsed = json_decode($value, true, 16);
        return is_array($parsed) ? $parsed : null;
    }

    private function viteAssets(): bool
    {
        $dir = public_path('build');
        $manifest = $this->jsonFile($dir.'/manifest.json');
        foreach (['resources/css/app.css','resources/js/app.js'] as $key) {
            $name = $manifest[$key]['file'] ?? null;
            if (!is_string($name) || !preg_match('/\Aassets\/[A-Za-z0-9_-]+\.'.($key === 'resources/css/app.css' ? 'css' : 'js').'\z/D', $name)
                || !$this->regularAsset($dir, $name, $key === 'resources/js/app.js')) {
                return false;
            }
        }
        return true;
    }

    private function regularAsset(string $dir, string $name, bool $allowEmpty = false): bool
    {
        $root = realpath($dir);
        $file = realpath($dir.'/'.$name);
        $public = realpath(public_path());
        return $root !== false && $public !== false && str_starts_with($root, $public.DIRECTORY_SEPARATOR) && $file !== false && str_starts_with($file, $root.DIRECTORY_SEPARATOR)
            && is_file($file) && is_readable($file) && !is_link($dir.'/'.$name)
            && ($size = @filesize($file)) !== false && ($allowEmpty || $size > 0) && $size <= 32*1024*1024;
    }

    private function manifestMatches(string $dir, array $metadata, array $expectedFiles): bool
    {
        $manifest = $this->jsonFile($dir.'/manifest.json');
        if ($manifest === null || !is_array($manifest['files'] ?? null)
            || count($manifest['files']) !== count($expectedFiles)) {
            return false;
        }
        foreach ($metadata as $key => $value) {
            if (($manifest[$key] ?? null) !== $value) {
                return false;
            }
        }
        foreach ($expectedFiles as $name) {
            $digest = $manifest['files'][$name] ?? null;
            if (!is_string($digest) || !preg_match('/\A[0-9a-f]{64}\z/D', $digest)
                || !$this->regularAsset($dir, $name)
                || !hash_equals($digest, hash_file('sha256', $dir.'/'.$name) ?: '')) {
                return false;
            }
        }
        return true;
    }
}
