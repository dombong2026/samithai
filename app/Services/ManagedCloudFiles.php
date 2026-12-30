<?php

namespace App\Services;

use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\HeaderUtils;
use Throwable;

final class ManagedCloudFiles
{
    public const MAX_BYTES = 5 * 1024 * 1024;
    public const MAX_FILES = 20;
    public const GLOBAL_FILES = 100;

    public function __construct(private SiteIntegrations $settings,private CloudObjectStorage $storage) {}

    public function verified(): array
    {
        return array_filter(SiteIntegrations::STORAGE,function ($label,$slot) {
            $s=$this->settings->read($slot);
            return !empty($s['configured']) && !empty($s['test_result']['ok']);
        },ARRAY_FILTER_USE_BOTH);
    }

    public function developerProvider(): ?string
    {
        $slot=$this->settings->read('storage_file_policy')['provider']??'none';
        return isset($this->verified()[$slot])?$slot:null;
    }

    public function setPolicy(string $slot): void
    {
        $this->locked(function () use ($slot) {
            if ($slot!=='none' && !isset($this->verified()[$slot])) $this->fail('files_verify_first');
            $this->settings->save('storage_file_policy',['provider'=>$slot],null);
        });
    }

    private function location(string $slot,array $s): string
    {
        return hash('sha256',json_encode([$slot,$s['bucket']??'',$slot==='r2'?'auto':($s['region']??''),$slot==='r2'?($s['account_id']??''):null],JSON_THROW_ON_ERROR));
    }

    public function saveConnection(string $slot,array $settings,?array $credentials): void
    {
        $this->locked(function () use ($slot,$settings,$credentials) {
            $rows=DB::table('managed_cloud_files')->where('provider',$slot);
            if ($rows->exists() && ($credentials===[] || (clone $rows)->where('location','!=',$this->location($slot,$settings))->exists())) $this->fail('files_location_locked');
            $this->settings->save($slot,$settings,$credentials);
        });
    }

    public function query(?int $owner)
    {
        return DB::table('managed_cloud_files')->when($owner!==null,fn($q)=>$q->where('user_id',$owner));
    }

    public function find(string $id,?int $owner): object
    {
        $row=$this->query($owner)->where('id',$id)->first();
        abort_unless($row!==null,404);
        return $row;
    }

    public function describe(object $row): array
    {
        return ['id'=>$row->id,'name'=>$row->name,'bytes'=>(int)$row->bytes,'provider'=>$row->provider,'state'=>$row->state,'created_at'=>$row->created_at];
    }

    public static function rules(): array
    {
        return ['required','file','min:1','max:5120','mimes:pdf,txt,md,csv,png,jpg,jpeg,webp'];
    }

    public function upload(UploadedFile $file,int $owner,?string $slot,bool $developer=false): object
    {
        $name=mb_substr(trim(preg_replace('/[\x{0000}-\x{001F}\x{007F}\/\\\\]/u','_', $file->getClientOriginalName())??''),0,180);
        $name=$name!==''?$name:'file';
        $body=file_get_contents($file->getPathname(),false,null,0,self::MAX_BYTES+1);
        if (!is_string($body) || strlen($body)<1 || strlen($body)>self::MAX_BYTES) $this->fail('files_invalid');
        return $this->locked(function () use ($name,$body,$owner,$slot,$developer) {
            $slot=$developer?$this->developerProvider():$slot;
            if (!$slot || !isset($this->verified()[$slot])) $this->fail('files_verify_first');
            if ($this->query($owner)->count()>=self::MAX_FILES || $this->query(null)->count()>=self::GLOBAL_FILES) $this->fail('files_quota');
            $snapshot=$this->settings->storageSnapshot($slot);
            $id=(string)Str::uuid();
            DB::table('managed_cloud_files')->insert(['id'=>$id,'user_id'=>$owner,'provider'=>$slot,
                'location'=>$this->location($slot,$snapshot['settings']),'name'=>$name,'bytes'=>strlen($body),'sha256'=>hash('sha256',$body),
                'state'=>'pending','created_at'=>now(),'updated_at'=>now()]);
            try { $this->storage->managed($slot,$snapshot,'PUT',$id,$body); }
            catch (Throwable) {
                try {
                    $this->storage->managed($slot,$snapshot,'DELETE',$id);
                    $this->query($owner)->where('id',$id)->delete();
                } catch (Throwable) {
                    $this->query($owner)->where('id',$id)->update(['state'=>'cleanup_required','updated_at'=>now()]);
                }
                $this->fail('files_transfer_failed');
            }
            $this->query($owner)->where('id',$id)->update(['state'=>'ready','updated_at'=>now()]);
            return $this->find($id,$owner);
        });
    }

    private function snapshot(object $row): array
    {
        $snapshot=$this->settings->storageSnapshot($row->provider);
        if (empty($snapshot['settings']['configured']) || !hash_equals($row->location,$this->location($row->provider,$snapshot['settings']))) $this->fail('files_location_locked');
        return $snapshot;
    }

    public function download(string $id,?int $owner)
    {
        return $this->locked(function () use ($id,$owner) {
            $row=$this->find($id,$owner);
            abort_unless($row->state==='ready',409);
            $snapshot=$this->snapshot($row);
            try { $body=$this->storage->managed($row->provider,$snapshot,'GET',$id,'',(int)$row->bytes); }
            catch (Throwable) { $this->fail('files_transfer_failed'); }
            if (strlen($body)!==(int)$row->bytes || !hash_equals($row->sha256,hash('sha256',$body))) $this->fail('files_integrity');
            return response($body,200,['Content-Type'=>'application/octet-stream','Content-Disposition'=>HeaderUtils::makeDisposition('attachment',str_replace('%','_',$row->name),'download'),'Cache-Control'=>'private, no-store','X-Content-Type-Options'=>'nosniff']);
        });
    }

    public function delete(string $id,?int $owner): void
    {
        $this->locked(function () use ($id,$owner) {
            $row=$this->find($id,$owner);
            $snapshot=$this->snapshot($row);
            try { $this->storage->managed($row->provider,$snapshot,'DELETE',$id); }
            catch (Throwable) { $this->fail('files_transfer_failed'); }
            $this->query($owner)->where('id',$id)->delete();
        });
    }

    private function locked(callable $callback): mixed
    {
        try { return Cache::lock('samith-managed-storage',45)->block(3,$callback); }
        catch (LockTimeoutException) { $this->fail('operation_busy'); }
    }

    private function fail(string $key): never
    {
        throw ValidationException::withMessages(['file'=>__('site.'.$key)]);
    }
}
