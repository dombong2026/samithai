<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use RuntimeException;
use Throwable;

final class CloudObjectStorage
{
    public function __construct(private SiteIntegrations $settings) {}

    /** A bounded synthetic upload/read/delete probe; never transfers existing user files. */
    public function probe(string $slot): array
    {
        $snapshot = $this->settings->storageSnapshot($slot);
        $settings = $snapshot['settings'];
        $credentials = $snapshot['credentials'];
        if (empty($settings['configured']) || empty($credentials['access_key']) || empty($credentials['secret_key'])) {
            return ['ok'=>false,'stage'=>'configuration','reason'=>'credentials','http_status'=>null,'cleanup_confirmed'=>null];
        }

        $key = 'samith-ai-probes/'.Str::uuid().'.txt';
        $body = 'Samith AI storage probe '.Str::random(32);
        $result = ['ok'=>false,'stage'=>'upload','reason'=>'unknown','http_status'=>null,'cleanup_confirmed'=>false];
        try {
            $put = $this->request($slot,$settings,$credentials,'PUT',$key,$body);
            if (!$put->successful()) {
                $result = $this->failure('upload',$put);
            } else {
                $result['stage'] = 'read';
                $get = $this->request($slot,$settings,$credentials,'GET',$key);
                $result = !$get->successful() ? $this->failure('read',$get)
                    : ['ok'=>hash_equals($body,$get->body()),'stage'=>'read',
                        'reason'=>hash_equals($body,$get->body())?'none':'content',
                        'http_status'=>$get->status(),'cleanup_confirmed'=>false];
            }
        } catch (ConnectionException) {
            $result['reason'] = 'network';
        } catch (Throwable) {
            // Never expose provider response bodies, signed URLs or credentials.
            $result['reason'] = 'unknown';
        } finally {
            // A timed-out PUT may have succeeded; always attempt cleanup.
            try {
                $delete = $this->request($slot,$settings,$credentials,'DELETE',$key);
                $result['cleanup_confirmed'] = $delete->successful();
                if ($result['ok'] && !$result['cleanup_confirmed']) $result = $this->failure('cleanup',$delete);
            } catch (Throwable) {
                $result['cleanup_confirmed'] = false;
                if ($result['ok']) $result = ['ok'=>false,'stage'=>'cleanup','reason'=>'network','http_status'=>null,'cleanup_confirmed'=>false];
            }
            $result['ok'] = $result['ok'] && $result['cleanup_confirmed'];
        }

        // Never mark new credentials as connected using a result from an older configuration.
        if (!$this->settings->recordStorageTest($slot,$snapshot['version'],$result)) {
            return ['ok'=>false,'stage'=>'configuration','reason'=>'changed','http_status'=>null,'cleanup_confirmed'=>$result['cleanup_confirmed']];
        }
        return $result;
    }

    /** All managed objects occupy an application-owned UUID namespace. */
    public function managed(string $slot,array $snapshot,string $method,string $id,string $body='',int $bytes=0): string
    {
        if (!Str::isUuid($id) || !in_array($method,['PUT','GET','DELETE'],true)
            || $bytes<0 || $bytes>ManagedCloudFiles::MAX_BYTES || strlen($body)>ManagedCloudFiles::MAX_BYTES) {
            throw new RuntimeException('Invalid managed object.');
        }
        $response = $this->request($slot,$snapshot['settings'],$snapshot['credentials'],$method,
            'samith-ai-files/'.$id,$body,'application/octet-stream',$bytes,$method==='GET');
        if (!$response->successful()) throw new RuntimeException('Storage request failed.');
        if ($method!=='GET') return '';
        // Read at most one byte beyond the expected size, even if an upstream ignores Range.
        $stream = $response->toPsrResponse()->getBody();
        $content = '';
        $deadline = microtime(true)+12;
        try {
            while (!$stream->eof() && strlen($content)<=$bytes) {
                if (microtime(true)>$deadline) throw new RuntimeException('Storage read deadline exceeded.');
                $chunk = $stream->read(min(65536,$bytes+1-strlen($content)));
                if ($chunk==='') break;
                $content .= $chunk;
            }
        } finally { $stream->close(); }
        return $content;
    }

    private function failure(string $stage, Response $response): array
    {
        // Only fixed diagnostic categories leave this class, never raw provider XML.
        preg_match('~<Code>([A-Za-z0-9_]{1,90})</Code>~',substr($response->body(),0,8192),$matches);
        $reason = match ($matches[1]??'') {
            'SignatureDoesNotMatch','InvalidAccessKeyId','InvalidToken','ExpiredToken','RequestTimeTooSkewed' => 'signature',
            'NoSuchBucket','InvalidBucketName','AuthorizationHeaderMalformed','PermanentRedirect' => 'endpoint',
            'AccessDenied','AllAccessDisabled' => 'permission',
            default => match (true) {
                in_array($response->status(),[401,403],true) => 'permission',
                in_array($response->status(),[301,307,404],true) => 'endpoint',
                $response->status()===429 || $response->serverError() => 'provider',
                default => 'unknown',
            },
        };
        return ['ok'=>false,'stage'=>$stage,'reason'=>$reason,'http_status'=>$response->status(),'cleanup_confirmed'=>false];
    }

    private function request(string $slot,array $settings,array $credentials,string $method,string $key,string $body='', string $contentType='text/plain', int $rangeEnd=255, bool $stream=false)
    {
        // Only fixed provider hosts, no redirects and no user-supplied URL.
        $bucket = $settings['bucket']??'';
        if (!preg_match('/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/D',$bucket)) throw new RuntimeException('Invalid bucket.');
        $region = $slot==='r2'?'auto':($settings['region']??'');
        if (!preg_match('/^[a-z0-9-]{2,32}$/D',$region)) throw new RuntimeException('Invalid region.');
        $host = match ($slot) {
            'r2' => preg_match('/^[a-f0-9]{32}$/D',$settings['account_id']??'') ? $settings['account_id'].'.r2.cloudflarestorage.com' : throw new RuntimeException('Invalid account.'),
            's3' => 's3.'.$region.'.amazonaws.com',
            'gcs' => 'storage.googleapis.com',
            default => throw new RuntimeException('Invalid storage provider.'),
        };
        $path = '/'.rawurlencode($bucket).'/'.implode('/',array_map('rawurlencode',explode('/',$key)));
        $instant = now('UTC');
        $date = $instant->format('Ymd');
        $timestamp = $instant->format('Ymd\THis\Z');
        $payload = hash('sha256',$body);
        $headers = ['host'=>$host,'x-amz-content-sha256'=>$payload,'x-amz-date'=>$timestamp];
        if ($method==='PUT') $headers['content-type']=$contentType;
        if ($method==='GET') $headers['range']='bytes=0-'.$rangeEnd;
        ksort($headers);
        $canonicalHeaders = '';
        foreach ($headers as $name=>$value) $canonicalHeaders .= $name.':'.$value."\n";
        $signed = implode(';',array_keys($headers));
        $canonical = $method."\n".$path."\n\n".$canonicalHeaders."\n".$signed."\n".$payload;
        $scope = $date.'/'.$region.'/s3/aws4_request';
        $toSign = "AWS4-HMAC-SHA256\n".$timestamp."\n".$scope."\n".hash('sha256',$canonical);
        $signatureKey = 'AWS4'.$credentials['secret_key'];
        foreach ([$date,$region,'s3','aws4_request'] as $part) $signatureKey = hash_hmac('sha256',$part,$signatureKey,true);
        $signature = hash_hmac('sha256',$toSign,$signatureKey);
        $headers['Authorization'] = 'AWS4-HMAC-SHA256 Credential='.$credentials['access_key'].'/'.$scope.', SignedHeaders='.$signed.', Signature='.$signature;
        // withBody() sets Content-Type itself. Sending both "content-type" and
        // "Content-Type" makes Guzzle merge them, changing the signed header value.
        $http = Http::withHeaders(array_diff_key($headers,['content-type'=>true]))->withOptions(['allow_redirects'=>false,'stream'=>$stream,'read_timeout'=>6])->connectTimeout(3)->timeout(6);
        // Do not send bodies on GET/DELETE; use the signed raw bytes for PUT.
        if ($method==='PUT') $http = $http->withBody($body,$contentType);
        return $http->send($method,'https://'.$host.$path);
    }
}
