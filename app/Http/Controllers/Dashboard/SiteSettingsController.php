<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Services\CloudObjectStorage;
use App\Services\SiteIntegrations;
use App\Services\ManagedCloudFiles;
use Illuminate\Support\Facades\Cache;
use Illuminate\Contracts\Cache\LockTimeoutException;
use App\Support\AuditTrail;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

final class SiteSettingsController extends Controller
{
    public function storage(Request $request,SiteIntegrations $settings)
    {
        $slots = [];
        foreach (SiteIntegrations::STORAGE as $slot => $label) $slots[$slot] = $settings->read($slot);
        $selected = $request->query('configure');
        if (!is_string($selected) || !isset(SiteIntegrations::STORAGE[$selected])) $selected = null;
        return view('dashboard.settings.storage',compact('slots','selected'));
    }

    public function saveStorage(Request $request,string $slot,ManagedCloudFiles $files)
    {
        $data = $request->validate([
            'bucket'=>['required','string','regex:/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/D'],
            'region'=>[$slot==='r2'?'prohibited':'required','string','regex:/^[a-z0-9-]{2,32}$/D'],
            'account_id'=>[$slot==='r2'?'required':'prohibited','regex:/^[a-f0-9]{32}$/D'],
            'storage_access_key'=>['nullable','string','max:256','regex:/^[A-Za-z0-9_-]+$/D','required_with:storage_secret'],
            'storage_secret'=>['nullable','string','max:1024','regex:/^[!-~]+$/D','required_with:storage_access_key'],
            'clear_key'=>['sometimes','boolean'],
        ]);
        $credentials = $this->credentialPair($data,'storage_access_key','storage_secret');
        $files->saveConnection($slot,['bucket'=>$data['bucket'],'region'=>$data['region']??'auto','account_id'=>$data['account_id']??null],$credentials===null?null:($credentials===[]?[]:['access_key'=>$credentials[0],'secret_key'=>$credentials[1]]));
        AuditTrail::record($request,'site.storage.save',null,['slot'=>$slot,'credential_changed'=>$credentials!==null]);
        return redirect()->route('dashboard.settings.storage')->with('success',__('site.storage_saved'));
    }

    public function testStorage(Request $request,string $slot,CloudObjectStorage $storage)
    {
        try { $result = $storage->probe($slot); }
        catch (Throwable) { $result = ['ok'=>false,'stage'=>'configuration','reason'=>'unknown','http_status'=>null,'cleanup_confirmed'=>null]; }
        AuditTrail::record($request,'site.storage.test',null,['slot'=>$slot,'success'=>$result['ok'],'stage'=>$result['stage'],'reason'=>$result['reason'],'http_status'=>$result['http_status'],'cleanup_confirmed'=>$result['cleanup_confirmed']]);
        $response = redirect()->route('dashboard.settings.storage');
        if ($result['ok']) return $response->with('success',__('site.storage_test_passed'));
        $message = __('site.storage_error_'.$result['reason']);
        if ($result['cleanup_confirmed']===false) $message .= ' '.__('site.storage_cleanup_warning');
        return $response->withErrors(['storage'=>$message]);
    }

    public function captcha(Request $request, SiteIntegrations $settings)
    {
        $selected = $request->query('configure');
        if (!is_string($selected) || !isset(SiteIntegrations::CAPTCHA[$selected])) $selected = null;
        return view('dashboard.settings.captcha',['slots'=>['turnstile'=>$settings->read('turnstile'),'recaptcha'=>$settings->read('recaptcha')],'active'=>$settings->activeCaptcha()['provider']??'none','selected'=>$selected]);
    }

    public function saveCaptcha(Request $request,string $slot,SiteIntegrations $settings)
    {
        $data = $request->validate([
            'site_key'=>['required','string','max:256','regex:/^[A-Za-z0-9_-]+$/D'],
            'captcha_secret'=>['nullable','string','max:1024','regex:/^[!-~]+$/D'],
            'clear_key'=>['sometimes','boolean'],
        ]);
        if (!empty($data['clear_key']) && !empty($data['captcha_secret'])) throw ValidationException::withMessages(['captcha'=>__('site.replace_or_clear')]);
        $secret = !empty($data['clear_key'])?[]:(!empty($data['captcha_secret'])?['secret'=>$data['captcha_secret']]:null);
        $this->captchaLock(function () use ($settings,$slot,$data,$secret) {
            if (($settings->activeCaptcha()['provider']??null)===$slot) throw ValidationException::withMessages(['captcha'=>__('site.disable_first')]);
            $settings->save($slot,['site_key'=>$data['site_key']],$secret);
        });
        AuditTrail::record($request,'site.captcha.save',null,['slot'=>$slot,'credential_changed'=>$secret!==null]);
        return redirect()->route('dashboard.settings.captcha',['configure'=>$slot])->with('success',__('site.saved'));
    }

    public function activateCaptcha(Request $request,string $slot,SiteIntegrations $settings)
    {
        $setting = $settings->read($slot);
        abort_unless(!empty($setting['configured']) && !empty($setting['site_key']),404);
        $intent = $request->query('intent')==='test' ? 'test' : 'enable';
        return view('dashboard.settings.captcha-activate',compact('slot','setting','intent'));
    }

    public function captchaPolicy(Request $request,SiteIntegrations $settings, \App\Services\CaptchaVerifier $verifier)
    {
        $data = $request->validate(['provider'=>['required',Rule::in(['none','turnstile','recaptcha'])],'intent'=>['sometimes',Rule::in(['test','enable'])],'confirm_disable'=>['exclude_unless:provider,none','required','accepted']]);
        $slot = $data['provider'];
        $intent = $data['intent']??'enable';
        if ($slot==='none' && $intent==='test') throw ValidationException::withMessages(['provider'=>__('site.credentials_required')]);
        $this->captchaLock(function () use ($request,$settings,$verifier,$slot,$intent) {
            if ($slot!=='none') {
                $snapshot = $settings->storageSnapshot($slot);
                if (empty($snapshot['settings']['configured']) || empty($snapshot['settings']['site_key']) || empty($snapshot['credentials']['secret'])) throw ValidationException::withMessages(['provider'=>__('site.credentials_required')]);
                $verifier->verify($request,$slot);
                if (!$settings->recordStorageTest($slot,$snapshot['version'],['ok'=>true])) throw ValidationException::withMessages(['captcha'=>__('site.storage_error_changed')]);
            }
            // A test never changes the active provider; switching requires a fresh valid challenge.
            if ($intent==='enable') $settings->save('captcha_policy',['provider'=>$slot],null);
        });
        AuditTrail::record($request,$intent==='test'?'site.captcha.test':'site.captcha.policy',null,['provider'=>$slot]);
        return redirect()->route('dashboard.settings.captcha',['configure'=>$slot==='none'?null:$slot])->with('success',__($intent==='test'?'site.captcha_test_passed':'site.saved'));
    }

    private function captchaLock(callable $callback): void
    {
        try { Cache::lock('samith-captcha-admin',30)->block(3,$callback); }
        catch (LockTimeoutException) { throw ValidationException::withMessages(['captcha'=>__('site.operation_busy')]); }
    }

    private function credentialPair(array $data,string $key,string $secret): ?array
    {
        if (!empty($data['clear_key']) && (!empty($data[$key]) || !empty($data[$secret]))) throw ValidationException::withMessages(['storage'=>__('site.replace_or_clear')]);
        return !empty($data['clear_key'])?[]:(!empty($data[$key])?[$data[$key],$data[$secret]]:null);
    }
}
