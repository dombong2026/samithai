<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\ManagedCloudFiles;
use App\Services\SiteIntegrations;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

final class ManagedCloudFilesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['developer_api.enabled'=>true,'ai_workspace.enabled'=>true,'samith.require_verified_email'=>false]);
        Http::preventStrayRequests();
    }

    private function setupProvider(string $slot='r2'): void
    {
        $settings=app(SiteIntegrations::class);
        $settings->save($slot,['bucket'=>'samith-test','region'=>$slot==='s3'?'us-east-1':'auto','account_id'=>$slot==='r2'?str_repeat('a',32):null],['access_key'=>'fake-access','secret_key'=>'fake-secret']);
        $snapshot=$settings->storageSnapshot($slot);
        $this->assertTrue($settings->recordStorageTest($slot,$snapshot['version'],['ok'=>true]));
    }

    private function key(User $user): string
    {
        DB::table('developer_accounts')->insert(['user_id'=>$user->id,'status'=>'approved','created_at'=>now(),'updated_at'=>now()]);
        $token='sai_'.bin2hex(random_bytes(32));
        DB::table('developer_api_tokens')->insert(['user_id'=>$user->id,'label'=>'Fixture','prefix'=>substr($token,0,12),
            'token_hash'=>hash('sha256',$token),'expires_at'=>now()->addDay(),'created_at'=>now(),'updated_at'=>now()]);
        return $token;
    }

    public function test_private_files_are_opt_in_owned_verified_and_deletable(): void
    {
        $this->setupProvider();
        $user=User::factory()->create();
        $other=User::factory()->create();
        $key=$this->key($user);
        $otherKey=$this->key($other);
        $body='Private file fixture';
        $this->getJson('/api/v1/files')->assertUnauthorized();
        $this->withToken($key)->getJson('/api/v1/capabilities')->assertOk()->assertJsonPath('files.uploads_enabled',false);
        $this->post('/api/v1/files',['file'=>UploadedFile::fake()->createWithContent('fixture.txt',$body)],['Accept'=>'application/json'])->assertForbidden();
        Http::assertNothingSent();
        app(ManagedCloudFiles::class)->setPolicy('r2');
        $url=null;
        Http::fake(function (Request $request) use (&$url,$body) {
            $this->assertMatchesRegularExpression('#^https://[a-f0-9]{32}\.r2\.cloudflarestorage\.com/samith-test/samith-ai-files/[a-f0-9-]{36}$#',$request->url());
            $this->assertTrue($request->hasHeader('Authorization'));
            if ($request->method()==='PUT') {
                $url=$request->url();
                $this->assertSame($body,$request->body());
                $this->assertTrue($request->hasHeader('Content-Type','application/octet-stream'));
                return Http::response('',200);
            }
            $this->assertSame($url,$request->url());
            return $request->method()==='GET'?Http::response($body):Http::response('',204);
        });
        $response=$this->post('/api/v1/files',['file'=>UploadedFile::fake()->createWithContent('fixture.txt',$body)],['Accept'=>'application/json'])->assertCreated()->assertJsonPath('name','fixture.txt')->assertJsonPath('state','ready');
        $id=$response->json('id');
        $this->assertDatabaseHas('managed_cloud_files',['id'=>$id,'user_id'=>$user->id,'sha256'=>hash('sha256',$body)]);
        $this->getJson('/api/v1/files')->assertOk()->assertJsonPath('total',1);
        $this->withToken($otherKey)->getJson('/api/v1/files/'.$id)->assertNotFound();
        $this->deleteJson('/api/v1/files/'.$id)->assertNotFound();
        $this->getJson('/api/v1/files/'.$id.'/download')->assertNotFound();
        app(ManagedCloudFiles::class)->setPolicy('none');
        $this->withToken($key)->get('/api/v1/files/'.$id.'/download')->assertOk()->assertContent($body)->assertHeader('Content-Type','application/octet-stream');
        $this->deleteJson('/api/v1/files/'.$id)->assertNoContent();
        $this->assertDatabaseMissing('managed_cloud_files',['id'=>$id]);
    }

    public function test_admin_files_lock_destination_and_retain_records_when_cleanup_fails(): void
    {
        $this->setupProvider('s3');
        $admin=User::factory()->create(['role'=>'admin']);
        $this->actingAs($admin);
        Http::fake(['https://s3.us-east-1.amazonaws.com/*'=>Http::sequence()->push('',503)->push('',503)->push('',204)]);
        $this->post('/dashboard/settings/storage/files',['provider'=>'s3','file'=>UploadedFile::fake()->createWithContent('fixture.txt','failed transfer')])->assertSessionHasErrors('file');
        $row=DB::table('managed_cloud_files')->first();
        $this->assertSame('cleanup_required',$row->state);
        $this->put('/dashboard/settings/storage/s3',['bucket'=>'different-bucket','region'=>'us-east-1'])->assertSessionHasErrors('file');
        $this->put('/dashboard/settings/storage/s3',['bucket'=>'samith-test','region'=>'us-east-1','clear_key'=>1])->assertSessionHasErrors('file');
        $this->get('/dashboard/settings/storage/files')->assertOk()->assertSee('Cleanup required');
        $this->delete('/dashboard/settings/storage/files/'.$row->id,['confirm_delete'=>'1'])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseMissing('managed_cloud_files',['id'=>$row->id]);
    }

    public function test_download_blocks_corrupted_content(): void
    {
        $this->setupProvider('gcs');
        $admin=User::factory()->create(['role'=>'admin']);
        Http::fake(['https://storage.googleapis.com/*'=>Http::sequence()->push('',200)->push('bad bytes',200)]);
        $this->actingAs($admin)->post('/dashboard/settings/storage/files',['provider'=>'gcs','file'=>UploadedFile::fake()->createWithContent('fixture.txt','good bytes')])->assertRedirect()->assertSessionHasNoErrors();
        $row=DB::table('managed_cloud_files')->first();
        $this->get('/dashboard/settings/storage/files/'.$row->id.'/download')->assertSessionHasErrors('file');
        $this->assertDatabaseHas('managed_cloud_files',['id'=>$row->id,'state'=>'ready']);
    }
}
