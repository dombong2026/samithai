<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\AuditEvent;
use App\Services\PlatformSettings;
use App\Services\SiteIntegrations;
use App\Services\SiteMedia;
use App\Services\SocialOAuth;
use App\Support\AuditTrail;
use App\Support\MailDelivery;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class PlatformSettingsController extends Controller
{
    public function show(string $section)
    {
        $integrations=app(SiteIntegrations::class);
        $settings=match($section) {
            'basic'=>['logo'=>$integrations->read('brand_logo'),'favicon'=>$integrations->read('brand_favicon')],
            'auth'=>PlatformSettings::read('auth_policy',PlatformSettings::AUTH),
            'security'=>PlatformSettings::read('security_policy',PlatformSettings::SECURITY),
            'social-auth'=>collect(SocialOAuth::PROVIDERS)->mapWithKeys(fn($label,$key)=>[$key=>$integrations->read('social_'.$key)])->all(),
        };
        $events=$section==='security'?AuditEvent::select('id','action','user_id','created_at')->latest('id')->paginate(20):null;
        return view('dashboard.settings.platform',compact('section','settings','events'));
    }

    public function brand(Request $request,string $asset)
    {
        $request->validate(['image'=>['required_without:restore','nullable','file','mimes:png,jpg,jpeg,webp','max:1024'],'restore'=>['sometimes','accepted']]);
        $size=$asset==='logo'?512:64;
        $path=$request->boolean('restore')?null:SiteMedia::save($request->file('image'),'site-brand',$size,$size);
        app(SiteIntegrations::class)->save('brand_'.$asset,['path'=>$path],null);
        AuditTrail::record($request,'platform.brand.update',null,['asset'=>$asset]);
        return back()->with('success',__('site.saved'));
    }

    public function auth(Request $request)
    {
        \App\Support\RecentAuthorization::require($request);
        $fields = $request->filled('setting') ? [$request->validate(['setting'=>['required',Rule::in(array_keys(PlatformSettings::AUTH))]])['setting']] : array_keys(PlatformSettings::AUTH);
        $data=$request->validate(array_fill_keys($fields,['required','boolean']));
        $data=DB::transaction(function () use ($data) {
            DB::table('site_integration_settings')->where('slot','auth_policy')->lockForUpdate()->first();
            $current=array_intersect_key(PlatformSettings::read('auth_policy',PlatformSettings::AUTH),PlatformSettings::AUTH);
            $merged=array_map('boolval',array_replace($current,$data));
            app(SiteIntegrations::class)->save('auth_policy',$merged,null);
            return $merged;
        });
        AuditTrail::record($request,'platform.auth.update',null,$data);
        return back()->with('success',__('site.saved'));
    }

    public function security(Request $request)
    {
        \App\Support\RecentAuthorization::require($request);
        $fields=$request->filled('setting')?[$request->validate(['setting'=>['required',Rule::in(['password_min','idle_minutes','verify_email'])]])['setting']]:['password_min','idle_minutes','verify_email'];
        $rules=[
            'password_min'=>['required','integer','min:10','max:64'],
            'idle_minutes'=>['required','integer',Rule::in([0,15,30,60,120])],
            'verify_email'=>['required','boolean'],
        ];
        $changes=$request->validate(array_intersect_key($rules,array_flip($fields)));
        $data=DB::transaction(function () use ($request,$changes) {
        DB::table('site_integration_settings')->where('slot','security_policy')->lockForUpdate()->first();
        $data=array_replace(array_intersect_key(PlatformSettings::read('security_policy',PlatformSettings::SECURITY),PlatformSettings::SECURITY),$changes);
        if ((bool)$data['verify_email'] && (!MailDelivery::permitted() || !$request->user()->hasVerifiedEmail())) {
            throw ValidationException::withMessages(['verify_email'=>__('platform.verify_mail_first')]);
        }
        app(SiteIntegrations::class)->save('security_policy',['password_min'=>(int)$data['password_min'],'idle_minutes'=>(int)$data['idle_minutes'],'verify_email'=>(bool)$data['verify_email']],null);
        return $data;
        });
        AuditTrail::record($request,'platform.security.update',null,$data);
        return back()->with('success',__('site.saved'));
    }

    public function social(Request $request,string $provider)
    {
        \App\Support\RecentAuthorization::require($request);
        $data=$request->validate([
            'client_id'=>['required','string','max:255'],
            'social_client_secret'=>['nullable','string','max:2048'],
            'enabled'=>['required','boolean'],
            'remove'=>['sometimes','boolean'],
        ]);
        $service=app(SiteIntegrations::class);
        $existing=$service->read('social_'.$provider);
        $credentials=!empty($data['social_client_secret'])?['client_secret'=>$data['social_client_secret']]:null;
        if ($request->boolean('remove') && $credentials!==null) throw ValidationException::withMessages(['social_client_secret'=>__('site.replace_or_clear')]);
        if ($request->boolean('remove')) $credentials=[];
        if ($request->boolean('enabled') && ($credentials===[] || ($credentials===null && empty($existing['configured'])))) {
            throw ValidationException::withMessages(['social_client_secret'=>__('site.credentials_required')]);
        }
        if (($existing['client_id']??null)!==$data['client_id'] && $credentials===null && !empty($existing['configured'])) {
            throw ValidationException::withMessages(['social_client_secret'=>__('platform.new_secret_required')]);
        }
        $service->save('social_'.$provider,['client_id'=>$data['client_id'],'enabled'=>$request->boolean('enabled')],$credentials);
        AuditTrail::record($request,'platform.social.update',null,['provider'=>$provider,'enabled'=>$request->boolean('enabled')]);
        return back()->with('success',__('site.saved'));
    }
}
